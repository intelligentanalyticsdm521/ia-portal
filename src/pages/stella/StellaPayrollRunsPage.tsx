// StellaPayrollRunsPage - STELLA > Payroll > Payroll runs (/app/services/stella_payroll_runs).
//
// ARGUS payroll connections, approved by Brandon 16 Nov 2026 (all 14 Recommended answers;
// walks/MOCKUP_ARGUS_PAYROLL_CONNECTIONS_2026-11-16.html screens 4, 5, 6 and 8). Brandon's later
// change: the runs live in STELLA's own Payroll section beside Pay estimate, not in Ledger.
//
//   the list (screen 4)       totals, the blue "ready to post" note with Review, All / Posted /
//                             Ready to post / Bank not matched, one row per run (Books, Bank)
//   one run (screen 5)        ?run=<id>: In your books (the balanced entry), Paid from the bank
//                             (matched lines, still owed, Record the payment), People on this run
//   a waiting run (screen 6)  the bank lines already booked by hand; Post and match / Post without
//                             matching / Leave it out of my books
//   phone (screen 8)          one card per run
//
// The words are lib/payrollRuns.ts; the data is oliver-api routes/stellaPayroll.js. Every amount is
// what the payroll service said; IDA never pays anyone. The Pay estimate columns stay hidden until
// that page ships (question 12: the API answers pay_estimate_ready false).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../hooks/useStellaApi";
import { useStellaPayroll, payrollRowsShown } from "../../hooks/useStellaPayroll";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { StellaShell, STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { STELLA_WASH } from "./stellaTheme";
import { PayrollImportModal } from "./PayrollImportModal";
// STELLA Payroll (approved 7 Dec 2026, mockup decision 3): Run payroll, People and Taxes & forms are views of this
// address (?view=run|people|taxes), so they share Payroll runs' plan answer with no new catalog page.
import { StellaRunPayrollPage } from "./payroll/StellaRunPayrollPage";
import { StellaPayrollPeoplePage } from "./payroll/StellaPayrollPeoplePage";
import { StellaPayrollTaxesPage } from "./payroll/StellaPayrollTaxesPage";
// STELLA Payroll plans (approved 7 Dec 2026): Payroll review (Authority) is a view of this address too, and the list
// shows extra checks and final pay under the runs.
import { StellaPayrollReviewPage } from "./payroll/StellaPayrollReviewPage";
import { ExtraChecksList } from "./payroll/PayrollExtraCheck";
// Paid time off (approved 7 Dec 2026, D17 decision 1): Ledger & Reporting > Payroll > Time off is a view of this address.
import { StellaPayrollTimeOffPage } from "./payroll/StellaPayrollTimeOffPage";
import { payrollViewFrom, nextRunRow } from "../../lib/stellaPayroll";
import {
  RUNS_PAGE, RUN_PAGE, PAYROLL_CONNECTION_ROUTE, money, signedMoney, dayMonthYear, periodWords,
  runsSubtitle, runsWords, waitingNote, booksWords, bankWords, phoneLine, runSubtitle, readySubtitle, formulaWords,
  bankRows, bankLineLabel, deductionLabel, afterPostWords, estimateDifference,
  OWNER_VIEWER, PAY_HIDDEN_NOTE, CONSULTANT_READ_ONLY_NOTE, HIDDEN,
  isExtraCheckRun, type PayrollOverview, type PayrollRun, type RunDetail,
} from "../../lib/payrollRuns";

type Filter = (typeof RUNS_PAGE.filters)[number]["key"];

const INK = "#0B1C24", MUTED = "#5A7A8A", OK = "#047857", WAIT = "#B45309";
const th: React.CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 600, color: MUTED, padding: "8px 10px", borderBottom: `1px solid ${STELLA_PETAL}`, whiteSpace: "nowrap" };
const td: React.CSSProperties = { fontSize: 12, color: INK, padding: "8px 10px", borderBottom: `1px solid ${STELLA_PETAL}`, whiteSpace: "nowrap" };
const r: React.CSSProperties = { textAlign: "right", fontVariantNumeric: "tabular-nums" };
const card: React.CSSProperties = { border: `1px solid ${STELLA_PETAL}`, borderRadius: 10, background: "#fff", padding: "12px 14px" };
const pill = (tone: "ok" | "warn" | "plain"): React.CSSProperties => ({
  display: "inline-block", fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999,
  background: tone === "ok" ? "#ECFDF5" : tone === "warn" ? "#FFFBEB" : "#F1F5F9", color: tone === "ok" ? OK : tone === "warn" ? WAIT : MUTED,
});
const btn = (kind: "primary" | "plain" | "ghost" = "plain"): React.CSSProperties => ({
  fontSize: 12, fontWeight: 600, padding: "8px 14px", borderRadius: 6, cursor: "pointer",
  border: kind === "ghost" ? "1px solid transparent" : `1px solid ${kind === "primary" ? STELLA_RASPBERRY : "#D7E3E8"}`,
  background: kind === "primary" ? STELLA_RASPBERRY : "#fff", color: kind === "primary" ? "#fff" : kind === "ghost" ? MUTED : INK,
});
const toneColor = (t: "ok" | "wait" | "faint") => (t === "ok" ? OK : t === "wait" ? WAIT : MUTED);

export function StellaPayrollRunsPage() {
  const [params] = useSearchParams();
  const view = payrollViewFrom(params.get("view"));
  if (view === "run" || view === "setup") return <StellaRunPayrollPage />;
  if (view === "people") return <StellaPayrollPeoplePage />;
  if (view === "taxes") return <StellaPayrollTaxesPage />;
  if (view === "review") return <StellaPayrollReviewPage />;
  if (view === "time_off") return <StellaPayrollTimeOffPage />;
  return <PayrollRunsList />;
}

/** The Payroll runs list and one run (the page as it was before STELLA Payroll). */
function PayrollRunsList() {
  const { get, ready } = useStellaApi();
  const { isPhone } = useBreakpoint();
  const [params, setParams] = useSearchParams();
  const runId = params.get("run");
  const [overview, setOverview] = useState<PayrollOverview | null>(null);
  const [runs, setRuns] = useState<PayrollRun[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [o, list] = await Promise.all([
        get<PayrollOverview>("/ledger/payroll/overview"),
        get<PayrollRun[]>(`/ledger/payroll/runs?filter=${filter}`),
      ]);
      setOverview(o); setRuns(list || []);
    } catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get, filter]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const stellaPayroll = useStellaPayroll(useEffectiveTenantId());
  const viewer = overview?.viewer || OWNER_VIEWER;
  const connected = (overview?.connections || []).some((c) => c.state === "connected" || c.state === "needs_reconnect");
  const note = overview ? waitingNote(overview.waiting, connected) : null;
  const firstWaiting = overview?.waiting[0]?.payroll_run_id || null;
  const year = overview?.year || new Date().getFullYear();

  if (runId) {
    return <RunView runId={runId} onBack={() => { setParams({}); void load(); }} onChanged={(m) => { setNotice(m); void load(); }} notice={notice} />;
  }

  return (
    <StellaShell
      title={RUNS_PAGE.title}
      subtitle={overview ? runsSubtitle(overview.connections, overview.last_source) : undefined}
      error={error}
      loading={!overview && !error}
      actions={viewer.can_write ? <button type="button" style={btn("primary")} onClick={() => setImporting(true)} data-tour="stella-payroll-import">{RUNS_PAGE.importButton}</button> : undefined}
    >
      {overview && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="stella-payroll-runs-page">
          <div style={{ fontSize: 12, display: "flex", flexWrap: "wrap", gap: "4px 14px" }}>
            {/* With STELLA Payroll the setup checklist and this period's payroll are on Run payroll (Codex set-up-payroll, 8 Dec 2026: it looked here first). */}
            {payrollRowsShown(stellaPayroll) && <Link to="/app/services/stella_payroll_runs?view=run" style={{ color: STELLA_RASPBERRY, textDecoration: "underline", fontWeight: 600 }} data-tour="stella-payroll-setup-link">IDA payroll setup and this period's payroll: Run payroll</Link>}
            <Link to={PAYROLL_CONNECTION_ROUTE} style={{ color: STELLA_RASPBERRY, textDecoration: "underline" }} data-tour="stella-payroll-connection-link">{RUNS_PAGE.connectionLink}</Link>
          </div>
          {notice && <div style={{ fontSize: 12, color: OK }}>{"✓"} {notice}</div>}
          {(() => {
            const nr = nextRunRow(stellaPayroll);
            return nr ? (
              <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }} data-tour="stella-payroll-next-run" data-next-run={nr.open ? "open" : "next"}>
                <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: INK }}>{nr.title}</div>
                  {nr.sub && <div style={{ fontSize: 12, marginTop: 2 }}>{nr.sub}</div>}
                </div>
                <Link to={nr.to} style={{ ...btn("primary"), textDecoration: "none" }}>{nr.label}</Link>
              </div>
            ) : null;
          })()}
          {viewer.consultant && <ConsultantNote payHidden={viewer.pay_hidden} />}
          <div style={{ display: "grid", gridTemplateColumns: isPhone ? "1fr 1fr" : "repeat(4, 1fr)", gap: 10 }} data-tour="stella-payroll-totals">
            {[
              [RUNS_PAGE.grossTile(year), money(overview.totals.gross_pay)],
              [RUNS_PAGE.taxesTile(year), money(overview.totals.employer_taxes)],
              [RUNS_PAGE.owedTile, money(overview.totals.still_owed)],
              [RUNS_PAGE.waitingTile, runsWords(overview.totals.waiting)],
            ].map(([k, v]) => (
              <div key={k} style={card}><small style={{ display: "block", fontSize: 11, color: MUTED }}>{k}</small><b style={{ fontSize: 16, color: INK }}>{v}</b></div>
            ))}
          </div>
          {note && (
            <div style={{ fontSize: 12, color: "#1E3A8A", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "10px 12px" }} data-tour="stella-payroll-waiting">
              <b>{isPhone ? waitingNote(overview.waiting, false)?.lead : note.lead}</b>{note.rest && !isPhone ? ` ${note.rest}` : ""}{" "}
              {firstWaiting && <button type="button" onClick={() => setParams({ run: firstWaiting })} style={{ background: "none", border: 0, padding: 0, color: "#1E3A8A", fontWeight: 600, textDecoration: "underline", cursor: "pointer" }}>{RUNS_PAGE.review}</button>}
            </div>
          )}
          {!isPhone && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} data-tour="stella-payroll-filters">
              {RUNS_PAGE.filters.map((f) => (
                <button key={f.key} type="button" onClick={() => setFilter(f.key)}
                  style={{ fontSize: 12, padding: "5px 12px", borderRadius: 999, cursor: "pointer", border: `1px solid ${filter === f.key ? STELLA_RASPBERRY : STELLA_PETAL}`, background: filter === f.key ? STELLA_RASPBERRY : "#fff", color: filter === f.key ? "#fff" : INK }}>
                  {f.label}
                </button>
              ))}
            </div>
          )}
          {runs && runs.length === 0 && <div style={{ ...card, fontSize: 12, color: MUTED }}>{RUNS_PAGE.empty}</div>}
          {runs && runs.length > 0 && isPhone && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }} data-tour="stella-payroll-cards">
              {runs.map((run) => {
                const books = booksWords(run);
                const bank = bankWords(run, new Date(), true);
                return (
                  <button key={run.payroll_run_id} type="button" onClick={() => setParams({ run: run.payroll_run_id })} style={{ ...card, textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ display: "flex", justifyContent: "space-between" }}><b>{dayMonthYear(run.pay_date)}</b><span style={pill(books.tone)}>{books.tone === "ok" ? "Posted" : books.text}</span></span>
                    <span style={{ fontSize: 11, color: MUTED }}>{phoneLine(run)}</span>
                    <span style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontWeight: 700 }}>{money(run.totals.total_cost)}</span><span style={{ fontSize: 12, color: toneColor(bank.tone) }}>{bank.text}</span></span>
                  </button>
                );
              })}
            </div>
          )}
          <ExtraChecksList onOpenRun={(id) => setParams({ run: id })} />
          {runs && runs.length > 0 && !isPhone && (
            <div style={{ ...card, padding: "6px 8px", overflowX: "auto" }} data-tour="stella-payroll-table">
              <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 760 }}>
                <thead><tr>{RUNS_PAGE.columns.map((c, i) => <th key={c} style={{ ...th, ...(i >= 2 && i <= 5 ? r : {}) }}>{c}</th>)}</tr></thead>
                <tbody>
                  {runs.map((run) => {
                    const books = booksWords(run);
                    const bank = bankWords(run);
                    return (
                      <tr key={run.payroll_run_id} onClick={() => setParams({ run: run.payroll_run_id })} style={{ cursor: "pointer" }}>
                        <td style={{ ...td, fontWeight: 600 }}>{dayMonthYear(run.pay_date)}</td>
                        <td style={td}>{isExtraCheckRun(run) ? run.source_label : periodWords(run.period_start, run.period_end)}</td>
                        <td style={{ ...td, ...r }}>{run.people ?? ""}</td>
                        <td style={{ ...td, ...r }}>{money(run.totals.gross)}</td>
                        <td style={{ ...td, ...r }}>{money(run.totals.employer_taxes)}</td>
                        <td style={{ ...td, ...r }}>{money(run.totals.total_cost)}</td>
                        <td style={td}><span style={pill(books.tone)}>{books.text}</span></td>
                        <td style={{ ...td, color: toneColor(bank.tone) }}>{bank.text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {importing && <PayrollImportModal onClose={() => setImporting(false)} onImported={(m) => { setNotice(m); void load(); }} />}
    </StellaShell>
  );
}

/** One run: the entry, the bank, the people (screen 5), or the waiting run's choices (screen 6). */
function RunView({ runId, onBack, onChanged, notice }: { runId: string; onBack: () => void; onChanged: (m: string) => void; notice: string | null }) {
  const { get, post, ready } = useStellaApi();
  const [d, setD] = useState<RunDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(notice);
  const [recording, setRecording] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try { setD(await get<RunDetail>(`/ledger/payroll/runs/${encodeURIComponent(runId)}`)); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get, runId]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  async function act(path: string, body: unknown) {
    setBusy(true); setMsg(null);
    try {
      const out = await post<{ message?: string }>(path, body);
      setMsg(out?.message || "Done.");
      onChanged(out?.message || "Done.");
      await load();
    } catch (e) { setMsg(apiErrorMessage(e)); }
    finally { setBusy(false); }
  }

  const run = d?.run;
  const viewer = d?.viewer || OWNER_VIEWER;
  const hidden = viewer.pay_hidden;
  const books = run ? booksWords(run) : null;
  // Hidden pay: the matched lines are listed by date and name only; nothing is worked out from amounts.
  const rows = useMemo(() => (run && d ? (hidden ? d.bank_lines.map((l) => ({ label: bankLineLabel(l), amount: null as unknown as number, state: "matched" as const })) : bankRows(run, d.bank_lines)) : []), [run, d, hidden]);
  const owedDeductions = rows.find((x) => x.state === "owed")?.amount || 0;
  const showEstimate = !!d?.pay_estimate_ready;
  const debits = (d?.entry || []).reduce((s, l) => s + l.debit, 0);
  const credits = (d?.entry || []).reduce((s, l) => s + l.credit, 0);

  return (
    <StellaShell
      title={run ? RUN_PAGE.title(run.pay_date) : RUNS_PAGE.title}
      subtitle={run ? (run.status === "ready" ? (hidden ? RUN_PAGE.notInBooks : readySubtitle(run.totals)) : runSubtitle(run)) : undefined}
      error={error}
      loading={!d && !error}
      actions={<button type="button" style={btn()} onClick={onBack}>{"‹"} {RUN_PAGE.back}</button>}
    >
      {run && d && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="stella-payroll-run">
          <div><span style={pill(books!.tone)}>{books!.text}</span></div>
          {viewer.consultant && <ConsultantNote payHidden={hidden} />}
          {msg && <div style={{ fontSize: 12, color: INK, background: "#F1F5F9", borderRadius: 6, padding: "8px 10px" }}>{msg}</div>}

          {run.status === "ready" && (
            <>
              {d.hand_booked.length > 0 && (
                <>
                  {!hidden && <div style={{ fontSize: 12, color: "#92400E", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px" }}>{RUN_PAGE.handBookedWarn(run.totals.gross)}</div>}
                  <div style={{ ...card, overflowX: "auto" }} data-tour="stella-payroll-hand-booked">
                    <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 560 }}>
                      <thead><tr>{RUN_PAGE.handColumns.map((c, i) => <th key={c} style={{ ...th, ...(i === 2 ? r : {}) }}>{c}</th>)}</tr></thead>
                      <tbody>
                        {d.hand_booked.map((l) => (
                          <tr key={l.transaction_id}>
                            <td style={td}>{bankLineLabel(l)}</td>
                            <td style={td}>{[l.account_code, l.account_name].filter(Boolean).join(" ")}</td>
                            <td style={{ ...td, ...r }}>{money(l.amount)}</td>
                            <td style={{ ...td, color: OK }}>{RUN_PAGE.afterMatch}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {viewer.can_write && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} data-tour="stella-payroll-post">
                {d.hand_booked.length > 0
                  ? <button type="button" style={btn("primary")} disabled={busy} onClick={() => act(`/ledger/payroll/runs/${run.payroll_run_id}/post`, { match: true })}>{RUN_PAGE.postAndMatch}</button>
                  : <button type="button" style={btn("primary")} disabled={busy} onClick={() => act(`/ledger/payroll/runs/${run.payroll_run_id}/post`, { match: false })}>{RUN_PAGE.post}</button>}
                {d.hand_booked.length > 0 && <button type="button" style={btn()} disabled={busy} onClick={() => act(`/ledger/payroll/runs/${run.payroll_run_id}/post`, { match: false })}>{RUN_PAGE.postWithout}</button>}
                <button type="button" style={btn("ghost")} disabled={busy} onClick={() => act(`/ledger/payroll/runs/${run.payroll_run_id}/skip`, {})}>{RUN_PAGE.leaveOut}</button>
              </div>}
              {viewer.can_write && !hidden && d.hand_booked.length > 0 && <div style={{ fontSize: 12, color: MUTED }}>{afterPostWords(run.totals, d.hand_booked)}</div>}
            </>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
            <div style={card} data-tour="stella-payroll-entry">
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>{RUN_PAGE.inBooks}</div>
              <table style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead><tr><th style={th}>{RUN_PAGE.account}</th><th style={{ ...th, ...r }}>{RUN_PAGE.debit}</th><th style={{ ...th, ...r }}>{RUN_PAGE.credit}</th></tr></thead>
                <tbody>
                  {d.entry.map((l, i) => (
                    <tr key={i} style={l.void ? { textDecoration: "line-through", color: MUTED } : undefined}>
                      <td style={td}>{[l.code, l.name].filter(Boolean).join(" ")}</td>
                      <td style={{ ...td, ...r }}>{hidden ? HIDDEN : l.debit ? money(l.debit) : ""}</td>
                      <td style={{ ...td, ...r }}>{hidden ? HIDDEN : l.credit ? money(l.credit) : ""}</td>
                    </tr>
                  ))}
                  {d.entry.length > 0 && (
                    <tr><td style={{ ...td, fontWeight: 700 }}>{RUN_PAGE.balanced}</td><td style={{ ...td, ...r, fontWeight: 700 }}>{hidden ? HIDDEN : money(debits)}</td><td style={{ ...td, ...r, fontWeight: 700 }}>{hidden ? HIDDEN : money(credits)}</td></tr>
                  )}
                </tbody>
              </table>
              {!hidden && <div style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{formulaWords(run.totals)}</div>}
            </div>

            {run.status === "posted" && (
              <div style={card} data-tour="stella-payroll-bank">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>{RUN_PAGE.paidFromBank}</div>
                {rows.map((x) => (
                  <div key={`${x.label}${x.amount}`} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12, padding: "4px 0" }}>
                    <span>{x.label}</span>
                    <b style={{ color: x.state === "matched" ? OK : WAIT }}>{money(x.amount)} {x.state === "matched" ? RUN_PAGE.matched : x.state === "owed" ? RUN_PAGE.stillOwed : RUN_PAGE.notMatchedYet}</b>
                  </div>
                ))}
                {!hidden && <div style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{RUN_PAGE.matchedNote(owedDeductions)}</div>}
                {viewer.can_write && owedDeductions > 0 && (
                  <div style={{ marginTop: 8 }}>
                    {!recording
                      ? <button type="button" style={btn()} onClick={() => setRecording(true)} data-tour="stella-payroll-record">{RUN_PAGE.recordPayment(deductionLabel(run.deduction_label))}</button>
                      : <RecordPayment amount={owedDeductions} busy={busy} onCancel={() => setRecording(false)}
                          onSave={(paidOn, amount) => { setRecording(false); void act(`/ledger/payroll/runs/${run.payroll_run_id}/record-payment`, { paid_on: paidOn, amount }); }} />}
                  </div>
                )}
              </div>
            )}
          </div>

          {d.people.length > 0 && (
            <div style={{ ...card, overflowX: "auto" }} data-tour="stella-payroll-people">
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>{RUN_PAGE.peopleTitle}</div>
              <table style={{ borderCollapse: "collapse", width: "100%", minWidth: showEstimate ? 720 : 560 }}>
                <thead><tr>
                  {RUN_PAGE.peopleColumns.map((c, i) => <th key={c} style={{ ...th, ...(i > 0 ? r : {}) }}>{c}</th>)}
                  {showEstimate && RUN_PAGE.estimateColumns.map((c) => <th key={c} style={{ ...th, ...r }}>{c}</th>)}
                </tr></thead>
                <tbody>
                  {d.people.map((p) => {
                    const est = (p as { pay_estimate?: number | null }).pay_estimate ?? null;
                    const diff = estimateDifference(p.gross_pay, est);
                    return (
                      <tr key={p.payroll_run_line_id}>
                        <td style={td}>
                          <div style={{ fontWeight: 600 }}>{p.display_name}</div>
                          <div style={{ fontSize: 10.5, color: p.oliver_worker_id ? MUTED : WAIT }}>{p.oliver_worker_id ? RUN_PAGE.linkedTo(p.display_name, p.worker_name) : RUN_PAGE.notLinked}</div>
                        </td>
                        <td style={{ ...td, ...r }}>{p.hours === null ? "" : p.hours.toFixed(1)}</td>
                        <td style={{ ...td, ...r }}>{money(p.gross_pay)}</td>
                        <td style={{ ...td, ...r }}>{money(p.employee_taxes)}</td>
                        <td style={{ ...td, ...r }}>{money(p.employee_deductions)}</td>
                        <td style={{ ...td, ...r }}>{money(p.net_pay)}</td>
                        {showEstimate && <td style={{ ...td, ...r, color: est === null ? MUTED : INK }}>{est === null ? RUN_PAGE.noEstimate : money(est)}</td>}
                        {showEstimate && <td style={{ ...td, ...r }}>{diff === null ? "" : signedMoney(diff)}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </StellaShell>
  );
}

/** A consultant working in the business: read only, and the switch's words when pay is hidden. */
function ConsultantNote({ payHidden }: { payHidden: boolean }) {
  return (
    <div data-testid="payroll-consultant-note" style={{ fontSize: 12, color: INK, background: "#F1F5F9", borderRadius: 8, padding: "10px 12px" }}>
      {payHidden ? PAY_HIDDEN_NOTE : CONSULTANT_READ_ONLY_NOTE}
    </div>
  );
}

function RecordPayment({ amount, busy, onSave, onCancel }: { amount: number; busy: boolean; onSave: (paidOn: string, amount: number) => void; onCancel: () => void }) {
  const today = new Date();
  const [paidOn, setPaidOn] = useState(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`);
  const [value, setValue] = useState(amount.toFixed(2));
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap", background: STELLA_WASH, borderRadius: 8, padding: 10 }}>
      <label style={{ display: "flex", flexDirection: "column", fontSize: 11, color: MUTED, gap: 2 }}>Paid on
        <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} style={{ padding: "6px 8px", fontSize: 12, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6 }} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", fontSize: 11, color: MUTED, gap: 2 }}>Amount
        <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} style={{ padding: "6px 8px", fontSize: 12, width: 110, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6 }} />
      </label>
      <button type="button" style={btn("primary")} disabled={busy || !paidOn || !(Number(value) > 0)} onClick={() => onSave(paidOn, Number(value))}>Save</button>
      <button type="button" style={btn()} onClick={onCancel}>Cancel</button>
    </div>
  );
}

export default StellaPayrollRunsPage;
