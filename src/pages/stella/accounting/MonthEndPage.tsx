// MonthEndPage — STELLA > Month end (RR-s2.1 to s2.3; 28 Nov 2026).
//
// The two jobs every month ends with were in two different places (Ledger > Accounting, tab 4 of 7, and
// Settings > STELLA > Period Close) and neither said what comes first. They are one page now, in a menu
// group of their own, as three tabs that switch the pane: 1 Review, 2 Reconcile, 3 Close.
//
// Nothing was rewritten: pane 2 is the Bank Reconciliation screen that was the Accounting tab
// (ReconcileTab, every control kept) under a list of your bank and card accounts; pane 3 is the Period
// Close screen that was under Settings (PeriodCloseBody, every control kept). Both old doors open here.
//
// GET /ledger/month-end (oliver-api lib/stellaMonthEnd.js) says what is left for the period. It reports;
// it never stops a close: warning or refusing on open items is Brandon's call (s4.1) and is not built.
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { StellaShell, StellaTabs, STELLA_RASPBERRY, STELLA_PETAL } from "../StellaShell";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { PlanWall } from "../../../components/PlanWall";
import { ReconcileTab } from "./AccountingPage";
import { PeriodCloseBody } from "./PeriodClosePage";
import { accountLineFor, closedMonthNote } from "./monthEndClosedNote";
import {
  MONTH_END_WORDS as W, CLOSE_PURPOSE, monthEndTabs, monthEndStartStep, reviewWords, periodName, closeReadiness, periodIsClosed,
  type MonthEndData,
} from "./monthEndWords";

const card: React.CSSProperties = { background: "#fff", border: `1px solid ${STELLA_PETAL}`, borderRadius: 12, padding: "16px 18px", marginBottom: 16 };
const accent: React.CSSProperties = { display: "inline-flex", alignItems: "center", minHeight: 36, padding: "7px 13px", fontSize: 12, fontWeight: 600, borderRadius: 6, border: `1px solid ${STELLA_RASPBERRY}`, background: STELLA_RASPBERRY, color: "#fff", cursor: "pointer", textDecoration: "none" };

/** "Safe to close" only when nothing is left; else what is left, one button each. */
export function CloseLeft({ ready }: { ready: ReturnType<typeof closeReadiness> }) {
  if (ready.closed) {
    return <div data-close-status="closed" style={{ fontSize: 13, fontWeight: 700, color: "#0B1C24" }}>{ready.month} is already closed and locked. To change it, reopen it under Periods you closed (step 3); that is recorded.</div>;
  }
  if (ready.safe === null) return <div style={{ fontSize: 12, color: "#5A7A8A" }}>Checking what is left{"…"}</div>;
  if (ready.safe) {
    return (
      <div data-close-status="safe" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: "#047857" }}>
        <CheckCircle2 size={16} /> Safe to close {ready.month}: nothing is left.
      </div>
    );
  }
  return (
    <div data-close-status="left">
      <div style={{ fontSize: 13, fontWeight: 700, color: "#92400E", marginBottom: 6 }}>Not ready to close {ready.month}. Still to do:</div>
      {ready.items.map((it) => (
        <div key={it.key} data-close-left={it.key}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: "7px 0", borderTop: `1px solid ${STELLA_PETAL}` }}>
          <span style={{ fontSize: 12, color: "#0B1C24" }}>{it.text}</span>
          <Link to={it.route} style={accent}>{it.button}</Link>
        </div>
      ))}
    </div>
  );
}

export function StellaMonthEndPage() {
  const api = useStellaApi();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<MonthEndData | null>(null);
  const step = monthEndStartStep(params.get("step"), data);
  const [startFor, setStartFor] = useState<string | null>(null);
  const [periods, setPeriods] = useState<Array<{ period_start: string; period_end: string; status: string }> | null>(null);
  const [tb, setTb] = useState<{ balanced: boolean; difference: number; debit: number; credit: number } | null>(null);

  const load = useCallback(() => {
    if (!api.ready) return;
    api.get<MonthEndData>("/ledger/month-end").then(setData).catch(() => setData(null));
    api.get<Array<{ period_start: string; period_end: string; status: string }>>("/ledger/periods").then(setPeriods).catch(() => setPeriods(null));
    api.get<{ totals: { balanced: boolean; difference: number; debit: number; credit: number } }>("/ledger/trial-balance?basis=cash").then((r) => setTb(r.totals)).catch(() => setTb(null));
  }, [api]);
  useEffect(() => { load(); }, [load]);

  const setStep = (key: string) => { const next = new URLSearchParams(params); next.set("step", key); setParams(next, { replace: true }); };
  const bank = (data?.accounts || []).filter((a) => a.is_bank_or_card);
  const review = data ? reviewWords(data) : null;
  const ready = closeReadiness(data, tb, periodIsClosed(data?.period, periods));

  return (
    <StellaShell title={W.title} subtitle={W.subtitle(data)}>
      {/* 7 Dec 2026: what closing is for, and what is left, before the three steps (Brandon: "what are we
          trying to accomplish here"). "Safe to close" shows ONLY when nothing is left. */}
      <div data-tour="stella-month-end-purpose" style={{ ...card, marginBottom: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#0B1C24" }}>{CLOSE_PURPOSE.lead}</div>
        <div style={{ fontSize: 12, color: "#5A7A8A", margin: "4px 0 10px", lineHeight: 1.55 }}>{CLOSE_PURPOSE.how}</div>
        <CloseLeft ready={ready} />
      </div>
      <StellaTabs tabs={monthEndTabs(data)} active={step} onChange={setStep} dataTour="stella-month-end-steps" />

      {step === "review" && (
        <div data-tour="stella-month-end-review" style={card}>
          {!review ? <div style={{ fontSize: 12, color: "#5A7A8A" }}>Loading{"…"}</div> : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>
                {review.clear && <CheckCircle2 size={16} color="#047857" />} {review.lead}
              </div>
              <div style={{ fontSize: 12, color: "#5A7A8A", margin: "6px 0 12px", lineHeight: 1.5 }}>{review.detail}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {!review.clear && <Link to="/app/services/stella_ledger_inbox" data-tour="stella-month-end-open-inbox" style={accent}>Open the Inbox</Link>}
                <button type="button" onClick={() => setStep("reconcile")} style={{ ...accent, background: "#fff", color: STELLA_RASPBERRY }}>Next: Reconcile</button>
              </div>
            </>
          )}
        </div>
      )}

      {step === "reconcile" && (
        <>
          {data && bank.length > 0 && (
            <div data-tour="stella-month-end-accounts" style={card}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#0B1C24", marginBottom: 8 }}>Your bank and card accounts, for {periodName(data.period)}</div>
              {closedMonthNote(ready.closed, ready.month, data.to_reconcile) && (
                <div data-month-end-closed-note style={{ fontSize: 12, color: "#5A7A8A", margin: "0 0 8px", lineHeight: 1.5 }}>{closedMonthNote(ready.closed, ready.month, data.to_reconcile)}</div>
              )}
              {bank.map((a) => {
                const line = accountLineFor(a, data.period);
                return (
                  <div key={a.coa_account_id} data-account={a.code || a.name}
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "9px 0", borderTop: `1px solid ${STELLA_PETAL}` }}>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#0B1C24" }}>{a.code ? `${a.code} · ` : ""}{a.name}</span>
                      <span style={{ display: "block", fontSize: 11, color: "#5A7A8A" }}>{line.detail}</span>
                    </span>
                    {line.button
                      ? <button type="button" data-tour="stella-month-end-reconcile-go" onClick={() => setStartFor(a.coa_account_id)} style={accent}>{line.button}</button>
                      : <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, color: "#047857" }}><CheckCircle2 size={13} /> Done</span>}
                  </div>
                );
              })}
            </div>
          )}
          <ReconcileTab monthEnd={data} startFor={startFor} onStartHandled={() => setStartFor(null)} onChanged={load} />
        </>
      )}

      {step === "close" && (
        <PlanWall serviceKey="stella_settings_period_close">
          <PeriodCloseBody onChanged={load} ready={ready} />
        </PlanWall>
      )}
    </StellaShell>
  );
}

export default StellaMonthEndPage;
