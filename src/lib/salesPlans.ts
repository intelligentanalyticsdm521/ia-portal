// salesPlans.ts — what each SPARK plan adds to Sales, in the words the plan
// cards say (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, pieces 1 and 10). PURE.
//
// Brandon, 3 Nov 2026: the SPARK Sales add-on is retired. Deals and the deal
// tools come with SPARK Pro, the team tools with SPARK Business (platform-api
// db/seed/feature_catalog.json, migration 114). A Sales page the plan does not
// include stays in the menu with a lock and opens on a plan card: the plan it
// needs (the catalog's `needs`) and what that plan adds. A section of a page
// the plan does not include (by rep, why deals are won and lost) shows the
// same card, smaller. The SPARK plans' prices are on Plan & Pricing, never
// written here.

export type SalesTier = "pro" | "business";
export const SALES_TIERS: readonly SalesTier[] = Object.freeze(["pro", "business"]);
export const SALES_TIER_NAME: Record<SalesTier, string> = { pro: "SPARK Pro", business: "SPARK Business" };

export const SALES_PLAN_ADDS: Record<SalesTier, readonly string[]> = Object.freeze({
  pro: [
    "Up to 5 pipelines and the Deals board, with the forecast on top",
    "Proposals from a deal, signed online, and a deal marked Won when one is signed",
    "See when a proposal is opened or has gone quiet",
    "Your own sales booking page, sent from a deal, that moves the deal when they book",
    "Click to call with a call log",
    "Follow-up journeys: email as the deal owner and the Sales templates",
  ],
  business: [
    "Everything in SPARK Pro, with no limit on pipelines",
    "The forecast by rep",
    "Why deals are won and lost, and stalled deals",
    "Renewals and upsells (needs OLIVER)",
    "The AI deal assistant, round robin, and manager approval",
  ],
});

/** The plan a catalog `needs` names ("SPARK Business"), else SPARK Pro. PURE. */
export function tierOfNeeds(needs: string | null | undefined): SalesTier {
  const n = String(needs || "").toLowerCase();
  if (n.includes("business") || n.includes("enterprise")) return "business";
  return "pro";
}

/** The page keys that carry the Sales plan card when locked (PlanWall LOCK_EXTRAS). */
export const SALES_PAGE_KEYS: readonly string[] = Object.freeze(["spark_deals", "spark_pipelines", "spark_sales_quote_tracking", "spark_sales_forecast"]);

/** The plan card's heading: "Proposals comes with SPARK Pro". PURE. */
export function planCardTitle(page: string, tier: SalesTier): string {
  return `${page} comes with ${SALES_TIER_NAME[tier]}`;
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
