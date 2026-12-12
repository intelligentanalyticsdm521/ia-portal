// StellaPayrollTaxesPage - Ledger & Reporting > Payroll > Taxes & forms (/app/services/stella_payroll_runs?view=taxes).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html screen 17 (approved 7 Dec 2026): what IDA paid for the
// last payday, what it files next and when, W-2s and 1099-NECs, the filed forms (Check is dropped, decision D7), and
// the IRS line the scope asked for (the employer stays responsible; EFTPS shows each federal deposit).
// STELLA Payroll plans (approved 7 Dec 2026): IDA makes the federal deposits, so "Open EFTPS" is the server's
// "Enroll at EFTPS to view" with its line; a tax letter goes to Get payroll help (Ask IDA first, then IDA support).
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { StellaShell } from "../StellaShell";
import { PAYROLL_WORDS as W, dayMonth, money, type TaxesData } from "../../../lib/stellaPayroll";
import { P, card, h3, faint, btn, pill, Row, PayrollFooter, GetPayrollHelp, PayrollFrame } from "./PayrollParts";

export function StellaPayrollTaxesPage() {
  const { get, ready } = useStellaApi();
  const [data, setData] = useState<TaxesData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [help, setHelp] = useState(false);
  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<TaxesData>("/ledger/payroll/stella/taxes")); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  return (
    <StellaShell title={W.taxesTitle} subtitle={W.taxesSub} error={error} loading={!data && !error}
      actions={<button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>}>
      {data && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-taxes">
          <div style={card} data-tour="payroll-taxes-paid">
            <div style={h3}>{data.last_payday ? `Paid for the ${dayMonth(data.last_payday.pay_date)} payday` : "Paid for your last payday"}</div>
            {data.last_payday ? (
              <>
                <Row k="Taxes held back from employees" v={<>{money(data.last_payday.employee_taxes)} <span style={pill("ok")}>Paid</span></>} />
                <Row k="Your employer taxes" v={<>{money(data.last_payday.employer_taxes)} <span style={pill("ok")}>Paid</span></>} />
              </>
            ) : <div style={faint}>Nothing yet. After your first payday, what IDA paid to the IRS and Iowa shows here, with what is set aside for the quarter.</div>}
          </div>
          <div style={card} data-tour="payroll-taxes-coming">
            <div style={h3}>Coming up</div>
            {data.coming_up.map((c) => (
              <div key={c.key} style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "8px 0", borderTop: `1px solid ${P.line}` }} data-coming={c.key}>
                <div style={{ minWidth: 0, flex: "1 1 240px" }}><div style={{ fontSize: 13, fontWeight: 600 }}>{c.title}</div><div style={faint}>{c.words}</div></div>
                <span style={pill("plain")}>{c.due_words}</span>
              </div>
            ))}
          </div>
          <div style={{ ...card, background: P.tint }} data-tour="payroll-taxes-irs">
            <div style={{ fontSize: 12, color: P.stellaInk, marginBottom: 8 }}>{data.irs_words}</div>
            {data.eftps_words && <div style={{ fontSize: 12, color: P.stellaInk, marginBottom: 8 }} data-eftps-words>{data.eftps_words}</div>}
            <a href={data.eftps_url} target="_blank" rel="noreferrer noopener" style={{ ...btn(), textDecoration: "none" }} data-tour="payroll-open-eftps">{data.eftps_label || W.openEftps}</a>
          </div>
          <PayrollFrame name="Company Tax Documents" note={data.filed_note || undefined} />
          <div style={faint}>{data.outside_words} <Link to="/app/services/stella_ledger_reports" style={{ color: P.stella }}>Open Reports</Link></div>
          <div style={faint}>{data.letter_words || W.letter}</div>
          <PayrollFooter />
        </div>
      )}
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

export default StellaPayrollTaxesPage;
