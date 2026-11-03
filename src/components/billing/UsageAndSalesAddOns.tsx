// UsageAndSalesAddOns — on Plan & Pricing: the AI and agent usage page's link
// and what Sales comes with (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21
// sections 4 and 6).
//
// Brandon, 3 Nov 2026 (SCOPE_SALES_ADDON_REPOSITION_2026-11-03, Revised): the
// SPARK Sales add-on is retired and is not sold. Its features are in the SPARK
// plans: deals and the deal tools with SPARK Pro, the team tools with SPARK
// Business (platform-api migration 114). The card keeps its place and look; it
// says which SPARK plan includes what, marks the business's own, and has no
// buy button: a business moves SPARK up on its SPARK plan card on this page.
import { Link } from 'react-router-dom';
import { useProductAccess } from '../../hooks/useProductAccess';
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE } from '../../lib/usagePlan';

/**
 * The two SPARK plans and what each REALLY includes for Sales today (Brandon,
 * 23 Oct 2026: "each tier lists what it really includes"). A line goes here
 * when its feature is built and gated (a catalog row at that SPARK tier), not
 * when it is planned; test/sales-billing-card.test.mjs pins each line to a
 * live catalog row.
 */
export const SALES_PLANS: ReadonlyArray<{ key: 'pro' | 'business'; name: string; words: string }> = Object.freeze([
  { key: 'pro', name: 'SPARK Pro', words: 'Deals on up to 5 pipelines with the revenue forecast total on top; a Proposals list; proposals from the deal card with e-sign; proposal tracking (sent, opened, viewed again, gone quiet); your own sales booking page, separate from OLIVER, with booking links that move a deal when sent and when booked; an alert when a deal goes quiet; deal steps in workflows; follow-up journeys (the Sales templates, emailing as the deal owner) that stop when they reply, book or sign; click-to-call from the deal with notes and outcomes.' },
  { key: 'business', name: 'SPARK Business', words: 'Everything in SPARK Pro, unlimited pipelines, the revenue forecast by rep, renewal and upsell deals from your OLIVER history, win and loss reasons with time in each stage and where deals stall, manager approval before a proposal goes out, the AI deal assistant (a deal summary and your next email; uses your AI usage) and new deals given to reps in turn (round robin).' },
]);

/** Which of the two the business's SPARK tier is ("enterprise" has Business's). PURE. */
export function salesPlanOf(tier: string | null | undefined): 'pro' | 'business' | null {
  const t = String(tier || '').toLowerCase();
  if (t === 'business' || t === 'enterprise') return 'business';
  if (t === 'pro') return 'pro';
  return null;
}

export function UsageAndSalesAddOns(_props: { canBill: boolean }) {
  const { payload } = useProductAccess('/app/settings/plan-pricing');
  const spark = payload?.products?.spark as { owned?: boolean; tier?: string | null } | undefined;
  const ownsSpark = spark?.owned === true;
  const mine = ownsSpark ? salesPlanOf(spark?.tier) : null;

  return (
    <div className="space-y-3" data-plan-addons>
      <div className="rounded-md border p-3 text-sm text-gray-700" data-usage-link>
        <span className="font-semibold">{USAGE_PLAN_TITLE}: </span>
        how much of this month you have used, bigger plans, boosts and the agents.{' '}
        <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">Open {USAGE_PLAN_TITLE}</Link>
      </div>
      {ownsSpark && (
        <div className="rounded-md border p-3" data-sales-in-plans>
          <div className="text-sm font-semibold text-gray-900">Sales</div>
          <p className="text-xs text-gray-600">
            Deals with money attached, one to one: the pipeline board on your real Lead Inbox people and contacts, and proposals from the deal card.
            {' '}Sales comes with SPARK Pro and SPARK Business, with nothing extra to buy.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {SALES_PLANS.map((r) => (
              <div key={r.key} className={`rounded-md border p-2 ${mine === r.key ? 'border-gray-900' : ''}`} data-sales-plan={r.key}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{r.name}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-gray-600">{r.words}</p>
                {mine === r.key && <p className="mt-1 text-[11px] font-semibold text-emerald-700">Your plan</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default UsageAndSalesAddOns;
