// OliverPayEstimatePage - STELLA > Payroll > Start a payroll run (was OLIVER > Team > Pay estimate).
//
// Decision D6 (Brandon, 7 Dec 2026): "Pay estimate goes away as its own page; it folds into STELLA Payroll. ALL
// payroll lives in STELLA Payroll." This page, whole, is now STELLA Payroll's "Start a payroll run"
// (/app/services/stella_pay_estimate, `home="stella"`); /app/services/oliver_pay_estimate and the OLIVER > Team row
// redirect here. Nothing was dropped (Gate D, test/pay-estimate-folded-parity.test.mjs): every control below is the
// same; a person who may only read payroll (no /pay-estimate access) gets the read-only view that STELLA > Payroll >
// Pay estimate used to show (pages/stella/StellaPayEstimatePage).
//
// Approved by Brandon 16 Nov 2026 with all 12 Recommended answers:
// walks/MOCKUP_PAY_ESTIMATE_2026-11-16.html (built row for row: screens 1, 2, 3, 4 when the business
// has STELLA, 5, 6, 7), scopes-and-research/SCOPE_PAY_ESTIMATE_2026-11-16.md. What each person earned
// this pay period from their hours on the business's jobs and their rate. An ESTIMATE: IDA pays no
// one, holds back and files no tax, and "Record who was paid" adds nothing to the books (it is
// checked against the bank lines in STELLA). Owner and admins only (oliver-api routes/payEstimate.js).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useOliverApi, isTierGateError } from "../../hooks/useOliverApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { StellaShell } from "../stella/StellaShell";
import { StellaPayEstimatePage } from "../stella/StellaPayEstimatePage";
import { addsUpHeading } from "../../lib/payEstimate";
import { PAYROLL_WORDS } from "../../lib/stellaPayroll";
import { IadmModal } from "../../components/IadmModal";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { businessDayIso } from "../../lib/businessDates";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  PAY_WORDS, CADENCE_OPTIONS, METHOD_OPTIONS, EXTRA_KIND_OPTIONS, HOURS_RULES, money, hrs, jobLabel, defaultPaid, dateWords, payAmountField,
  type PayEstimate, type PayPerson, type PayLine, type BankCheck, type Cadence,
} from "../../lib/payEstimate";
import {
  PE, btn, detailCard, MODAL_BODY_PAD, Banner, EstimateBanner, PayrollBanner, PeriodBar, SummaryTiles, PeopleTable, BankCheckCards, TypePill,
} from "./PayEstimateParts";
// STELLA Payroll (approved 7 Dec 2026, MOCKUP_STELLA_PAYROLL_CHECK screens 7 and 8): the one banner that changes.
import { StellaPayrollBanner, StartPayrollModal } from "./StellaPayrollStart";

const h5: CSSProperties = { margin: 0, fontSize: 12, fontWeight: 700, color: PE.ink, textTransform: "uppercase", letterSpacing: ".04em" };
const label: CSSProperties = { fontSize: 11, color: PE.muted, fontWeight: 600 };
const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", background: "#fff", fontSize: 13, minHeight: 32, width: "100%", boxSizing: "border-box" };
const rowf: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8 };
const faint: CSSProperties = { color: PE.faint, fontSize: 11 };
const today = () => new Date().toLocaleDateString("en-CA");

export function OliverPayEstimatePage({ home = "oliver" }: { home?: "oliver" | "stella" } = {}) {
  const { get, post, put, patch, del, download, ready } = useOliverApi();
  const location = useLocation();
  const [start, setStart] = useState<string | null>(() => new URLSearchParams(location.search).get("start") || businessDayIso());
  const [est, setEst] = useState<PayEstimate | null>(null);
  const [check, setCheck] = useState<BankCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adjusting, setAdjusting] = useState<PayPerson | null>(null);
  const [recording, setRecording] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [startingPayroll, setStartingPayroll] = useState(false);
  const [readOnlyView, setReadOnlyView] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const q = start ? `?start=${encodeURIComponent(start)}` : "";
      const data = await get<PayEstimate>(`/pay-estimate${q}`);
      setEst(data);
      if (data?.has_stella) {
        try { setCheck(await get<BankCheck>(`/pay-estimate/bank-check?start=${data.period.start}`)); } catch { setCheck(null); }
      } else setCheck(null);
    } catch (e) {
      // Someone who may read payroll but not the hours (an accountant, a consultant): the read-only view (Gate D).
      if (home === "stella" && !isTierGateError(e) && (e as { status?: number })?.status === 403) { setReadOnlyView(true); return; }
      setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e)));
    }
    finally { setLoading(false); }
  }, [get, start, home]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  /** Every change: run it, say what failed in words, reload. */
  const act = useCallback(async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true); setNotice(null);
    try { await fn(); if (done) setNotice(done); await load(); return true; }
    catch (e) { setNotice(apiErrorMessage(e)); return false; }
    finally { setBusy(false); }
  }, [load]);

  const people = est?.people || [];
  const canChange = !!est?.can_change;
  const p0 = est?.period.start || "";
  // Fix it from the Payroll Checker (?worker=, with ?start= the draft's period): that person's Adjust window opens once
  // (D-PAYROLL-FIXIT-WRONG-PERIOD, 8 Dec 2026: "Fix it → Start a payroll run > Luis Ortega" left Luis nowhere).
  const fixFor = useRef<string | null>(new URLSearchParams(location.search).get("worker"));
  useEffect(() => {
    const id = fixFor.current;
    if (!id || !est) return;
    fixFor.current = null;
    const person = est.people.find((x) => String(x.worker_id).toLowerCase() === id.toLowerCase());
    if (person && est.can_change) setAdjusting(person);
  }, [est]);

  const actions = useMemo(() => (canChange ? {
    onAdjust: (p: PayPerson) => setAdjusting(p),
    onUseScheduled: (p: PayPerson, l: PayLine) => act(() => post("/pay-estimate/use-scheduled", { start: p0, worker_id: p.worker_id, assignment_id: l.assignment_id }), `Used the scheduled ${Number(l.scheduled_hours).toFixed(1)} hr on ${jobLabel(l)}.`),
    onRemoveOvertime: (p: PayPerson, week: string, restore?: boolean) => act(() => post(`/pay-estimate/overtime/${restore ? "restore" : "remove"}`, { start: p0, worker_id: p.worker_id, week_start: week })),
    onEditExtra: (p: PayPerson) => setAdjusting(p),
  } : {}), [canChange, act, post, p0]);

  if (readOnlyView) return <StellaPayEstimatePage asStartRun />;
  const stella = home === "stella";
  const T = stella ? PAYROLL_WORDS.startRunTitle : PAY_WORDS.title;
  const ST = stella ? PAYROLL_WORDS.startRunSub : PAY_WORDS.subtitle;
  const Shell = stella ? StellaShell : OliverPageWrapper;
  return (
    <Shell title={T} subtitle={ST} error={error} loading={loading && !est}>
      {est && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13, color: PE.ink }} data-tour="pay-estimate-page" data-home={home}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
            <div>
              {!stella && <div style={{ fontSize: 20, fontWeight: 700 }}>{T}</div>}
              {!stella && <div style={{ fontSize: 13, color: PE.muted }}>{ST}</div>}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {!est.pay_hidden && <button type="button" style={btn({ big: true })} data-tour="pay-estimate-export"
                onClick={() => act(() => download(`/pay-estimate/export.csv?start=${p0}`, `Pay estimate ${est.period.start} to ${est.period.end} (estimate, not payroll).csv`))}>
                {PAY_WORDS.exportCsv}
              </button>}
              {canChange && (
                <button type="button" style={btn({ big: true, fill: true })} onClick={() => setRecording(true)} disabled={!people.length} data-tour="pay-estimate-record">
                  {PAY_WORDS.recordPaid}
                </button>
              )}
            </div>
          </div>

          {/* With STELLA Payroll on, its banner takes the estimate notice's place (the estimate becomes the draft);
              otherwise the page keeps today's two banners, or offers STELLA Payroll once it is on sale. */}
          {est.stella_payroll?.state !== "on" && <EstimateBanner />}
          {est.stella_payroll && est.stella_payroll.state !== "not_on_sale"
            ? <StellaPayrollBanner sp={est.stella_payroll} canChange={canChange && !est.pay_hidden} onStart={() => setStartingPayroll(true)} />
            : (
              <PayrollBanner interest={est.interest} busy={busy}
                onJoin={canChange ? () => act(() => post("/pay-estimate/payroll-interest", {})) : undefined}
                onLeave={canChange ? () => act(() => del("/pay-estimate/payroll-interest")) : undefined} />
            )}

          <PeriodBar est={est} onGo={(s) => setStart(s)}
            onCadence={canChange ? (c: Cadence) => act(() => put("/pay-estimate/settings", { cadence: c, anchor_date: est.settings.anchor_date, overtime_on: est.settings.overtime_on })) : undefined}
            onSettings={canChange ? () => setSettingsOpen(true) : undefined} />

          {notice && <Banner tone="plain">{notice}</Banner>}
          {est.pay_hidden && <Banner tone="plain">{PAY_WORDS.payHidden}</Banner>}

          <SummaryTiles est={est} />
          {/* Totals first; each long list folds (open by itself while a line needs a look) so the page ends near the bank check (Codex money-loop r2). */}
          {(["employee", "contractor"] as const).map((side) => (
            <details key={side} open={Number(est.totals?.needs_look || 0) > 0} data-tour={`pay-estimate-${side}-fold`}>
              <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 700 }}>{side === "employee" ? PAY_WORDS.employees : PAY_WORDS.contractors} ({people.filter((x) => x.type === side).length}): show the list</summary>
              <PeopleTable side={side} people={people} actions={actions} readOnly={!canChange} payHidden={est.pay_hidden} />
            </details>
          ))}

          {check && (
            <>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }} data-adds-up-heading>{addsUpHeading(check)}</div>
              <div style={faint}>Bank lines dated {check.bank_period.label} (the next pay period), from STELLA.</div>
              <BankCheckCards check={check}
                onExplain={canChange ? async (side, note) => { await act(() => post("/pay-estimate/bank-check/explain", { start: p0, side, note }), "The note is kept with this pay period."); } : undefined}
                onUnexplain={canChange ? (side) => act(() => del(`/pay-estimate/bank-check/explain?start=${p0}&side=${side}`)) : undefined}
                move={canChange ? {
                  onMoveOut: (side, tid) => act(() => post("/pay-estimate/bank-check/move", { start: p0, side, transaction_id: tid, action: "out" }), "That bank line is not counted in this pay period."),
                  onMoveIn: (side, tid) => act(() => post("/pay-estimate/bank-check/move", { start: p0, side, transaction_id: tid, action: "in" }), "That bank line is counted in this pay period."),
                  onUndoMove: (side, tid) => act(() => del(`/pay-estimate/bank-check/move?start=${p0}&side=${side}&transaction_id=${tid}`)),
                  loadCandidates: async (side) => {
                    try { return (await get<{ lines: Array<{ transaction_id: string; posted_date: string; description: string; amount: number }> }>(`/pay-estimate/bank-check/candidates?start=${p0}&side=${side}`)).lines || []; }
                    catch (e) { setNotice(apiErrorMessage(e)); return []; }
                  },
                } : undefined} />
            </>
          )}
        </div>
      )}

      {est && adjusting && !est.pay_hidden && (
        <AdjustDrawer est={est} person={people.find((x) => x.worker_id === adjusting.worker_id) || adjusting}
          onClose={() => setAdjusting(null)} busy={busy}
          api={{ get, post, put, patch, del }} act={act} />
      )}
      {est && recording && (
        <RecordPaidModal est={est} onClose={() => setRecording(false)} busy={busy}
          onSave={async (payments) => { if (await act(() => put("/pay-estimate/payments", { start: p0, payments }), "Saved who was paid. Their numbers for this pay period are locked.")) setRecording(false); }} />
      )}
      {est && startingPayroll && <StartPayrollModal start={p0} onClose={() => setStartingPayroll(false)} />}
      {est && settingsOpen && (
        <SettingsModal est={est} onClose={() => setSettingsOpen(false)} busy={busy}
          onSave={async (s) => { if (await act(() => put("/pay-estimate/settings", s), "Pay period settings saved.")) { setSettingsOpen(false); setStart(businessDayIso()); } }} />
      )}
    </Shell>
  );
}

// ── screen 2: Adjust ─────────────────────────────────────────────────────────────────────────
interface Api {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, b?: unknown) => Promise<T>;
  put: <T>(p: string, b: unknown) => Promise<T>;
  patch: <T>(p: string, b: unknown) => Promise<T>;
  del: <T>(p: string) => Promise<T>;
}
function AdjustDrawer({ est, person, onClose, busy, api, act }: {
  est: PayEstimate; person: PayPerson; onClose: () => void; busy: boolean; api: Api;
  act: (fn: () => Promise<unknown>, done?: string) => Promise<boolean>;
}) {
  const p0 = est.period.start;
  const editable = person.lines.filter((l) => l.check !== "taken_off");
  const [hours, setHours] = useState<Record<string, string>>(() =>
    Object.fromEntries(editable.map((l) => [l.assignment_id, l.counted || l.source !== "scheduled" && l.source !== "none" && l.source !== "check" ? String(l.hours) : ""])));
  const [why, setWhy] = useState("");
  // The amount the person's pay type uses (hourly rate, per job, percent or salary; Brandon 16 Nov 2026).
  const amountField = payAmountField(person as Parameters<typeof payAmountField>[0]);
  const [rate, setRate] = useState(amountField.value);
  const [scope, setScope] = useState<"period" | "from_now_on">("period");
  const [kind, setKind] = useState<"bonus" | "reimbursement" | "other">("bonus");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [salaried, setSalaried] = useState(person.salaried);
  const [history, setHistory] = useState<Array<{ change_id: string; at: string; text: string }>>([]);
  const locked = person.locked;

  useEffect(() => {
    let alive = true;
    api.get<{ history: Array<{ change_id: string; at: string; text: string }> }>(`/pay-estimate/history?start=${p0}&worker_id=${person.worker_id}`)
      .then((d) => { if (alive) setHistory(d?.history || []); }).catch(() => { if (alive) setHistory([]); });
    return () => { alive = false; };
  }, [api, p0, person.worker_id, person.status]);

  const original = (l: PayLine) => (l.counted || (l.source !== "scheduled" && l.source !== "none" && l.source !== "check") ? String(l.hours) : "");
  const save = async () => {
    const changes = editable.filter((l) => (hours[l.assignment_id] ?? "") !== original(l))
      .map((l) => ({ assignment_id: l.assignment_id, hours: hours[l.assignment_id] === "" ? null : hours[l.assignment_id] }));
    const ok = await act(async () => {
      if (changes.length) await api.patch("/pay-estimate/hours", { start: p0, worker_id: person.worker_id, changes, note: why || null });
      if (rate && (rate !== amountField.value || scope === "from_now_on")) {
        await api.put("/pay-estimate/rate", { start: p0, worker_id: person.worker_id, amount: rate, scope, note: why || null });
      }
      if (amount.trim()) await api.post("/pay-estimate/lines", { start: p0, worker_id: person.worker_id, kind, amount, note: note || null });
      if (person.type === "employee" && salaried !== person.salaried) await api.put("/pay-estimate/salaried", { start: p0, worker_id: person.worker_id, salaried });
    }, `Saved ${person.name}'s changes.`);
    if (ok) onClose();
  };

  return (
    <IadmModal open onClose={onClose} product="oliver" size="xl" eyebrow="PAY ESTIMATE"
      title={person.name}
      subtitle={`${person.type === "employee" ? "Employee" : "Contractor"} · ${est.period.label}`}
      footer={locked ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" style={btn({ big: true, fill: true })} disabled={busy} data-tour="pay-estimate-reopen"
            onClick={async () => { if (await act(() => api.post("/pay-estimate/reopen", { start: p0, worker_id: person.worker_id }), `Reopened ${person.name}'s pay for this period.`)) onClose(); }}>Reopen</button>
          <button type="button" style={btn({ big: true })} onClick={onClose}>Close</button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" style={btn({ big: true, fill: true })} disabled={busy} onClick={save} data-tour="pay-estimate-save">Save</button>
          <button type="button" style={btn({ big: true })} onClick={onClose} data-tour="pay-estimate-cancel">Cancel</button>
        </div>
      )}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,330px),1fr))", gap: 16, padding: MODAL_BODY_PAD }}>
        <div style={{ ...detailCard, display: "flex", flexDirection: "column", gap: 12 }} data-tour="pay-estimate-drawer">
          {locked && person.payment && (
            <Banner tone="plain">Paid {money(person.payment.amount)} on {person.payment.paid_on} by {person.payment.method_words.toLowerCase()}{person.payment.recorded_by_name ? `, recorded by ${person.payment.recorded_by_name}` : ""}. These numbers are locked.</Banner>
          )}
          <h5 style={h5}>Hours on each job</h5>
          <div style={rowf} data-tour="pay-estimate-hours">
            {editable.map((l) => (
              <label key={l.assignment_id} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={label}>{jobLabel(l)}</span>
                <input style={{ ...input, ...(l.source === "check" ? { borderColor: PE.bad } : {}) }} inputMode="decimal" disabled={locked}
                  value={hours[l.assignment_id] ?? ""} placeholder={l.source === "scheduled" ? `${Number(l.scheduled_hours).toFixed(1)} scheduled` : l.span_hours ? `${l.span_hours} from start and finish` : ""}
                  onChange={(e) => setHours((h) => ({ ...h, [l.assignment_id]: e.target.value }))} data-tour="pay-estimate-hours-input" />
              </label>
            ))}
          </div>
          {person.lines.some((l) => l.check === "taken_off") && (
            <div style={faint}>A job {person.first_name} was taken off is not counted. Put them back on it on the Job Board to enter hours there.</div>
          )}
          <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={label}>Why (optional, kept in the history)</span>
            <input style={input} value={why} disabled={locked} onChange={(e) => setWhy(e.target.value)} />
          </label>
          <h5 style={h5}>{person.pay_type && person.pay_type !== "hourly" ? `Pay: ${person.pay_type_words}` : "Rate"}</h5>
          <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={label}>{amountField.label}</span>
            <input style={input} inputMode="decimal" value={rate} disabled={locked} onChange={(e) => setRate(e.target.value)} data-tour="pay-estimate-rate" />
          </label>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12 }}>
            <label><input type="radio" name="pe-scope" checked={scope === "period"} disabled={locked} onChange={() => setScope("period")} /> This pay period only</label>
            <label><input type="radio" name="pe-scope" checked={scope === "from_now_on"} disabled={locked} onChange={() => setScope("from_now_on")} /> From now on (also changes {person.first_name}'s rate on Workers)</label>
          </div>
          <div style={faint}>Pay type: {person.pay_type_words || "Hourly"}. The pay type is set on Team &gt; Workers.</div>
          <h5 style={h5}>Add a line</h5>
          <div style={rowf}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={label}>Kind</span>
              <select style={input} value={kind} disabled={locked} onChange={(e) => setKind(e.target.value as typeof kind)}>
                {EXTRA_KIND_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={label}>Amount</span>
              <input style={input} inputMode="decimal" placeholder="$0.00" value={amount} disabled={locked} onChange={(e) => setAmount(e.target.value)} data-tour="pay-estimate-line-amount" />
            </label>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={label}>Note</span>
            <input style={input} value={note} disabled={locked} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div style={faint}>{PAY_WORDS.kindsFoot}</div>
          {person.extras.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {person.extras.map((e) => (
                <div key={e.line_id} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
                  <span style={{ flex: 1 }}>{e.label} {money(e.amount)}{e.note ? `: ${e.note}` : ""}</span>
                  {!locked && <button type="button" style={btn({ link: true })} onClick={() => act(() => api.del(`/pay-estimate/lines/${e.line_id}`), `Removed ${e.label} ${money(e.amount)}.`)}>Remove</button>}
                </div>
              ))}
            </div>
          )}
          {person.type === "employee" && (person.pay_type || "hourly") === "hourly" && (
            <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12 }}>
              <input type="checkbox" checked={salaried} disabled={locked} onChange={(e) => setSalaried(e.target.checked)} data-tour="pay-estimate-salaried" />
              <span>Salaried: no overtime for {person.first_name}</span>
            </label>
          )}
        </div>
        <div style={{ ...detailCard, display: "flex", flexDirection: "column", gap: 12 }} data-tour="pay-estimate-history">
          <h5 style={h5}>History for this pay period</h5>
          <div>
            {history.length === 0 && <div style={faint}>Nothing changed yet.</div>}
            {history.map((x) => (
              <div key={x.change_id} style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 8, padding: "7px 0", borderBottom: `1px dashed ${PE.line}`, fontSize: 12 }}>
                <span style={{ color: PE.muted, fontSize: 11 }}>{historyTime(x.at)}</span>
                <span>{x.text}</span>
              </div>
            ))}
          </div>
          <Banner tone="plain">{PAY_WORDS.lockNote}</Banner>
        </div>
      </div>
    </IadmModal>
  );
}
function historyTime(at: string) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${d.toLocaleString("en-US", { month: "short" })}, ${d.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

// ── screen 3: Record who was paid ────────────────────────────────────────────────────────────
type PaidRow = { worker_id: string; amount: string; paid_on: string; method: string };
function RecordPaidModal({ est, onClose, onSave, busy }: {
  est: PayEstimate; onClose: () => void; busy: boolean; onSave: (rows: PaidRow[]) => Promise<void>;
}) {
  const [rows, setRows] = useState<PaidRow[]>(() => est.people.map((p) => ({
    worker_id: p.worker_id, amount: defaultPaid(p), paid_on: p.payment?.paid_on || today(), method: p.payment?.method || "",
  })));
  const set = (i: number, k: keyof PaidRow, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  // D-PAY-ESTIMATE-RECORD-PHONE-SIDEWAYS (29 Nov 2026): the 760 px table of boxes scrolled sideways at 390. A phone gets one card per person.
  const { isPhone } = useBreakpoint();
  const estTotal = est.people.reduce((s, p) => s + Number(p.estimated || 0), 0);
  const paidTotal = rows.reduce((s, r) => s + (Number(String(r.amount).replace(/[$,]/g, "")) || 0), 0);
  const th: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 600, color: PE.muted, padding: "7px 8px", borderBottom: `1px solid ${PE.line}`, whiteSpace: "nowrap" };
  const td: CSSProperties = { padding: "9px 8px", borderBottom: `1px solid ${PE.row}`, fontSize: 12 };
  return (
    <IadmModal open onClose={onClose} product="oliver" size="xl" eyebrow="PAY ESTIMATE"
      title={`Who you paid for ${est.period.label}`}
      subtitle={est.business_name || undefined}
      footer={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" style={btn({ big: true, fill: true })} disabled={busy} data-tour="pay-estimate-save-paid"
            onClick={() => onSave(rows.filter((r) => r.amount.trim() !== ""))}>Save who was paid</button>
          <button type="button" style={btn({ big: true })} onClick={onClose}>Cancel</button>
        </div>
      )}>
      <div style={{ ...detailCard, margin: MODAL_BODY_PAD }} data-tour="pay-estimate-record-details">
      {isPhone ? (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10 }} data-tour="pay-estimate-record-table" data-record-cards>
          {est.people.map((p, i) => (
            <div key={p.worker_id} data-record-card={p.worker_id} style={{ minWidth: 0, border: `1px solid ${PE.line}`, borderRadius: 10, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div><TypePill type={p.type} small /></div>
                <div style={{ textAlign: "right", fontSize: 12 }}><div style={faint}>Estimate</div>{p.estimated == null ? "Add a rate" : money(p.estimated)}</div>
              </div>
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>You paid</span>
                <input aria-label={`What you paid ${p.name}`} style={{ ...input, width: "100%", boxSizing: "border-box", textAlign: "right" }} inputMode="decimal" value={rows[i].amount} onChange={(e) => set(i, "amount", e.target.value)} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Paid on</span>
                <input aria-label={`Day you paid ${p.name}`} type="date" style={{ ...input, width: "100%", boxSizing: "border-box" }} value={rows[i].paid_on} onChange={(e) => set(i, "paid_on", e.target.value)} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>How</span>
                <select aria-label={`How you paid ${p.name}`} style={{ ...input, width: "100%", boxSizing: "border-box" }} value={rows[i].method} onChange={(e) => set(i, "method", e.target.value)}>
                  <option value="">Pick one</option>
                  {METHOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}><b>Total</b><span><b>{money(paidTotal)}</b> paid of <b>{money(estTotal)}</b> estimated</span></div>
        </div>
      ) : (
      <div style={{ overflowX: "auto" }} data-tour="pay-estimate-record-table">
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
          <thead><tr><th style={th}>Person</th><th style={{ ...th, textAlign: "right" }}>Estimate</th><th style={{ ...th, textAlign: "right" }}>You paid</th><th style={th}>Paid on</th><th style={th}>How</th></tr></thead>
          <tbody>
            {est.people.map((p, i) => (
              <tr key={p.worker_id}>
                <td style={td}><div style={{ fontWeight: 600 }}>{p.name}</div><TypePill type={p.type} small /></td>
                <td style={{ ...td, textAlign: "right" }}>{p.estimated == null ? "Add a rate" : money(p.estimated)}</td>
                <td style={{ ...td, textAlign: "right" }}>
                  <input aria-label={`What you paid ${p.name}`} style={{ ...input, width: 110, textAlign: "right" }} inputMode="decimal" value={rows[i].amount} onChange={(e) => set(i, "amount", e.target.value)} />
                </td>
                <td style={td}><input aria-label={`Day you paid ${p.name}`} type="date" style={{ ...input, width: 150 }} value={rows[i].paid_on} onChange={(e) => set(i, "paid_on", e.target.value)} /></td>
                <td style={td}>
                  <select aria-label={`How you paid ${p.name}`} style={{ ...input, width: 160 }} value={rows[i].method} onChange={(e) => set(i, "method", e.target.value)}>
                    <option value="">Pick one</option>
                    {METHOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            <tr>
              <td style={td}><b>Total</b></td>
              <td style={{ ...td, textAlign: "right" }}><b>{money(estTotal)}</b></td>
              <td style={{ ...td, textAlign: "right" }}><b>{money(paidTotal)}</b></td><td style={td}></td><td style={td}></td>
            </tr>
          </tbody>
        </table>
      </div>
      )}
      <div style={{ ...faint, marginTop: 8 }}>{PAY_WORDS.recordFoot}</div>
      <div style={{ ...faint, marginTop: 4 }}>Saving this adds nothing to your books: the expense is the bank line that paid them.</div>
      </div>
    </IadmModal>
  );
}

// ── screen 6: Pay period settings ────────────────────────────────────────────────────────────
function SettingsModal({ est, onClose, onSave, busy }: {
  est: PayEstimate; onClose: () => void; busy: boolean;
  onSave: (s: { cadence: Cadence; anchor_date: string; overtime_on: boolean }) => Promise<void>;
}) {
  const [cadence, setCadence] = useState<Cadence>(est.settings.cadence);
  const [anchor, setAnchor] = useState(est.settings.anchor_date);
  const [ot, setOt] = useState(est.settings.overtime_on);
  const zone = zoneWords(est.time_zone);
  const kv: CSSProperties = { display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: `1px dashed ${PE.line}`, fontSize: 12 };
  return (
    <IadmModal open onClose={onClose} product="oliver" size="lg" eyebrow="PAY ESTIMATE" title={PAY_WORDS.periodSettings}
      footer={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" style={btn({ big: true, fill: true })} disabled={busy} onClick={() => onSave({ cadence, anchor_date: anchor, overtime_on: ot })} data-tour="pay-estimate-settings-save">Save</button>
          <button type="button" style={btn({ big: true })} onClick={onClose}>Cancel</button>
        </div>
      )}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,330px),1fr))", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="pay-estimate-settings-form">
          <h5 style={h5}>How often you pay</h5>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12 }}>
            {CADENCE_OPTIONS.map((o) => (
              <label key={o.value}><input type="radio" name="pe-cadence" checked={cadence === o.value} onChange={() => setCadence(o.value)} /> {o.label}</label>
            ))}
          </div>
          {(cadence === "weekly" || cadence === "biweekly") && (
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={label}>First day of a pay period</span>
              <input type="date" style={input} value={anchor} onChange={(e) => setAnchor(e.target.value)} />
            </label>
          )}
          <div style={faint}>Your weeks start on Sunday, on your business's clock ({zone}). The next period is {est.period.next_period.label}.</div>
          <h5 style={h5}>Overtime</h5>
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12 }}>
            <input type="checkbox" checked={ot} onChange={(e) => setOt(e.target.checked)} />
            <span>{PAY_WORDS.overtimeRule}</span>
          </label>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h5 style={h5}>Which hours count (fixed rules)</h5>
          <div>{HOURS_RULES.map(([k, v]) => <div key={k} style={kv}><span style={{ color: PE.muted }}>{k}</span><b style={{ fontWeight: 600, textAlign: "right" }}>{v}</b></div>)}</div>
          <p style={faint}>Same rules your crew sees on their own timesheet in the crew app, so you and they see the same hours.</p>
        </div>
      </div>
    </IadmModal>
  );
}
const ZONES: Record<string, string> = {
  "America/New_York": "Eastern time", "America/Chicago": "Central time", "America/Denver": "Mountain time",
  "America/Phoenix": "Arizona time", "America/Los_Angeles": "Pacific time", "America/Anchorage": "Alaska time", "Pacific/Honolulu": "Hawaii time",
};
export const zoneWords = (tz: string) => ZONES[tz] || tz;
// Re-exported for the tests.
export { hrs, dateWords };
