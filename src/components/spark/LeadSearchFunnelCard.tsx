// LeadSearchFunnelCard — how one lead search spent its searches, engine by
// engine (21 Oct 2026, Brandon: the funnel per model, the pool's part and the
// cost). Shown on the run page to the founder only: LUMEN sends
// `search_funnel` only to the founder (routes/leadgenJobs.js); a customer's
// page never has it.
import { useState } from "react";
import { BarChart3, ChevronDown, ChevronRight } from "lucide-react";
import {
  type SearchFunnel, FUNNEL_ROWS, usd, funnelAddsUp, poolLines, coldShareLine, usesOsm, OSM_CREDIT,
} from "../../lib/leadgenFunnel";

export function LeadSearchFunnelCard({ funnel }: { funnel: SearchFunnel }) {
  const [open, setOpen] = useState(true);
  const models = funnel.models || [];
  const adds = funnelAddsUp(funnel);
  const cold = coldShareLine(funnel);
  const plan = funnel.plan;
  return (
    <div className="rounded-xl bg-white border border-slate-200" data-testid="lead-search-funnel">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <BarChart3 className="h-4 w-4 text-slate-500" /> How this search was run
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">Founder only</span>
        </span>
        {open ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          <div className="text-[12px] text-slate-700 flex flex-wrap gap-x-4 gap-y-1">
            <span>{funnel.delivered} of {funnel.target} delivered</span>
            {plan && <span>{plan.searches} searches of a budget of {plan.ceiling}{plan.stop === "search_budget" ? " (stopped at the budget)" : ""}</span>}
            {plan?.calibration && <span>{plan.calibration.searches} calibration searches{plan.calibration.still_calibrating ? " (still calibrating)" : ""}</span>}
            {cold && <span data-testid="funnel-cold-share">{cold}</span>}
            <span>Total cost {usd(funnel.cost?.total_usd)}</span>
            {!adds && <span className="text-rose-700 font-semibold" data-testid="funnel-not-adding-up">The numbers do not add up for this run</span>}
          </div>
          {models.length > 0 && (
            <div className="overflow-x-auto -mx-4 px-4">
              <table className="min-w-full text-[12px]" data-testid="funnel-table">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="py-1 pr-3 font-medium">Step</th>
                    {models.map((m) => <th key={m.key} className="py-1 pr-3 font-medium whitespace-nowrap">{m.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {FUNNEL_ROWS.map((row) => (
                    <tr key={row.key} className="border-t border-slate-100">
                      <td className="py-1 pr-3 text-slate-600 whitespace-nowrap">{row.label}</td>
                      {models.map((m) => <td key={m.key} className="py-1 pr-3 tabular-nums text-slate-900">{row.read(m)}</td>)}
                    </tr>
                  ))}
                  <tr className="border-t border-slate-100">
                    <td className="py-1 pr-3 text-slate-600 whitespace-nowrap">Price per 1,000 searches</td>
                    {models.map((m) => <td key={m.key} className="py-1 pr-3 tabular-nums text-slate-900">{usd(m.cost_per_1k ?? null)}</td>)}
                  </tr>
                  <tr className="border-t border-slate-100">
                    <td className="py-1 pr-3 text-slate-600 whitespace-nowrap">Stopped</td>
                    {models.map((m) => <td key={m.key} className="py-1 pr-3 text-slate-700">{m.stopped || "—"}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {poolLines(funnel.pool).length > 0 && (
            <ul className="text-[12px] text-slate-700 list-disc pl-5" data-testid="funnel-pool">
              {poolLines(funnel.pool).map((line) => <li key={line}>{line}</li>)}
            </ul>
          )}
          {funnel.cost?.per_lead && (
            <div className="text-[12px] text-slate-600">
              Cost per lead: new find {usd(funnel.cost.per_lead.new_find_usd)} · pool, re-verified {usd(funnel.cost.per_lead.pool_reverified_usd)} · pool, refreshed {usd(funnel.cost.per_lead.pool_refreshed_usd)} · pool, fresh {usd(funnel.cost.per_lead.pool_fresh_usd)}
              {funnel.cost.rates && <> · an email lookup {usd(funnel.cost.rates.hunter_domain_search_usd)}, an email check {usd(funnel.cost.rates.hunter_verifier_usd)}</>}
            </div>
          )}
          {funnel.prediction && funnel.prediction.scored > 0 && (
            <div className="text-[12px] text-slate-600">
              Likely-cold held back before paying: {funnel.prediction.held_predicted_cold} · the prediction was right {Math.round((funnel.prediction.accuracy || 0) * 100)}% of {funnel.prediction.scored}
            </div>
          )}
          {usesOsm(funnel) && <div className="text-[11px] text-slate-500">{OSM_CREDIT}</div>}
        </div>
      )}
    </div>
  );
}
