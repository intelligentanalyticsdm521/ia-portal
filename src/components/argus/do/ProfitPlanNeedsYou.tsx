// ProfitPlanNeedsYou - Home > "IDA, this morning" > Needs you: the Strategic Business Plan's steps the owner approved
// and that are not done yet, one line each, "<who>: <title>" with a Needs you pill (Profit Analyst question 6, carried
// into the Strategic Business Plan, scope question 5 A). Walk 18 Nov 2026: it read oliver-api's old Profit plan list
// (GET /profit-plan/needs-you), so with a plan step approved Home said "Nothing approved yet". It now reads the plan
// itself (LUMEN GET /il/business-plan). Drawn only when VITE_IDA_MANAGERS is on and the business has IDA Ultra;
// off, locked or a failed read draws nothing.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSparkApi } from "../../../hooks/useSparkApi";
import { IDA_MANAGERS_ENABLED } from "../../../config/featureFlags";
import { PP_WORDS } from "../../../lib/profitPlan";
import { AGENT_QUEUE_LABEL, AGENT_QUEUE_ROUTE } from "../../../lib/idaNeedsYou";
import { BUSINESS_PLAN_ROUTE, getBusinessPlan, whoName, type BusinessPlanPage, type PlanStep } from "../../../lib/businessPlan";

/** The approved, not-done steps of the plan, in rank order. PURE. */
export function approvedOpenSteps(page: BusinessPlanPage | null): PlanStep[] {
  if (!page || !page.gate?.ultra) return [];
  return (page.steps || []).filter((s) => s.status === "approved").sort((a, b) => a.rank - b.rank);
}

export function ProfitPlanNeedsYou() {
  const { get, ready } = useSparkApi() as unknown as { get: <T>(p: string) => Promise<T>; ready: boolean };
  const [page, setPage] = useState<BusinessPlanPage | null>(null);
  const [read, setRead] = useState(false);
  useEffect(() => {
    if (!IDA_MANAGERS_ENABLED || !ready) return;
    let gone = false;
    getBusinessPlan({ get })
      .then((r) => { if (!gone) { setPage(r); setRead(true); } })
      .catch(() => { if (!gone) { setPage(null); setRead(false); } });
    return () => { gone = true; };
  }, [get, ready]);
  if (!read || !page || !page.gate?.ultra) return null;
  const items = approvedOpenSteps(page);
  return (
    <div data-summary-profit-needs data-tour="argus-summary-profit-needs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{PP_WORDS.needsYouTitle}</h3>
        <span className="text-xs text-slate-500">{PP_WORDS.needsYouSub}</span>
      </div>
      <p className="mt-1 text-sm text-slate-800" data-summary-agent-queue>
        Drafts your agents wrote wait in <Link to={AGENT_QUEUE_ROUTE} className="font-semibold underline" data-summary-agent-queue-link>{AGENT_QUEUE_LABEL}</Link>.
      </p>
      {items.length === 0
        ? <p className="mt-1 text-sm text-slate-600" data-profit-needs-empty>{PP_WORDS.needsYouEmpty}</p>
        : (
          <ul className="mt-1 space-y-1">
            {items.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-slate-200 py-1 text-sm text-slate-800" data-profit-needs-line={s.id}>
                <Link to={BUSINESS_PLAN_ROUTE} className="min-w-0 text-slate-800 no-underline"><b>{whoName(s.who)}:</b> {s.title}</Link>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{PP_WORDS.needsYouTitle}</span>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

export default ProfitPlanNeedsYou;
