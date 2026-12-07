// StellaPayEstimatePage - STELLA > Payroll > Pay estimate, READ ONLY.
//
// Approved by Brandon 16 Nov 2026 (walks/MOCKUP_PAY_ESTIMATE_2026-11-16.html screen 4; question 1,
// his answer: "Team is a shared infrastructure. It's technically OLIVER ... STELLA borrows it"). The
// same page as OLIVER > Team > Pay estimate, read only, with "Do they add up?" under it: what was
// recorded as paid next to the bank lines in Wages & Salaries and Subcontractor Labor dated in the
// next pay period. Hours, rates and who was paid change in OLIVER ("Open in OLIVER"). The one thing
// written from here is "Mark the difference explained" (a note kept with the period).
//
// Decision D6 (7 Dec 2026): STELLA > Payroll > Start a payroll run is the whole editable page
// (pages/oliver/OliverPayEstimatePage home="stella"); this read-only view is what it shows someone who may read
// payroll but not change hours (`asStartRun`), so nothing this page did is lost (test/pay-estimate-folded-parity).
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../hooks/useStellaApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { businessDayIso } from "../../lib/businessDates";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { StellaShell } from "./StellaShell";
import { PAY_WORDS, type PayEstimate, type BankCheck } from "../../lib/payEstimate";
import { PE, btn, Banner, EstimateBanner, PeriodBar, SummaryTiles, PeopleTable, BankCheckCards } from "../oliver/PayEstimateParts";

export function StellaPayEstimatePage({ asStartRun = false }: { asStartRun?: boolean } = {}) {
  const { get, post, del, ready } = useStellaApi();
  const { download } = useOliverApi();
  const [start, setStart] = useState<string | null>(() => businessDayIso());
  const [est, setEst] = useState<PayEstimate | null>(null);
  const [check, setCheck] = useState<BankCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const q = start ? `?start=${encodeURIComponent(start)}` : "";
      const e = await get<PayEstimate>(`/ledger/pay-estimate${q}`);
      setEst(e);
      setCheck(e?.pay_hidden ? null : await get<BankCheck>(`/ledger/pay-estimate/bank-check${q}`));
    } catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
    finally { setLoading(false); }
  }, [get, start]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  const p0 = est?.period.start || "";
  return (
    <StellaShell title={asStartRun ? "Start a payroll run" : PAY_WORDS.title} subtitle={asStartRun ? "Read only: the owner or an admin changes hours and starts payroll." : PAY_WORDS.stellaSub} error={error} loading={loading && !est}
      actions={asStartRun ? undefined : <Link to={`/app/services/oliver_pay_estimate${p0 ? `?start=${p0}` : ""}`} style={btn({ stella: true, big: true })} data-tour="stella-pay-estimate-open-oliver">{PAY_WORDS.openInOliver}</Link>}>
      {est && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13, color: PE.ink }} data-tour="stella-pay-estimate-page">
          <PeriodBar est={est} onGo={(s) => setStart(s)}
            right={check ? <span style={{ color: PE.faint, fontSize: 11 }}>Bank lines dated {check.bank_period.label} (the next pay period)</span> : <span />} />
          {notice && <Banner tone="plain">{notice}</Banner>}
          <EstimateBanner />
          <SummaryTiles est={est} />
          {est.pay_hidden && <Banner tone="plain">{PAY_WORDS.payHidden}</Banner>}
          <PeopleTable side="employee" people={est.people} actions={{}} readOnly payHidden={est.pay_hidden} />
          <PeopleTable side="contractor" people={est.people} actions={{}} readOnly payHidden={est.pay_hidden} />
          {check && <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>Do they add up? What you recorded next to what left the bank</div>}
          {check && <BankCheckCards check={check}
            onExplain={async (side, note) => {
              try { await post("/ledger/pay-estimate/bank-check/explain", { start: p0, side, note }); setNotice("The note is kept with this pay period."); await load(); }
              catch (e) { setNotice(apiErrorMessage(e)); }
            }}
            onUnexplain={async (side) => {
              try { await del(`/ledger/pay-estimate/bank-check/explain?start=${p0}&side=${side}`); await load(); }
              catch (e) { setNotice(apiErrorMessage(e)); }
            }} />}
          {!est.pay_hidden && <div>
            <button type="button" style={btn({ big: true })}
              onClick={() => download(`/ledger/pay-estimate/export.csv?start=${p0}`, `Pay estimate ${est.period.start} to ${est.period.end} (estimate, not payroll).csv`).catch((e) => setNotice(apiErrorMessage(e)))}>
              {PAY_WORDS.exportCsv}
            </button>
          </div>}
        </div>
      )}
    </StellaShell>
  );
}
