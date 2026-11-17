// ProfitPlanNeedsYou - Home > "IDA, this morning" > Needs you: the Profit plan steps the owner approved (IDA Ultra's
// Profit Analyst, approved 17 Nov 2026, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, question 6), beside the managers'
// lines (ManagerMorningLines). One line per approved step that is not done and went to a manager that is on:
// "<who>: <title>" with a Needs you pill. Drawn only when VITE_IDA_MANAGERS is on and oliver-api answers for an Ultra
// business (GET /profit-plan/needs-you); off, locked or a failed read draws nothing.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { IDA_MANAGERS_ENABLED } from "../../../config/featureFlags";
import { PP_WORDS, type NeedsYouPayload } from "../../../lib/profitPlan";
// The plan's steps moved to Ask IDA > Strategic Business Plan (approved 17 Nov 2026, question 5 A): each line opens there.
import { BUSINESS_PLAN_ROUTE } from "../../../lib/businessPlan";

export function ProfitPlanNeedsYou() {
  const { get, ready } = useStellaApi();
  const [data, setData] = useState<NeedsYouPayload | null>(null);
  useEffect(() => {
    if (!IDA_MANAGERS_ENABLED || !ready) return;
    let gone = false;
    get<NeedsYouPayload>("/profit-plan/needs-you")
      .then((r) => { if (!gone) setData(r); })
      .catch(() => { if (!gone) setData(null); });
    return () => { gone = true; };
  }, [get, ready]);
  if (!data || !data.enabled || data.locked) return null;
  const items = data.items || [];
  return (
    <div data-summary-profit-needs data-tour="argus-summary-profit-needs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{PP_WORDS.needsYouTitle}</h3>
        <span className="text-xs text-slate-500">{PP_WORDS.needsYouSub}</span>
      </div>
      {items.length === 0
        ? <p className="mt-1 text-sm text-slate-600" data-profit-needs-empty>{PP_WORDS.needsYouEmpty}</p>
        : (
          <ul className="mt-1 space-y-1">
            {items.map((i) => (
              <li key={i.stepId} className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-slate-200 py-1 text-sm text-slate-800" data-profit-needs-line={i.stepId}>
                <Link to={BUSINESS_PLAN_ROUTE} className="min-w-0 text-slate-800 no-underline"><b>{i.who}:</b> {i.title}</Link>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{PP_WORDS.needsYouTitle}</span>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

export default ProfitPlanNeedsYou;
