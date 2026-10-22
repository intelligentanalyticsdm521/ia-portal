// Founder-only ARGUS margin page, under the real-cost peg (22 Oct 2026,
// SCOPE_ARION_REDESIGN step 1 defect: the page still priced every credit at a
// fixed dime and carried a per-call credit editor that nothing reads any more).
//
// Every call's credits are its real model cost / $0.004, rounded up (the usage
// model, Brandon 21 Oct 2026). So the margin belongs to the PLAN a credit was
// sold in, not to an action. Two tables, both from arion-api GET /argus/margin
// (lib/argus/marginModel.js):
//   - real cost per call type: calls, credits charged, real cost, average cost
//     per call, real cost per credit, and the cost we paid for and charged
//     nothing for (a failed answer, free work, a refunded outlier);
//   - margin by plan if the month is used in full: at this window's real cost
//     per credit and at the peg (the worst case). Floor 50%, aim 60-70%.
// Nothing here edits a price. Routes to /app/admin/argus-margin (founder only;
// the API enforces it).

import { useEffect, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { getArgusMargin, type ArgusMargin } from '../../lib/arionApi';
import { money, pct, marginTone } from '../../lib/argusMargin';

const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string)
  || 'https://app-arion-api-prod-e6fuc9gzd8f3hqfe.centralus-01.azurewebsites.net';

type Report = ArgusMargin['data'];

export function ArgusMarginPage() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeTenantId) return;
    let alive = true;
    (async () => {
      try {
        setError(null);
        const token = await getToken();
        const m = await getArgusMargin({ baseUrl: ARION_API_BASE, bearerToken: token.accessToken, tenantId: activeTenantId, days });
        if (alive) setReport(m.data);
      } catch (e) {
        const msg = (e as Error).message || '';
        if (alive) setError(/forbidden|403/i.test(msg) ? 'This page is for the platform owner only.' : 'Could not load the margin report just now.');
      }
    })();
    return () => { alive = false; };
  }, [activeTenantId, days, getToken]);

  const floor = report?.margin_floor ?? 0.5;
  const aim = report?.margin_aim ?? 0.6;
  const under = report?.by_plan?.filter((p) => p.margin_at_real_cost != null && p.margin_at_real_cost < floor) || [];

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6" data-argus-margin>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ARGUS AI — Margin</h1>
        <p className="text-sm text-slate-600 mt-1">
          Credits follow real cost: 1 credit = {money(report?.peg_usd_per_credit ?? 0.004, 3)} of model cost, rounded up.
          The margin is set by the plan a credit is sold in. Floor {pct(floor)}, aim {pct(aim)} or more.
        </p>
      </div>

      {under.length > 0 && (
        <div className="rounded-lg border-2 border-red-300 bg-red-50 p-4" data-margin-alert>
          <div className="text-sm font-semibold text-red-900">Margin under the floor</div>
          <div className="text-xs text-red-800 mt-1">
            At this window&apos;s real cost per credit ({money(report?.real_cost_per_credit)}), {under.map((p) => `${p.name} (${pct(p.margin_at_real_cost)})`).join(', ')}
            {' '}would earn under {pct(floor)} if the month is used in full.
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <label className="text-sm font-semibold text-slate-700">Window:</label>
        <div className="inline-flex rounded-md border border-slate-300 overflow-hidden text-xs font-semibold">
          {[30, 60, 90].map((d) => (
            <button key={d} type="button" onClick={() => setDays(d)}
              className={`px-3 py-1.5 ${days === d ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}>
              {d} days
            </button>
          ))}
        </div>
      </div>

      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}

      <div className="rounded-lg border border-slate-200 bg-white p-6 overflow-x-auto" data-margin-by-plan>
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Margin by plan (month used in full)</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 border-b border-slate-200">
              <th className="text-left pb-2">Plan</th>
              <th className="text-right pb-2">Price</th>
              <th className="text-right pb-2">Credits / month</th>
              <th className="text-right pb-2">Revenue per credit</th>
              <th className="text-right pb-2">Cost if fully used</th>
              <th className="text-right pb-2">Margin at real cost</th>
              <th className="text-right pb-2">Margin at the peg</th>
            </tr>
          </thead>
          <tbody>
            {(report?.by_plan || []).map((p) => (
              <tr key={p.plan} className="border-b border-slate-100" data-plan-row={p.plan}>
                <td className="py-2.5 font-semibold text-slate-800">{p.name}</td>
                <td className="py-2.5 text-right">{p.price_usd == null ? 'In the product price' : money(p.price_usd, 2)}</td>
                <td className="py-2.5 text-right">{p.credits_month.toLocaleString()}</td>
                <td className="py-2.5 text-right">{money(p.revenue_per_credit)}</td>
                <td className="py-2.5 text-right">{money(p.cost_if_fully_used, 2)}</td>
                <td className={`py-2.5 text-right font-semibold ${marginTone(p.margin_at_real_cost, floor, aim)}`}>{pct(p.margin_at_real_cost)}</td>
                <td className={`py-2.5 text-right ${marginTone(p.margin_at_peg, floor, aim)}`}>{pct(p.margin_at_peg)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6 overflow-x-auto" data-margin-by-call-type>
        <h2 className="text-sm font-semibold text-slate-900 mb-1">Real cost per call type ({days} days)</h2>
        <p className="text-xs text-slate-500 mb-3">
          {error && !report ? '—' : report ? `${report.totals.call_count.toLocaleString()} calls · ${report.totals.credits_charged.toLocaleString()} credits charged · ${money(report.totals.cost_basis_total, 2)} real cost · ${money(report.totals.unbilled_cost, 2)} paid for and not charged` : 'Loading…'}
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 border-b border-slate-200">
              <th className="text-left pb-2">Call type</th>
              <th className="text-right pb-2">Calls</th>
              <th className="text-right pb-2">Credits charged</th>
              <th className="text-right pb-2">Real cost</th>
              <th className="text-right pb-2">Average per call</th>
              <th className="text-right pb-2">Real cost per credit</th>
              <th className="text-right pb-2">Not charged</th>
              <th className="text-right pb-2">Outliers</th>
            </tr>
          </thead>
          <tbody>
            {(report?.by_action || []).map((a) => (
              <tr key={a.action_type} className="border-b border-slate-100" data-call-type={a.action_type}>
                <td className="py-2.5 font-mono text-xs">{a.action_type}</td>
                <td className="py-2.5 text-right">{a.call_count.toLocaleString()}</td>
                <td className="py-2.5 text-right">{a.credits_charged.toLocaleString()}</td>
                <td className="py-2.5 text-right">{money(a.cost_basis_total)}</td>
                <td className="py-2.5 text-right">{money(a.avg_cost_per_call)}</td>
                <td className="py-2.5 text-right">{money(a.cost_per_credit)}</td>
                <td className={`py-2.5 text-right ${a.unbilled_cost ? 'text-amber-700' : 'text-slate-400'}`}>{money(a.unbilled_cost)}</td>
                <td className="py-2.5 text-right">{a.outlier_count || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {report && report.by_action.length === 0 && (
          <div className="text-center text-sm text-slate-500 py-6">No AI calls in this window.</div>
        )}
      </div>
    </div>
  );
}
