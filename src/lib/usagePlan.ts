// usagePlan.ts — what Settings → AI and agent usage says
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 sections 1 to 5, agreed with
// Brandon on 21 Oct 2026; it replaced the "Usage plan" screen of
// SCOPE_PLATFORM_AGENTS_2026-10-15 §2.4/§2.7 and, before it, the ARGUS AI Data
// Plan screen). One usage pool for the whole business: every agent, the AI in
// the builders, ARGUS AI answers and the insights' own calls draw from it.
//
// CUSTOMERS NEVER SEE CREDITS. The screen shows a meter ("62% used this
// month"), broken down by agent and by tool. Credits stay our internal unit.
// At 100% work waits until next month or an upgrade; nothing is ever charged
// automatically (the automatic top-up and the credit packs are gone).
//
// PURE: no React, no MSAL, no import.meta, so test/usage-plan.test.mjs reads
// exactly what the page says and sends. Nothing here names a business.
//
// Where the numbers come from (read tolerantly, nothing invented):
//   · the plan          the plan answer's usage_plan (platform-api: tier,
//                       included_tier, used_percent, at_limit, boosts) — Free
//                       comes with any Pro plan, Lite with any Business plan,
//                       Standard / Extra / Max are bought
//   · the meter         oliver-api GET /argus/credits/balance used_percent
//                       (argus.sp_balance, LUMEN migration 205: the month's plan
//                       first, then boosts)
//   · used, by agent    arion-api GET /argus/usage?days=N, shown as each agent's
//                       and each tool's share of the month's pool
//   · what's on sale    oliver-api GET /argus/offers (Stripe's prices by lookup
//                       key, never a number of ours) and POST /argus/checkout
//   · what work costs   arion-api GET /argus/pricing: each kind of work's
//                       typical_credits, from the real cost of past runs (the
//                       usage model, 21 Oct 2026: 1 credit = $0.004 of our
//                       cost, no per-action price), turned into "about N blog
//                       posts a month"
import {
  AGENT_COMING_SOON, AGENT_FEATURE_KEY, AGENT_KEYS, AGENT_NAME, AGENT_PRODUCT, ROLES, SWITCH_ON_CONTACT_WORDS,
  agentTrial, trialEndedWords, trialWords,
  type AgentKey,
} from "./team";

export const USAGE_PLAN_ROUTE = "/app/settings/usage-plan";
/** The deleted ARGUS AI Data Plan screen's address; App.tsx sends it here. */
export const OLD_DATA_PLAN_ROUTE = "/app/settings/argus-data-plan";

export const USAGE_PLAN_TITLE = "AI and agent usage";
export const USAGE_PLAN_INTRO =
  "One pool for your whole business. Every agent, the AI in your builders, IDA Advanced and your insights use it. IDA Basic, the free help in the Ask IDA bubble, costs nothing. At 100% work waits until the month starts again or you add more. Nothing is ever charged automatically.";

// ── the plan ────────────────────────────────────────────────────────────────

export type UsagePlanKey = "free" | "lite" | "standard" | "extra" | "max";
export const USAGE_PLANS: ReadonlyArray<{ key: UsagePlanKey; name: string; featureKey: string; times: string; comesWith: string | null }> = Object.freeze([
  { key: "free", name: "Free", featureKey: "usage_plan_free", times: "1x", comesWith: "Comes with every Pro plan" },
  { key: "lite", name: "Lite", featureKey: "usage_plan_lite", times: "1.5x", comesWith: "Comes with every Business plan" },
  { key: "standard", name: "Standard", featureKey: "usage_plan_standard", times: "3x", comesWith: null },
  { key: "extra", name: "Extra", featureKey: "usage_plan_extra", times: "6x", comesWith: null },
  { key: "max", name: "Max", featureKey: "usage_plan_max", times: "15x", comesWith: null },
]);

interface FeatureLike { allowed: boolean | null; needs?: string | null; terms?: Record<string, number | null> | null }
/** payload.agents[<agent>] (bought, allowed, needs, included, price_cents), or a features entry from an older server. */
interface AgentAnswerLike extends FeatureLike { bought?: boolean | null; trial_ends_at?: string | null; included?: boolean | null; price_cents?: number | null }

const PLAN_KEYS = USAGE_PLANS.map((p) => p.key) as readonly string[];
/** "pro" was the old name of Extra (renamed 21 Oct 2026). */
const planKeyOf = (raw: unknown): UsagePlanKey | null => {
  const k = String(raw || "").toLowerCase();
  const key = k === "pro" ? "extra" : k;
  return PLAN_KEYS.includes(key) ? (key as UsagePlanKey) : null;
};

/**
 * The plan this business is on: the plan answer's usage_plan.tier; else the
 * highest usage_plan_* row the plan answer allows; else the name the balance
 * reports; else none ("Not set yet", never guessed).
 */
export function currentPlan(
  features: Record<string, FeatureLike> | null | undefined,
  balancePlan?: string | null,
  usagePlanTier?: string | null,
): { key: UsagePlanKey | null; name: string } {
  const answered = planKeyOf(usagePlanTier);
  if (answered) return { key: answered, name: USAGE_PLANS.find((p) => p.key === answered)!.name };
  const allowed = USAGE_PLANS.filter((p) => features?.[p.featureKey]?.allowed === true);
  if (allowed.length) {
    const top = allowed[allowed.length - 1];
    return { key: top.key, name: top.name };
  }
  const m = /usage_plan_([a-z]+)/.exec(String(balancePlan || "").toLowerCase());
  const fromBalance = m ? planKeyOf(m[1]) : null;
  if (fromBalance) return { key: fromBalance, name: USAGE_PLANS.find((p) => p.key === fromBalance)!.name };
  return { key: null, name: "Not set yet" };
}

/** oliver-api GET /argus/credits/balance. The numbers are internal; the screen reads used_percent. */
export interface CreditBalance {
  granted: number;
  used: number;
  remaining: number;
  plan: string | null;
  renewal_date: string | null;
  used_month?: number;
  plan_credits?: number;
  carry_credits?: number;
  carry_left?: number;
  used_percent?: number | null;
}

/** The plan answer's usage_plan node (platform-api lib/agents.js buildUsagePlan). */
export interface UsagePlanAnswer {
  tier?: string | null;
  included_tier?: string | null;
  credits_month?: number | null;
  used_percent?: number | null;
  at_limit?: boolean | null;
  boosts?: Array<{ plan_key: string; credits: number; expires_at: string | null }>;
  role_daily_cap?: number | null;
}

/** The share used this month, whole percent, from the meter or the plan answer; null when neither says. Pure. */
export function usedPercent(b: CreditBalance | null | undefined, plan?: UsagePlanAnswer | null): number | null {
  const fromBalance = b && typeof b.used_percent === "number" && Number.isFinite(b.used_percent) ? b.used_percent : null;
  const fromPlan = plan && typeof plan.used_percent === "number" && Number.isFinite(plan.used_percent) ? plan.used_percent : null;
  const v = fromBalance ?? fromPlan;
  return v === null ? null : Math.max(0, Math.min(100, Math.round(v)));
}

/** No pool at all: the business has no AI features (below Pro). Pure. */
export function hasNoPool(b: CreditBalance | null | undefined, plan?: UsagePlanAnswer | null): boolean {
  if (plan && plan.tier === null && plan.included_tier === null) return true;
  if (b && typeof b.plan_credits === "number" && typeof b.carry_credits === "number") return b.plan_credits + b.carry_credits <= 0 && (b.used_month || 0) <= 0;
  return false;
}

export const NO_AI_WORDS = "AI features and agents come with Pro. Move up to Pro in Plan & Pricing to use them.";
export const UNREAD_WORDS = "We couldn't read your usage just now.";

/** "62% used this month" — or what we couldn't read, never a 0 we don't know. Never a credit count. */
export function usedWords(b: CreditBalance | null | undefined, plan?: UsagePlanAnswer | null): string {
  if (hasNoPool(b, plan)) return NO_AI_WORDS;
  const p = usedPercent(b, plan);
  if (p === null) return UNREAD_WORDS;
  return `${p}% used this month`;
}

/** At 100%: work waits; nothing is charged. null below 100%. */
export function usageFullWords(b: CreditBalance | null | undefined, plan?: UsagePlanAnswer | null): string | null {
  if (hasNoPool(b, plan)) return null;
  const full = (b && Number.isFinite(b.remaining) && b.remaining <= 0) || plan?.at_limit === true || usedPercent(b, plan) === 100;
  return full
    ? "This month's AI and agent usage is used up. Work waits until the month starts again, or until you add a boost or a bigger plan. Nothing is charged automatically."
    : null;
}

/** The boosts the business holds: "Boost 20x: good until 19 Jan 2027". Pure. */
export function boostLines(plan?: UsagePlanAnswer | null): string[] {
  return (plan?.boosts || []).map((b) => {
    const name = String(b.plan_key || "").replace(/^boost_/, "");
    const until = b.expires_at ? dayMonthYear(b.expires_at) : null;
    return `Boost ${name}${until ? `: good until ${until}` : ""}`;
  });
}

function dayMonthYear(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/**
 * The per-role daily share (platform-api lib/agents.js roleDailyCap, answered
 * as usage_plan.role_daily_cap): about twice a role's even share of the
 * month, so one busy role never empties the pool the chat needs. Said as a
 * share of the month, never in credits. null (the line is hidden) when the
 * plan answer has no such number.
 */
export function roleDailyCapWords(cap: unknown, creditsMonth?: unknown): string | null {
  if (typeof cap !== "number" || !Number.isFinite(cap) || cap <= 0) return null;
  const month = typeof creditsMonth === "number" && Number.isFinite(creditsMonth) && creditsMonth > 0 ? creditsMonth : null;
  const share = month ? Math.max(1, Math.round((cap / month) * 100)) : null;
  return share
    ? `Each role may use about ${share}% of the month's usage in a day; past that it waits for tomorrow, so one busy role never empties the pool.`
    : "Each role has a daily share of the month's usage; past that it waits for tomorrow, so one busy role never empties the pool.";
}

/** The number of days of usage that make up "this month" (the 1st through today). */
export function daysThisMonth(now: Date = new Date()): number {
  return Math.max(1, now.getDate());
}

/** A whole-number share of the pool: "30%", or "under 1%" for a little. Pure. */
export function shareWords(part: number, pool: number | null | undefined): string | null {
  if (!pool || !Number.isFinite(pool) || pool <= 0 || !Number.isFinite(part) || part <= 0) return null;
  const p = (part / pool) * 100;
  return p < 1 ? "under 1%" : `${Math.round(p)}%`;
}

// ── what typical work uses (section 4) ──────────────────────────────────────

/** The kinds of work the page counts for each plan, by their price-list rows. */
export const TYPICAL_WORK: ReadonlyArray<{ action: string; noun: string }> = Object.freeze([
  { action: "arion.content_draft", noun: "blog posts" },
  { action: "spark.campaign_agent_draft", noun: "campaign drafts" },
  { action: "spark.responder_draft", noun: "inquiry replies" },
]);

/**
 * "Standard covers about 1,000 blog posts, or 1,500 campaign drafts, or 3,000
 * inquiry replies a month." From the plan's monthly usage and what each kind
 * of work typically uses (typical_credits: the real cost of past runs, the
 * usage model of 21 Oct 2026); a kind of work with no history yet is left
 * out; null when nothing can be said. Never a per-action price. Pure.
 */
export function coversWords(planName: string, creditsMonth: number | null | undefined, prices: Array<{ action_type: string; typical_credits?: number | string | null }>): string | null {
  if (!creditsMonth || !Number.isFinite(creditsMonth) || creditsMonth <= 0) return null;
  const parts: string[] = [];
  for (const w of TYPICAL_WORK) {
    const per = Number(prices.find((p) => p.action_type === w.action)?.typical_credits);
    if (!Number.isFinite(per) || per <= 0) continue;
    parts.push(`${Math.floor(creditsMonth / per).toLocaleString("en-US")} ${w.noun}`);
  }
  if (!parts.length) return null;
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", or ")}, or ${parts[parts.length - 1]}`;
  return `${planName} covers about ${list} a month.`;
}

// ── before a big job (the usage model, 21 Oct 2026) ─────────────────────────

/** The big jobs that say their share of the month before they start, by the kind of work the server logs. */
export const BIG_JOBS: Readonly<Record<string, { action: string; name: string }>> = Object.freeze({
  site_build: { action: "site_initial_build", name: "A full site build" },
});

/**
 * "A full site build uses about 12% of your monthly AI usage." From arion-api
 * GET /argus/expected-share (that kind of job's average REAL cost, as a share
 * of this business's month). With no history yet it says so instead of a
 * number; with no pool (below Pro) or nothing read it says nothing. Never a
 * credit count. Pure.
 */
export function jobShareWords(jobName: string, share: { percent?: number | null; basis?: string | null } | null | undefined): string | null {
  if (!share) return null;
  const p = share.percent;
  if (share.basis === "history" && typeof p === "number" && Number.isFinite(p) && p > 0) {
    return `${jobName} uses about ${Math.round(p)}% of your monthly AI usage.`;
  }
  if (share.basis === "no_history") {
    return `${jobName} uses some of your monthly AI usage. We'll show how much once there are a few to go by.`;
  }
  return null;
}

/** The plan's monthly credits from the catalog terms in the plan answer's features. */
export function planCredits(features: Record<string, FeatureLike> | null | undefined, key: UsagePlanKey): number | null {
  const n = features?.[`usage_plan_${key}`]?.terms?.credits_month;
  return typeof n === "number" && n > 0 ? n : null;
}

export const BOOST_DAYS = 90;
export const AT_100_WORDS = "At 100%, work waits until the month starts again or until you add more. Nothing is ever charged automatically.";
export const BOOST_TERMS_WORDS = `A boost adds usage for ${BOOST_DAYS} days from the day you buy it, and it is used after your monthly plan runs out.`;

// ── used, by agent and by role (internal credits, shown as shares of the pool) ──

/**
 * Each metered kind of work → the role that does it (a role key from
 * lib/team.ts ROLES), or the agent alone when no single role owns it. A kind
 * not listed is "Other work" (the website builder's edits, the image studio).
 */
export const ACTION_ROLE: Readonly<Record<string, string>> = Object.freeze({
  "arion.content_draft": "arion.blog",
  "arion.topic_selection": "arion.blog",
  "arion.content_quality_scan": "arion.blog",
  "arion.social_copy": "arion.social",
  "arion.review_reply": "arion.reviews",
  "my_brand.review_reply": "arion.reviews",
  "spark.campaign_agent_draft": "spark.bulk",
  "spark.campaign_agent_scan": "spark.bulk",
  "spark.email_body_generate": "spark.bulk",
  "spark.subject_lines": "spark.bulk",
  "spark.improve_copy": "spark.bulk",
  "spark.subject_ab_autopilot": "spark.bulk",
  "spark.responder_classify": "oliver.assistant",
  "spark.responder_draft": "oliver.assistant",
  "spark.responder_quote_draft": "oliver.assistant",
  "argus.reply_voice_rewrite": "oliver.assistant",
  "oliver.qtc_agent_draft": "oliver.outreach",
  "oliver.insight_report": "agent:oliver",
  "il.judge": "agent:argus",
  "il.chat_extract": "agent:argus",
});

export interface UsageByAction {
  action_type: string;
  credits_spent: number | string | null;
  call_count?: number | string | null;
  /** Phase A's meter columns, when the usage answer groups by them: they win over the kind of work. */
  agent_key?: string | null;
  role_key?: string | null;
}

/** The role a metered row belongs to: the ledger's role_key first, then the kind of work. */
export function roleOfUsage(r: Pick<UsageByAction, "action_type" | "agent_key" | "role_key">): string | undefined {
  const role = String(r.role_key || "").trim();
  if (role && ROLES.some((x) => x.key === role)) return role;
  const agent = String(r.agent_key || "").trim();
  if (agent && (AGENT_KEYS as readonly string[]).includes(agent)) return `agent:${agent}`;
  if (ACTION_ROLE[r.action_type]) return ACTION_ROLE[r.action_type];
  // ARGUS AI: every stage of a Research answer (classify, write, search) is the research role's.
  if (/^argus\.research(\.|_|$)/.test(r.action_type)) return "argus.research";
  return undefined;
}
export interface PriceRow { action_type: string; description: string | null }

export interface AgentUsage {
  agent: AgentKey;
  name: string;
  credits: number;
  roles: Array<{ key: string; name: string; credits: number }>;
}

export interface UsageSummary {
  total: number;
  agents: AgentUsage[];
  /** Work no agent role does, named by its price row's description ("Other work" when it has none). */
  other: Array<{ words: string; credits: number }>;
}

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

/** The metered rows, placed on the agents and roles that did the work. Agents with nothing used are left out. */
/**
 * What an owner reads for a usage line that is not an agent's job (D-PBP-S2-USAGEPLAN-UI, 29 Nov 2026): the price
 * table's descriptions are written for us ("ARGUS does it - one model step of the loop (Claude Sonnet 5.5 or Haiku 5.5)",
 * "... (IDA Ultra). ~$0.07/run") and were shown as they are. Owners see IDA's work in plain words, never a model's name,
 * an internal name or a cost per run, as Settings > IDA > Usage and limits does. PURE.
 */
export const OWNER_USAGE_WORDS: Readonly<Record<string, string>> = Object.freeze({
  "argus.do_il_job": "IDA doing work you asked for",
  "argus.do_route": "IDA doing work you asked for",
  "argus.do_step": "IDA doing work you asked for",
  "argus.do_summary": "IDA's daily summary",
  "il.argus_ask_job": "IDA doing work you asked for",
  "argus.research_answer": "IDA answering from your business and the web",
  "argus.research_route": "IDA answering from your business and the web",
  "argus.research_search": "IDA answering from your business and the web",
  "argus.reply_voice_rewrite": "Website chat answers in your voice",
  "ida.business_plan_words": "Writing your Strategic Business Plan",
  "ida.connected_ai_read": "Your AI app: IDA looked something up",
  "ida.connected_ai_work": "Your AI app: IDA did work you asked for",
  "ida.voice_speak": "IDA's spoken answers",
  "il.chat_extract": "IDA's own checks",
  "il.judge": "IDA's own checks",
  "my_brand.video_generate": "My Brand: video clips for reels",
});
const INTERNAL_WORDS = /\b(claude|sonnet|haiku|opus|gpt|openai|chatgpt|grok|gemini|llama|mistral|azure|brave|vendor|model|loop|peg|intelligence layer|IL|ARGUS|credits?|per run|\/run)\b/i;
export function ownerUsageWords(actionType: string | null | undefined, description: string | null | undefined): string {
  const known = OWNER_USAGE_WORDS[String(actionType || "")];
  if (known) return known;
  let d = String(description || "").trim();
  // A parenthesis that names a model, a vendor or a cost, a "~$0.07/run", and a trailing "- Haiku class 1cr" go.
  d = d.replace(/\s*\([^)]*\)/g, (m) => (INTERNAL_WORDS.test(m) || /\$/.test(m) ? "" : m))
    .replace(/\s*~?\$\d[\d.,]*\s*(\/|per)\s*run\.?/gi, "")
    .replace(/\s+-\s+[^-]*\b\d+\s*cr\b.*$/i, "")
    .replace(/\s+\./g, ".").trim();
  if (!d || INTERNAL_WORDS.test(d)) return "Other IDA work";
  return d;
}

export function usageByAgent(rows: UsageByAction[] | null | undefined, prices: PriceRow[] = []): UsageSummary {
  const agents = new Map<AgentKey, AgentUsage>();
  const other = new Map<string, number>();
  let total = 0;
  for (const r of rows || []) {
    const credits = n(r.credits_spent);
    if (credits <= 0) continue;
    total += credits;
    const target = roleOfUsage(r);
    const role = target && !target.startsWith("agent:") ? ROLES.find((x) => x.key === target) : null;
    const agentKey = (role?.agent || (target?.startsWith("agent:") ? target.slice(6) : null)) as AgentKey | null;
    if (!agentKey || !(AGENT_KEYS as readonly string[]).includes(agentKey)) {
      const words = ownerUsageWords(r.action_type, prices.find((p) => p.action_type === r.action_type)?.description || "");
      other.set(words, (other.get(words) || 0) + credits);
      continue;
    }
    const a = agents.get(agentKey) || { agent: agentKey, name: AGENT_NAME[agentKey], credits: 0, roles: [] };
    a.credits += credits;
    const roleKey = role ? role.key : "";
    const roleName = role ? role.name : "Other work";
    const slot = a.roles.find((x) => x.key === roleKey);
    if (slot) slot.credits += credits;
    else a.roles.push({ key: roleKey, name: roleName, credits });
    agents.set(agentKey, a);
  }
  const list = [...agents.values()].sort((x, y) => AGENT_KEYS.indexOf(x.agent) - AGENT_KEYS.indexOf(y.agent));
  for (const a of list) a.roles.sort((x, y) => y.credits - x.credits);
  return {
    total,
    agents: list,
    other: [...other.entries()].map(([words, credits]) => ({ words, credits })).sort((x, y) => y.credits - x.credits),
  };
}


// ── what is on sale (oliver-api GET /argus/offers, POST /argus/checkout) ────

export const OFFERS_PATH = "/argus/offers";
export const CHECKOUT_PATH = "/argus/checkout";

export type OfferKind = "boost" | "usage_plan" | "agent" | "sales";
export interface Offer {
  kind: OfferKind;
  key: string;
  price_cents: number | null;
  interval: string | null;
  on_sale: boolean;
  refused?: { code: string; message: string };
}
export interface Offers { items: Offer[]; agent_prices?: { first_cents: number | null; additional_cents: number | null } }

/** One offer from the list, or null. Pure. */
export function offerOf(offers: Offers | null | undefined, kind: OfferKind, key: string): Offer | null {
  return (offers?.items || []).find((o) => o.kind === kind && o.key === key) || null;
}

/** The body a purchase sends: one kind and one key the checkout knows (anything else is refused before it is sent). */
export function checkoutBody(kind: OfferKind, key: string): { kind: OfferKind; key: string } | null {
  const keys: Record<OfferKind, readonly string[]> = {
    boost: ["20x", "50x"], usage_plan: ["standard", "extra", "max"],
    agent: AGENT_KEYS as readonly string[], sales: ["essentials", "growth", "authority"],
  };
  return keys[kind] && keys[kind].includes(key) ? { kind, key } : null;
}

export function fmtUsd(cents: number): string {
  return cents % 100 === 0 ? `$${(cents / 100).toLocaleString("en-US")}` : `$${(cents / 100).toFixed(2)}`;
}

/** "$29 a month" / "$199 one time" from an offer's Stripe price; null when it has none. Pure. */
export function priceWords(o: Offer | null | undefined): string | null {
  if (!o || typeof o.price_cents !== "number") return null;
  return o.interval ? `${fmtUsd(o.price_cents)} a ${o.interval}` : `${fmtUsd(o.price_cents)} one time`;
}

/** The boosts on sale: how much more each adds, in the pool's own measure. */
export const BOOSTS: ReadonlyArray<{ key: "20x" | "50x"; name: string; words: string }> = Object.freeze([
  { key: "20x", name: "Boost 20x", words: `20 times the Free pool, good for ${BOOST_DAYS} days, used after your monthly plan.` },
  { key: "50x", name: "Boost 50x", words: `50 times the Free pool, good for ${BOOST_DAYS} days, used after your monthly plan.` },
]);

/** The agents' prices, in words: "$10 a month for your first agent, $5 for each after". null until both are read. */
export function agentPriceWords(offers: Offers | null | undefined): string | null {
  const f = offers?.agent_prices?.first_cents;
  const a = offers?.agent_prices?.additional_cents;
  if (typeof f !== "number" || typeof a !== "number") return null;
  return `${fmtUsd(f)} a month for your first agent, ${fmtUsd(a)} for each after. A platform's Business plan includes its own agent and ARGUS.`;
}

// ── the agents' switch-ons (Pro: bought; Business: that platform's agent and ARGUS included) ──

const AGENT_MIN_TIER = "pro";
const RANK: Readonly<Record<string, number>> = Object.freeze({ lite: 1, standard: 2, pro: 3, business: 4, enterprise: 5 });

export type SwitchOnState = "on" | "included" | "trial" | "available" | "needs_plan" | "coming_soon" | "unknown";

export interface ProductNodeLike { owned?: boolean; tier?: string | null; decided?: boolean }

/**
 * Where one agent's switch-on stands, and the words for it.
 *   included     a Business plan includes it (that platform's own agent, or ARGUS)
 *   on           bought (payload.agents says so, or the catalog allows agent_<key>), or on the team by agreement
 *   trial        on its two-week trial (trial_ends_at still ahead)
 *   available    the product is on Pro or above: it can be switched on, at its price
 *   needs_plan   the product is missing or below Pro: what to add first
 *   coming_soon  not released yet (STELLA)
 *   unknown      the plan couldn't be read: nothing is said either way
 */
export function agentSwitchOn(
  agent: AgentKey,
  entry: AgentAnswerLike | null | undefined,
  products: Record<string, ProductNodeLike> | null | undefined,
  onTeam?: boolean | null,
  now: number = Date.now(),
): { state: SwitchOnState; words: string } {
  const name = AGENT_NAME[agent];
  if (AGENT_COMING_SOON.has(agent)) return { state: "coming_soon", words: `${name} is coming soon.` };
  if (entry?.included === true) {
    return { state: "included", words: agent === "argus"
      ? "ARGUS's agent is included with your Business plan."
      : `${name}'s agent is included with your ${name} Business plan.` };
  }
  const trial = agentTrial(entry, now);
  if (trial?.state === "on") return { state: "trial", words: trialWords(agent, trial.endsAt) };
  const out = switchOnWithoutTrial(agent, entry, products, onTeam);
  // A trial that ended without a switch-on says so first.
  return trial && out.state !== "on" ? { ...out, words: `${trialEndedWords(agent, trial.endsAt)} ${out.words}` } : out;
}

function switchOnWithoutTrial(
  agent: AgentKey,
  entry: AgentAnswerLike | null | undefined,
  products: Record<string, ProductNodeLike> | null | undefined,
  onTeam?: boolean | null,
): { state: SwitchOnState; words: string } {
  const name = AGENT_NAME[agent];
  const bought = entry && entry.bought !== undefined ? entry.bought : entry?.allowed === true ? true : null;
  if (bought === true || (bought === null && onTeam === true)) {
    return { state: "on", words: `${name} is switched on. Every one of its roles is yours to switch on or off.` };
  }
  if (!products) return { state: "unknown", words: `We couldn't read your plan just now, so we can't say whether ${name} can be switched on.` };
  if (agent === "argus") {
    const anyPro = Object.values(products).some((p) => p?.owned === true && (RANK[String(p.tier || "").toLowerCase()] || 0) >= RANK[AGENT_MIN_TIER]);
    return anyPro
      ? { state: "available", words: `${name} can be switched on for your business.` }
      : { state: "needs_plan", words: `${name} can be switched on once any of your platforms is on Pro.` };
  }
  const product = AGENT_PRODUCT[agent];
  const node = products[product];
  if (!node || node.decided === false) return { state: "unknown", words: `We couldn't read your plan just now, so we can't say whether ${name} can be switched on.` };
  if (node.owned !== true) return { state: "needs_plan", words: `${name}'s agent works inside ${name}. Add ${name} Pro or above first.` };
  if ((RANK[String(node.tier || "").toLowerCase()] || 0) < RANK[AGENT_MIN_TIER]) {
    return { state: "needs_plan", words: `${name}'s agent can be switched on from ${name} Pro.` };
  }
  return { state: "available", words: `${name} can be switched on for your business.` };
}

/** The line under an agent that is not on, where it can be bought (lib/team.ts, where the agent pages read it too). */
export { SWITCH_ON_CONTACT_WORDS };

/** One line per agent's switch-on feature key, for the test and the page. */
export const AGENT_SWITCH_KEYS: ReadonlyArray<{ agent: AgentKey; featureKey: string }> =
  AGENT_KEYS.map((agent) => ({ agent, featureKey: AGENT_FEATURE_KEY[agent] }));
