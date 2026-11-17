// lib/argusPlans.ts - the ARGUS card on Plan & Pricing (getida.ai Pricing v5, approved 15 Nov 2026,
// walks/MOCKUP_GETIDA_PRICING_v5_2026-11-15.html, the ARGUS tab), PURE.
//
//   Free      $0, with every IDA account
//   Standard  3 workflows switched on
//   Pro       10 workflows switched on, included with any Pro plan
//   Business  50 workflows switched on and the ARGUS agent, included with any Business plan
// Monthly or Yearly (10% off yearly). Every amount is the catalog's (oliver-api GET /signup/catalog?product=argus,
// IA's Stripe "ARGUS - <Plan>" prices, live since 16 Nov 2026); nothing here holds a price. The plan lines are
// the catalog's own words (lib/signupPricing.js ARGUS_FREE / ARGUS_PLANS, the site's).
//
// Words shown to the business: American spelling, no em or en dashes, never "tenant" or "credits".
import type { OliverPlan } from "./signupCheckout";

export type ArgusTier = "lite" | "standard" | "pro" | "business";
const RANK: Record<string, number> = { lite: 1, standard: 2, pro: 3, business: 4, enterprise: 4 };
const NAME: Record<string, string> = { lite: "Free", standard: "Standard", pro: "Pro", business: "Business", enterprise: "Business" };
const PRODUCT: Record<string, string> = { oliver: "OLIVER", spark: "SPARK", arion: "ARION", stella: "STELLA" };

export const ARGUS_TAGLINE = "Workflows, webhooks and your outside apps.";
export const ARGUS_FREE_LINE = "With every IDA account";
export const ARGUS_INCLUDED_NOTE = "Your highest plan on any product already includes ARGUS at the same level.";
export const ARGUS_YEARLY_SAVES = "Yearly saves 10%";

const lower = (v: unknown) => String(v ?? "").trim().toLowerCase();

/** "$19.99" from dollars. PURE. */
export function usd(v: number | null | undefined): string {
  if (typeof v !== "number" || !Number.isFinite(v)) return "";
  const c = Math.round(v * 100);
  return `$${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${String(c % 100).padStart(2, "0")}`;
}

/**
 * The ARGUS level another product's plan includes (platform-api lib/featureCatalog.js argusLevel): Pro and
 * Business on any product include ARGUS Pro and Business. Returns the highest, with the product that gives it,
 * or null. rows: Plan & Pricing's live subscription rows. PURE.
 */
export function includedArgus(rows: Array<{ product: string; tier?: string | null }>): { tier: "pro" | "business"; product: string; productTier: string } | null {
  let best: { tier: "pro" | "business"; product: string; productTier: string } | null = null;
  for (const r of rows || []) {
    const p = lower(r.product);
    if (!PRODUCT[p]) continue;
    const t = lower(r.tier);
    const lvl = t === "business" || t === "enterprise" ? "business" : t === "pro" ? "pro" : null;
    if (!lvl) continue;
    if (!best || RANK[lvl] > RANK[best.tier]) best = { tier: lvl, product: PRODUCT[p], productTier: NAME[t] };
  }
  return best;
}

/** The plan the business has: its own ARGUS plan, or the level its products include, whichever is higher. PURE. */
export function argusLevel(ownTier: string | null | undefined, rows: Array<{ product: string; tier?: string | null }>): { tier: ArgusTier; via: { product: string; productTier: string } | null } {
  const own = (RANK[lower(ownTier)] ? (lower(ownTier) === "enterprise" ? "business" : lower(ownTier)) : "lite") as ArgusTier;
  const inc = includedArgus(rows);
  if (inc && RANK[inc.tier] > RANK[own]) return { tier: inc.tier, via: { product: inc.product, productTier: inc.productTier } };
  return { tier: own, via: null };
}

/**
 * The ARGUS card's plan from Plan & Pricing's live rows: its own ARGUS row (sub) and the other products' rows
 * (a canceled one left out). The card's line and its badge both read this, so "included with your ... plan"
 * and the Included badge are one fact (D-ARGUS-CARD-NOT-SUBSCRIBED-WHEN-INCLUDED, 17 Nov 2026). PURE.
 */
export function argusCardLevel(
  sub: { tier?: string | null } | null | undefined,
  rows: Array<{ product: string; tier?: string | null; status?: string | null }>,
): { tier: ArgusTier; via: { product: string; productTier: string } | null } {
  const ownTier = String(sub?.tier || "lite").toLowerCase();
  const others = (rows || []).filter((r) => r.product !== "argus" && r.status !== "canceled");
  return argusLevel(ownTier, others);
}

/** The line under the card's tier: "ARGUS Pro, included with your SPARK Pro plan." PURE. */
export function argusCurrentLine(level: { tier: ArgusTier; via: { product: string; productTier: string } | null }): string {
  if (level.via) return `ARGUS ${NAME[level.tier]}, included with your ${level.via.product} ${level.via.productTier} plan.`;
  if (level.tier === "lite") return "ARGUS Free, with every IDA account.";
  return `ARGUS ${NAME[level.tier]}.`;
}

/** A plan's price words for the cycle: "$19.99 a month" or "$215.89 a year". PURE. */
export function argusPriceWords(plan: Pick<OliverPlan, "pricing" | "monthly_usd" | "free">, cycle: "monthly" | "annual"): string {
  if (plan.free) return "$0";
  const m = plan.pricing?.monthly_usd ?? plan.monthly_usd;
  const y = plan.pricing?.annual_usd ?? null;
  if (cycle === "annual") return typeof y === "number" && y > 0 ? `${usd(y)} a year` : "";
  return typeof m === "number" && m > 0 ? `${usd(m)} a month` : "";
}

/** "3 workflows switched on" and "Included with any Pro plan" from the catalog's description. PURE. */
export function argusLimitLines(plan: Pick<OliverPlan, "key" | "description" | "free">): { limit: string; included: string | null } {
  if (plan.free || lower(plan.key) === "lite") return { limit: ARGUS_FREE_LINE, included: null };
  const parts = String(plan.description || "").split(/\.\s*/).map((s) => s.trim()).filter(Boolean);
  const inc = parts.find((s) => /^Included with/i.test(s)) || null;
  const limit = parts.filter((s) => s !== inc).join(". ");
  return { limit, included: inc };
}

export type ArgusRowState = "current" | "included" | "below" | "choose";

/**
 * What each plan row offers. current = the business's own plan; included = a level its products include
 * (or one below what it has); choose = a plan it can buy. Free is never bought: it comes with every account. PURE.
 */
export function argusRowState(planKey: string, level: { tier: ArgusTier; via: unknown }, ownTier: string | null | undefined): ArgusRowState {
  const k = lower(planKey);
  const own = lower(ownTier) || "lite";
  if (k === own && !(level.via && RANK[level.tier] > RANK[k])) return "current";
  if (level.via && RANK[k] <= RANK[level.tier]) return k === "lite" ? "below" : "included";
  if (k === "lite") return "below";
  return "choose";
}

/** The button's words for a plan the business can buy. PURE. */
export function argusChooseWords(planName: string): string {
  return `Choose ARGUS ${planName}`;
}

/** The confirm before moving a paid ARGUS plan to Free. PURE. */
export function argusMoveToFreeConfirm(tierName: string, renews: string | null): string {
  return `Move to ARGUS Free? You keep ARGUS ${tierName} until ${renews || "the end of this billing period"}, then ARGUS Free. Your other products are not changed.`;
}
