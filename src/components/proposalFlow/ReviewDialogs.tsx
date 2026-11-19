/**
 * components/proposalFlow/ReviewDialogs.tsx — the review screen's Slice 2
 * boxes (proposal flow; Brandon approved 17 Nov 2026; mockup screens 7, 10
 * and 11):
 *
 *   CustomerPicker        Preview as: pick another customer and it refills
 *   LocationsDialog       More > Change locations (and the locations of a
 *                         customer just picked on Preview as)
 *   SaveAsTemplateDialog  More > Save as template: what is kept, what is
 *                         removed, the business fields it needs
 *   SaveChoiceDialog      "You updated the template ...": Save template
 *                         updates | Save for this customer only
 *   UpdateInformation     Update information: what changed since it was made,
 *                         old beside new, saved as a NEW draft
 *
 * The rules and words: lib/proposalFlow/reviewModel.ts. What changed is the
 * server's answer (oliver-api routes/proposalFlow.js).
 */
import { useEffect, useMemo, useState } from "react";
import { IadmModal } from "../IadmModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  customerBadge, customerFromRow, customerSubline, defaultTicked, locationAddress, toggleLocation,
  type StartCustomer, type StartLocation,
} from "../../lib/proposalFlow/startModel";
import {
  saveChoiceWords, refreshDefaults, toggleChange, refreshSaveLabel, NOTHING_TO_UPDATE, REFRESH_INTRO,
  type TemplateEdit, type RefreshPlan, type RefreshChange,
} from "../../lib/proposalFlow/reviewModel";
import { usd } from "../../lib/proposalFlow/whatsWrong";
import { locationsToReview, mapPill } from "../../lib/proposalFlow/mapsModel";
import { MapsStep } from "./MapsStep";
import type { MeasureApi } from "../propertyMeasure/MeasureWorkspace";

export interface ReviewApi {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, body?: unknown) => Promise<T>;
}

const C = { ink: "#0B1C24", muted: "#5A7A8A", line: "#CBD5E1", line2: "#E2E8F0", oliver: "#1A7DB5", oliverBg: "#E8F3F8", ok: "#15803D", okBg: "#E9F7EF", warn: "#92400E", warnBg: "#FEF3C7", bad: "#991B1B", badBg: "#FEE2E2" };
const btn: React.CSSProperties = { border: `1px solid ${C.line}`, background: "#fff", borderRadius: 6, padding: "7px 13px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: C.ink };
const btnPri: React.CSSProperties = { ...btn, background: C.oliver, borderColor: C.oliver, color: "#fff" };
const input: React.CSSProperties = { border: `1px solid ${C.line}`, borderRadius: 6, padding: "7px 9px", fontSize: 13.5, width: "100%", color: C.ink, background: "#fff" };
const pill = (kind: "warn" | "ok" | "n"): React.CSSProperties => ({
  display: "inline-block", borderRadius: 999, padding: "1px 9px", fontSize: 11.5, fontWeight: 700, whiteSpace: "nowrap",
  background: kind === "warn" ? C.warnBg : kind === "ok" ? C.okBg : "#EEF2F6", color: kind === "warn" ? C.warn : kind === "ok" ? C.ok : C.muted,
});
const rows = <T,>(r: any): T[] => (Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : r?.data?.rows ?? []);
const data = (r: any) => r?.data ?? r;
const Z = 1100;

/* ── Preview as: the customer picker ────────────────────────────────────── */

export function CustomerPicker({ api, current, onPick, onClose }: {
  api: ReviewApi; current: string | null; onPick: (c: StartCustomer) => void; onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [list, setList] = useState<StartCustomer[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      const qs = q.trim() ? `?search=${encodeURIComponent(q.trim())}&per_page=25` : "?per_page=8&sort=recent";
      api.get<any>(`/contacts${qs}`)
        .then((r) => { setList(rows<Record<string, unknown>>(r).map(customerFromRow)); setErr(""); setLoaded(true); })
        .catch((e) => { setErr(`Your customers did not load: ${apiErrorMessage(e)}`); setLoaded(true); });
    }, q.trim() ? 220 : 0);
    return () => clearTimeout(t);
  }, [api, q]);
  return (
    <div role="dialog" aria-label="Preview as another customer" data-customer-picker
      style={{ position: "absolute", left: 0, top: "calc(100% + 6px)", width: 360, maxWidth: "90vw", background: "#fff", color: C.ink, border: `1px solid ${C.line}`, borderRadius: 10, boxShadow: "0 12px 34px rgba(0,0,0,.22)", padding: 10, zIndex: 20 }}>
      <div style={{ fontSize: 12, color: C.muted, marginBottom: 6 }}>Preview this proposal as another customer. It refills from their record and their locations.</div>
      <input autoFocus data-picker-search style={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers" aria-label="Search customers" />
      <div style={{ display: "grid", gap: 6, marginTop: 8, maxHeight: 300, overflow: "auto" }}>
        {list.map((c) => (
          <button key={c.contact_id} type="button" data-picker-customer={c.contact_id} disabled={c.contact_id.toLowerCase() === String(current || "").toLowerCase()}
            onClick={() => onPick(c)}
            style={{ border: `1px solid ${C.line2}`, borderRadius: 8, padding: "7px 9px", background: "#fff", textAlign: "left", cursor: "pointer", opacity: c.contact_id.toLowerCase() === String(current || "").toLowerCase() ? 0.5 : 1 }}>
            <b style={{ fontSize: 13 }}>{c.name || "No name yet"}</b>{" "}
            {c.placeholder && <span style={pill("warn")}>Placeholder</span>}{" "}
            <span style={pill("n")}>{customerBadge(c)}</span>
            <div style={{ fontSize: 12, color: C.muted }}>{customerSubline(c)}</div>
          </button>
        ))}
        {!loaded && <div style={{ fontSize: 12.5, color: C.muted }}>Loading your customers…</div>}
        {loaded && !list.length && !err && <div style={{ fontSize: 12.5, color: C.muted }}>No customer matches that.</div>}
        {err && <div role="alert" style={{ fontSize: 12.5, color: C.bad }}>{err}</div>}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
        <button type="button" style={btn} data-picker-close onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

/* ── Change locations ──────────────────────────────────────────────────── */

export function LocationsDialog({ api, customerId, customerName, ticked: start, title, needsMaps = false, measureApi, onSave, onClose }: {
  api: ReviewApi; customerId: string; customerName: string; ticked: string[] | null; title: string;
  /** The proposal counts a measured area: a ticked location's map that was never reviewed is reviewed before the refill. */
  needsMaps?: boolean; measureApi?: MeasureApi;
  onSave: (ids: string[]) => Promise<void>; onClose: () => void;
}) {
  const [locations, setLocations] = useState<StartLocation[] | null>(null);
  /** Saved maps run but never reviewed, reviewed before they refill the proposal (N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE). */
  const [reviewing, setReviewing] = useState<StartLocation[] | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.get<any>(`/proposal-flow/customers/${customerId}`).then((r) => {
      const locs: StartLocation[] = Array.isArray(data(r)?.locations) ? data(r).locations : [];
      setLocations(locs);
      const known = new Set(locs.map((l) => String(l.location_id).toLowerCase()));
      const fromStart = (start || []).map((x) => x.toLowerCase()).filter((x) => known.has(x));
      setTicked(fromStart.length ? locs.map((l) => String(l.location_id).toLowerCase()).filter((x) => fromStart.includes(x)) : defaultTicked(locs));
    }).catch((e) => setErr(`${customerName}'s locations did not load: ${apiErrorMessage(e)}`));
  }, [api, customerId, customerName, start]);
  async function save(reviewedFirst = false) {
    const waiting = !reviewedFirst && needsMaps && measureApi && locations ? locationsToReview(locations, ticked) : [];
    if (waiting.length) { setErr(""); setReviewing(waiting); return; }
    setBusy(true); setErr("");
    try { await onSave(ticked); } catch (e) { setErr(`The locations were not changed: ${apiErrorMessage(e)}`); setBusy(false); }
  }
  const th: React.CSSProperties = { borderBottom: `1px solid ${C.line2}`, padding: "6px 7px", textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: ".04em", color: C.muted };
  const td: React.CSSProperties = { borderBottom: `1px solid ${C.line2}`, padding: "6px 7px", fontSize: 13 };
  if (reviewing && measureApi) {
    return (
      <MapsStep api={measureApi} customerId={customerId} customerName={customerName} missing={[]} toReview={reviewing} z={Z + 10}
        onFill={() => { setReviewing(null); void save(true); }} onBack={() => setReviewing(null)} onClose={() => setReviewing(null)} />
    );
  }
  return (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title={title} size="md" z={Z}
      subtitle={`Which of ${customerName}'s locations does this proposal cover? A location you keep keeps its numbers.`}
      footer={(
        <>
          <span style={{ marginRight: "auto", fontSize: 12.5, color: C.muted }}>{locations ? `${ticked.length} of ${locations.length} ticked` : ""}</span>
          <button type="button" style={btn} onClick={onClose}>Cancel</button>
          <button type="button" style={{ ...btnPri, opacity: ticked.length && !busy ? 1 : 0.5 }} data-locations-save disabled={!ticked.length || busy} onClick={() => void save()}>
            {busy ? "Refilling…" : "Save locations"}
          </button>
        </>
      )}>
      <div style={{ padding: 18 }} data-locations-dialog>
        {!locations && !err && <div style={{ color: C.muted }}>Loading the locations…</div>}
        {locations && !locations.length && <div style={{ color: C.muted }}>{customerName} has no locations yet. Add them on the customer's card (OLIVER &gt; Customers &gt; Contacts &gt; {customerName} &gt; Locations).</div>}
        {locations && locations.length > 0 && (
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead><tr><th style={th} /><th style={th}>Location</th><th style={th}>Address</th><th style={th}>Property Maps</th></tr></thead>
            <tbody>
              {locations.map((l) => {
                const id = String(l.location_id).toLowerCase();
                return (
                  <tr key={id} data-locations-row={id}>
                    <td style={td}><input type="checkbox" aria-label={`Include ${l.name}`} checked={ticked.includes(id)} onChange={() => setTicked((t) => toggleLocation(locations, t, id))} /></td>
                    <td style={td}>{l.name}</td>
                    <td style={td}>{locationAddress(l)}</td>
                    <td style={td}>{(() => { const m = mapPill(l.map); return <span data-locations-map={m.state} style={pill(m.tone)}>{m.label}</span>; })()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {err && <div role="alert" style={{ marginTop: 10, color: C.bad, fontSize: 13 }}>{err}</div>}
      </div>
    </IadmModal>
  );
}

/* ── Save as template ──────────────────────────────────────────────────── */

interface AsTemplate { name: string; kept: string[]; removed: string[]; fields: { needed: number; set: number; blank: string[] } }

export function SaveAsTemplateDialog({ api, proposalId, onSaved, onClose }: {
  api: ReviewApi; proposalId: string; onSaved: (message: string) => void; onClose: () => void;
}) {
  const [info, setInfo] = useState<AsTemplate | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.get<any>(`/proposal-flow/proposals/${proposalId}/as-template`)
      .then((r) => { const d = data(r) as AsTemplate; setInfo(d); setName(d.name); })
      .catch((e) => setErr(`This proposal could not be read as a template: ${apiErrorMessage(e)}`));
  }, [api, proposalId]);
  async function save() {
    setBusy(true); setErr("");
    try {
      const r = data(await api.post<any>(`/proposal-flow/proposals/${proposalId}/as-template`, { name: name.trim() }));
      onSaved(`Saved as the template ${r.name}. It is under Your templates when you create a proposal.`);
    } catch (e) { setErr(`The template was not saved: ${apiErrorMessage(e)}`); setBusy(false); }
  }
  const f = info?.fields;
  return (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title="Save as template" size="md" z={Z}
      subtitle="A template of this proposal for the next customer. No customer facts go into it."
      footer={(
        <>
          <button type="button" style={btn} onClick={onClose}>Cancel</button>
          <button type="button" style={{ ...btnPri, opacity: name.trim() && !busy && info ? 1 : 0.5 }} data-template-save disabled={!name.trim() || busy || !info} onClick={() => void save()}>
            {busy ? "Saving…" : "Save template"}
          </button>
        </>
      )}>
      <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12, fontSize: 13.5, color: C.ink }} data-template-dialog>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: C.muted }}>Template name
          <input style={input} data-template-name value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {!info && !err && <div style={{ color: C.muted }}>Reading the proposal…</div>}
        {info && (
          <>
            <div data-template-kept><b>Kept</b><ul style={{ margin: "4px 0", paddingLeft: 18 }}>{info.kept.map((k) => <li key={k}>{k}</li>)}</ul></div>
            <div data-template-removed><b>Removed</b><ul style={{ margin: "4px 0", paddingLeft: 18 }}>{info.removed.map((k) => <li key={k}>{k}</li>)}</ul></div>
            {f && f.needed > 0 && (
              <div data-template-fields style={{ background: f.blank.length ? C.warnBg : C.okBg, color: f.blank.length ? C.warn : C.ok, borderRadius: 6, padding: "7px 10px", fontSize: 12.5 }}>
                This template needs {f.needed} business field{f.needed === 1 ? "" : "s"}. {f.set} {f.set === 1 ? "is" : "are"} set.
                {f.blank.length ? ` ${f.blank.length} ${f.blank.length === 1 ? "is" : "are"} blank: ${f.blank.join(", ")}. Set ${f.blank.length === 1 ? "it" : "them"} under Account menu (top right) > Business settings > Your business > Proposal fields.` : ""}
              </div>
            )}
          </>
        )}
        {err && <div role="alert" style={{ color: C.bad, fontSize: 13 }}>{err}</div>}
      </div>
    </IadmModal>
  );
}

/* ── The save choice ───────────────────────────────────────────────────── */

export function SaveChoiceDialog({ edit, customerName, onChoose, onClose }: {
  edit: TemplateEdit; customerName: string; onChoose: (choice: "template" | "customer") => Promise<void>; onClose: () => void;
}) {
  const w = saveChoiceWords(edit, customerName);
  const [choice, setChoice] = useState<"template" | "customer" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save() {
    if (!choice) return;
    setBusy(true); setErr("");
    try { await onChoose(choice); } catch (e) { setErr(`Not saved: ${apiErrorMessage(e)}`); setBusy(false); }
  }
  const card = (on: boolean): React.CSSProperties => ({ border: `1.5px solid ${on ? C.oliver : C.line}`, background: on ? C.oliverBg : "#fff", borderRadius: 10, padding: "11px 13px", cursor: "pointer", textAlign: "left", width: "100%" });
  return (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title={w.title} size="md" z={Z}
      footer={(
        <>
          <button type="button" style={btn} data-choice-cancel onClick={onClose}>Cancel</button>
          <button type="button" style={{ ...btnPri, opacity: choice && !busy ? 1 : 0.5 }} data-choice-save disabled={!choice || busy} onClick={() => void save()}>{busy ? "Saving…" : "Save"}</button>
        </>
      )}>
      <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12, fontSize: 13.5, color: C.ink }} data-save-choice>
        <div data-choice-changes>
          <b>{w.changedHead}</b>
          <ul style={{ margin: "4px 0", paddingLeft: 18 }}>{edit.changes.map((c) => <li key={c.key}>{c.text}</li>)}</ul>
        </div>
        <button type="button" data-choice="template" style={card(choice === "template")} onClick={() => setChoice("template")}>
          <b style={{ display: "block" }}>{w.updateLabel}</b><span style={{ fontSize: 12.5, color: C.muted }}>{w.updateLine}</span>
        </button>
        <button type="button" data-choice="customer" style={card(choice === "customer")} onClick={() => setChoice("customer")}>
          <b style={{ display: "block" }}>{w.customerLabel}</b><span style={{ fontSize: 12.5, color: C.muted }}>{w.customerLine}</span>
        </button>
        <div style={{ fontSize: 12, color: C.muted }}>It asks only when the edit touched something the template owns (words, sections, which lines, how a line is charged). A quantity, a price for this bid or the locations never ask. Proposals already made from the template are not changed.</div>
        {err && <div role="alert" style={{ color: C.bad, fontSize: 13 }}>{err}</div>}
      </div>
    </IadmModal>
  );
}

/* ── Update information ────────────────────────────────────────────────── */

export function UpdateInformation({ api, proposalId, onMade, onClose }: {
  api: ReviewApi; proposalId: string; onMade: (newId: string, message: string) => void; onClose: () => void;
}) {
  const [plan, setPlan] = useState<(RefreshPlan & { title?: string; status?: string }) | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  const [after, setAfter] = useState<{ per_storm: number; once_a_season: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.get<any>(`/proposal-flow/proposals/${proposalId}/refresh`)
      .then((r) => { const p = data(r); setPlan(p); setTicked(refreshDefaults(p)); setAfter(p.totals_after); })
      .catch((e) => setErr(`What changed could not be read: ${apiErrorMessage(e)}`));
  }, [api, proposalId]);
  // The totals for exactly what is ticked: the server's answer, nothing saved.
  const tickKey = useMemo(() => [...ticked].sort().join(","), [ticked]);
  useEffect(() => {
    if (!plan) return undefined;
    const t = setTimeout(() => {
      api.post<any>(`/proposal-flow/proposals/${proposalId}/refresh`, { accepted: ticked, dry_run: true })
        .then((r) => setAfter(data(r).totals_after)).catch(() => undefined);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickKey]);
  async function save() {
    setBusy(true); setErr("");
    try {
      const r = data(await api.post<any>(`/proposal-flow/proposals/${proposalId}/refresh`, { accepted: ticked }));
      onMade(String(r.proposal_id), `${r.proposal_number ? `${r.proposal_number}: ` : ""}${r.title} made with ${ticked.length} change${ticked.length === 1 ? "" : "s"}. The proposal it came from is unchanged.`);
    } catch (e) { setErr(`The new proposal was not made: ${apiErrorMessage(e)}`); setBusy(false); }
  }
  const th: React.CSSProperties = { borderBottom: `1px solid ${C.line2}`, padding: "6px 7px", textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: ".04em", color: C.muted };
  const td: React.CSSProperties = { borderBottom: `1px solid ${C.line2}`, padding: "6px 7px", fontSize: 13, verticalAlign: "top" };
  const row = (c: RefreshChange) => (
    <tr key={c.id} data-refresh-change={c.id}>
      <td style={td}><input type="checkbox" aria-label={`Use: ${c.text}`} checked={ticked.includes(c.id)} onChange={() => setTicked((t) => toggleChange(t, c.id))} /></td>
      <td style={td}>{c.text}</td>
      <td style={td}>{c.before}</td>
      <td style={td}><b>{c.after}</b></td>
      <td style={td}>{c.default ? <span style={{ color: C.muted, fontSize: 12 }}>{c.why}</span> : <span style={pill("warn")}>{c.why}</span>}</td>
    </tr>
  );
  return (
    <IadmModal open onClose={onClose} product="oliver" eyebrow="OLIVER · QUOTES & PROPOSALS" title="What changed since this was made" size="report" z={Z}
      subtitle={plan?.title ? `${plan.title}. ${REFRESH_INTRO}` : REFRESH_INTRO}
      footer={(
        <>
          <button type="button" style={btn} data-refresh-cancel onClick={onClose}>Cancel</button>
          <button type="button" style={{ ...btnPri, opacity: plan && !busy ? 1 : 0.5 }} data-tour="proposal-refresh-save" data-refresh-save disabled={!plan || busy} onClick={() => void save()}>
            {busy ? "Making the new proposal…" : refreshSaveLabel(ticked.length)}
          </button>
        </>
      )}>
      <div style={{ padding: 4, display: "flex", flexDirection: "column", gap: 14, color: C.ink }} data-update-information>
        {!plan && !err && <div style={{ color: C.muted }}>Reading your current prices, maps, dates and fields…</div>}
        {plan && plan.current && <div data-refresh-current style={{ background: C.okBg, color: C.ok, borderRadius: 6, padding: "8px 10px" }}>{NOTHING_TO_UPDATE} Saving still makes a new draft with today's dates.</div>}
        {plan && plan.changes.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", width: "100%" }} data-refresh-table>
              <thead><tr><th style={th} /><th style={th}>What</th><th style={th}>When it was made</th><th style={th}>Now</th><th style={th}>Why</th></tr></thead>
              <tbody>{plan.changes.map(row)}</tbody>
            </table>
          </div>
        )}
        {plan && (plan.location_changes.length > 0 || plan.untouched.length > 0) && (
          <div style={{ border: `1px solid ${C.line2}`, borderRadius: 10, padding: "10px 12px" }} data-refresh-locations>
            <b>Locations: changes to accept</b>
            {plan.location_changes.map((c) => (
              <label key={c.id} data-refresh-change={c.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 6, fontSize: 13 }}>
                <input type="checkbox" checked={ticked.includes(c.id)} onChange={() => setTicked((t) => toggleChange(t, c.id))} />
                <span>{c.text}</span>
                {c.map && <span style={pill(/saved/i.test(c.map) ? "ok" : "warn")}>{/saved/i.test(c.map) ? c.map : "No map yet: type the sizes or measure it on the new proposal"}</span>}
              </label>
            ))}
            {plan.untouched.length > 0 && <div style={{ marginTop: 6, fontSize: 12.5, color: C.muted }}>Untouched: {plan.untouched.join(", ")} (saved maps reused, no map runs used).</div>}
          </div>
        )}
        {plan && (
          <table style={{ borderCollapse: "collapse", maxWidth: 460 }} data-refresh-totals>
            <thead><tr><th style={th}>Totals, all locations</th><th style={{ ...th, textAlign: "right" }}>When it was made</th><th style={{ ...th, textAlign: "right" }}>With the ticked changes</th></tr></thead>
            <tbody>
              <tr><td style={td}>Per storm</td><td style={{ ...td, textAlign: "right" }}>{usd(plan.totals_before.per_storm)}</td><td style={{ ...td, textAlign: "right" }} data-refresh-after-storm><b>{usd(after?.per_storm ?? plan.totals_after.per_storm)}</b></td></tr>
              <tr><td style={td}>Once a season</td><td style={{ ...td, textAlign: "right" }}>{usd(plan.totals_before.once_a_season)}</td><td style={{ ...td, textAlign: "right" }}><b>{usd(after?.once_a_season ?? plan.totals_after.once_a_season)}</b></td></tr>
            </tbody>
          </table>
        )}
        {err && <div role="alert" style={{ color: C.bad, fontSize: 13 }}>{err}</div>}
      </div>
    </IadmModal>
  );
}
