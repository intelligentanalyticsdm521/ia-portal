/**
 * components/proposalFlow/MapsStep.tsx — "No Property Maps data for these 4
 * locations. Run them now?" and "Review the maps" (proposal flow, Slice 2;
 * Brandon approved 17 Nov 2026; mockup screens 5 and 6; scope section 7).
 *
 * Shown by the start box after Fill the proposal, only when the template
 * counts a measured area and a ticked location has no saved map. The run is
 * the server's (POST /property-measure/run-batch: the whole batch is checked
 * against the month's map runs before any run, one run per location, each
 * saved ON the location). Then each map is opened on its own location's
 * address, one at a time, to say what each shape is: Paved lot / Walks /
 * Leave out, or to draw what the map missed. "Use these measurements" fills
 * the proposal from them. "Skip, I will type the sizes" fills it now and the
 * review screen asks for the sizes.
 *
 * A map the run made stays "not reviewed yet" until its own review is saved
 * (oliver-api POST /property-measure/:id/reviewed, migration 362). Closing the
 * box (Esc, the X) does not review it: the next Fill the proposal (or Save
 * locations on Change locations) brings Review the maps back for the ticked
 * locations whose maps were never reviewed, before they fill the proposal
 * (N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE, found clicking 19 Nov 2026).
 *
 * The words are lib/proposalFlow/mapsModel.ts's.
 */
import { useEffect, useState } from "react";
import { IadmModal } from "../IadmModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { useAppState } from "../../app/AppState";
import { pricingModeOf } from "../../lib/propertyMeasure/propertyMaps";
import { measureGeometry, measureWords } from "../../lib/propertyMeasure/geometry";
import { MapStep, useMeasureWork, type MeasureApi } from "../propertyMeasure/MeasureWorkspace";
import { PROPERTY_MEASURE_KEY, useSalesFeature } from "../propertyMeasure/useSalesFeature";
import {
  mapsPrompt, USE_AS_OPTIONS, useAsOf, isAreaShape, applyUseAs, sourceWords, reviewAreas, HONEST_LIMIT, reviewSummary, useTheseLabel,
  type MapsUsage, type UseAs,
} from "../../lib/proposalFlow/mapsModel";
import { locationAddress, type StartLocation } from "../../lib/proposalFlow/startModel";

const C = { ink: "#0B1C24", muted: "#5A7A8A", line: "#CBD5E1", oliver: "#1A7DB5", warn: "#92400E", warnBg: "#FEF3C7", ok: "#15803D", okBg: "#E9F7EF" };
const btn: React.CSSProperties = { border: `1px solid ${C.line}`, background: "#fff", borderRadius: 6, padding: "7px 13px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: C.ink };
const btnPri: React.CSSProperties = { ...btn, background: C.oliver, borderColor: C.oliver, color: "#fff" };
const data = (r: any) => r?.data ?? r;

interface RunResult { location_id: string; name?: string; address?: string; ok: boolean; measure_id?: string; reason?: string }

export interface MapsStepProps {
  api: MeasureApi;
  customerId: string;
  customerName: string;
  /** The ticked locations that have no saved map, in the order ticked. */
  missing: StartLocation[];
  /** The ticked locations whose saved map was run but never reviewed: reviewed after any new runs. */
  toReview?: StartLocation[];
  /** Above another box (Change locations on the review screen). */
  z?: number;
  /** Fill the proposal (after the review, or straight away on Skip). */
  onFill: () => void;
  onBack: () => void;
  onClose: () => void;
}

export function MapsStep({ api, customerId, customerName, missing, toReview = [], z, onFill, onBack, onClose }: MapsStepProps) {
  const gate = useSalesFeature(PROPERTY_MEASURE_KEY);
  const [usage, setUsage] = useState<MapsUsage | null>(null);
  const [usageErr, setUsageErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<RunResult[] | null>(null);
  const [at, setAt] = useState(0);
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (gate.locked) return;
    api.get<any>("/property-measure/usage")
      .then((r) => setUsage(data(r)))
      .catch((e) => setUsageErr(apiErrorMessage(e)));
  }, [api, gate.locked]);

  const prompt = mapsPrompt({ missing: missing.length, usage, locked: gate.locked, needs: gate.needs });

  // Saved maps that were never reviewed (N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE): reviewed like a new run.
  const waiting: RunResult[] = toReview.map((l) => ({
    location_id: String(l.location_id).toLowerCase(), name: l.name, address: locationAddress(l) || undefined, ok: true, measure_id: String(l.map?.measure_id || ""),
  })).filter((x) => x.measure_id);

  async function run(n: number) {
    setBusy(true); setError("");
    try {
      const r = data(await api.post<any>("/property-measure/run-batch", {
        contact_id: customerId, location_ids: missing.map((l) => String(l.location_id).toLowerCase()), run: n,
      }));
      const list: RunResult[] = Array.isArray(r?.results) ? r.results : [];
      setResults(list);
      setAt(0);
      if (r?.usage) setUsage(r.usage);
      if (!list.some((x) => x.ok) && !waiting.length) setError(reviewSummary(list, 0));
    } catch (e) {
      setError(`The maps were not run: ${apiErrorMessage(e)}`);
    } finally { setBusy(false); }
  }

  /* ── 6 Review the maps ──────────────────────────────────────────────── */
  // This run's maps, then the saved maps never reviewed. With nothing to run, the review opens at once.
  const ran = [...(results || []).filter((x) => x.ok && x.measure_id), ...waiting];
  if ((results || !missing.length) && ran.length) {
    const cur = ran[Math.min(at, ran.length - 1)];
    const last = at >= ran.length - 1;
    return (
      <ReviewOne
        key={cur.measure_id}
        api={api}
        customerId={customerId}
        result={cur}
        index={at}
        total={ran.length}
        summary={reviewSummary(results, waiting.length)}
        reviewedCount={reviewed.size}
        last={last}
        z={z}
        onClose={onClose}
        onBack={() => (at > 0 ? setAt(at - 1) : missing.length ? setResults(null) : onBack())}
        onSaved={(next) => {
          setReviewed((s) => new Set(s).add(cur.measure_id!));
          if (next === "fill") onFill(); else setAt(at + 1);
        }}
      />
    );
  }

  /* ── 5 Run them? ────────────────────────────────────────────────────── */
  return (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title="Create a proposal" z={z}
      subtitle={`For ${customerName}. Property Maps measures each location before it goes into the proposal.`} size="md"
      footer={(
        <>
          <button type="button" style={{ ...btn, marginRight: "auto" }} data-maps-back onClick={onBack}>Back</button>
          <button type="button" style={btn} data-tour="proposal-maps-skip" data-maps-skip disabled={busy} onClick={onFill}>{prompt.skipLabel}</button>
          {prompt.runLabel && (
            <button type="button" style={{ ...btnPri, opacity: busy || !usage ? 0.6 : 1 }} data-tour="proposal-maps-run" data-maps-run={prompt.run}
              disabled={busy || !usage} onClick={() => void run(prompt.run)}>{busy ? "Running the maps…" : prompt.runLabel}</button>
          )}
        </>
      )}>
      <div data-maps-prompt={prompt.kind} style={{ padding: 20, fontSize: 14, color: C.ink }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{prompt.title}</h3>
        <div data-maps-line style={{ marginBottom: 10 }}>{gate.locked || usage ? prompt.line : (usageErr ? `Your map runs did not load: ${usageErr}` : "Checking your map runs…")}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {missing.map((l) => (
            <span key={l.location_id} data-maps-location={String(l.location_id).toLowerCase()}
              style={{ background: "#EEF2F6", borderRadius: 999, padding: "3px 10px", fontSize: 12.5, fontWeight: 600 }}>{l.name}</span>
          ))}
        </div>
        {busy && <div role="status" style={{ marginTop: 12, color: C.muted, fontSize: 13 }}>Running {prompt.run} map{prompt.run === 1 ? "" : "s"}: finding each address, reading the county's lot line and the shapes the map knows. This takes a few seconds a location.</div>}
        {error && <div role="alert" data-maps-error style={{ marginTop: 12, color: "#991B1B", background: "#FEE2E2", borderRadius: 6, padding: "8px 10px", fontSize: 13 }}>{error}</div>}
      </div>
    </IadmModal>
  );
}

/** One location's map, opened on its own address, with what each shape is. */
function ReviewOne({ api, customerId, result, index, total, summary, reviewedCount, last, z, onBack, onClose, onSaved }: {
  api: MeasureApi; customerId: string; result: RunResult; index: number; total: number; summary: string; reviewedCount: number; last: boolean;
  z?: number; onBack: () => void; onClose: () => void; onSaved: (next: "next" | "fill") => void;
}) {
  const [marking, setMarking] = useState(false);
  const [markErr, setMarkErr] = useState("");
  const { ownedProducts } = useAppState();
  const w = useMeasureWork({ api, contactId: customerId, startMeasureId: result.measure_id, mode: pricingModeOf(ownedProducts) });
  const shapes = w.shapes.filter((s) => s.kind !== "parcel");
  const lot = w.shapes.find((s) => s.kind === "parcel");
  const measureOf = (s: any) => (s.geometry ? measureGeometry(s.geometry) : null) as any;
  const areas = reviewAreas(w.shapes as any, measureOf);

  /** Save this location's map, then mark it reviewed; only then on to the next one (or the fill). */
  async function saveAnd(next: "next" | "fill") {
    setMarkErr("");
    const id = await w.save();
    if (!id) return;
    setMarking(true);
    try {
      await api.post(`/property-measure/${id}/reviewed`, {});
    } catch (e) {
      setMarkErr(`The map was saved, but it was not marked as reviewed: ${apiErrorMessage(e)} Press it again.`);
      return;
    } finally { setMarking(false); }
    onSaved(next);
  }

  const th: React.CSSProperties = { borderBottom: "1px solid #E2E8F0", padding: "5px 6px", textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: ".04em", color: C.muted };
  const td: React.CSSProperties = { borderBottom: "1px solid #E2E8F0", padding: "5px 6px", fontSize: 12.5, verticalAlign: "middle" };
  const doneCount = Math.min(total, reviewedCount + (last ? 1 : 0));

  return (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title="Review the maps" z={z}
      subtitle={`${result.name || "Location"}${result.address ? `, ${result.address}` : ""} · ${index + 1} of ${total}`} size="report"
      footer={(
        <>
          <span style={{ marginRight: "auto", fontSize: 12, color: C.muted }} data-review-areas>
            Paved lot {areas.paved_lot.toLocaleString("en-US")} sq ft · Walks {areas.walks.toLocaleString("en-US")} sq ft
          </span>
          <button type="button" style={btn} data-maps-review-back onClick={onBack}>Back</button>
          {!last && <button type="button" style={btnPri} data-tour="proposal-maps-next" data-maps-next disabled={!!w.busy || marking} onClick={() => void saveAnd("next")}>{w.busy === "save" || marking ? "Saving…" : "Next location"}</button>}
          {last && <button type="button" style={btnPri} data-tour="proposal-maps-use" data-maps-use disabled={!!w.busy || marking} onClick={() => void saveAnd("fill")}>{w.busy === "save" || marking ? "Saving…" : useTheseLabel(doneCount, total)}</button>}
        </>
      )}>
      <div data-maps-review={result.location_id} style={{ display: "flex", flexDirection: "column", gap: 10, color: C.ink }}>
        {index === 0 && <div data-maps-summary style={{ fontSize: 12.5, color: C.ok, background: C.okBg, borderRadius: 6, padding: "6px 10px" }}>{summary}</div>}
        <div style={{ fontSize: 12.5, color: C.muted }}>Opened on this location's own address.</div>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0,1fr) 380px" }}>
          <MapStep w={w} height={440} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <b style={{ fontSize: 13 }}>What the map found</b>
            <div style={{ overflowX: "auto" }}>
              <table style={{ borderCollapse: "collapse", width: "100%" }} data-maps-shapes>
                <thead><tr><th style={th}>Shape</th><th style={th}>Size</th><th style={th}>Use as</th></tr></thead>
                <tbody>
                  {lot && (
                    <tr data-maps-shape="parcel">
                      <td style={td}><b>Lot line</b><div style={{ color: C.muted, fontSize: 11.5 }}>{sourceWords(lot.source)}</div></td>
                      <td style={td}>{measureWords(measureGeometry(lot.geometry))}</td>
                      <td style={td}><span style={{ color: C.muted }}>Not priced</span></td>
                    </tr>
                  )}
                  {shapes.map((s) => (
                    <tr key={s.id} data-maps-shape={s.id} onClick={() => w.setSelectedId(s.id)}
                      style={{ background: s.id === w.selectedId ? "#FFFBEB" : undefined, cursor: "pointer" }}>
                      <td style={td}><b>{s.name}</b><div style={{ color: C.muted, fontSize: 11.5 }}>{sourceWords(s.source)}</div></td>
                      <td style={td}>{measureWords(measureGeometry(s.geometry))}</td>
                      <td style={td}>
                        {!isAreaShape(s as any, measureOf(s)) ? (
                          <span style={{ color: C.muted, fontSize: 12 }} data-maps-line-shape>A line: not an area</span>
                        ) : (
                        <select aria-label={`Use ${s.name} as`} data-maps-use-as={s.id} value={useAsOf(s as any)}
                          onChange={(e) => w.patchShape(s.id, applyUseAs(s as any, e.target.value as UseAs))}
                          style={{ border: `1px solid ${C.line}`, borderRadius: 6, padding: "4px 6px", fontSize: 12.5 }}>
                          {USE_AS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!shapes.length && !w.busy && (
                    <tr><td colSpan={3} style={{ ...td, color: C.muted }}>The map found nothing to price here. Use Draw an area or Draw a line above.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: 11.5, color: C.warn, background: C.warnBg, borderRadius: 6, padding: "6px 9px" }} data-honest-limit>{HONEST_LIMIT}</div>
            {w.error && <div role="alert" style={{ color: "#991B1B", fontSize: 12.5 }}>{w.error}</div>}
            {markErr && <div role="alert" data-maps-mark-error style={{ color: "#991B1B", fontSize: 12.5 }}>{markErr}</div>}
            <div style={{ fontSize: 11.5, color: C.muted }}>A drawn area starts as Leave out; set it to Paved lot or Walks. Click a row to see its shape on the map.</div>
          </div>
        </div>
      </div>
    </IadmModal>
  );
}

export default MapsStep;
