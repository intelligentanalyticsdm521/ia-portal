// salesPlans.ts — what each SPARK Sales plan adds, in the words the plan
// cards say (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, pieces 1 and 10). PURE.
//
// A Sales page the plan does not include stays in the menu with a lock and
// opens on a plan card: the plan it needs (the catalog's `needs`), what that
// plan adds, and its price from Stripe (oliver-api GET /argus/offers), never a
// figure written here. A section of a page the plan does not include (by rep,
// why deals are won and lost) shows the same card, smaller. The lines match
// the approved mockup (MOCKUP_SALES_LEADS_MENU_2026-11-02, v4) and the Plan &
// Pricing card (components/billing/UsageAndSalesAddOns SALES_RUNGS).

export type SalesTier = "essentials" | "growth" | "authority";
export const SALES_TIERS: readonly SalesTier[] = Object.freeze(["essentials", "growth", "authority"]);
export const SALES_TIER_NAME: Record<SalesTier, string> = { essentials: "Essentials", growth: "Growth", authority: "Authority" };

export const SALES_PLAN_ADDS: Record<SalesTier, readonly string[]> = Object.freeze({
  essentials: [
    "Pipelines and the Deals board, with the forecast on top",
    "Proposals from a deal, signed online, and a deal marked Won when one is signed",
    "See when a proposal is opened or has gone quiet",
    "Your own sales booking page, sent from a deal, that moves the deal when they book",
  ],
  growth: [
    "Everything in Essentials",
    "Click to call with a call log",
    "Follow-up journeys: email as the deal owner and the Sales templates",
    "The forecast by rep",
    "Renewals and upsells (needs OLIVER)",
  ],
  authority: [
    "Everything in Growth",
    "Why deals are won and lost, and stalled deals",
    "Measure the property, with county facts",
    "Smart pricing from your past proposals",
    "The AI deal assistant, round robin, and manager approval",
  ],
});

/** The plan a catalog `needs` names ("SPARK Sales Growth", "the SPARK Sales add-on (Authority)"), else Essentials. PURE. */
export function tierOfNeeds(needs: string | null | undefined): SalesTier {
  const n = String(needs || "").toLowerCase();
  if (n.includes("authority")) return "authority";
  if (n.includes("growth")) return "growth";
  return "essentials";
}

/** The page keys that carry the Sales plan card when locked (PlanWall LOCK_EXTRAS). */
export const SALES_PAGE_KEYS: readonly string[] = Object.freeze(["spark_deals", "spark_pipelines", "spark_sales_quote_tracking", "spark_sales_forecast"]);

/** The plan card's heading: "Proposals comes with SPARK Sales Essentials". PURE. */
export function planCardTitle(page: string, tier: SalesTier): string {
  return `${page} comes with SPARK Sales ${SALES_TIER_NAME[tier]}`;
}

/** Where See plans goes: Account menu > Business settings > Plan & Pricing. */
export const PLAN_PRICING_ROUTE = "/app/settings/plan-pricing";
export const SEE_PLANS = "See plans";
export const SEE_PLANS_PATH = "See plans opens Account menu > Business settings > Plan & Pricing.";

/** Find leads, with no SPARK Leads package. */
export const FIND_LEADS_WORDS = Object.freeze({
  title: "Find leads",
  subtitle: "Search for businesses by kind and city, see what it uses before it runs, and save a search to run again.",
  newSearch: "New search",
  profiles: "Search profiles",
  planTitle: "Find leads comes with a SPARK Leads package",
  planBody: "Search for businesses by kind and city, with each lead's email checked before you get it. The leads land in your Lead Inbox.",
  from: (price: string) => `from ${price} a month`,
  checking: "Checking what your plan includes...",
});
