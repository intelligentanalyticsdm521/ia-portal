// SalesPlanCard — what a SPARK Sales plan adds, with its price, where a page or
// a part of a page is not in the business's plan (SCOPE_SALES_LEADS_MENU_BUILD
// _2026-11-02, piece 1). Two sizes:
//   the page card   inside the "Not in your plan" card (PlanWall LOCK_EXTRAS):
//                   "<Plan> adds:" and the list, then the price
//   the section     a part of an open page (By rep, Why deals are won and lost):
//                   one heading, one sentence and "See <Plan>, <its price> a month"
// Prices are Stripe's (oliver-api GET /argus/offers), never written here; with
// no price the button just says See plans. Words: lib/salesPlans.ts.
//
// LeadsPlanCard is the same for Find leads: the lowest SPARK Leads package's
// monthly price from OLIVER GET /billing/leads/offers.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCredits } from "../../../hooks/useCredits";
import { useAppState } from "../../../app/AppState";
import { useAccessToken } from "../../../auth/useAccessToken";
import { getLeadsOffers } from "../../../lib/billingApi";
import { fmtUsd, type LeadsOffers } from "../../../lib/leadgenBilling";
import { offerOf, priceWords, type Offers } from "../../../lib/usagePlan";
import { PRODUCT_COLORS } from "../../../config/productTheme";
import {
  FIND_LEADS_WORDS, PLAN_PRICING_ROUTE, SALES_PLAN_ADDS, SALES_TIER_NAME, SEE_PLANS, SEE_PLANS_PATH, tierOfNeeds, type SalesTier,
} from "../../../lib/salesPlans";

const CORAL = PRODUCT_COLORS.spark;

/** Stripe's price for one SPARK Sales plan, read once per card. */
function useSalesPrice(tier: SalesTier): string | null {
  const credits = useCredits();
  const [offers, setOffers] = useState<Offers | null>(null);
  useEffect(() => {
    if (!credits.ready) return;
    let live = true;
    credits.offers().then((o) => { if (live) setOffers(o); }).catch(() => { if (live) setOffers(null); });
    return () => { live = false; };
  }, [credits]);
  return priceWords(offerOf(offers, "sales", tier));
}

/** The page card's lines: what the plan the page needs adds, and its price. */
export function SalesPlanAdds({ needs }: { needs: string | null | undefined }) {
  const tier = tierOfNeeds(needs);
  const price = useSalesPrice(tier);
  return (
    <div className="text-sm text-slate-700" data-sales-plan-adds={tier}>
      <p className="font-medium">SPARK Sales {SALES_TIER_NAME[tier]} adds:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-slate-600">
        {SALES_PLAN_ADDS[tier].map((line) => <li key={line}>{line}</li>)}
      </ul>
      {price && <p className="mt-2 text-base font-semibold text-slate-900" data-sales-plan-price>{price}</p>}
      <p className="mt-1 text-[11px] text-slate-500">{SEE_PLANS_PATH}</p>
    </div>
  );
}

/** A part of an open page the plan does not include. */
export function SalesSectionPlanCard({ tier, title, body, dataKey }: { tier: SalesTier; title: string; body: string; dataKey: string }) {
  const price = useSalesPrice(tier);
  return (
    <div className="rounded-md border bg-white p-3" style={{ borderColor: `${CORAL}66` }} data-plan-card={dataKey}>
      <div className="text-sm font-semibold text-slate-900">{title}</div>
      <p className="mt-0.5 text-xs text-slate-600">{body}</p>
      <Link to={PLAN_PRICING_ROUTE} className="mt-2 inline-block rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: CORAL }} data-plan-card-see={tier}>
        {price ? `See ${SALES_TIER_NAME[tier]}, ${price}` : SEE_PLANS}
      </Link>
    </div>
  );
}

/** The lowest SPARK Leads package's monthly price, or null. */
function useLeadsFromPrice(): string | null {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [offers, setOffers] = useState<LeadsOffers | null>(null);
  useEffect(() => {
    if (!activeTenantId) return;
    let live = true;
    getToken()
      .then((t) => getLeadsOffers({ token: t.accessToken, tenantId: activeTenantId }))
      .then((o) => { if (live) setOffers(o); })
      .catch(() => { if (live) setOffers(null); });
    return () => { live = false; };
  }, [activeTenantId, getToken]);
  const cents = offers?.upgrade?.monthly_cents;
  return typeof cents === "number" && cents > 0 ? fmtUsd(cents) : null;
}

/** Find leads with no SPARK Leads package: what it does and where to get it. */
export function LeadsPlanCard({ message, inline = false }: { message?: string | null; inline?: boolean }) {
  const price = useLeadsFromPrice();
  return (
    <div className={inline ? "text-sm text-slate-700" : "spark-mini-card max-w-xl"} data-leads-plan-card>
      {!inline && <div className="text-base font-semibold text-slate-900">{FIND_LEADS_WORDS.planTitle}</div>}
      <p className="mt-1 text-sm text-slate-600">{message || FIND_LEADS_WORDS.planBody}</p>
      {price && <p className="mt-2 text-base font-semibold text-slate-900" data-leads-plan-price>{FIND_LEADS_WORDS.from(price)}</p>}
      {!inline && (
        <Link to={PLAN_PRICING_ROUTE} className="mt-3 inline-block rounded-md px-3 py-1.5 text-sm font-semibold text-white" style={{ background: CORAL }} data-leads-see-plans>
          {SEE_PLANS}
        </Link>
      )}
      <p className="mt-1 text-[11px] text-slate-500">{SEE_PLANS_PATH}</p>
    </div>
  );
}

export default SalesPlanAdds;
