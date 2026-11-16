// lib/signupLink.ts - what a getida.ai Start or plan button asked for, read from the /pricing address.
//
// getida.ai Pricing (rv-arion scripts/dev/getida-site/design.mjs) sends every button to the Portal's
// /pricing with the visitor's choice in the address (15 Nov 2026):
//   ARION, OLIVER, STELLA, ARGUS  ?platform=<p>&plan=<free|lite|standard|pro|business>&billing=<monthly|annual>
//   ARION SEO level               ?platform=arion&seo=<essentials|growth|authority>&billing=...
//   SPARK (the Plan calculator)   ?platform=spark&plan=<free|standard|pro|business>&volume=<5k..500k>
//                                 &leads=<essentials|growth|authority>&billing=...  (an empty one is dropped)
//   HESTIA for Nonprofits (FORGE)  ?platform=forge_hestia (or hestia)&plan=<standard|pro|premium>&billing=... (16 Nov 2026)
// Before this file sign-up read the product, the plan and (only when nothing was saved in the tab)
// the period: the SPARK volume, the SPARK features, the Leads card and the ARION SEO level were
// dropped, and the visitor had to pick them again. PURE: no window, no storage.

export type LinkPlatform = "arion" | "spark" | "oliver" | "stella" | "argus" | "forge_hestia";
export type LeadsKey = "essentials" | "growth" | "authority";
export type SeoKey = "starter" | "essentials" | "growth" | "authority";

export interface SignupLink {
  /** The product the link opens, or null (the product grid). */
  platform: LinkPlatform | null;
  /** The plan key as sign-up names it: "free" becomes the product's free plan (lite). null = none asked. */
  plan: string | null;
  /** The period the link asked for, or null when it named none. */
  billing: "monthly" | "annual" | null;
  cancelled: boolean;
  /** SPARK: Free asked (plan=free or lite). */
  sparkFree: boolean;
  /** SPARK: the features asked: "" = Standard, "pro", "business"; null = none asked. */
  sparkFeatures: "" | "pro" | "business" | null;
  /** SPARK: the volume step ("25k"), or null. */
  volume: string | null;
  /** SPARK: the Leads card, or null. */
  leads: LeadsKey | null;
  /** ARION: the SEO level, or null. */
  seo: SeoKey | null;
  /** ARION Free asked (plan=free): the free sign-up screen opens (MOCKUP_FREE_SITES screen 1, 16 Nov 2026). */
  arionFree: boolean;
}

const PLATFORMS: readonly LinkPlatform[] = ["arion", "spark", "oliver", "stella", "argus", "forge_hestia"];
/** Other words a link may use for a product (?platform=hestia is HESTIA for Nonprofits). */
const PLATFORM_ALIASES: Readonly<Record<string, LinkPlatform>> = { hestia: "forge_hestia" };
const LEADS: readonly string[] = ["essentials", "growth", "authority"];
const SEO: readonly string[] = ["starter", "essentials", "growth", "authority"];
/** The products whose free plan is the plan key lite and is sold on this page's cart. ARION Free has its
 *  own screen (pages/signup/FreeWebsiteSignup.tsx, arion-api POST /onboarding/free-site), read as arionFree. */
const FREE_IS_LITE: readonly string[] = ["oliver", "spark", "stella", "argus"];

export function readSignupLink(search: string): SignupLink {
  const q = new URLSearchParams(search || "");
  const get = (k: string) => (q.get(k) || "").trim().toLowerCase();
  const asked = get("platform") || get("product");
  const raw = PLATFORM_ALIASES[asked] || asked;
  const platform = (PLATFORMS as readonly string[]).includes(raw) ? (raw as LinkPlatform) : null;
  const askedPlan = get("plan") || null;
  let plan: string | null = askedPlan;
  if (askedPlan === "free") plan = platform && FREE_IS_LITE.includes(platform) ? "lite" : null;
  const b = get("billing");
  const billing = b === "annual" || b === "yearly" ? "annual" : b === "monthly" ? "monthly" : null;
  const sparkFree = platform === "spark" && (askedPlan === "free" || askedPlan === "lite");
  let sparkFeatures: SignupLink["sparkFeatures"] = null;
  if (platform === "spark" && !sparkFree) {
    if (askedPlan === "standard") sparkFeatures = "";
    else if (askedPlan === "pro" || askedPlan === "business") sparkFeatures = askedPlan;
  }
  const v = get("volume");
  const volume = platform === "spark" && /^\d{1,3}k$/.test(v) ? v : null;
  const l = get("leads");
  const leads = platform === "spark" && LEADS.includes(l) ? (l as LeadsKey) : null;
  const s = get("seo");
  const seo = platform === "arion" && SEO.includes(s) ? (s as SeoKey) : null;
  const arionFree = platform === "arion" && askedPlan === "free";
  return { platform, plan, billing, cancelled: q.get("cancelled") === "1", sparkFree, sparkFeatures, volume, leads, seo, arionFree };
}

/** The SEO levels getida.ai sells on sign-up, in order (design.mjs SEO: Essentials, Growth, Authority). */
export const SIGNUP_SEO_LEVELS: readonly SeoKey[] = ["essentials", "growth", "authority"];

/** The address keys that carry a choice (not the product): Remove drops them so the address cannot re-add it. */
export const SIGNUP_LINK_CHOICE_KEYS: readonly string[] = ["plan", "billing", "volume", "leads", "seo"];
