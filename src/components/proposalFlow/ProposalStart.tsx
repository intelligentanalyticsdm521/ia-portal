/**
 * components/proposalFlow/ProposalStart.tsx — THE START BOX (proposal flow,
 * approved 17 Nov 2026; mockup screens 2, 3 and 4).
 *
 *   1 Customer   who the proposal is for (or + New customer)
 *   2 Template   the existing template selector (Your templates | IDA templates)
 *   3 Locations  which of the customer's locations it covers
 *
 * then Fill the proposal, and the review screen opens on the filled draft.
 * Slice 2: when the template counts a measured area and a ticked location has
 * no saved map, Fill first asks "Run 4 maps?" and opens each map for review
 * (MapsStep); + New customer opens the shared Add contact drawer with the name
 * typed in the search already in Business name.
 * Document Studio is opened from here by two choices only: "No customer yet:
 * make or edit a template" and "Start blank".
 *
 * The rules (which steps, the fill request, the words) are in
 * lib/proposalFlow/startModel.ts. The fill itself is the server's
 * (POST /proposal-flow/fill).
 */
import { useEffect, useMemo, useState } from "react";
import { IadmModal } from "../IadmModal";
import { TemplateLibrary } from "../../builder/TemplateLibrary";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { deserialise, emptyDocument, type BuilderDocument } from "../../builder/model";
import { openProposalDocument } from "../../builder/proposalDoc";
import {
  hydrateClauses, proposalLibrary, savedIdOf, savedTemplateEntries, templateByKey, isSavedBlock, type ClauseRow,
} from "../../builder/templates";
import { AddCustomerDrawer } from "../customers/AddCustomerDrawer";
import { MapsStep } from "./MapsStep";
import { locationsToReview, locationsWithoutMap, mapPill, templateNeedsMaps } from "../../lib/proposalFlow/mapsModel";
import type { TemplateEntry } from "../../builder/templateLibraryModel";
import {
  customerBadge, customerFromRow, customerSubline, defaultTicked, fillRequest, fillingLine, fillsFrom,
  locationAddress, newCustomerSeed, nextStep, pickFromEntry, stepChips, stepsFor, toggleLocation, severalShortcut, SEVERAL_LABEL,
  type StartCustomer, type StartLocation, type StartStep, type TemplatePick,
} from "../../lib/proposalFlow/startModel";

export interface FlowApi {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, body?: unknown) => Promise<T>;
  patch: <T>(p: string, body: unknown) => Promise<T>;
  put?: <T>(p: string, body: unknown) => Promise<T>;
}

export interface ProposalStartProps {
  api: FlowApi;
  /** Opened from a customer's card: step 1 is already answered. */
  customerId?: string | null;
  onClose: () => void;
  /** The filled draft is ready: open the review screen on it. */
  onFilled: (proposalId: string, message: string) => void;
  /** Open Document Studio: with no customer (make or edit a template), or blank with this customer loaded. */
  onStudio: (o: { customerId?: string | null }) => void;
}

const rows = <T,>(r: any): T[] => (Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : r?.data?.rows ?? []);
const data = (r: any) => r?.data ?? r;

const C = { ink: "#0B1C24", muted: "#5A7A8A", line: "#CBD5E1", soft: "#EEF2F6", oliver: "#1A7DB5", oliverBg: "#E8F3F8", ok: "#15803D", okBg: "#E9F7EF", warn: "#92400E", warnBg: "#FEF3C7" };
const btn: React.CSSProperties = { border: `1px solid ${C.line}`, background: "#fff", borderRadius: 6, padding: "7px 13px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: C.ink };
const btnPri: React.CSSProperties = { ...btn, background: C.oliver, borderColor: C.oliver, color: "#fff" };
const linkBtn: React.CSSProperties = { border: 0, background: "none", color: C.oliver, padding: 0, textDecoration: "underline", cursor: "pointer", fontSize: 13, fontWeight: 600 };
const input: React.CSSProperties = { border: `1px solid ${C.line}`, borderRadius: 6, padding: "7px 9px", fontSize: 13.5, width: "100%", color: C.ink, background: "#fff" };
const pill = (kind: "warn" | "ok" | "n"): React.CSSProperties => ({
  display: "inline-block", borderRadius: 999, padding: "1px 9px", fontSize: 11.5, fontWeight: 700, whiteSpace: "nowrap",
  background: kind === "warn" ? C.warnBg : kind === "ok" ? C.okBg : C.soft, color: kind === "warn" ? C.warn : kind === "ok" ? C.ok : C.muted,
});

/** The three steps across the top of the box. */
export function StepChips({ chips }: { chips: ReturnType<typeof stepChips> }) {
  return (
    <div data-flow-steps style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
      {chips.map((c) => (
        <span key={c.step} data-flow-step={c.step} data-state={c.state} style={{
          padding: "4px 12px", borderRadius: 999, fontSize: 12.5, fontWeight: 600,
          background: c.state === "on" ? C.oliver : c.state === "done" ? C.okBg : C.soft,
          color: c.state === "on" ? "#fff" : c.state === "done" ? C.ok : C.muted,
        }}>{c.label}</span>
      ))}
    </div>
  );
}

export function ProposalStart({ api, customerId = null, onClose, onFilled, onStudio }: ProposalStartProps) {
  const { kit } = useBrandKit();
  const [step, setStep] = useState<StartStep>(customerId ? "template" : "customer");
  const [search, setSearch] = useState("");
  const [list, setList] = useState<StartCustomer[]>([]);
  const [listErr, setListErr] = useState("");
  // D-PROPOSAL-START-FALSE-EMPTY (18 Nov 2026): until the first answer came back the
  // box said "No customers yet. Add the first one below." to a business with 87.
  const [listLoaded, setListLoaded] = useState(false);
  const [customer, setCustomer] = useState<StartCustomer | null>(null);
  const [locations, setLocations] = useState<StartLocation[]>([]);
  const [ticked, setTicked] = useState<string[]>([]);
  const [pick, setPick] = useState<TemplatePick | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  /** Slice 1's inline New customer form, kept for the Gate D side-by-side walk. */
  const [addingOld, setAddingOld] = useState(false);
  /** Slice 2: the ticked locations with no saved map, asked about before the fill; and those whose map was never reviewed. */
  const [maps, setMaps] = useState<{ pick: TemplatePick; ids: string[]; missing: StartLocation[]; toReview: StartLocation[] } | null>(null);
  /** Does the picked template count a measured area (Paved lot, Walks)? */
  const [pickNeedsMaps, setPickNeedsMaps] = useState(false);
  /** Q16: "Proposal for several locations" was pressed in the template picker. */
  const [several, setSeveral] = useState(false);

  /* ── Step 1: the customer list (searched on the server, most recent first) ── */
  useEffect(() => {
    if (step !== "customer") return undefined;
    const q = search.trim();
    const t = setTimeout(() => {
      const qs = q ? `?search=${encodeURIComponent(q)}&per_page=25` : "?per_page=5&sort=recent";
      api.get<any>(`/contacts${qs}`)
        .then((r) => { setList(rows<Record<string, unknown>>(r).map(customerFromRow)); setListErr(""); setListLoaded(true); })
        .catch((e) => { setList([]); setListErr(`Your customers did not load: ${apiErrorMessage(e)}`); setListLoaded(true); });
    }, q ? 220 : 0);
    return () => clearTimeout(t);
  }, [api, search, step]);

  /** The customer's own record and locations, with each location's map status. */
  async function loadCustomer(id: string): Promise<{ c: StartCustomer; locs: StartLocation[] } | null> {
    setError("");
    try {
      const r = data(await api.get<any>(`/proposal-flow/customers/${id}`));
      const locs: StartLocation[] = Array.isArray(r.locations) ? r.locations : [];
      const c = customerFromRow(r);
      setCustomer(c); setLocations(locs); setTicked(defaultTicked(locs));
      return { c, locs };
    } catch (e) {
      setError(`That customer did not open: ${apiErrorMessage(e)}`);
      return null;
    }
  }

  // Opened from a customer's card: read them at once.
  useEffect(() => { if (customerId) void loadCustomer(customerId); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [customerId]);

  async function chooseCustomer(c: StartCustomer) {
    const got = await loadCustomer(c.contact_id);
    if (got) setStep("template");
  }

  /* ── Step 2: the templates (the same list Document Studio's start screen shows) ── */
  const [identity, setIdentity] = useState<{ name: string; email?: string; phone?: string; website?: string; logoUrl?: string | null; accent?: string | null }>({ name: "" });
  const [clauses, setClauses] = useState<ClauseRow[]>([]);
  const [saved, setSaved] = useState<Array<{ id: string; name: string; description?: string | null; document?: any; body?: any }>>([]);
  useEffect(() => {
    Promise.all([api.get<any>("/settings").catch(() => ({})), api.get<any>("/settings/invoice-template").catch(() => ({}))])
      .then(([s, tpl]) => setIdentity({
        name: s.tenantFullName || s.tenantName || "", email: s.email, phone: s.phone, website: s.website,
        logoUrl: tpl.logoUrl || s.logoUrl || null, accent: tpl.accentColor || null,
      })).catch(() => undefined);
    api.get<any>("/proposal-builder/clauses").then((r) => setClauses(rows<ClauseRow>(r))).catch(() => setClauses([]));
    api.get<any>("/proposal-templates").then((r) => setSaved(rows<any>(r).map((t: any) => ({
      id: t.proposal_template_id || t.template_id, name: t.name, description: t.description, document: t.document, body: t.body,
    })))).catch(() => setSaved([]));
  }, [api]);

  const openSaved = (t: { document?: any; body?: any }): BuilderDocument => (
    t.document ? deserialise(t.document) : openProposalDocument({ blocks: t.body?.blocks ? { v: 1, blocks: t.body.blocks } : null }) || emptyDocument()
  );
  const libraryOpts = useMemo(() => ({
    clauses,
    accent: identity.accent || kit.colours.primary,
    headingFont: kit.fonts.heading,
    bodyFont: kit.fonts.body,
    business: {
      name: identity.name || "Your business", tagline: identity.website || "",
      logoUrl: identity.logoUrl || kit.logo_url,
      contactLine: [identity.email, identity.phone].filter(Boolean).join(" · "),
    },
  }), [clauses, identity, kit]);

  /** Whole templates only: a saved one-section block is dropped INTO a document, it does not start one. */
  const templates = useMemo(() => saved.filter((t) => !isSavedBlock(t)), [saved]);
  const entries = useMemo<TemplateEntry[]>(() => {
    const yours = savedTemplateEntries(
      templates.map((t) => ({ id: t.id, name: t.name, description: t.description, document: t.document })),
      (row) => openSaved(templates.find((x) => x.id === row.id) || row), libraryOpts,
    ).map((e) => {
      const row = templates.find((x) => x.id === savedIdOf(e.id));
      return { ...e, source: "yours", bestFor: `Your template, in your brand kit. ${fillsFrom(row?.document)}` };
    });
    const ida = proposalLibrary(libraryOpts).map((e) => (e.blank
      ? { ...e, title: "Start blank", useCase: `Opens Document Studio${customer ? ` with ${customer.name} loaded` : ""} (a one-off design).` }
      : { ...e, source: "ia", bestFor: `IDA starter, drawn in your brand kit. ${fillsFrom(templateByKey(e.id)?.build())}` }));
    return [...yours, ...ida];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates, libraryOpts, customer?.name]);
  /** Your templates first when the business has any (mockup screen 3). */
  const sources = useMemo(() => (templates.length
    ? [{ id: "yours", label: "Your templates" }, { id: "ia", label: "IDA templates" }]
    : [{ id: "ia", label: "IDA templates" }, { id: "yours", label: "Your templates" }]), [templates.length]);

  const steps = stepsFor(customer, locations.length);
  const chips = stepChips(steps, step, { customer: customer?.name, template: pick?.name });

  /**
   * Fill, or first ask about the maps the template needs and the locations do not have, and review the
   * saved maps that were run but never reviewed (closing Review the maps does not make them reviewed:
   * N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE, found clicking 19 Nov 2026).
   */
  function startFill(p: TemplatePick, ids: string[], needsMaps: boolean) {
    const missing = needsMaps ? locationsWithoutMap(locations, ids) : [];
    const toReview = needsMaps ? locationsToReview(locations, ids) : [];
    if (missing.length || toReview.length) { setError(""); setMaps({ pick: p, ids, missing, toReview }); return; }
    void fill(p, ids);
  }

  async function fill(p: TemplatePick, ids: string[]) {
    if (!customer) return;
    setMaps(null);
    setError(""); setBusy(fillingLine(customer, p.name, ids.length));
    try {
      const r = data(await api.post<any>("/proposal-flow/fill", fillRequest(customer.contact_id, p, ids)));
      onFilled(String(r.proposal_id), `${r.proposal_number ? `${r.proposal_number}: ` : ""}${p.name} filled for ${customer.name}.`);
    } catch (e) {
      setError(`The proposal was not made: ${apiErrorMessage(e)}`);
      setBusy("");
    }
  }

  function chooseTemplate(entryId: string) {
    const entry = entries.find((e) => e.id === entryId);
    if (!entry || !customer) return;
    if (entry.blank) { onStudio({ customerId: customer.contact_id }); return; }
    const savedId = savedIdOf(entryId);
    // The several-locations shortcut measures and reviews the maps of every ticked location, whatever the template counts.
    const needs = several || templateNeedsMaps(savedId ? templates.find((x) => x.id === savedId)?.document : templateByKey(entryId)?.build());
    setPickNeedsMaps(needs);
    const p = pickFromEntry(entryId, entry.title, () => {
      const t = templateByKey(entryId);
      return t ? hydrateClauses(t.build(), clauses) : (savedId ? openSaved(templates.find((x) => x.id === savedId) || {}) : emptyDocument());
    });
    setPick(p);
    const next = nextStep(steps, "template");
    if (next === "locations") { setStep("locations"); return; }
    // An individual, or a business with one location: nothing to tick.
    startFill(p, defaultTicked(locations).slice(0, 1), needs);
  }

  const box = (children: React.ReactNode, footer?: React.ReactNode) => (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title="Create a proposal"
      subtitle="Pick the customer, pick a template, tick the locations. The proposal fills itself and says what is wrong." size="md" footer={footer}>
      <div data-proposal-start={step} style={{ padding: 20, fontSize: 14, color: C.ink }}>
        <StepChips chips={chips} />
        {children}
        {error && <div role="alert" data-flow-error style={{ marginTop: 12, color: "#991B1B", background: "#FEE2E2", borderRadius: 6, padding: "8px 10px", fontSize: 13 }}>{error}</div>}
      </div>
    </IadmModal>
  );

  if (busy) {
    return box(<div role="status" data-flow-filling style={{ padding: "26px 0", textAlign: "center", color: C.muted }}>{busy}</div>);
  }

  /* ── Run the maps? and Review the maps (Slice 2, mockup screens 5 and 6) ── */
  if (maps && customer) {
    return (
      <MapsStep
        api={{ get: api.get, post: api.post, patch: api.patch, put: api.put || (api.patch as any) }}
        customerId={customer.contact_id}
        customerName={customer.name}
        missing={maps.missing}
        toReview={maps.toReview}
        onFill={() => void fill(maps.pick, maps.ids)}
        onBack={() => setMaps(null)}
        onClose={onClose}
      />
    );
  }

  /* ── 1 Customer ──────────────────────────────────────────────────────── */
  if (step === "customer") {
    return box(
      <>
        <b>Who is this proposal for?</b>
        <input data-tour="proposal-start-search" data-flow-search style={{ ...input, margin: "8px 0" }} value={search} autoFocus
          onChange={(e) => setSearch(e.target.value)} placeholder="Search customers by name, email, phone or company" />
        <div style={{ color: C.muted, fontSize: 12 }}>{search.trim() ? "Matches" : "Recent"}</div>
        <div data-tour="proposal-start-customers" style={{ display: "grid", gap: 10, margin: "8px 0 14px" }}>
          {list.map((c) => (
            <button key={c.contact_id} type="button" data-flow-customer={c.contact_id} onClick={() => void chooseCustomer(c)}
              style={{ border: `1.5px solid ${C.line}`, borderRadius: 10, padding: "11px 13px", background: "#fff", cursor: "pointer", textAlign: "left" }}>
              <b style={{ display: "block", fontSize: 14 }}>
                {c.name || "No name yet"}{" "}
                {c.placeholder && <span data-flow-placeholder style={pill("warn")}>Placeholder</span>}{" "}
                <span style={pill("n")}>{customerBadge(c)}</span>
              </b>
              <span style={{ fontSize: 12.5, color: C.muted }}>{customerSubline(c)}</span>
            </button>
          ))}
          {!listLoaded && !listErr && <div data-customers-loading style={{ color: C.muted, fontSize: 13 }}>Loading your customers…</div>}
          {listLoaded && !list.length && !listErr && <div style={{ color: C.muted, fontSize: 13 }}>{search.trim() ? "No customer matches that." : "No customers yet. Add the first one below."}</div>}
          {listErr && <div role="alert" style={{ color: "#991B1B", fontSize: 13 }}>{listErr}</div>}
        </div>
        {/* THE shared add drawer (scope SCOPE_ADD_CONTACT_SHARED_2026-11-17: "this is that drawer").
            "Create customer and continue" comes back with the customer chosen, on to 2 Template.
            Slice 1's inline form is kept (Gate D) behind "Compare with the old form". */}
        <AddCustomerDrawer
          open={adding}
          door="proposal-start"
          // The name typed in the search is the new customer's Business name (found clicking the merge, 19 Nov 2026).
          seed={newCustomerSeed(search)}
          onClose={() => setAdding(false)}
          onOpenOld={() => { setAdding(false); setAddingOld(true); }}
          onCreated={(added) => {
            setAdding(false);
            if (added.legacy_oliver_uuid) void chooseCustomer(customerFromRow({ contact_id: added.legacy_oliver_uuid }));
          }}
        />
        {addingOld && (
          <NewCustomerInline api={api} onCancel={() => setAddingOld(false)}
            onCreated={(id) => { setAddingOld(false); void chooseCustomer(customerFromRow({ contact_id: id })); }} />
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {!addingOld && <button type="button" data-tour="proposal-start-new-customer" data-flow-new-customer style={btn} onClick={() => setAdding(true)}>+ New customer</button>}
          <span style={{ flex: 1 }} />
          <button type="button" data-tour="proposal-start-no-customer" data-flow-no-customer style={linkBtn} onClick={() => onStudio({})}>No customer yet: make or edit a template</button>
        </div>
      </>,
    );
  }

  /* ── 2 Template: the existing template selector ──────────────────────── */
  if (step === "template") {
    return (
      <TemplateLibrary
        open
        onClose={() => { if (customerId) onClose(); else { setStep("customer"); setPick(null); } }}
        product="oliver"
        eyebrow="OLIVER · QUOTES & PROPOSALS"
        title="Pick the template"
        subtitle={`${customer ? `For ${customer.name}. ` : ""}A proposal is how a quote reaches your customer, so a template here is your quote. Pick Simple quote for a plain one. Every card is drawn in your own brand kit.`}
        entries={entries}
        onPick={chooseTemplate}
        sources={sources}
        loadVerb="Use"
        blankLabel="Start blank"
        cancelLabel={customerId ? "Cancel" : "Back"}
        searchPlaceholder="Search templates"
        emptyText={(src) => (src === "yours" ? "You have no templates of your own yet. Pick an IDA template, or make one in Document Studio and press Save as template." : null)}
        notice={
          <div data-proposal-start="template">
            <StepChips chips={chips} />
            {error && <div role="alert" data-flow-error style={{ color: "#991B1B", background: "#FEE2E2", borderRadius: 6, padding: "8px 10px", fontSize: 13, marginBottom: 8 }}>{error}</div>}
            {customer && (
              <div data-flow-several style={{ marginBottom: 8 }}>
                <button type="button" data-tour="proposal-start-several" data-testid="proposal-several" aria-pressed={several}
                  style={{ ...linkBtn, fontWeight: several ? 700 : 600 }}
                  onClick={() => {
                    const r = severalShortcut(steps.includes("locations") ? locations.length : 1);
                    setSeveral(r.ok); setError(r.ok ? "" : r.words);
                  }}>{SEVERAL_LABEL}</button>
                {several && <span data-testid="proposal-several-note" style={{ marginLeft: 8, fontSize: 12.5, color: C.muted }}>{severalShortcut(steps.includes("locations") ? locations.length : 1).words}</span>}
              </div>
            )}
            {!kit.logo_url && !identity.logoUrl && (
              <div data-flow-no-brand style={{ fontSize: 12.5, color: C.warn, background: C.warnBg, borderRadius: 6, padding: "6px 10px", marginBottom: 8 }}>
                Add your logo and colors so every template wears them: Settings &gt; Brand identity.
              </div>
            )}
          </div>
        }
      />
    );
  }

  /* ── 3 Locations ─────────────────────────────────────────────────────── */
  return box(
    <>
      <b>Which locations does this proposal cover?</b>
      <div style={{ overflowX: "auto" }}>
        <table data-tour="proposal-start-locations" style={{ borderCollapse: "collapse", width: "100%", fontSize: 13, marginTop: 6 }}>
          <thead>
            <tr>{["", "Location", "Address", "Property Maps"].map((h) => (
              <th key={h} style={{ borderBottom: "1px solid #E2E8F0", padding: "6px 7px", textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: ".04em", color: C.muted }}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {locations.map((l) => {
              const id = String(l.location_id).toLowerCase();
              const on = ticked.includes(id);
              return (
                <tr key={id} data-flow-location={id}>
                  <td style={{ borderBottom: "1px solid #E2E8F0", padding: "6px 7px" }}>
                    <input type="checkbox" aria-label={`Include ${l.name}`} checked={on} onChange={() => setTicked((t) => toggleLocation(locations, t, id))} />
                  </td>
                  <td style={{ borderBottom: "1px solid #E2E8F0", padding: "6px 7px" }}>{l.name}</td>
                  <td style={{ borderBottom: "1px solid #E2E8F0", padding: "6px 7px" }}>{locationAddress(l)}</td>
                  <td style={{ borderBottom: "1px solid #E2E8F0", padding: "6px 7px" }}>
                    {(() => { const m = mapPill(l.map); return <span data-flow-map={m.state} style={pill(m.tone)}>{m.label}</span>; })()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>A location with a saved map loads it. No run is used. One with no map yet can be measured, or its sizes typed, on the next screen. A map that was run but not reviewed yet opens for review first.</div>
    </>,
    <>
      <span style={{ marginRight: "auto", fontSize: 12.5, color: C.muted }}>{ticked.length} of {locations.length} ticked</span>
      <button type="button" style={btn} data-flow-back onClick={() => setStep("template")}>Back</button>
      <button type="button" style={{ ...btnPri, opacity: ticked.length ? 1 : 0.5, cursor: ticked.length ? "pointer" : "not-allowed" }}
        data-tour="proposal-start-fill" data-flow-fill disabled={!ticked.length || !pick}
        title={ticked.length ? "Make the proposal: one block for each ticked location" : "Tick at least one location first"}
        onClick={() => pick && startFill(pick, ticked, pickNeedsMaps)}>Fill the proposal</button>
    </>,
  );
}

/**
 * + New customer, inside the start box. Individual or Business; a business
 * needs only its business name, and can be marked a placeholder. Locations are
 * added on the customer's own card for now (the full new-customer drawer with
 * several locations is the next slice).
 */
function NewCustomerInline({ api, onCancel, onCreated }: { api: FlowApi; onCancel: () => void; onCreated: (contactId: string) => void }) {
  const [type, setType] = useState<"individual" | "business">("business");
  const [f, setF] = useState({ business: "", first: "", last: "", email: "", phone: "", placeholder: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const lab: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 3, fontSize: 12, fontWeight: 600, color: C.muted };
  const card = (on: boolean): React.CSSProperties => ({ border: `1.5px solid ${on ? C.oliver : C.line}`, background: on ? C.oliverBg : "#fff", borderRadius: 10, padding: "11px 13px", cursor: "pointer", textAlign: "left" });
  const canSave = type === "business" ? !!f.business.trim() : !!(f.first.trim() && f.last.trim());

  async function create() {
    setBusy(true); setErr("");
    try {
      const r = data(await api.post<any>("/contacts", {
        customer_type: type,
        ...(type === "business" ? { company_name: f.business.trim() } : {}),
        first_name: f.first.trim(), last_name: f.last.trim(),
        email: f.email.trim() || undefined, phone: f.phone.trim() || undefined,
        is_placeholder: f.placeholder,
      }));
      onCreated(String(r.contact_id));
    } catch (e) { setErr(`The customer was not created: ${apiErrorMessage(e)}`); setBusy(false); }
  }

  return (
    <div data-flow-new-customer-form style={{ border: `1px solid ${C.line}`, borderRadius: 10, padding: 14, marginBottom: 14 }}>
      <b>Who is this customer?</b>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10, margin: "8px 0 14px" }}>
        <button type="button" data-flow-type="individual" style={card(type === "individual")} onClick={() => setType("individual")}>
          <b style={{ display: "block", fontSize: 14 }}>Individual</b><span style={{ fontSize: 12.5, color: C.muted }}>A person. One address. Simple quotes and proposals.</span>
        </button>
        <button type="button" data-flow-type="business" style={card(type === "business")} onClick={() => setType("business")}>
          <b style={{ display: "block", fontSize: 14 }}>Business</b><span style={{ fontSize: 12.5, color: C.muted }}>A company or commercial property. One or several locations. Used for bids.</span>
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 }}>
        {type === "business" && <label style={lab}>Business name *<input data-flow-field="business" style={input} value={f.business} onChange={set("business")} /></label>}
        <label style={lab}>{type === "business" ? "Contact first name" : "First name *"}<input data-flow-field="first" style={input} value={f.first} onChange={set("first")} placeholder={type === "business" ? "Optional" : ""} /></label>
        <label style={lab}>{type === "business" ? "Contact last name" : "Last name *"}<input data-flow-field="last" style={input} value={f.last} onChange={set("last")} placeholder={type === "business" ? "Optional" : ""} /></label>
        <label style={lab}>Email<input data-flow-field="email" style={input} value={f.email} onChange={set("email")} placeholder="Optional" /></label>
        <label style={lab}>Phone<input data-flow-field="phone" style={input} value={f.phone} onChange={set("phone")} placeholder="Optional" /></label>
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "10px 0", fontSize: 13 }}>
        <input type="checkbox" data-flow-field="placeholder" checked={f.placeholder} onChange={(e) => setF((x) => ({ ...x, placeholder: e.target.checked }))} />
        This is a placeholder: we do not have their real name or contact yet
      </label>
      <div style={{ color: C.muted, fontSize: 12, marginBottom: 10 }}>Add their locations on the customer's own card (OLIVER &gt; Customers &gt; Contacts &gt; the customer &gt; Locations), then come back and they are here to tick.</div>
      {err && <div role="alert" style={{ color: "#991B1B", fontSize: 13, marginBottom: 8 }}>{err}</div>}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button type="button" style={btn} onClick={onCancel}>Cancel</button>
        <button type="button" data-flow-create-customer style={{ ...btnPri, opacity: canSave && !busy ? 1 : 0.5 }} disabled={!canSave || busy} onClick={() => void create()}>
          {busy ? "Creating…" : "Create customer"}
        </button>
      </div>
    </div>
  );
}

export default ProposalStart;
