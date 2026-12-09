// ManagerMorningLines - Home > "IDA, this morning": one line per manager (IDA as your manager, approved by
// Brandon 16 Nov 2026, question 13; mockup section 4): "Digital presence: 6 things wait for you this week".
// Each line opens the same Needs you list (the Needs you tab of that product's plan page in Insights, also
// Ask IDA > Needs you), with Approve the week when lines wait. Drawn only when VITE_IDA_MANAGERS is on and
// LUMEN answers; a business with no manager in its plan (Pro) gets no line. A failed read draws nothing.
// The Strategic Business Plan (approved 17 Nov 2026, scope row 15): one more line, the IDA Business Manager's, from the
// plan page's own data (GET /il/business-plan): "Strategic Business Plan: 2 updates wait for your yes", opening Ask IDA >
// Strategic Business Plan. No IDA Ultra or no plan: no line.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSparkApi } from "../../../hooks/useSparkApi";
import { IDA_MANAGERS_ENABLED } from "../../../config/featureFlags";
import { MANAGER_WORDS } from "../../../lib/managers";
import { BUSINESS_PLAN_ROUTE, getBusinessPlan, homeLine, type BusinessPlanPage } from "../../../lib/businessPlan";

interface ManagerLine { kind: string; name: string; page: string; words: string; waiting: number; weekId: string | null; approveWeek: boolean }

export function ManagerMorningLines() {
  const { get, post, ready } = useSparkApi() as unknown as {
    get: <T>(p: string) => Promise<T>; post: <T>(p: string, b?: unknown) => Promise<T>; ready: boolean;
  };
  const [lines, setLines] = useState<ManagerLine[]>([]);
  const [plan, setPlan] = useState<BusinessPlanPage | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(() => {
    if (!IDA_MANAGERS_ENABLED || !ready) return;
    get<{ enabled: boolean; lines?: ManagerLine[] }>("/api/v1/il/managers")
      .then((r) => setLines(r?.enabled && Array.isArray(r.lines) ? r.lines : []))
      .catch(() => setLines([]));
    getBusinessPlan({ get }).then(setPlan).catch(() => setPlan(null));
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);
  const planLine = homeLine(plan);
  if (!lines.length && !planLine) return null;
  return (
    <div data-summary-managers data-tour="argus-summary-managers">
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Your managers this week</h3>
      <ul className="mt-1 space-y-1">
        {planLine && (
          <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-800" data-manager-line="ida">
            <span>{planLine}</span>
            <Link to={BUSINESS_PLAN_ROUTE} className="text-xs font-semibold text-slate-700 underline" data-business-plan-open>Open the business plan</Link>
          </li>
        )}
        {lines.map((l) => (
          <li key={l.kind} className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-800" data-manager-line={l.kind}>
            <span>{l.words}</span>
            <span className="flex gap-1.5">
              {l.approveWeek && l.weekId && (
                <button type="button" disabled={busy === l.kind} data-manager-approve-week
                  onClick={() => { setBusy(l.kind); post(`/api/v1/il/managers/${l.kind}/weeks/${l.weekId}/answer`, { answer: "approve_week" }).catch(() => undefined).finally(() => { setBusy(null); load(); }); }}
                  className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50">{MANAGER_WORDS.approveWeek}</button>
              )}
              <Link to={`/app/services/${l.page}?tab=needs-you`} className="text-xs font-semibold text-slate-700 underline" data-manager-see>See them</Link>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ManagerMorningLines;
