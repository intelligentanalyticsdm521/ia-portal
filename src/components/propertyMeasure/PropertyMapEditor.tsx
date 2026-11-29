/**
 * components/propertyMeasure/PropertyMapEditor.tsx: "Map a property", the full
 * page (CRM & Marketing > Sales > Property Maps > Map a property; Brandon
 * approved the mockup 3 Nov 2026, screen 2).
 *
 * The body is the same tool the proposal builder's Property Maps widget opens
 * (MeasureWorkspace: Step 1 the address, Step 2 the shapes, Step 3 the prices
 * or the specs); this page adds what the box has no room for:
 *
 *   * a back button top left to Property Maps;
 *   * Attach to: a contact or customer, a deal, a proposal, all optional, saved
 *     on the map (oliver.property_measure contact_id, deal_id, proposal_id); a
 *     deal card's Measure opens the page already set to its deal and person;
 *   * the picture that goes with the quote: the labeled map, and the box that
 *     puts it in the proposal;
 *   * the top buttons: Save, Add to a proposal… (pick one; the builder opens
 *     with the lines and the picture placed) and Start a proposal with these
 *     lines (a new proposal, for the deal's person when there is one).
 */
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useAppState } from "../../app/AppState";
import { IadmModal } from "../IadmModal";
import { ProposalStudio } from "../../builder/proposal/ProposalStudio";
import { measureGeometry, measureWords } from "../../lib/propertyMeasure/geometry";
import { tileProviderOf } from "../../lib/propertyMeasure/tileCounter";
import { PROPERTY_MAPS_WORDS as PW, pricingModeOf, type MapPreset } from "../../lib/propertyMeasure/propertyMaps";
import { AddressStep, MapStep, PriceStep, body, lookupsLine, useMeasureWork, type MeasureResult } from "./MeasureWorkspace";

interface ContactRow { contact_id: string; first_name?: string; last_name?: string; email?: string; company_name?: string }
interface DealRow { id: number; title: string; person_name?: string | null; status?: string }
interface ProposalRow { proposal_id: string; title: string; proposal_number?: string; status?: string; customer_name?: string | null }

const rows = <T,>(r: any): T[] => (Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : []);
const personName = (c: ContactRow) => [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || c.company_name || c.email || "Unnamed";
const card = "rounded-lg border border-slate-200 bg-white p-3";
const heading = "mb-2 text-sm font-semibold text-slate-800";

export function PropertyMapEditor({ preset, startMeasureId, startProposal, onBack, onNotice }: {
  preset: MapPreset;
  /** A saved map to open (a Property Maps row's Open). */
  startMeasureId?: string | null;
  /** A row's Start a quote: open the builder with this map's lines as soon as it is loaded. */
  startProposal?: boolean;
  onBack: () => void;
  onNotice?: (message: string) => void;
}) {
  const oliver = useOliverApi();
  const spark = useSparkApi();
  const { ownedProducts } = useAppState();
  const mode = pricingModeOf(ownedProducts);
  const w = useMeasureWork({
    api: oliver,
    deal: preset.deal ? { dealId: preset.deal.dealId, title: preset.deal.title || null } : null,
    contactId: preset.contact?.contactId ?? null,
    proposalId: preset.proposal?.proposalId ?? null,
    startAddress: preset.address ?? null,
    startMeasureId: startMeasureId || null,
    mode,
  });

  /* ── Attach to ─────────────────────────────────────────────────────── */
  const [contactName, setContactName] = useState<string | null>(preset.contact?.name || null);
  const [contactSearch, setContactSearch] = useState("");
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [deals, setDeals] = useState<DealRow[]>([]);
  const [proposals, setProposals] = useState<ProposalRow[]>([]);
  useEffect(() => {
    const q = contactSearch.trim();
    if (!q) { setContacts([]); return; }
    const t = setTimeout(() => {
      oliver.get<any>(`/contacts?search=${encodeURIComponent(q)}&per_page=10`).then((r) => setContacts(rows<ContactRow>(r))).catch(() => setContacts([]));
    }, 220);
    return () => clearTimeout(t);
  }, [oliver, contactSearch]);
  useEffect(() => {
    if (!spark.ready) return;
    spark.get<any>("/api/v1/deals?limit=200").then((r) => setDeals(rows<DealRow>(r))).catch(() => setDeals([]));
  }, [spark.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadProposals = () => oliver.get<any>("/proposals").then((r) => setProposals(rows<ProposalRow>(r))).catch(() => setProposals([]));
  useEffect(() => { void loadProposals(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const dealOptions = useMemo(() => {
    const list = [...deals];
    if (preset.deal && !list.some((d) => d.id === preset.deal!.dealId)) list.unshift({ id: preset.deal.dealId, title: preset.deal.title || `Deal ${preset.deal.dealId}`, person_name: preset.deal.personName });
    return list;
  }, [deals, preset.deal]);
  const proposalOptions = useMemo(() => {
    const list = [...proposals];
    if (preset.proposal && !list.some((p) => p.proposal_id === preset.proposal!.proposalId)) list.unshift({ proposal_id: preset.proposal.proposalId, title: preset.proposal.title });
    return list;
  }, [proposals, preset.proposal]);
  const pickedDeal = dealOptions.find((d) => d.id === w.attach.dealId) || null;
  const pickedProposal = proposalOptions.find((p) => p.proposal_id === w.attach.proposalId) || null;
  const contactWords = w.attach.contactId
    ? (contactName || "Picked")
    : pickedDeal?.person_name ? `${pickedDeal.person_name} (from the deal)` : PW.none;

  /* ── The builder, opened with this map's lines ─────────────────────── */
  const [builder, setBuilder] = useState<{ proposalId: string | null; arriving: MeasureResult; deal: { dealId: number; contactId: string; name: string; title?: string | null } | null } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<string>("");
  const [preview, setPreview] = useState<string | null>(null);

  async function onSave() {
    const id = await w.save();
    if (id) onNotice?.(`Saved the map of ${w.place?.label || "this property"}. It is listed on Property Maps.`);
  }

  async function addToProposal() {
    if (!chosen) return;
    const r = await w.result({ proposalId: chosen });
    if (!r) return;
    setChoosing(false);
    setBuilder({ proposalId: chosen, arriving: r, deal: null });
  }

  async function startNewProposal() {
    const r = await w.result();
    if (!r) return;
    // The deal's person (the server keeps it on the map when none was picked), so the proposal is theirs.
    let deal: { dealId: number; contactId: string; name: string; title?: string | null } | null = null;
    if (w.attach.dealId && r.measureId) {
      try {
        const m = body(await oliver.get<any>(`/property-measure/${r.measureId}`));
        if (m?.contact_id) deal = { dealId: w.attach.dealId, contactId: String(m.contact_id), name: contactName || pickedDeal?.person_name || "", title: pickedDeal?.title || null };
      } catch { deal = null; }
    }
    setBuilder({ proposalId: null, arriving: r, deal });
  }

  // A row's Start a quote: once the saved map is in, the builder opens with its lines.
  const [autoStarted, setAutoStarted] = useState(false);
  useEffect(() => {
    if (!startProposal || autoStarted || !w.measureId || !w.lines.length || w.busy) return;
    setAutoStarted(true);
    void startNewProposal();
  }, [startProposal, autoStarted, w.measureId, w.lines.length, w.busy]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = !!w.place && w.kept.length > 0 && !w.busy;
  const satellite = tileProviderOf(w.tiles) !== "osm";

  return (
    <div className="spark-page" data-property-map-editor>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="spark-btn spark-btn-secondary" data-back-to-property-maps>
            <ArrowLeft className="h-3.5 w-3.5" /> {PW.back}
          </button>
          <h1 className="text-lg font-semibold text-slate-900">{PW.mapTitle}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="spark-btn spark-btn-secondary" disabled={!ready} onClick={() => void onSave()} data-map-save>
            {w.busy === "save" ? "Saving…" : PW.save}
          </button>
          <button type="button" className="spark-btn spark-btn-secondary" disabled={!ready || !w.lines.length}
            onClick={() => { setChosen(w.attach.proposalId || ""); void loadProposals(); setChoosing(true); }} data-map-add-to-proposal>
            {PW.addToProposal}
          </button>
          <button type="button" className="spark-btn spark-btn-accent" disabled={!ready || !w.lines.length} onClick={() => void startNewProposal()} data-map-start-proposal>
            {w.busy === "add" ? "Working…" : PW.startProposal}
          </button>
        </div>
      </div>

      {/* One row if it fits, else one column (SPARK builder's phone note, 29 Nov 2026: at 390 the 300 px Attach to
          column left Step 1 a 40 px sliver). Two columns once the page column is 720 px wide (a container query, so
          a docked Ask IDA counts too); one column below it. */}
      <div className="[container-type:inline-size]">
      <div className="grid gap-3 grid-cols-1 [@container(min-width:720px)]:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]" data-map-grid>
        <section className={card} data-map-step="1">
          <div className={heading}>{PW.step1}</div>
          <AddressStep w={w} />
        </section>

        <section className={card} data-attach-to>
          <div className={heading}>{PW.attachTo}</div>
          <div className="flex flex-col gap-2 text-xs">
            <div>
              <div className="mb-0.5 font-medium text-slate-600">{PW.contact}</div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-900" data-attach-contact>{contactWords}</span>
                {w.attach.contactId && (
                  <button type="button" className="text-[11px] text-slate-500 underline" onClick={() => { w.setAttach((a) => ({ ...a, contactId: null })); setContactName(null); }} data-attach-contact-clear>Clear</button>
                )}
              </div>
              <input className="spark-field-input mt-1 w-full" value={contactSearch} onChange={(e) => setContactSearch(e.target.value)}
                placeholder="Find a contact by name or email" aria-label="Find a contact" data-attach-contact-search />
              {contacts.length > 0 && (
                <div className="mt-1 max-h-40 overflow-y-auto rounded border border-slate-200 bg-white">
                  {contacts.map((c) => (
                    <button key={c.contact_id} type="button" className="block w-full px-2 py-1 text-left hover:bg-emerald-50" data-attach-contact-option={c.contact_id}
                      onClick={() => { w.setAttach((a) => ({ ...a, contactId: c.contact_id })); setContactName(personName(c)); setContactSearch(""); setContacts([]); }}>
                      {personName(c)}{c.email ? <span className="ml-1 text-slate-400">{c.email}</span> : null}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <label className="block">
              <span className="mb-0.5 block font-medium text-slate-600">{PW.deal}</span>
              <select className="spark-field-input w-full" value={w.attach.dealId ?? ""} aria-label="Deal" data-attach-deal
                onChange={(e) => w.setAttach((a) => ({ ...a, dealId: e.target.value ? Number(e.target.value) : null }))}>
                <option value="">{PW.none}</option>
                {dealOptions.map((d) => <option key={d.id} value={d.id}>{d.title}{d.person_name ? ` (${d.person_name})` : ""}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-0.5 block font-medium text-slate-600">{PW.proposal}</span>
              <select className="spark-field-input w-full" value={w.attach.proposalId ?? ""} aria-label="Proposal" data-attach-proposal
                onChange={(e) => w.setAttach((a) => ({ ...a, proposalId: e.target.value || null }))}>
                <option value="">{PW.none}</option>
                {proposalOptions.map((p) => <option key={p.proposal_id} value={p.proposal_id}>{p.title}{p.proposal_number ? ` (${p.proposal_number})` : ""}</option>)}
              </select>
            </label>
            <p className="text-[11px] text-slate-500">{PW.attachNote}</p>
          </div>
        </section>

        <section className={card} data-map-step="2">
          <div className={heading}>{PW.step2}</div>
          <MapStep w={w} height={460} />
        </section>

        <section className={card} data-map-step="3">
          <div className={heading}>{mode === "price" ? PW.step3Price : PW.step3Specs}</div>
          <PriceStep w={w} maxHeight={540} />
        </section>

        <section className={`${card}`} style={{ gridColumn: "1 / -1" }} data-map-picture>
          <div className={heading}>{PW.pictureTitle}</div>
          <p className="text-xs text-slate-600" data-map-picture-summary>
            {[satellite ? "Satellite" : "Street map", ...w.kept.map((s) => `${s.name} ${measureWords(measureGeometry(s.geometry)).replace(/ \(.*\)$/, "")}`)].join(" · ")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input type="checkbox" checked={w.withExhibit} onChange={(e) => w.setWithExhibit(e.target.checked)} data-with-exhibit />
              {PW.pictureBox}
            </label>
            <button type="button" className="spark-btn spark-btn-secondary" disabled={!ready} onClick={() => void w.picture().then(setPreview)} data-map-picture-show>
              Show the picture
            </button>
          </div>
          {preview && <img src={preview} alt={`Measured map of ${w.place?.label || "the property"}`} className="mt-2 max-w-full rounded border border-slate-200" data-map-picture-preview />}
          <p className="mt-2 text-[11px] text-slate-500" data-lookups-line>{lookupsLine(w.lookups)}</p>
        </section>
      </div>
      </div>

      {choosing && (
        <IadmModal open onClose={() => setChoosing(false)} product="spark" eyebrow="Property Maps" title={PW.addToProposal.replace("…", "")} size="info" z={70}
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" className="spark-btn spark-btn-secondary" onClick={() => setChoosing(false)}>Cancel</button>
              <button type="button" className="spark-btn spark-btn-primary" disabled={!chosen || !!w.busy} onClick={() => void addToProposal()} data-map-add-confirm>
                {w.busy === "add" ? "Adding…" : `Add ${w.lines.length} line${w.lines.length === 1 ? "" : "s"}`}
              </button>
            </div>
          }>
          <label className="block text-sm" data-map-choose-proposal>
            <span className="mb-1 block text-slate-700">{PW.pickProposal}</span>
            <select className="spark-field-input w-full" value={chosen} onChange={(e) => setChosen(e.target.value)} aria-label="Proposal">
              <option value="">Pick a proposal</option>
              {proposalOptions.map((p) => <option key={p.proposal_id} value={p.proposal_id}>{p.title}{p.proposal_number ? ` (${p.proposal_number})` : ""}{p.status ? `, ${p.status}` : ""}</option>)}
            </select>
          </label>
          <p className="mt-2 text-xs text-slate-500">The proposal opens with the lines{w.withExhibit ? " and the picture" : ""} placed. Nothing is sent until you press Send to customer.</p>
        </IadmModal>
      )}

      {builder && (
        <ProposalStudio
          api={{ get: oliver.get, post: oliver.post, patch: oliver.patch }}
          proposalId={builder.proposalId}
          deal={builder.deal}
          arriving={builder.arriving}
          onCreated={(pid) => {
            const mid = builder.arriving.measureId;
            if (mid) void oliver.patch(`/property-measure/${mid}`, { proposal_id: pid }).catch(() => undefined);
            w.setAttach((a) => ({ ...a, proposalId: pid }));
            if (builder.deal) void spark.post(`/api/v1/deals/${builder.deal.dealId}/proposal`, { proposal_id: pid }).catch(() => undefined);
          }}
          onClose={() => { setBuilder(null); void loadProposals(); }}
          onSaved={(msg) => { setBuilder(null); onNotice?.(msg); void loadProposals(); }}
        />
      )}
    </div>
  );
}

export default PropertyMapEditor;
