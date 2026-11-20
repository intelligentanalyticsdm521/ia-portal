// lib/tierLabels.ts — the ONE place a subscription tier key becomes a
// customer-facing name.
//
// Why this exists (pricing rework, Brandon 2026-08-21): OLIVER's bottom tier
// was renamed "OLIVER Invoicing" — quotes, proposals, invoices, payments and
// 30-day reporting, zero jobs. 21 Oct 2026 (Brandon): the same plan is FREE and
// sold as "OLIVER Payments". The plan KEY stays `lite` everywhere (Stripe
// lookup, oliver-api PLAN_PRICING, core.tenants.subscription_tier), only the
// DISPLAY changes. Before this module every page capitalised the raw key
// itself, so a rename meant hunting down a dozen `charAt(0).toUpperCase()`s.
//
// ARION keeps its names (ARION Lite is still "Lite"). SPARK's lite tier is
// SPARK Free (12 Nov 2026: $0, no card; SCOPE_SPARK_PLANS_SIGNUP_2026-11-12).
// STELLA's lite tier is STELLA Free (13 Nov 2026: $0, no card, bank data by
// statement import; SCOPE_STELLA_FREE_2026-11-13).
export type TierProduct = "oliver" | "spark" | "arion" | "stella";

const OLIVER_TIER_NAMES: Record<string, string> = {
  // 20 Nov 2026 (Brandon's Pricing walk, 18 Nov: "no free plan" / "payments and not free in the plan
  // name"): OLIVER's free plan is named Free, like getida.ai and SPARK, STELLA and ARGUS.
  lite: "Free",
  standard: "Standard",
  active: "Standard", // legacy "paid but no tier" — treated as Standard everywhere else too
  pro: "Pro",
  business: "Business",
  enterprise: "Enterprise",
};

const SPARK_TIER_NAMES: Record<string, string> = {
  lite: "Free",
  standard: "Standard",
  active: "Standard",
  pro: "Pro",
  business: "Business",
  enterprise: "Enterprise",
};

const GENERIC_TIER_NAMES: Record<string, string> = {
  lite: "Lite",
  standard: "Standard",
  active: "Standard",
  pro: "Pro",
  business: "Business",
  enterprise: "Enterprise",
};

function capitalise(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** "lite" → "Free" (OLIVER since 20 Nov 2026, SPARK, STELLA, ARGUS) / "Lite" (everything else). Unknown keys are capitalised as-is. */
export function tierDisplayName(product: TierProduct | string | null | undefined, tier: string | null | undefined): string {
  const key = String(tier || "").toLowerCase();
  if (!key) return "";
  const p = String(product || "").toLowerCase();
  // SPARK, STELLA and ARGUS (15 Nov 2026, getida.ai Pricing) call their free `lite` plan "Free".
  const table = p === "oliver" ? OLIVER_TIER_NAMES : p === "spark" || p === "stella" || p === "argus" ? SPARK_TIER_NAMES : GENERIC_TIER_NAMES;
  return table[key] || capitalise(key);
}

/** "OLIVER Free", "SPARK Pro", "ARION Business". */
export function planDisplayName(product: TierProduct | string | null | undefined, tier: string | null | undefined): string {
  const name = tierDisplayName(product, tier);
  // HESTIA for Nonprofits is sold as forge_hestia (16 Nov 2026): its people read "HESTIA Standard".
  const brand = String(product || "").toLowerCase() === "forge_hestia" ? "HESTIA" : String(product || "").toUpperCase();
  return name ? `${brand} ${name}`.trim() : brand;
}
