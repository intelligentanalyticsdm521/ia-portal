// lib/planLimit.ts - one reader for "your plan is full" from any API, and the way up (PURE).
//
// PLAN_IDA_WORK 3.9, built to walks/MOCKUP_PLAN_LIMITS_2026-11-16.html with each Recommended answer
// (16 Nov 2026). Five limits stop an add once a plan is full (users in OLIVER, social networks,
// social posts a month, ARION and OLIVER storage, SPARK contacts) and SPARK's monthly emails stop a
// send. Every refusal and every "near your limit" note carries ONE shape from the servers
// (lib/planCap.js capShape in each API):
//   { setting, limit, used, unit, wayUp: { kind: addon | volume | upgrade, label, priceMonthly? }, sentence }
// Before this file the screens printed the server's code ("Could not connect instagram:
// social_network_limit_reached", "SPARK API 403: {...}"). Now:
//   - every API client throws a PlanLimitError for a limit refusal, whose message IS the sentence,
//     so any screen that prints err.message prints the plain sentence (never a raw code);
//   - a screen that has the room draws the red box with the way-up buttons (PlanLimitBox);
//   - a "near your limit" note (limit_note on an add's answer) shows as the orange banner on the
//     page the person is on (PlanLimitNotes, fed by publishLimitNote).
//
// The way up names the next plan, what it holds and its price. What each plan holds is getida.ai
// Pricing's (Brandon, 16 Nov 2026: "the correct prices are the IDA retail prices. IDA is the
// software and the features per tier and prices per tier should be reflected there"; read from the
// site build, arion scripts/dev/getida-site/design.mjs, 16 Nov 2026). The PRICES are never typed
// here: they come from the IDA sign-up catalog at run time (oliver-api GET /signup/catalog, the
// Stripe prices sign-up charges and getida.ai shows), or from the server's wayUp.priceMonthly
// (the add-ons' catalog rows). No price known = the button shows without one.
//
// Words shown: American spelling, no em or en dashes, never "tenant" or "credits".

export type CapWayUpKind = "addon" | "volume" | "upgrade";
export interface CapWayUp {
  kind: CapWayUpKind;
  label: string;
  priceMonthly?: number;
  /**
   * The plan the way up must reach, when the next plan is not enough (Portal only, never from a server):
   * a social network the plan does not connect at all (LinkedIn on Free or Standard needs Pro, its catalog
   * row's min_tier). Unset = the next plan.
   */
  toTier?: string;
}
export interface PlanCap {
  setting: string;
  limit: number | null;
  used: number | null;
  unit: string;
  wayUp: CapWayUp;
  sentence: string;
}
export interface PlanLimit {
  /** The server's code (social_network_limit_reached, storage_limit_reached, ...). */
  code: string;
  /** The plain sentence a person reads. */
  sentence: string;
  /** The shared cap shape, when the server sent it. */
  cap: PlanCap | null;
  /** HTTP status, when known. */
  status?: number;
}

/** The refusals that mean "your plan's number is reached" (each API's code). */
export const LIMIT_CODES: ReadonlySet<string> = new Set([
  "social_network_limit_reached", // platform-api, connecting one more social network
  "posts_month_limit_reached",    // LUMEN, a social post past the month's number
  "storage_limit_reached",        // LUMEN Media Library / Image Studio, oliver-api storage
  "STORAGE_LIMIT_REACHED",        // arion-api, a WordPress import
  "over_storage",                 // LUMEN video, AI clip; oliver-api customer files (10 Nov)
  "tier_limit_reached",           // oliver-api: users (kind seats), price book items
  "contact_limit_reached",        // LUMEN, a new SPARK contact
  "email_limit_reached",          // LUMEN, a campaign send past the month's emails (Q12)
]);

/** The words before the old monthly emails refusal (its sentence was in `error` until 16 Nov 2026). */
const OLD_EMAIL_SENTENCE = /^This send goes past the [\d,]+ emails a month your SPARK plan includes\./;

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null));

/** A cap shape read from anything that carries one, or null. PURE. */
export function capFrom(o: unknown): PlanCap | null {
  if (!o || typeof o !== "object") return null;
  const b = o as Record<string, unknown>;
  const sentence = str(b.sentence) || str(b.message);
  if (!sentence || typeof b.wayUp !== "object" || !b.wayUp) return null;
  const w = b.wayUp as Record<string, unknown>;
  const kind = (["addon", "volume", "upgrade"].includes(String(w.kind)) ? String(w.kind) : "upgrade") as CapWayUpKind;
  const wayUp: CapWayUp = { kind, label: str(w.label) };
  const p = num(w.priceMonthly);
  if (p != null && p >= 0) wayUp.priceMonthly = p;
  return { setting: str(b.setting), limit: num(b.limit), used: num(b.used), unit: str(b.unit), wayUp, sentence };
}

/** The code of an error body: { error: "code" } or { error: { code } }. PURE. */
function codeOf(body: Record<string, unknown>): string {
  const e = body.error;
  if (typeof e === "string") return e;
  if (e && typeof e === "object") return str((e as Record<string, unknown>).code);
  return "";
}

/** A plan limit read from an error body, or null when the body is something else. PURE. */
export function planLimitFromBody(body: unknown, status?: number): PlanLimit | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  let code = codeOf(b);
  // The monthly emails refusal before 16 Nov 2026 put its sentence in `error`.
  if (OLD_EMAIL_SENTENCE.test(code)) {
    return { code: "email_limit_reached", sentence: code, cap: null, status };
  }
  if (!LIMIT_CODES.has(code)) return null;
  const errObj = b.error && typeof b.error === "object" ? (b.error as Record<string, unknown>) : null;
  const details = b.details && typeof b.details === "object" ? (b.details as Record<string, unknown>) : null;
  const errDetails = errObj && errObj.details && typeof errObj.details === "object" ? (errObj.details as Record<string, unknown>) : null;
  // The shape sits at the top (LUMEN, platform, oliver), under `cap`, or under details (arion, Image Studio).
  const cap = capFrom(b) || capFrom(b.cap) || capFrom(details) || capFrom(details && details.cap) || capFrom(errDetails);
  const sentence = str(b.message) || (errObj ? str(errObj.message) : "") || (cap ? cap.sentence : "") || (typeof b.details === "string" ? str(b.details) : "");
  if (code === "STORAGE_LIMIT_REACHED") code = "storage_limit_reached";
  if (!sentence) return null;
  return { code, sentence, cap: cap ? { ...cap, sentence: cap.sentence || sentence } : null, status };
}

/** The products whose clients throw `<PRODUCT> API <status>: <body>` (lib/apiErrorMessage). */
const API_PREFIX = /^(?:OLIVER|STELLA|SPARK|ARION|LUMEN|PLATFORM) API (\d+): (.*)$/s;

/**
 * A thrown error that is a plan limit. Its message is the sentence, so every screen that prints
 * err.message prints words, not a code. status / code / body are kept for callers that read them.
 */
export class PlanLimitError extends Error {
  readonly planLimit: PlanLimit;
  readonly status?: number;
  readonly code: string;
  readonly body: unknown;
  constructor(limit: PlanLimit, body?: unknown) {
    super(limit.sentence);
    this.name = "PlanLimitError";
    this.planLimit = limit;
    this.status = limit.status;
    this.code = limit.code;
    this.body = body;
  }
}

/** A plan limit from anything a client threw, or null. PURE. */
export function planLimitFromError(err: unknown): PlanLimit | null {
  if (!err) return null;
  if (err instanceof PlanLimitError) return err.planLimit;
  if (typeof err === "object") {
    const e = err as Record<string, unknown>;
    if (e.planLimit && typeof e.planLimit === "object") return e.planLimit as PlanLimit;
    const st = num(e.status) ?? undefined;
    const fromBody = planLimitFromBody(e.body, st);
    if (fromBody) return fromBody;
  }
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const m = msg.match(API_PREFIX);
  if (!m) return null;
  try {
    return planLimitFromBody(JSON.parse(m[2]), Number(m[1]));
  } catch {
    return null;
  }
}

/** A PlanLimitError from a raw error text (an API client's !res.ok branch), or null. PURE. */
export function planLimitFromText(text: string, status?: number): PlanLimitError | null {
  let body: unknown;
  try { body = JSON.parse(text); } catch { return null; }
  const limit = planLimitFromBody(body, status);
  if (!limit) return null;
  const err = new PlanLimitError(limit, body);
  // The fields oliverApi's errors carry, so a caller that reads them still can.
  const b = body as Record<string, unknown>;
  if (b && typeof b === "object" && b.details !== undefined) (err as PlanLimitError & { details?: unknown }).details = b.details;
  return err;
}

/** The "near your limit" note an add's answer carries (limit_note, top level or under data), or null. PURE. */
export function limitNoteFromBody(body: unknown): PlanCap | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const data = b.data && typeof b.data === "object" && !Array.isArray(b.data) ? (b.data as Record<string, unknown>) : null;
  const meta = b.meta && typeof b.meta === "object" ? (b.meta as Record<string, unknown>) : null;
  for (const n of [b.limit_note, data && data.limit_note, meta && meta.limit_note, b.limitCap, data && data.cap]) {
    const cap = capFrom(n);
    if (cap) return cap;
  }
  return null;
}

// ─── Which product, and the way up ──────────────────────────────────────────

export type LimitProduct = "oliver" | "arion" | "spark";
export type LimitKind = "users" | "networks" | "posts" | "arion_storage" | "oliver_storage" | "contacts" | "emails";

/** Which limit a refusal or note is about, from its setting, else its code and unit. PURE. */
export function limitKindOf(limit: Pick<PlanLimit, "code" | "cap"> | PlanCap): LimitKind | null {
  const cap = "code" in limit ? limit.cap : limit;
  const code = "code" in limit ? limit.code : "";
  const setting = cap?.setting || "";
  const unit = cap?.unit || "";
  if (setting === "CAP_USERS_ENFORCE" || (code === "tier_limit_reached" && unit === "users")) return "users";
  if (setting === "CAP_SOCIAL_NETWORKS_ENFORCE" || code === "social_network_limit_reached") return "networks";
  if (setting === "CAP_SOCIAL_POSTS_ENFORCE" || code === "posts_month_limit_reached") return "posts";
  if (setting === "CAP_OLIVER_STORAGE_ENFORCE") return "oliver_storage";
  if (setting === "CAP_ARION_STORAGE_ENFORCE" || code === "storage_limit_reached" || code === "over_storage") return "arion_storage";
  if (setting === "CAP_SPARK_CONTACTS_ENFORCE" || code === "contact_limit_reached") return "contacts";
  if (code === "email_limit_reached" || unit === "emails a month") return "emails";
  return null;
}

export const PRODUCT_OF: Record<LimitKind, LimitProduct> = {
  users: "oliver", oliver_storage: "oliver", networks: "arion", posts: "arion", arion_storage: "arion", contacts: "spark", emails: "spark",
};
export const PRODUCT_NAME: Record<LimitProduct, string> = { oliver: "OLIVER", arion: "ARION", spark: "SPARK" };

/** Plan & Pricing (Account menu, top right > Business settings > Plan & Pricing), opened at the product's card. */
export const PLAN_PRICING = "/app/settings/plan-pricing";
export function planPricingHref(product: LimitProduct): string {
  return `${PLAN_PRICING}#plan-${product}`;
}
/** Plan & Pricing at the OLIVER add-ons (OLIVER extra users and extra storage; the panel scrolls itself there, OliverAddonsPanel #oliver-addons). */
export const ADDONS_HREF = `${PLAN_PRICING}#oliver-addons`;

/**
 * What each plan holds, per getida.ai Pricing (arion scripts/dev/getida-site/design.mjs, read
 * 16 Nov 2026). Only what the way-up button names; the prices are the catalog's.
 *   ARION and OLIVER storage: Free 1 GB, Standard 10 GB, Pro 50 GB, Business 200 GB
 *   OLIVER users: Free 1, Standard 1, Pro 5, Business 10 (more users $15 a month each, Standard and up)
 *   ARION social: Free 1 network and 10 posts a month; Standard Facebook and Instagram, no monthly
 *     number; Pro adds LinkedIn, TikTok and YouTube (X dropped 16 Nov 2026); Business several accounts per network.
 *     8 Dec 2026 (Brandon, F2; platform-api 216): Social Hub itself is ARION Pro and up, so on Free and
 *     Standard the page shows the lock card before any of these numbers is reached.
 *   SPARK: Free 500 contacts and 1,000 emails a month; paid plans from the volume slider
 */
export const PLAN_HOLDS = Object.freeze({
  storageGb: Object.freeze({ lite: 1, standard: 10, pro: 50, business: 200 } as Record<string, number>),
  users: Object.freeze({ lite: 1, standard: 1, pro: 5, business: 10 } as Record<string, number>),
  networks: Object.freeze({ standard: "Facebook and Instagram", pro: "adds LinkedIn, TikTok and YouTube", business: "several accounts per network" } as Record<string, string>),
  sparkFree: Object.freeze({ contacts: 500, emails: 1000 }),
});

const LADDER = ["lite", "standard", "pro", "business"] as const;
const TIER_WORD: Record<string, string> = { lite: "Free", standard: "Standard", pro: "Pro", business: "Business" };

/** The plan above this one, or null at the top (Business, Enterprise). Unknown reads as Free. PURE. */
export function nextTier(tier: string | null | undefined): string | null {
  const t = String(tier || "lite").toLowerCase();
  if (t === "enterprise") return null;
  const i = LADDER.indexOf((t === "active" ? "standard" : t) as (typeof LADDER)[number]);
  if (i < 0) return "standard";
  return i < LADDER.length - 1 ? LADDER[i + 1] : null;
}

/** "$49.99 a month", "$15 a month" (whole dollars without cents). PURE. */
export function moneyMonth(usd: number | null | undefined): string {
  if (typeof usd !== "number" || !Number.isFinite(usd)) return "";
  const c = Math.round(usd * 100);
  const s = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2);
  return `$${s.replace(/\B(?=(\d{3})+(?!\d))/g, ",")} a month`;
}
const n = (x: number) => x.toLocaleString("en-US");

/** A product's prices a month, from the sign-up catalog (oliver-api GET /signup/catalog). */
export interface PlanPrices {
  /** plan key -> USD a month (oliver / arion: lite standard pro business). */
  plans?: Record<string, number>;
  /** SPARK volume steps in order: { key "5k", contacts, emails, usd }. */
  volumes?: Array<{ key: string; contacts: number | null; emails: number | null; usd: number | null }>;
}

export interface WayUpButton {
  /** The button's words: "Move up to ARION Pro". */
  label: string;
  /** What it holds and its price: "50 GB, $99.99 a month" ("" when nothing is known). */
  detail: string;
  href: string;
  /** The add-on button (dashed). */
  addon?: boolean;
  /** A secondary button (plain, beside the main one). */
  secondary?: boolean;
}

export interface WayUpContext {
  /** The business's plan on the limit's product (lite standard pro business enterprise), or null. */
  tier: string | null;
  /** That product's prices a month (usePlanPrices), or null while not read. */
  prices: PlanPrices | null;
  /** SPARK: the business's volume step ("5k"), when known. */
  volume?: string | null;
}

const join = (...parts: string[]) => parts.filter(Boolean).join(", ");

/** The add-on button from the server's wayUp (an extra user, extra storage). PURE. */
function addonButton(cap: PlanCap | null, product: LimitProduct): WayUpButton | null {
  if (!cap || cap.wayUp.kind !== "addon") return null;
  const label = cap.wayUp.label || "Add more";
  // The extra user is the main button on Team (solid); extra storage is the dashed add-on button.
  // OLIVER's add-ons are their own panel on Plan & Pricing; ARION's extra storage is bought at the ARION card.
  return { label, detail: moneyMonth(cap.wayUp.priceMonthly), href: product === "oliver" ? ADDONS_HREF : planPricingHref(product), addon: !(product === "oliver" && /user|crew/i.test(label)) };
}

/**
 * The buttons the box and the banner show, in the mockup's order. PURE.
 *   users        Pro: Add an extra user ($15), or Add a crew-only member ($4.99) when a crew member with no business login is the one that does not fit, + See OLIVER plans (Business: 10 users, price);
 *                Free: See OLIVER plans (Standard price, then extra users $15 a month each)
 *   networks     Move up to ARION <next> (what it connects, price)
 *   posts        Move up to ARION Standard (price)
 *   storage      Move up to <product> <next> (GB, price) + Add 100 GB (price), the add-on once sold
 *   contacts     Free: Upgrade to SPARK Standard (1,000 contacts, price); paid: Move to the <next> volume
 *   emails       the same as contacts, in emails
 * At the top plan only the add-on (when there is one) or Plan & Pricing.
 */
export function wayUpButtons(limit: Pick<PlanLimit, "code" | "cap"> | PlanCap, ctx: WayUpContext): WayUpButton[] {
  const kind = limitKindOf(limit);
  const cap = "code" in limit ? limit.cap : limit;
  if (!kind) return [{ label: "See your plan", detail: "", href: PLAN_PRICING }];
  const product = PRODUCT_OF[kind];
  const name = PRODUCT_NAME[product];
  const tier = String(ctx.tier || "lite").toLowerCase();
  const want = String(cap?.wayUp.toTier || "").toLowerCase();
  const rank = (t: string) => LADDER.indexOf((t === "active" ? "standard" : t) as (typeof LADDER)[number]);
  // A way up that names its plan (toTier) goes there when it is above this one; else the next plan.
  const next = want && rank(want) > rank(tier) ? want : nextTier(tier);
  const price = (t: string | null) => (t && ctx.prices?.plans ? moneyMonth(ctx.prices.plans[t]) : "");
  const plansHref = planPricingHref(product);
  const out: WayUpButton[] = [];
  const addon = addonButton(cap, product);

  if (kind === "users") {
    if (addon) {
      out.push({ ...addon, addon: false });
      if (next) out.push({ label: `See ${name} plans`, detail: `${TIER_WORD[next]}: ${join(`${PLAN_HOLDS.users[next]} users`, price(next))}`, href: plansHref, secondary: true });
      return out;
    }
    const extra = cap?.wayUp.priceMonthly;
    return [{ label: `See ${name} plans`, detail: join(next ? `${TIER_WORD[next]} ${price(next)}`.trim() : "", extra != null ? `then extra users ${moneyMonth(extra)} each` : ""), href: plansHref }];
  }

  if (kind === "contacts" || kind === "emails") {
    const what = kind === "contacts" ? "contacts" : "emails";
    const steps = ctx.prices?.volumes || [];
    if (tier === "lite") {
      const first = steps[0];
      const amount = first ? (kind === "contacts" ? first.contacts : first.emails) : null;
      out.push({ label: "Upgrade to SPARK Standard", detail: join(amount != null ? `${n(amount)} ${what}` : "", first ? moneyMonth(first.usd) : ""), href: plansHref });
      return out;
    }
    // The business's step: the one named, else the one whose amount is the plan's number.
    const i = ctx.volume
      ? steps.findIndex((s) => s.key === ctx.volume)
      : steps.findIndex((s) => cap?.limit != null && (kind === "contacts" ? s.contacts : s.emails) === cap.limit);
    const up = i >= 0 ? steps[i + 1] : null;
    if (up) {
      const amount = kind === "contacts" ? up.contacts : up.emails;
      out.push({ label: `Move to the ${up.key} volume`, detail: join(amount != null ? `${n(amount)} ${what}` : "", moneyMonth(up.usd)), href: plansHref });
    } else {
      out.push({ label: "Choose a bigger volume", detail: "", href: plansHref });
    }
    return out;
  }

  // ARION networks, posts; ARION and OLIVER storage.
  if (next) {
    let holds = "";
    if (kind === "networks") holds = PLAN_HOLDS.networks[next] || "";
    if (kind === "arion_storage" || kind === "oliver_storage") holds = `${PLAN_HOLDS.storageGb[next]} GB`;
    out.push({ label: `Move up to ${name} ${TIER_WORD[next]}`, detail: join(holds, price(next)), href: plansHref });
  }
  if (addon) out.push(addon);
  if (!out.length) out.push({ label: "See your plan", detail: "", href: plansHref });
  return out;
}

/** The social networks refusal's words (platform-api lib/socialOAuth/networkCap.js networkCapMessage, word for word). PURE. */
export function networkCapWords(limit: number): string {
  return `Your plan connects ${limit === 1 ? "1 social network" : `${n(limit)} social networks`}. Disconnect one, or upgrade to connect more.`;
}

/**
 * The red box for a social network the plan does not connect (MOCKUP_PLAN_LIMITS_2026-11-16 section 2:
 * "On Standard, connecting LinkedIn says 'Your plan connects 2 social networks...' with Move up to ARION Pro
 * (adds LinkedIn, TikTok and YouTube, $99.99 a month)"). limit / used = the plan's networks
 * (platform-api GET /social-oauth/connections network_cap); toTier = the plan the network's catalog row needs. PURE.
 */
export function networkPlanLimit({ limit, used, toTier }: { limit: number; used: number; toTier?: string | null }): PlanLimit {
  const sentence = networkCapWords(limit);
  const wayUp: CapWayUp = { kind: "upgrade", label: "Upgrade your plan" };
  if (toTier) wayUp.toTier = String(toTier).toLowerCase();
  return { code: "social_network_limit_reached", sentence, cap: { setting: "CAP_SOCIAL_NETWORKS_ENFORCE", limit, used, unit: "social networks", wayUp, sentence } };
}

/** "1 user left", "100 contacts left", "1.8 GB left", "2 posts left this month", "0 left on ARION Free". PURE. */
export function leftWords(cap: PlanCap, ctx?: { tier?: string | null }): string {
  if (cap.limit == null || cap.used == null) return "";
  const left = Math.max(0, Math.round((cap.limit - cap.used) * 10) / 10);
  const kind = limitKindOf(cap);
  if (kind === "networks" && left === 0) {
    const t = String(ctx?.tier || "").toLowerCase();
    return t ? `0 left on ARION ${TIER_WORD[t] || "your plan"}` : "0 left";
  }
  if (cap.unit === "GB") return `${left} GB left`;
  if (kind === "posts") return `${n(left)} ${left === 1 ? "post" : "posts"} left this month`;
  if (kind === "emails") return `${n(left)} ${left === 1 ? "email" : "emails"} left this month`;
  const one: Record<string, string> = { users: "user", "social networks": "social network", contacts: "contact" };
  const unit = left === 1 ? one[cap.unit] || cap.unit : cap.unit;
  return `${n(left)} ${unit} left`;
}

/**
 * The banner's color step (MOCKUP_PLAN_LIMITS Question 2, Recommended: one start for every limit):
 * orange from 80%, red from 90% and when full; nothing below 80% (the 4 Sep 60% yellow step is
 * gone, so a banner on any screen means you are close). LUMEN services/leadgen/inboxCapacity.bandFor
 * says the same. PURE.
 */
export type LimitBand = "high" | "critical";
export function limitBand(used: number, limit: number | null): LimitBand | null {
  if (limit == null || !Number.isFinite(limit) || limit <= 0) return null;
  // Never rounded up (D-SPARK-BANNER-NO-LEFT-NO-CLOSE, 17 Nov 2026): 398 of 500 is 79.6%, below 80%.
  const pct = (used / limit) * 100;
  if (pct >= 90) return "critical";
  if (pct >= 80) return "high";
  return null;
}

// ─── The near-limit notes of this page view (a tiny store, no React here) ─────

type Listener = () => void;
let notes: PlanCap[] = [];
const listeners = new Set<Listener>();

/** Keep a note from an add's answer for the page to show; the newest per limit wins. */
export function publishLimitNote(cap: PlanCap | null | undefined): void {
  if (!cap || !cap.sentence) return;
  const key = cap.setting || cap.unit;
  notes = [...notes.filter((x) => (x.setting || x.unit) !== key), cap];
  listeners.forEach((l) => l());
}
/** Close a note (the banner's x). */
export function dismissLimitNote(cap: PlanCap): void {
  const key = cap.setting || cap.unit;
  notes = notes.filter((x) => (x.setting || x.unit) !== key);
  listeners.forEach((l) => l());
}
export function limitNotes(): PlanCap[] {
  return notes;
}
export function subscribeLimitNotes(l: Listener): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
/** Read the limit_note off an answer and keep it (every API client calls this on success). */
export function publishLimitNoteFromBody(body: unknown): void {
  const cap = limitNoteFromBody(body);
  if (cap) publishLimitNote(cap);
}
