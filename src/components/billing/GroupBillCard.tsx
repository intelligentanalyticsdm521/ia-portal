/**
 * GroupBillCard — "One bill for your group", at the top of Plan & Pricing for a business in a
 * business group (business groups, phase 1; mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html
 * APPROVED 11 Nov 2026, tab 4 "One bill, 50% off the lower plan"):
 *
 *   Changed 12 Nov 2026 (Brandon, walk 2.7): read like the invoice, one block per business:
 *   Maple Ridge Dental
 *     ARION Pro                $99.99      (each line: its plan as on the invoice, Change picker)
 *     SPARK 50k Standard       $89.99
 *     Subtotal / Group discount (-) / Maple Ridge Dental total
 *   then Subtotal, all businesses / Group discounts (-) / Total a month, one card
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

  // Brandon, walk 2.7 (12 Nov 2026): read it like the invoice. One block per business with its
  // lines ("ARION Pro", "SPARK 50k Standard", "OLIVER Standard"), the business's subtotal, its
  // discounts and its total; then the group's discounts and the total for the one card.
  const byBusiness = bill.businesses
    .map((b) => ({ ...b, rows: bill.rows.filter((r) => r.tenant_id === b.tenant_id) }))
    .filter((b) => b.rows.length);
  const sum = (xs: Array<number | null>) => xs.reduce<number>((t, x) => t + (x ?? 0), 0);

  return (
    <section className="mb-6 flex flex-col gap-3" data-tour="group-bill">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Account &gt; Plan &amp; Pricing</span>
        <h2 className="mt-0.5 text-xl font-bold text-slate-900">One bill for your group</h2>
      </div>
      <div className="flex flex-col gap-3">
        {byBusiness.map((b) => {
          const subtotal = sum(b.rows.map((r) => r.list_cents));
          const off = sum(b.rows.map((r) => r.saved_cents));
          const total = sum(b.rows.map((r) => r.pay_cents));
          const offWhat = b.rows.filter((r) => r.discounted).map((r) => r.plan_label);
          return (
            <div key={b.tenant_id} className="rounded-xl border border-slate-200 bg-white" data-bill-business={b.tenant_id}>
              <div className="border-b border-slate-200 px-3 py-2 font-bold text-slate-900">{b.name}</div>
              <ul className="flex flex-col">
                {b.rows.map((r) => (
                  <li key={`${r.product}|${r.tenant_id}`} data-bill-row={`${r.product}|${r.tenant_id}`} className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-3 py-2 text-[0.93rem]">
                    <span className="min-w-0 flex-1">{r.plan_label}</span>
                    <label className="flex items-center gap-1 text-xs text-slate-500">
                      Change
                      <select
                        aria-label={`${b.name} ${r.product_label} plan`}
                        data-tour="group-bill-plan"
                        value={r.tier || ''}
                        onChange={(e) => pick(r.tenant_id, r.product, e.target.value)}
                        className="rounded-md border border-slate-300 bg-white px-1 py-0.5 text-xs"
                      >
                        {!r.tier && <option value="">Not set</option>}
                        {(bill.plan_choices[r.product] || []).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                      </select>
                    </label>
                    <span className="w-24 whitespace-nowrap text-right">
                      {r.list_cents === null ? <span className="text-slate-500">Price not set</span> : money(r.list_cents)}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="flex flex-col gap-1 px-3 py-2 text-[0.93rem]">
                <div className="flex justify-between"><dt className="text-slate-600">Subtotal</dt><dd className="whitespace-nowrap">{money(subtotal)}</dd></div>
                {off > 0 && (
                  <div className="flex justify-between gap-3 text-emerald-700" data-bill-discount={b.tenant_id}>
                    <dt>Group discount <span className="text-xs">({offWhat.join(', ')} at 50% off)</span></dt>
                    <dd className="whitespace-nowrap">-{money(off)}</dd>
                  </div>
                )}
                <div className="flex justify-between font-bold"><dt>{b.name} total</dt><dd className="whitespace-nowrap" data-bill-business-total={b.tenant_id}>{money(total)}</dd></div>
              </dl>
            </div>
          );
        })}
        <dl className="flex flex-col gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-[0.95rem]">
          <div className="flex justify-between"><dt className="text-slate-600">Subtotal, all businesses</dt><dd className="whitespace-nowrap">{money(bill.total_cents + bill.saved_cents)}</dd></div>
          <div className="flex justify-between text-emerald-700" data-tour="group-bill-savings"><dt>Group discounts</dt><dd className="whitespace-nowrap">-{money(bill.saved_cents)}</dd></div>
          <div className="flex justify-between text-base font-bold"><dt>Total a month, one card</dt><dd className="whitespace-nowrap" data-tour="group-bill-total">{money(bill.total_cents)}</dd></div>
        </dl>
      </div>
      {!bill.complete && (
        <p className="text-sm text-slate-500">A plan without a price is left out of the totals.</p>
      )}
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
    </section>
  );
}

export default GroupBillCard;
