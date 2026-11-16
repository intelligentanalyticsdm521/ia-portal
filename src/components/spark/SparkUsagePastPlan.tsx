// SparkUsagePastPlan - "Past your plan in November" on Plan & Pricing > SPARK, under this month's usage
// bars (walks/MOCKUP_ADDON_PURCHASE_2026-11-10.html, section 5; item 3.8).
//
// The numbers are the month's bill's own lines (oliver-api GET /addons/usage?product=spark, read only:
// lib/usageBilling.js usageLinesFor), so the screen and the bill can never say two different numbers.
// A line is "Added to your next bill" only when its catalog row is live AND usage billing is switched on
// (oliver-api USAGE_BILLING_MODE=apply). The approved pricing (SCOPE_GETIDA_PRICING_v5_2026-11-15) says
// going past the amount is coming soon, so until then the total reads "Not billed yet" and says why.
import { useEffect, useState } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { monthName, usageRows, usageTotal, USAGE_FOOTNOTE, type UsageSoFar } from "../../lib/addonOffers";
import type { AddonsApi } from "../billing/AddonsSection";

export function SparkUsagePastPlan() {
  const api = useOliverApi();
  return <SparkUsagePastPlanView api={api} ready={api.ready} />;
}

/** The table itself (the API handed in, so a test can render it). */
export function SparkUsagePastPlanView({ api, ready = true }: { api: Pick<AddonsApi, "get">; ready?: boolean }) {
  const [u, setU] = useState<UsageSoFar | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    api.get<UsageSoFar>("/addons/usage?product=spark")
      .then((r) => { if (!cancelled) { setU(r || null); setFailed(false); } })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [api, ready]);

  if (!u && !failed) return null;
  const month = u ? monthName(u.period) : "this month";
  const unread = failed || u?.read?.spark === "unread";
  const rows = u ? usageRows(u) : [];
  const total = u ? usageTotal(u) : null;
  // Some lines on the bill and some not: the ones not billed say so.
  const mixed = rows.some((r) => r.billedNow);

  return (
    <div className="spark-mini-card mb-4" data-spark-past-plan data-tour="spark-past-plan">
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">Past your plan in {month}</span>
      </div>
      {unread ? (
        <p className="text-sm text-slate-600">Your usage past the plan could not be read just now. Reload the page to try again.</p>
      ) : !rows.length ? (
        <p className="text-sm text-slate-600" data-spark-past-plan-none>Nothing past your plan so far in {month}.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-1.5 pr-2 font-semibold">What</th>
                  <th className="py-1.5 pr-2 text-right font-semibold">Used</th>
                  <th className="py-1.5 pr-2 text-right font-semibold">Included</th>
                  <th className="py-1.5 text-right font-semibold">Billed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.what} className="border-t" data-spark-past-plan-row={r.what}>
                    <td className="py-1.5 pr-2">{r.what}{mixed && !r.billedNow && <span className="ml-1 text-xs text-slate-500">(not billed yet)</span>}</td>
                    <td className="whitespace-nowrap py-1.5 pr-2 text-right tabular-nums">{r.used}</td>
                    <td className="whitespace-nowrap py-1.5 pr-2 text-right tabular-nums">{r.included}</td>
                    <td className="whitespace-nowrap py-1.5 text-right tabular-nums">{r.billed}</td>
                  </tr>
                ))}
                {total && (
                  <tr className="border-t" data-spark-past-plan-total>
                    <td className="py-1.5 pr-2"><b>{total.label}</b></td><td /><td />
                    <td className="whitespace-nowrap py-1.5 text-right tabular-nums"><b>{total.amount}</b></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {total?.note && <p className="mt-2 text-xs text-slate-600" data-spark-past-plan-note>{total.note}</p>}
          <p className="mt-1 text-xs text-slate-500">{USAGE_FOOTNOTE}</p>
        </>
      )}
    </div>
  );
}

export default SparkUsagePastPlan;
