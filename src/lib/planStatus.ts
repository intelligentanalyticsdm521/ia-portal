// planStatus.ts - "what's my plan", "what am I signed up for", "how many social accounts can I
// connect", "am I near my limit": answered from the business's OWN data, free, no model
// (D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, Brandon 16 Nov 2026 on Cold Start Test Co:
//   "how many social media accounts can I connect on my account?" listed what was connected and never
//   said the plan's number; "Do I have a limit on how many of these I can have connected at 1 time?"
//   got "I couldn't find a page"; "what are my plans and usage that I'm signed up for" got the
//   "Buy a product and pick its plan" steps).
//
// What the answer reads (every one a GET on our own APIs; nothing is invented):
//   the entitlement answer   each product's plan, and each limit's number for THIS business
//                            (features[key].limit; null with the plan including it = no limit)
//   GET /billing/subscriptions  monthly or yearly, the renewal date, a change or end scheduled, add-ons
//   the usage meter           AI and agent usage in percent
//   the live counts           social networks connected, posts this month, storage, contacts and
//                            sends (LUMEN /usage, the SPARK volume slider's numbers), OLIVER users,
//                            workflows switched on, websites
//   the retail catalog        THE WAY UP: the next plan with a bigger number and its price
//                            (/signup/catalog, ARION's /onboarding/checkout/catalog), the per-plan
//                            numbers from the catalog file production runs (help/planLimits.json)
//
// "How do I change my plan" is a How To (choose-your-plans); "what's my plan" is this.
// PURE: no React, no fetch; the page hands in the readers.

import PLAN_LIMITS_JSON from "../help/planLimits.json";
import { rankOf } from "./entitlements";
import { tierDisplayName } from "./tierLabels";

// -- the limits Ask IDA can talk about ------------------------------------------------------

export type LimitProduct = "arion" | "spark" | "oliver" | "argus" | "stella";

export interface LimitDef {
  key: string;
  /** The product whose plan sets it (and whose plan is the way up). */
  product: LimitProduct;
  /** "social network" / "social networks". */
  one: string;
  many: string;
  /** "a month" for a monthly allowance. */
  per?: "month";
  unit?: "count" | "gb";
  /** The line in the full list: "Social networks connected". */
  label: string;
  /** "connects up to 2 social networks at a time" / "includes up to 10 GB of storage". */
  allows: (n: number) => string;
  /** "has no limit on social networks connected at one time". */
  unlimited: string;
  /** "You have 1 connected now". */
  usedWords: (n: number) => string;
  /** The words in a question that name it. */
  words: RegExp;
  /** IDA Basic's objects that name it (a follow-up's subject: "these" after social accounts). */
  objects: readonly string[];
  /** Said in the full list only when the business uses the product. */
  inList?: boolean;
}

const n = (v: number) => v.toLocaleString("en-US");
const count = (k: number, one: string, many: string) => `${n(k)} ${k === 1 ? one : many}`;
export const gbWords = (bytes: number) => {
  const gb = bytes / 1024 ** 3;
  if (gb >= 10) return `${Math.round(gb)} GB`;
  if (gb >= 0.1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / 1024 ** 2;
  return mb >= 1 ? `${Math.round(mb)} MB` : "under 1 MB";
};

export const LIMITS: readonly LimitDef[] = Object.freeze([
  {
    key: "my_brand_social_networks", product: "arion", one: "social network", many: "social networks", label: "Social networks connected",
    allows: (k: number) => `connects up to ${count(k, "social network", "social networks")} at a time`,
    unlimited: "has no limit on how many social networks you connect",
    usedWords: (k: number) => (k === 0 ? "You have none connected right now" : `You have ${n(k)} connected right now`),
    words: /\bsocial( media)?( (accounts?|networks?|channels?|profiles?|pages?|platforms?|sites?|media))?\b|\b(networks?|channels?|connected accounts?|platforms)\b|\baccounts? (can|could|may) i (connect|link|add|have)\b|\b(connect|link) (more|another|other) accounts?\b|\blinked ?in\b|\bfacebook\b|\binstagram\b|\btik ?tok\b|\byoutube\b/i,
    objects: ["social", "linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet"],
    inList: true,
  },
  {
    key: "my_brand_social_posts_month", product: "arion", one: "social post", many: "social posts", per: "month", label: "Social posts this month",
    allows: (k: number) => `includes ${count(k, "social post", "social posts")} a month`,
    unlimited: "has no limit on social posts a month",
    usedWords: (k: number) => `You've made ${count(k, "post", "posts")} this month`,
    words: /\b(social )?posts?\b|\bposting\b/i,
    objects: [],
    inList: true,
  },
  {
    key: "arion_storage", product: "arion", one: "GB", many: "GB", unit: "gb", label: "Website storage (ARION)",
    allows: (k: number) => `includes ${n(k)} GB of storage for your website, pictures and Media Library`,
    unlimited: "has no limit on website storage",
    usedWords: () => "",
    words: /\b(storage|disk|space|gb|gigabytes?|media library)\b/i,
    objects: [],
    inList: true,
  },
  {
    key: "oliver_storage", product: "oliver", one: "GB", many: "GB", unit: "gb", label: "Files storage (OLIVER)",
    allows: (k: number) => `includes ${n(k)} GB of storage for your customer files and job photos`,
    unlimited: "has no limit on OLIVER storage",
    usedWords: () => "",
    words: /\b(storage|disk|space|gb|gigabytes?)\b/i,
    objects: [],
    inList: true,
  },
  {
    key: "spark_contacts_included", product: "spark", one: "contact", many: "contacts", label: "Contacts (SPARK)",
    allows: (k: number) => `includes ${count(k, "contact", "contacts")}`,
    unlimited: "has no limit on contacts",
    usedWords: (k: number) => `You have ${count(k, "contact", "contacts")}`,
    words: /\bcontacts?\b|\bpeople in (my|the) crm\b|\bcustomers? in (my|the) crm\b|\bcrm (records?|size)\b/i,
    objects: ["contact"],
    inList: true,
  },
  {
    key: "spark_emails_month", product: "spark", one: "email", many: "emails", per: "month", label: "Emails this month (SPARK)",
    allows: (k: number) => `includes ${count(k, "email", "emails")} a month`,
    unlimited: "has no limit on emails a month",
    usedWords: (k: number) => `You've sent ${count(k, "email", "emails")} this month`,
    words: /\b(e-?mails?|campaign sends?|sends)\b/i,
    objects: ["campaign"],
    inList: true,
  },
  {
    key: "spark_texts_month", product: "spark", one: "text", many: "texts", per: "month", label: "Texts this month (SPARK)",
    allows: (k: number) => `includes ${count(k, "text", "texts")} a month`,
    unlimited: "has no limit on texts a month",
    usedWords: (k: number) => `You've sent ${count(k, "text", "texts")} this month`,
    words: /\b(texts?|sms|text messages?)\b/i,
    objects: ["textmsg"],
    inList: true,
  },
  {
    key: "oliver_included_users", product: "oliver", one: "user", many: "users", label: "Users (OLIVER)",
    allows: (k: number) => `includes ${count(k, "user", "users")}`,
    unlimited: "has no limit on users",
    usedWords: (k: number) => `You have ${count(k, "active user", "active users")}`,
    words: /\b(users?|seats?|logins?|team members?|people on my team|crew members?|workers?|employees?|staff)\b/i,
    objects: ["team", "worker"],
    inList: true,
  },
  {
    key: "flows_active_limit", product: "argus", one: "workflow", many: "workflows", label: "Workflows switched on (ARGUS)",
    allows: (k: number) => `switches on up to ${count(k, "workflow", "workflows")} at a time`,
    unlimited: "has no limit on workflows switched on",
    usedWords: (k: number) => `You have ${count(k, "workflow", "workflows")} switched on`,
    words: /\b(workflows?|automations?|flows?|journeys?)\b/i,
    objects: ["workflow"],
    inList: true,
  },
  {
    key: "arion_websites", product: "arion", one: "website", many: "websites", label: "Websites (ARION)",
    allows: (k: number) => `includes ${count(k, "website", "websites")}`,
    unlimited: "has no limit on websites",
    usedWords: (k: number) => `You have ${count(k, "website", "websites")}`,
    words: /\b(websites?|web sites?|sites?)\b/i,
    objects: ["website"],
    inList: true,
  },
  {
    key: "arion_pages_limit", product: "arion", one: "page", many: "pages", label: "Pages per website",
    allows: (k: number) => `includes ${count(k, "page", "pages")} per website`,
    unlimited: "has no limit on pages per website",
    usedWords: () => "",
    words: /\bweb ?pages?\b|\bwebsite pages?\b|\bpages? (per|on|in|for) (a |my |each |one )?(web ?)?sites?\b/i,
    objects: [],
  },
  {
    key: "spark_sales_pipeline_limit", product: "spark", one: "sales pipeline", many: "sales pipelines", label: "Sales pipelines",
    allows: (k: number) => `includes ${count(k, "sales pipeline", "sales pipelines")}`,
    unlimited: "has no limit on sales pipelines",
    usedWords: () => "",
    words: /\bpipelines?\b/i,
    objects: [],
  },
  {
    key: "spark_sending_domains", product: "spark", one: "sending domain", many: "sending domains", label: "Sending domains",
    allows: (k: number) => `includes ${count(k, "sending domain", "sending domains")}`,
    unlimited: "has no limit on sending domains",
    usedWords: () => "",
    words: /\b(sending|email|sender) domains?\b/i,
    objects: ["sender"],
  },
  {
    key: "oliver_price_book_items", product: "oliver", one: "price book item", many: "price book items", label: "Price book items",
    allows: (k: number) => `includes ${count(k, "price book item", "price book items")}`,
    unlimited: "has no limit on price book items",
    usedWords: (k: number) => `You have ${count(k, "item", "items")} in your price book`,
    words: /\bprice ?book\b|\bservices? (list|items?)\b/i,
    objects: [],
  },
  {
    key: "oliver_document_templates", product: "oliver", one: "document design", many: "document designs", label: "Document designs",
    allows: (k: number) => `includes ${count(k, "document design", "document designs")}`,
    unlimited: "has no limit on document designs",
    usedWords: () => "",
    words: /\b(document|invoice|quote) (designs?|templates?)\b/i,
    objects: [],
  },
  {
    key: "oliver_property_maps", product: "oliver", one: "Property Maps measurement", many: "Property Maps measurements", per: "month", label: "Property Maps measurements this month",
    allows: (k: number) => `includes ${count(k, "Property Maps measurement", "Property Maps measurements")} a month`,
    unlimited: "has no limit on Property Maps measurements",
    usedWords: () => "",
    words: /\bproperty maps?\b|\bmeasurements?\b/i,
    objects: [],
  },
] as LimitDef[]);

export const LIMIT_BY_KEY: ReadonlyMap<string, LimitDef> = new Map(LIMITS.map((l) => [l.key, l]));

/** Per plan, from the catalog production runs (scripts/gen-plan-limits.mjs). */
interface PlanLimitRow { name: string; product: string | null; kind: string; by_tier: Record<string, number | null>; availability: string }
export const PLAN_LIMITS: Readonly<Record<string, PlanLimitRow>> = (PLAN_LIMITS_JSON as unknown as { limits: Record<string, PlanLimitRow> }).limits;

// -- which question is about the plan, usage and limits --------------------------------------
//
// Narrow on purpose (19 Nov 2026): the question must ASK about this business's own numbers. The 16 Nov draft
// matched any "my plan" or "limit" and took 43 owner questions from their How To in the question bank ("upgrade my
// plan", "limit how far ahead customers can book", "where are my sending limits", "download my bill"). A how-do-I,
// a where-is, a command and a question about what happens are the How To's; only a question about the number is this.

/** The question asks about the business's state: it starts with what / which / when / am I / how many / is there / do I have / can I connect. */
const ASKS_STATE = /^\s*(what|what'?s|which|when|am i|are we|how many|how much|how close|is there|are there|do i have|do we have|have i got|can i (connect|add|have|link)|could i (connect|add|have|link))\b/i;

/** A limit question: "how many ... can I", "is there a limit", "am I near my limit", "how much ... left". */
export const LIMIT_Q = /\b(limits?|limited|maximum|max|cap|capped|allowance|quota)\b|^\s*how many\b[^?.]{0,60}\b(can|could|may|am i allowed|do i get|does my plan|is my plan|allowed|included|at (1|one|a) time|at once)\b|^\s*how (much|many)\b[^?.]{0,40}\b(left|remaining)\b|^\s*(am i|are we) (near|close to|at|over|out of|running out of|running low on)\b|^\s*how close am i\b|^\s*(can|could) i (connect|add|have|link) (more|another|over|one more)\b/i;

/** The whole account: "what am I signed up for", "what are my plans and usage", "when does my subscription renew". */
export const ACCOUNT_Q = /^\s*what (am i|are we|is my business|do i|do we) (signed up|subscribed|paying|pay)\b|^\s*(what|which) (are|is) (my|our) (plans?|subscriptions?|limits|plan limits|add-?ons?)\b|^\s*(what|which) (plans?|products?|subscriptions?|add-?ons?) (am i on|are we on|am i signed up for|am i paying for|do i have|do we have|have i got)\b|^\s*when (does|do|will) my (plans?|subscriptions?|billing|bill) (renew|end|change|come)\b|^\s*(am i|are we) (billed |paying |on )?(a )?(monthly|annual|annually|yearly)\b|^\s*what'?s? (is )?included in my (plan|subscription)\b|^\s*how close am i to my (plan )?limits\b|\bmy (plans?|subscriptions?) and (my )?(usage|limits)\b/i;

/** "How do I change / upgrade / cancel / buy ...": the How To's, never this. */
export const HOW_TO_CHANGE = /^\s*(how (do|can|should|would) (i|we)|how to|where (do|can|are|is) (i|we|my)|show me how|teach me|help me)\b/i;

/** Not the plan's number: another plan named ("with Standard" is that plan's, the How To's), how a limit works, the shared email service's sending limits, cold email, an import's size. */
const NOT_A_PLAN_NUMBER = /\b(with|on|in|for) (the )?(free|lite|standard|pro|business|payments|enterprise)( plan)?\b|\bwhat happens\b|\bsending limits?\b|\b(daily|per day|a day|today)\b|\bcold\b|\b(import|upload)\b|\bfees?\b|\bcoupons?\b/i;

/** A follow-up that points back at what was just asked ("is there a limit on how many of THESE"). */
const POINTS_BACK = /\b(these|those|them|they|ones|it|that)\b/i;

/** The limit a question names, by its words (most specific first), or null. PURE. */
export function limitKeyIn(text: string, opts: { products?: readonly string[] } = {}): string | null {
  const t = String(text || "");
  // A product named for storage: OLIVER's or ARION's.
  if (LIMIT_BY_KEY.get("oliver_storage")!.words.test(t)) {
    if (/\boliver|invoic|job|customer files?|photos?\b/i.test(t)) return "oliver_storage";
    if (/\barion|website|site|media\b/i.test(t)) return "arion_storage";
    return opts.products?.includes("oliver") && !opts.products?.includes("arion") ? "oliver_storage" : "arion_storage";
  }
  // Posts before networks: "social posts" is the posts a month.
  if (/\bposts?\b|\bposting\b/i.test(t) && !/\b(accounts?|networks?|channels?|profiles?|connected)\b/i.test(t)) return "my_brand_social_posts_month";
  const order = ["my_brand_social_networks", "spark_contacts_included", "spark_texts_month", "spark_emails_month", "oliver_included_users", "flows_active_limit", "spark_sales_pipeline_limit", "spark_sending_domains", "oliver_price_book_items", "oliver_document_templates", "oliver_property_maps", "arion_pages_limit", "arion_websites"];
  for (const k of order) if (LIMIT_BY_KEY.get(k)!.words.test(t)) return k;
  return null;
}

/** The limit IDA Basic's objects point at (a follow-up's subject: "these" after social accounts). PURE. */
export function limitKeyOfObjects(objects: readonly string[], text = ""): string | null {
  for (const o of objects) {
    if (o === "social" || o === "linkedin" || o === "facebook" || o === "instagram" || o === "tiktok" || o === "youtube" || o === "xnet") {
      return /\bposts?\b|\bposting\b/i.test(text) ? "my_brand_social_posts_month" : "my_brand_social_networks";
    }
    const hit = LIMITS.find((l) => l.objects.includes(o));
    if (hit) return hit.key;
  }
  return null;
}

/**
 * Is this a question about the business's own plan, usage or limits? -> { limit: the key it names, or null;
 * limitAsked: a limit question that points back at the conversation ("is there a limit on these") }; null when it
 * is not one (a how-to, a where-is, a command, "what happens when", or a limit word with nothing of ours named). PURE.
 */
export function accountQuestion(text: string, opts: { products?: readonly string[] } = {}): { limit: string | null; limitAsked: boolean } | null {
  const t = String(text || "").trim();
  if (!t || HOW_TO_CHANGE.test(t) || NOT_A_PLAN_NUMBER.test(t)) return null;
  // "My plan for 2027" / "my plan for next year" is the Strategic Business Plan (18 Nov 2026), not the subscription.
  if (/\bplans? for (next year|this year|\d{4})\b/i.test(t)) return null;
  if (ACCOUNT_Q.test(t)) return { limit: null, limitAsked: false };
  if (!ASKS_STATE.test(t) || !LIMIT_Q.test(t)) return null;
  const limit = limitKeyIn(t, opts);
  if (limit) return { limit, limitAsked: false };
  return POINTS_BACK.test(t) ? { limit: null, limitAsked: true } : null;
}

// -- the answer ------------------------------------------------------------------------------

/** What a live count reader gives: what is used, and (when the reader knows it better) the number allowed. */
export interface UsedValue {
  used: number;
  /** The business's number from the reader (SPARK's volume slider via LUMEN /usage); undefined: the entitlement answer's. */
  limit?: number | null;
  /** Bytes, for storage. */
  bytes?: boolean;
  /** "LinkedIn and Facebook". */
  names?: string[];
}

export interface PlanRowLike {
  product: string;
  tier?: string | null;
  status?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean;
  next_change?: { kind: "tier" | "ends"; to_tier?: string | null; at?: string | null } | null;
  source?: string | null;
  volume?: string | null;
  items?: Array<{ name: string; interval?: string | null }>;
}

export interface CatalogPlanLike {
  key: string;
  name?: string;
  pricing?: { monthly_usd?: number | null; annual_usd?: number | null } | null;
  monthly_usd?: number | null;
  /** SPARK volume stops. */
  volume?: string;
  contacts?: number;
  emails?: number;
  texts?: number;
  free?: boolean;
}

export interface FeatureLimitLike { allowed: boolean | null; limit?: number | null; needs?: string | null; availability?: string | null }

export interface AccountSources {
  products: Record<string, { owned?: boolean; tier?: string | null; decided?: boolean }> | null;
  features: Record<string, FeatureLimitLike> | null;
  /** The AI and agent usage line ("12% used this month"), already in words. */
  usageLine?: string | null;
  usageFull?: string | null;
  subscriptions?: (() => Promise<PlanRowLike[]>) | null;
  /** The retail catalog for a product (its plans, or SPARK's volume stops). */
  catalog?: ((product: LimitProduct) => Promise<CatalogPlanLike[]>) | null;
  used?: Partial<Record<string, () => Promise<UsedValue | null>>>;
  business?: string | null;
  now?: number;
}

export const PRODUCT_NAMES: Readonly<Record<string, string>> = Object.freeze({
  arion: "Digital Presence (ARION)", spark: "CRM & Marketing (SPARK)", oliver: "Invoicing & Administration (OLIVER)", stella: "Ledger & Reporting (STELLA)", argus: "Automations (ARGUS)",
});
const SHORT: Readonly<Record<string, string>> = Object.freeze({ arion: "ARION", spark: "SPARK", oliver: "OLIVER", stella: "STELLA", argus: "ARGUS" });
const LADDER = ["lite", "standard", "pro", "business"] as const;

/** "Business", "Payments", "Free". PURE. */
export function tierName(product: string, tier: string | null | undefined): string {
  if (!tier) return "";
  return tierDisplayName(product, tier) || tier;
}

const dateWords = (iso: string | null | undefined): string | null => {
  const t = Date.parse(String(iso || ""));
  return Number.isFinite(t) ? new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : null;
};

/** "billed monthly, renews December 1, 2026". PURE. */
export function billingWords(product: string, row: PlanRowLike | null | undefined): string | null {
  if (!row) return null;
  if (row.source === "entitlement") return "set up for your account, with no bill of its own";
  const parts: string[] = [];
  const iv = (row.items || []).map((i) => String(i.interval || "").toLowerCase()).find(Boolean);
  if (iv === "month") parts.push("billed monthly");
  else if (iv === "year") parts.push("billed yearly");
  const status = String(row.status || "").toLowerCase();
  if (status === "past_due" || status === "unpaid") parts.push("the last payment didn't go through: update your card under Plan & Pricing");
  const at = dateWords(row.next_change?.at || row.current_period_end);
  if (row.next_change?.kind === "ends" || row.cancel_at_period_end) parts.push(at ? `ends ${at}` : "set to end");
  else if (row.next_change?.kind === "tier") parts.push(`changes to ${tierName(product, row.next_change.to_tier || "")}${at ? ` on ${at}` : ""}`);
  else if (status === "trialing") parts.push(at ? `free trial until ${at}` : "on a free trial");
  else if (at) parts.push(`renews ${at}`);
  return parts.length ? parts.join(", ") : null;
}

/** A billing line that is an add-on, not the plan itself ("ARION SEO Authority"). PURE. */
export function addonNames(rows: readonly PlanRowLike[]): string[] {
  const out: string[] = [];
  for (const r of rows) {
    for (const it of r.items || []) {
      const name = String(it.name || "").replace(/\s+-\s+/g, " ").trim();
      if (/\b(seo|leads|cx|booking|bank sync|responder|phone line|shop|agent|extra|storage|add-?on|texts? pack|website)\b/i.test(name) && !out.includes(name)) out.push(name);
    }
  }
  return out;
}

/** The number a plan tier allows, from the catalog table (carried up from the highest tier at or below it). PURE. */
export function numberAt(byTier: Record<string, number | null>, tier: string): number | null | undefined {
  const have = rankOf(tier);
  let best: number | null | undefined;
  let bestRank = 0;
  for (const [t, v] of Object.entries(byTier)) {
    const r = rankOf(t);
    if (r && r <= have && r > bestRank) { best = v; bestRank = r; }
  }
  return best;
}

/** The next plan up with a bigger number (null = no limit), from the catalog table. PURE. */
export function nextTierUp(key: string, tier: string | null | undefined, current: number | null): { tier: string; limit: number | null } | null {
  const row = PLAN_LIMITS[key];
  if (!row || !tier || current === null) return null;
  for (const t of LADDER) {
    if (rankOf(t) <= rankOf(tier)) continue;
    const v = numberAt(row.by_tier, t);
    if (v === undefined) continue;
    if (v === null || v > current) return { tier: t, limit: v };
  }
  return null;
}

const money = (v: number | null | undefined) => (typeof v === "number" && v > 0 ? `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null);
const priceWords = (p: CatalogPlanLike | null | undefined): string | null => {
  if (!p) return null;
  const m = money(p.pricing?.monthly_usd ?? p.monthly_usd);
  const y = money(p.pricing?.annual_usd);
  return m ? (y ? `${m} a month, or ${y} a year` : `${m} a month`) : null;
};

/**
 * Where a limit's plan comes from (the feature catalog's product for the row, platform-api lib/featureCatalog.js
 * decideFeature): the social limits are My Brand's, whose tier platform-api derives from ARION and SPARK
 * (lib/entitlements.js products.my_brand); a row with no product (workflows switched on) is decided by the
 * business's highest plan; every other row by its own product's plan.
 */
const MY_BRAND_KEYS: ReadonlySet<string> = new Set(["my_brand_social_networks", "my_brand_social_posts_month"]);
type ProductsLike = AccountSources["products"];
const ownedTier = (products: ProductsLike, key: string): string | null => {
  const node = products?.[key];
  return node?.owned && node.tier ? String(node.tier).toLowerCase() : null;
};

/** The tier that sets this limit for this business, or null when it is not known. PURE. */
export function tierFor(def: LimitDef, src: Pick<AccountSources, "products">): string | null {
  const p = src.products;
  if (MY_BRAND_KEYS.has(def.key)) {
    const mb = ownedTier(p, "my_brand");
    if (mb) return mb;
    // An entitlement answer without the derived node: ARION's plan, else SPARK's.
    return ownedTier(p, "arion") || ownedTier(p, "spark");
  }
  if (def.product === "argus" && !ownedTier(p, "argus")) {
    let best: string | null = null;
    for (const k of Object.keys(p || {})) {
      if (k === "my_brand") continue;
      const t = ownedTier(p, k);
      if (t && rankOf(t) > rankOf(best)) best = t;
    }
    return best;
  }
  return ownedTier(p, def.product);
}

/** Does the business have what this limit is part of (My Brand: ARION or SPARK)? PURE. */
function ownsFor(def: LimitDef, src: Pick<AccountSources, "products">): boolean {
  const p = src.products;
  if (MY_BRAND_KEYS.has(def.key)) return !!(p?.my_brand?.owned || p?.arion?.owned || p?.spark?.owned);
  if (def.product === "argus") return Object.values(p || {}).some((v) => v?.owned);
  return !!p?.[def.product]?.owned;
}

/** "Your OLIVER Pro plan"; a limit set by more than one product's plan says the plan's name alone ("Your Standard plan"). PURE. */
function planWords(def: LimitDef, tier: string | null): string | null {
  if (!tier) return null;
  if (MY_BRAND_KEYS.has(def.key) || def.product === "argus") return tierDisplayName(null, tier);
  return `${SHORT[def.product]} ${tierName(def.product, tier)}`;
}

/** The way up for one limit, in words, or null. */
async function wayUp(def: LimitDef, tier: string | null, limit: number | null, src: AccountSources): Promise<string | null> {
  if (limit === null) return null;
  // SPARK's contacts, emails and texts follow the volume slider.
  if (def.product === "spark" && (def.key === "spark_contacts_included" || def.key === "spark_emails_month" || def.key === "spark_texts_month")) {
    const field = def.key === "spark_contacts_included" ? "contacts" : def.key === "spark_emails_month" ? "emails" : "texts";
    const stops = src.catalog ? await src.catalog("spark").catch(() => [] as CatalogPlanLike[]) : [];
    const next = stops.filter((s) => typeof s[field] === "number" && (s[field] as number) > limit).sort((a, b) => (a[field] as number) - (b[field] as number))[0];
    if (!next) return null;
    const amount = `${n(next[field] as number)} ${def.many}${def.per ? " a month" : ""}`;
    if (!tier || tier === "lite") {
      const price = priceWords(next);
      return `For more: SPARK Standard ${next.volume} includes ${amount}${price ? ` (${price})` : ""}. Pick it under Plan & Pricing.`;
    }
    return `For more: move the SPARK volume slider to ${next.volume}, which includes ${amount}. The slider under Plan & Pricing shows your new price before anything changes.`;
  }
  const up = nextTierUp(def.key, tier, limit);
  if (!up) return null;
  // A limit set by more than one product's plan names the plan alone and no price (which product moves up is the owner's pick).
  const shared = MY_BRAND_KEYS.has(def.key) || def.product === "argus";
  const priced = !shared || (MY_BRAND_KEYS.has(def.key) && !!ownedTier(src.products, "arion"));
  const plan = shared ? `a ${tierDisplayName(null, up.tier)} plan` : planWords(def, up.tier);
  const plans = priced && src.catalog ? await src.catalog(def.product).catch(() => [] as CatalogPlanLike[]) : [];
  const price = priceWords(plans.find((p) => String(p.key).toLowerCase() === up.tier));
  const what = up.limit === null ? `has no limit on ${def.many}` : `includes ${count(up.limit, def.one, def.many)}${def.per ? " a month" : ""}`;
  const where = MY_BRAND_KEYS.has(def.key) && priced ? `${plan} (ARION ${tierDisplayName("arion", up.tier)}${price ? `, ${price}` : ""})` : `${plan}${price ? ` (${price})` : ""}`;
  return `For more: ${where} ${what}. Change it under Plan & Pricing.`;
}

async function readUsed(key: string, src: AccountSources): Promise<UsedValue | null> {
  const r = src.used?.[key];
  if (!r) return null;
  try { return await r(); } catch { return null; }
}

export interface LimitLine {
  key: string;
  label: string;
  /** The plan's number; null = no limit; undefined = not known. */
  limit: number | null | undefined;
  used: UsedValue | null;
  tier: string | null;
  allowed: boolean | null;
  needs: string | null;
}

/** One limit for this business: the plan's number, what is used, the plan. */
export async function limitLine(def: LimitDef, src: AccountSources): Promise<LimitLine> {
  const f = src.features?.[def.key] || null;
  const used = await readUsed(def.key, src);
  const tier = tierFor(def, src);
  let limit: number | null | undefined = f && f.allowed === true ? (typeof f.limit === "number" ? f.limit : f.limit === null || !("limit" in f) ? null : undefined) : undefined;
  // SPARK's paid plans: the volume slider's number (LUMEN /usage), which the catalog row leaves to "the volume picked".
  if (used && typeof used.limit === "number" && used.limit >= 0 && used.limit < Number.MAX_SAFE_INTEGER) limit = used.limit;
  if (limit === undefined && tier && PLAN_LIMITS[def.key] && f?.allowed !== false) {
    const v = numberAt(PLAN_LIMITS[def.key].by_tier, tier);
    if (v !== undefined && def.product !== "spark") limit = v;
  }
  return { key: def.key, label: def.label, limit, used, tier, allowed: f ? f.allowed : null, needs: f?.needs ?? null };
}

const usedText = (def: LimitDef, u: UsedValue): string => (u.bytes ? `You're using ${gbWords(u.used)}` : def.usedWords(u.used));

export interface AccountAnswer {
  text: string;
  /** For the conversation: what this answer was about (a follow-up's "these"). */
  objects: string[];
  limit: string | null;
}

/** The answer to one limit question ("how many social media accounts can I connect"). */
export async function limitAnswer(key: string, src: AccountSources): Promise<AccountAnswer> {
  const def = LIMIT_BY_KEY.get(key)!;
  const line = await limitLine(def, src);
  const lines: string[] = [];
  const plan = planWords(def, line.tier);
  const owned = ownsFor(def, src);
  if (line.allowed === false) {
    lines.push(`${cap(def.many)} aren't part of your plan yet. They come with ${line.needs || `a ${SHORT[def.product]} plan`}; add it under Plan & Pricing.`);
    return { text: lines.join("\n"), objects: [...def.objects.slice(0, 1)], limit: key };
  }
  if (line.limit === null) lines.push(`Your ${plan || "plan"} plan ${def.unlimited}.`);
  else if (typeof line.limit === "number") lines.push(`Your ${plan || "plan"} plan ${def.allows(line.limit)}.`);
  else if (!owned && src.products) lines.push(`You don't have ${SHORT[def.product]} yet, so there's no ${def.many} number on your account. ${SHORT[def.product]}'s plans are under Plan & Pricing.`);
  else lines.push(`I couldn't read your plan's number for ${def.many} just now. Plan & Pricing shows every limit.`);
  const u = line.used;
  if (u) {
    const said = usedText(def, u);
    const names = u.names?.length ? ` (${listWords(u.names)})` : "";
    if (typeof line.limit === "number") {
      const left = line.limit - u.used;
      if (u.bytes) lines.push(`${said} of ${n(line.limit)} GB (${Math.min(100, Math.round((u.used / (line.limit * 1024 ** 3)) * 100))}%).`);
      else if (left > 0) lines.push(`${said}${names}, so ${n(left)} more ${left === 1 ? "fits" : "fit"}${def.per ? " this month" : ""}.`);
      else if (left < 0) lines.push(`${said}${names}: that's more than your plan's number${def.per ? " for this month" : ""}.`);
      else lines.push(`${said}${names}: that's your plan's full number${def.per ? " for this month" : ""}.`);
    } else if (said) lines.push(`${said}${names}.`);
  }
  if (typeof line.limit === "number") {
    const up = await wayUp(def, line.tier, line.limit, src);
    if (up) lines.push(up);
  }
  return { text: lines.join("\n"), objects: [...def.objects.slice(0, 1)], limit: key };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const listWords = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The whole account: each plan and its billing, add-ons, the usage meter, every limit with used of allowed, and the way up where one is near. */
export async function accountAnswer(src: AccountSources): Promise<AccountAnswer> {
  const lines: string[] = [];
  const owned = Object.entries(src.products || {}).filter(([k, v]) => v?.owned && PRODUCT_NAMES[k]);
  let rows: PlanRowLike[] = [];
  if (src.subscriptions) { try { rows = await src.subscriptions(); } catch { rows = []; } }
  if (owned.length) {
    lines.push(src.business ? `Here's what ${src.business} is signed up for:` : "Here's what you're signed up for:");
    for (const [k, v] of owned) {
      const mine = rows.filter((r) => String(r.product).toLowerCase() === k);
      const row = mine.find((r) => ["active", "trialing", "past_due"].includes(String(r.status || "active").toLowerCase())) || mine[0] || null;
      const bill = billingWords(k, row);
      const vol = k === "spark" && row?.volume ? ` (${row.volume} volume)` : "";
      lines.push(`- ${PRODUCT_NAMES[k]}: ${tierName(k, v.tier) || "on"}${vol}${bill ? `, ${bill}` : ""}`);
    }
    const adds = addonNames(rows);
    if (adds.length) lines.push(`Add-ons: ${adds.join(", ")}.`);
  } else lines.push("I couldn't read your plans just now. Plan & Pricing shows them.");
  if (src.usageLine) lines.push(`AI and agent usage: ${src.usageLine}.`.replace(/\.\.$/, "."));
  if (src.usageFull) lines.push(src.usageFull);
  // Every limit of a product the business has, with what is used.
  const defs = LIMITS.filter((d) => d.inList && ownsFor(d, src) && (PLAN_LIMITS[d.key]?.availability ?? "live") === "live");
  const got = await Promise.all(defs.map(async (d) => ({ d, line: await limitLine(d, src) })));
  const shown = got.filter(({ line }) => line.allowed !== false && (line.limit !== undefined || line.used));
  if (shown.length) {
    lines.push("", "Your plan limits:");
    const near: Array<{ d: LimitDef; line: LimitLine }> = [];
    for (const { d, line } of shown) {
      const u = line.used;
      const usedPart = u ? (u.bytes ? gbWords(u.used) : n(u.used)) : null;
      const allowPart = line.limit === null ? "no limit" : typeof line.limit === "number" ? (d.unit === "gb" ? `${n(line.limit)} GB` : n(line.limit)) : null;
      lines.push(`- ${line.label}: ${usedPart && allowPart ? (line.limit === null ? `${usedPart}, no limit` : `${usedPart} of ${allowPart}`) : allowPart ? (line.limit === null ? "no limit" : `up to ${allowPart}`) : `${usedPart} used`}`);
      if (u && typeof line.limit === "number" && line.limit > 0 && (u.bytes ? u.used / (line.limit * 1024 ** 3) : u.used / line.limit) >= 0.8) near.push({ d, line });
    }
    for (const { d, line } of near) {
      const up = await wayUp(d, line.tier, line.limit as number, src);
      // "Websites (ARION): 12 of 3" is OVER the number, not at it (found clicking Summit on :5173, 19 Nov 2026).
      const cap = line.used?.bytes ? (line.limit as number) * 1024 ** 3 : (line.limit as number);
      const usedNow = line.used ? line.used.used : 0;
      const where = usedNow > cap ? "over" : usedNow >= cap ? "at" : "near";
      lines.push(`${line.label} is ${where} your plan's number.${up ? ` ${up}` : ""}`);
    }
  }
  lines.push("", "To change a plan, see Plan & Pricing, or ask me how to change your plan.");
  return { text: lines.join("\n").replace(/\n{3,}/g, "\n\n"), objects: ["plan"], limit: null };
}

// -- the live counts, read from what each API answers (PURE; the hook does the GETs) ------------

const unwrap = (b: unknown): Record<string, unknown> | null => {
  const o = b && typeof b === "object" ? (b as Record<string, unknown>) : null;
  return o && o.data && typeof o.data === "object" && !Array.isArray(o.data) ? (o.data as Record<string, unknown>) : o;
};
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null);

/** Social networks connected: the distinct platforms with an active connection (platform-api's own count). */
export function usedFromConnections(conns: ReadonlyArray<{ platform: string; status: string }> | null | undefined): UsedValue | null {
  if (!Array.isArray(conns)) return null;
  const NAMES: Record<string, string> = { linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", google: "Google Business Profile" };
  const nets = [...new Set(conns.filter((c) => String(c.status).toLowerCase() === "active").map((c) => String(c.platform).toLowerCase()))];
  return { used: nets.length, names: nets.map((p) => NAMES[p] || p) };
}

/** Social posts this month: posts made since the 1st (LUMEN counts created_at, any status). */
export function usedFromPosts(body: unknown, now: number = Date.now()): UsedValue | null {
  const rows = Array.isArray(body) ? body : Array.isArray((body as { data?: unknown[] })?.data) ? (body as { data: unknown[] }).data : null;
  if (!rows) return null;
  const d = new Date(now);
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  return { used: rows.filter((r) => Date.parse(String((r as Record<string, unknown>).created_at || "")) >= start).length };
}

/** SPARK's month from LUMEN GET /api/v1/usage: contacts, emails and texts with the volume slider's numbers. */
export function usedFromSparkUsage(body: unknown, key: string): UsedValue | null {
  const o = unwrap(body);
  const usage = (o?.usage || null) as Record<string, unknown> | null;
  const limits = (o?.limits || null) as Record<string, unknown> | null;
  if (!usage) return null;
  const pick = key === "spark_contacts_included" ? ["contacts_count", "contacts_max"] : key === "spark_emails_month" ? ["emails_sent", "emails_per_month"] : key === "spark_texts_month" ? ["sms_sent", "sms_per_month"] : null;
  if (!pick) return null;
  const used = num(usage[pick[0]]);
  if (used === null) return null;
  const limit = limits ? num(limits[pick[1]]) : null;
  return { used, ...(limit !== null && limit < Number.MAX_SAFE_INTEGER ? { limit } : {}) };
}

/** OLIVER's counts from GET /tier-limits/usage ({ usage: { seats: { used, limit } } }). */
export function usedFromOliverUsage(body: unknown, kind: "seats" | "pricebook_items"): UsedValue | null {
  const o = unwrap(body);
  const u = (o?.usage as Record<string, { used?: unknown }> | undefined)?.[kind];
  const used = num(u?.used);
  return used === null ? null : { used };
}

/** Storage from ARION GET /arion/sites/storage ({ usedBytes }) or OLIVER GET /tier-limits/storage ({ used_bytes }). */
export function usedFromStorage(body: unknown): UsedValue | null {
  const o = unwrap(body);
  const used = num(o?.usedBytes ?? o?.used_bytes);
  return used === null ? null : { used, bytes: true };
}

/** Workflows switched on, from the business's workflow list. */
export function usedFromFlows(rows: ReadonlyArray<{ status: string }> | null | undefined): UsedValue | null {
  if (!Array.isArray(rows)) return null;
  return { used: rows.filter((r) => String(r.status).toLowerCase() === "active").length };
}
