/**
 * GroupBillCard — "One bill for your group", at the top of Plan & Pricing for a business in a
 * business group (business groups, phase 1; mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html
 * APPROVED 11 Nov 2026, tab 4 "One bill, 50% off the lower plan"):
 *
 *   ACCOUNT > PLAN & PRICING
 *   One bill for your group
 *   Product | Business | Plan [select] | A month
 *   ARION   | Briarwood Sleep | Standard | ~~$49.99~~ $24.99 (50% off, lower plan)
 *   Total, one card                       $499.94
 *   [green] You save $50.00 a month. In each product the business on the lower plan pays half.
 *           Change a plan above: the discount follows the lower plan, whichever business it is.
 *   Three or more businesses: ...
 *
 * The math is oliver-api's (lib/groupBill.js computeGroupBill, GET /business-group/bill); a plan
 * picked in the table asks the same rule again (POST /business-group/bill/preview) and shows what
 * the bill WOULD be. The change itself is made in that business's own Plan & Pricing (its
 * checkout), so the preview says so and offers to open it. Shown only to someone who runs every
 * business in the group: the API refuses anyone else and this card then shows nothing.
 */
import { useEffect, useState } from 'react';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useAppState } from '../../app/AppState';
import { errorWords, money, switchToBusiness, type BillAnswer, type GroupProduct } from '../../lib/businessGroup';

type Override = { tenant_id: string; product: GroupProduct; tier: string };

export function GroupBillCard() {
  const oliver = useOliverApi();
  const { activeTenantId } = useAppState();
  const [bill, setBill] = useState<BillAnswer | null>(null);
  const [current, setCurrent] = useState<BillAnswer | null>(null);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const { get, post } = oliver;

  useEffect(() => {
    if (!activeTenantId) return;
    let live = true;
    get<BillAnswer>('/business-group/bill')
      .then((r) => { if (live) { setBill(r); setCurrent(r); } })
      .catch((e) => {
        if (!live) return;
        const status = (e as { status?: number })?.status;
        // Not in a group, or not someone who runs every business in it: nothing to show here.
        if (status === 404 || status === 403) setHidden(true);
        else setError(errorWords(e, "Your group's bill couldn't be loaded just now. Reload the page to try again."));
      });
    return () => { live = false; };
  }, [get, activeTenantId]);

  useEffect(() => {
    if (!current) return;
    if (!overrides.length) { setBill(current); return; }
    let live = true;
    post<BillAnswer>('/business-group/bill/preview', { overrides })
      .then((r) => { if (live) setBill(r); })
      .catch((e) => { if (live) setError(errorWords(e)); });
    return () => { live = false; };
  }, [post, overrides, current]);

  if (hidden) return null;
  if (error && !bill) return <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{error}</div>;
  if (!bill) return null;

  const currentTier = (tenantId: string, product: GroupProduct) =>
    current?.rows.find((r) => r.tenant_id === tenantId && r.product === product)?.tier || null;

  function pick(tenantId: string, product: GroupProduct, tier: string) {
    setOverrides((cur) => {
      const rest = cur.filter((o) => !(o.tenant_id === tenantId && o.product === product));
      return tier === currentTier(tenantId, product) ? rest : [...rest, { tenant_id: tenantId, product, tier }];
    });
  }
  const changedBusinesses = [...new Set(overrides.map((o) => o.tenant_id))]
    .map((id) => bill.businesses.find((b) => b.tenant_id === id))
    .filter(Boolean) as Array<{ tenant_id: string; name: string }>;

  return (
    <section className="mb-6 flex flex-col gap-3" data-tour="group-bill">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Account &gt; Plan &amp; Pricing</span>
        <h2 className="mt-0.5 text-xl font-bold text-slate-900">One bill for your group</h2>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-[0.93rem]">
          <thead>
            <tr className="text-left text-[0.82rem] font-bold text-slate-700">
              <th className="border-b border-slate-200 px-2 py-2">Product</th>
              <th className="border-b border-slate-200 px-2 py-2">Business</th>
              <th className="border-b border-slate-200 px-2 py-2">Plan</th>
              <th className="whitespace-nowrap border-b border-slate-200 px-2 py-2 text-right">A month</th>
            </tr>
          </thead>
          <tbody>
            {bill.rows.map((r) => (
              <tr key={`${r.product}|${r.tenant_id}`} data-bill-row={`${r.product}|${r.tenant_id}`}>
                <td className="border-b border-slate-200 px-2 py-2">{r.product_label}</td>
                <td className="border-b border-slate-200 px-2 py-2">{r.business_name}</td>
                <td className="border-b border-slate-200 px-2 py-2">
                  <select
                    aria-label={`${r.business_name} ${r.product_label} plan`}
                    data-tour="group-bill-plan"
                    value={r.tier || ''}
                    onChange={(e) => pick(r.tenant_id, r.product, e.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-sm"
                  >
                    {!r.tier && <option value="">Not set</option>}
                    {(bill.plan_choices[r.product] || []).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                </td>
                <td className="whitespace-nowrap border-b border-slate-200 px-2 py-2 text-right">
                  {r.list_cents === null ? (
                    <span className="text-slate-500">Price not set</span>
                  ) : r.discounted ? (
                    <>
                      <s className="text-slate-500">{money(r.list_cents)}</s>{' '}
                      <b>{money(r.pay_cents)}</b>{' '}
                      <span className="inline-block rounded-full border border-current px-2 py-px text-[11px] font-bold text-emerald-700">50% off, lower plan</span>
                    </>
                  ) : (
                    money(r.pay_cents)
                  )}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={3} className="px-2 py-2"><b>Total, one card</b></td>
              <td className="whitespace-nowrap px-2 py-2 text-right" data-tour="group-bill-total"><b>{money(bill.total_cents)}</b></td>
            </tr>
          </tbody>
        </table>
      </div>
      {!bill.complete && (
        <p className="text-sm text-slate-500">A plan without a price is left out of the total.</p>
      )}
      <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" data-tour="group-bill-savings">
        You save {money(bill.saved_cents)} a month. In each product the business on the lower plan pays half. Change a plan above: the discount follows the lower plan, whichever business it is.
      </div>
      {bill.preview && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900" data-tour="group-bill-preview">
          <span className="flex-1 min-w-[16rem]">
            This is what the bill would be with the plans you picked ({money(bill.total_cents)} instead of {money(bill.current_total_cents)}). Nothing has changed yet: a plan changes in that business's own Plan &amp; Pricing.
          </span>
          {changedBusinesses.map((b) => (
            <button key={b.tenant_id} type="button" onClick={() => switchToBusiness(b.tenant_id, '/app/settings/plan-pricing')} className="rounded-md border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100">
              Open {b.name}
            </button>
          ))}
          <button type="button" onClick={() => setOverrides([])} className="rounded-md px-2.5 py-1 font-semibold underline">Undo</button>
        </div>
      )}
      <p className="text-sm text-slate-500">Three or more businesses: the highest plan of each product is full price and every other business pays half. A product only one business uses is full price. AI usage is one pool for the group.</p>
    </section>
  );
}

export default GroupBillCard;
