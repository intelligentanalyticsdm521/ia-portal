// UsageAndSalesAddOns — on Plan & Pricing: the AI and agent usage page's link
// and the SPARK Sales add-on (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21
// sections 4 and 6). SPARK Sales (Essentials, Growth, Authority) is bought
// through an OLIVER checkout (oliver-api POST /argus/checkout { kind: "sales" });
// nothing changes until Stripe says it is paid, and the prices are Stripe's
// (GET /argus/offers), never ours. A second rung replaces the first.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCredits } from '../../hooks/useCredits';
import { useProductAccess } from '../../hooks/useProductAccess';
import { apiErrorMessage } from '../../lib/apiErrorMessage';
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE, offerOf, priceWords, type Offers } from '../../lib/usagePlan';

/**
 * The three rungs and what each REALLY includes today (Brandon, 23 Oct 2026:
 * "each tier lists what it really includes"). A line goes here when its
 * feature is built and gated (catalog addon spark_sales, addon_min_tier), not
 * when it is planned; test/sales-billing-card.test.mjs pins each line to a
 * live catalog row.
 */
export const SALES_RUNGS: ReadonlyArray<{ key: 'essentials' | 'growth' | 'authority'; name: string; words: string }> = Object.freeze([
  { key: 'essentials', name: 'Essentials', words: 'Deals on one pipeline board with the revenue forecast total on top; a Proposals list; proposals from the deal card with e-sign; proposal tracking (sent, opened, viewed again, gone quiet); your own sales booking page, separate from OLIVER, with booking links that move a deal when sent and when booked; an alert when a deal goes quiet; deal steps in workflows.' },
  { key: 'growth', name: 'Growth', words: 'Everything in Essentials, up to 5 pipelines, the revenue forecast by rep, follow-up journeys (the Sales templates, emailing as the deal owner) that stop when they reply, book or sign, click-to-call from the deal with notes and outcomes, and renewal and upsell deals from your OLIVER history.' },
  { key: 'authority', name: 'Authority', words: 'Everything in Growth, unlimited pipelines, win and loss reasons with time in each stage and where deals stall, manager approval before a proposal goes out, the AI deal assistant (a deal summary and your next email; uses your AI usage), new deals given to reps in turn (round robin), Measure the property (parking lot, sidewalks, lawn and roof from above) and Smart pricing from your own history.' },
]);

export function UsageAndSalesAddOns({ canBill }: { canBill: boolean }) {
  const credits = useCredits();
  const { payload } = useProductAccess('/app/settings/plan-pricing');
  const [offers, setOffers] = useState<Offers | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!credits.ready) return;
    credits.offers().then(setOffers).catch(() => setOffers(null));
  }, [credits]);

  const held = payload?.addons?.spark_sales as { active?: boolean; tier?: string | null } | undefined;
  const ownsSpark = payload?.products?.spark?.owned === true;

  const buy = async (key: string) => {
    setBusy(key);
    setError(null);
    try {
      const data = await credits.checkout('sales', key);
      if (!data?.checkout_url) throw new Error("The checkout didn't start. Nothing was charged.");
      window.location.href = data.checkout_url;
    } catch (e) {
      setError(`The checkout didn't start, so nothing was charged. ${apiErrorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3" data-plan-addons>
      <div className="rounded-md border p-3 text-sm text-gray-700" data-usage-link>
        <span className="font-semibold">{USAGE_PLAN_TITLE}: </span>
        how much of this month you have used, bigger plans, boosts and the agents.{' '}
        <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">Open {USAGE_PLAN_TITLE}</Link>
      </div>
      {ownsSpark && (
        <div className="rounded-md border p-3" data-sales-addon>
          <div className="text-sm font-semibold text-gray-900">SPARK Sales</div>
          <p className="text-xs text-gray-600">
            Deals with money attached, one to one: the pipeline board on your real Lead Inbox people and contacts, and proposals from the deal card.
            {held?.active && held.tier ? ` You have SPARK Sales ${held.tier.charAt(0).toUpperCase()}${held.tier.slice(1)}.` : ''}
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {SALES_RUNGS.map((r) => {
              const offer = offerOf(offers, 'sales', r.key);
              const mine = held?.active && held.tier === r.key;
              return (
                <div key={r.key} className={`rounded-md border p-2 ${mine ? 'border-gray-900' : ''}`} data-sales-rung={r.key}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{r.name}</span>
                    <span className="text-xs text-gray-700">{priceWords(offer) || ''}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-gray-600">{r.words}</p>
                  {mine ? <p className="mt-1 text-[11px] font-semibold text-emerald-700">Your plan</p>
                    : canBill && offer?.on_sale ? (
                      <button type="button" disabled={!!busy} onClick={() => void buy(r.key)} className="mt-1 rounded bg-black px-2 py-1 text-xs font-semibold text-white disabled:opacity-40" data-buy-sales={r.key}>
                        {busy === r.key ? 'Starting checkout…' : `Choose ${r.name}`}
                      </button>
                    ) : null}
                </div>
              );
            })}
          </div>
          {error && <p className="mt-2 text-xs text-red-700" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}

export default UsageAndSalesAddOns;
