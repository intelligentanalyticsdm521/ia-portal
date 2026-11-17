// ProfitPlanLine - the ONE line question 7 adds to two existing profit screens (IDA Ultra's Profit Analyst,
// approved 17 Nov 2026, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17): what the screen counts, and, only for an
// Ultra business, "See the full picture in Profit plan". Nothing else on those screens changes (Gate D,
// test/profit-plan-gate-d.test.mjs).
//   Ledger & Reporting > Unit Economics > Margins   "Counts costs marked for a job and overhead. ..."
//   Operations > Insights > Service profitability   "Counts crew pay at the hourly rate only."
import { Link } from "react-router-dom";
import { useProfitPlanOpen } from "../../hooks/useProfitPlanOpen";
import { PP_WORDS, PROFIT_PLAN_ROUTE } from "../../lib/profitPlan";

export function ProfitPlanLine({ line, color, border, where }: { line: string; color: string; border: string; where: string }) {
  const ultra = useProfitPlanOpen();
  return (
    <div data-profit-plan-line={where} style={{ background: "#fff", border: `1px solid ${border}`, borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: "#0B1C24" }}>
      <b>{line}</b>
      {ultra && <> <Link to={PROFIT_PLAN_ROUTE} style={{ color, fontWeight: 600 }} data-profit-plan-link>{PP_WORDS.fullPicture}</Link></>}
    </div>
  );
}

export default ProfitPlanLine;
