// usagePlan.ts — what Settings → Usage plan says (scope
// SCOPE_PLATFORM_AGENTS_2026-10-15 §2.4, §2.7). It replaced, and deleted, the
// ARGUS AI Data Plan screen: one business-wide pool of credits (Free,
// Standard, Pro, Max, plus top-ups) that every agent role, every journey
// writing step, every chat answer and ARGUS Research draw from, and the
// agents each business switches on (one per product, from Pro).
//
// PURE: no React, no MSAL, no import.meta, so test/usage-plan.test.mjs reads
// exactly what the page says and sends. Nothing here names a business.
//
// Where the numbers come from (read tolerantly, nothing invented):
//   · the plan          the plan answer's features (usage_plan_free … _max,
//                       platform-api catalog rows, §2.4) when it carries them,
//                       else the plan name the credit balance reports
//   · the credits       oliver-api GET /argus/credits/balance (the canonical
//                       meter: granted, used, remaining, renewal date)
//   · used, by agent    arion-api GET /argus/usage?days=N (the metered calls,
//                       by kind of work). A row that carries the ledger's own
//                       agent_key and role_key (phase A's meter columns) is
//                       placed by them; any other row by the kind of work
//                       (ACTION_ROLE, and argus.research* for Ask ARGUS);
//                       anything else is "Other work", named by its price
//                       row's description
//   · top-ups           oliver-api POST /argus/checkout (Stripe checkout)
//   · agent switch-ons  the plan answer's agent_<key> rows (§2.4); prices are
//                       not set yet, so the button is a "Contact us" line
import {
  AGENT_COMING_SOON, AGENT_FEATURE_KEY, AGENT_KEYS, AGENT_NAME, AGENT_PRODUCT, ROLES, SWITCH_ON_CONTACT_WORDS,
  agentTrial, trialEndedWords, trialWords,
  type AgentKey,
} from "./team";

export const USAGE_PLAN_ROUTE = "/app/settings/usage-plan";
/** The deleted ARGUS AI Data Plan screen's address; App.tsx sends it here. */
export const OLD_DATA_PLAN_ROUTE = "/app/settings/argus-data-plan";

export const USAGE_PLAN_TITLE = "Usage plan";
export const USAGE_PLAN_INTRO =
  "One pool of credits for your whole business. Every agent's roles, every journey step that writes, every chat answer and ARGUS Research use it. When it runs out, every role waits and nothing is spent until you top up or the month starts again.";

// ── the plan ────────────────────────────────────────────────────────────────

export type UsagePlanKey = "free" | "standard" | "pro" | "max";
export const USAGE_PLANS: ReadonlyArray<{ key: UsagePlanKey; name: string; featureKey: string }> = Object.freeze([
  { key: "free", name: "Free", featureKey: "usage_plan_free" },
  { key: "standard", name: "Standard", featureKey: "usage_plan_standard" },
  { key: "pro", name: "Pro", featureKey: "usage_plan_pro" },
  { key: "max", name: "Max", featureKey: "usage_plan_max" },
]);

interface FeatureLike { allowed: boolean | null; needs?: string | null }
/** payload.agents[<agent>] (bought, allowed, needs), or a features entry (allowed, needs) from an older server. */
interface AgentAnswerLike extends FeatureLike { bought?: boolean | null; trial_ends_at?: string | null }

/**
 * The plan this business is on: the plan answer's usage_plan.tier
 * (platform-api reads it from this month's grant); else the highest
 * usage_plan_* row the plan answer allows; else the name the balance reports,
 * when it is one of the four; else unknown (said as "not set yet", never guessed).
 */
export function currentPlan(
  features: Record<string, FeatureLike> | null | undefined,
  balancePlan?: string | null,
  usagePlanTier?: string | null,
): { key: UsagePlanKey | null; name: string } {
  const answered = USAGE_PLANS.find((p) => p.key === String(usagePlanTier || "").toLowerCase());
  if (answered) return { key: answered.key, name: answered.name };
  const allowed = USAGE_PLANS.filter((p) => features?.[p.featureKey]?.allowed === true);
  if (allowed.length) {
    const top = allowed[allowed.length - 1];
    return { key: top.key, name: top.name };
  }
  const raw = String(balancePlan || "").toLowerCase();
  for (const p of [...USAGE_PLANS].reverse()) {
    if (new RegExp(`(^|[^a-z])${p.key}([^a-z]|$)`).test(raw)) return { key: p.key, name: p.name };
  }
  return { key: null, name: "Not set yet" };
}

export interface CreditBalance {
  granted: number;
  used: number;
  remaining: number;
  plan: string | null;
  renewal_date: string | null;
}

/** "1,250 of 2,000 left" — or what we couldn't read, never a 0 we don't know. */
export function creditsLeftWords(b: CreditBalance | null | undefined): string {
  if (!b || !Number.isFinite(b.remaining)) return "We couldn't read your credits just now.";
  if (Number.isFinite(b.granted) && b.granted > 0) return `${b.remaining.toLocaleString("en-US")} of ${b.granted.toLocaleString("en-US")} credits left`;
  return `${b.remaining.toLocaleString("en-US")} credits left`;
}

export function outOfCreditsWords(b: CreditBalance | null | undefined): string | null {
  if (!b || !Number.isFinite(b.remaining) || b.remaining > 0) return null;
  return "You're out of credits. Every role is waiting, and nothing is spent, until you top up or the month starts again.";
}

/**
 * The per-role daily share (platform-api lib/agents.js roleDailyCap, answered
 * as usage_plan.role_daily_cap): about twice a role's even share of the
 * month's credits, so one busy role never empties the pool the chat needs.
 * null (the line is hidden) when the plan answer has no such number.
 */
export function roleDailyCapWords(cap: unknown): string | null {
  if (typeof cap !== "number" || !Number.isFinite(cap) || cap <= 0) return null;
  const n = Math.round(cap);
  return `Each role may spend about ${n.toLocaleString("en-US")} ${n === 1 ? "credit" : "credits"} a day; past that it waits for tomorrow, so one busy role never empties the pool.`;
}

/** The number of days of usage that make up "this month" (the 1st through today). */
export function daysThisMonth(now: Date = new Date()): number {
  return Math.max(1, now.getDate());
}

// ── credits used, by agent and by role ──────────────────────────────────────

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
  // Ask ARGUS: every stage of a Research answer (classify, write, search) is the research role's.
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
      const words = (prices.find((p) => p.action_type === r.action_type)?.description || "").trim() || "Other work";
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

// ── top-ups (oliver-api POST /argus/checkout → Stripe) ──────────────────────

/** The pack sizes the checkout route accepts (and the Stripe prices it looks up). */
export const PACK_SIZES: readonly number[] = Object.freeze([50, 100, 150, 200, 250, 300, 400, 500, 750, 1000]);
export const PACK_DISCOUNTS: Readonly<Record<number, number>> = Object.freeze({
  50: 0, 100: 0, 150: 0, 200: 0,
  250: 0.10, 300: 0.10, 400: 0.10,
  500: 0.15, 750: 0.15,
  1000: 0.20,
});

/** A one-time top-up's price in cents (the seeded Stripe prices: 10 cents a credit, less the pack's discount). */
export function packPriceCents(credits: number): number {
  return Math.round(credits * 0.10 * (1 - (PACK_DISCOUNTS[credits] || 0)) * 100);
}

export function fmtUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export const CHECKOUT_PATH = "/argus/checkout";

/** The body a top-up sends: one-time, one of the pack sizes (anything else is refused before it is sent). */
export function topUpBody(credits: number): { credits: number; mode: "onetime" } | null {
  return PACK_SIZES.includes(credits) ? { credits, mode: "onetime" } : null;
}

// ── the agents' switch-ons (§2.4: one per product agent, from Pro) ─────────

/** The tier each agent can be switched on from, by its product (ARGUS: any paid plan). */
const AGENT_MIN_TIER = "pro";
const RANK: Readonly<Record<string, number>> = Object.freeze({ lite: 1, standard: 2, pro: 3, business: 4, enterprise: 5 });

export type SwitchOnState = "on" | "trial" | "available" | "needs_plan" | "coming_soon" | "unknown";

export interface ProductNodeLike { owned?: boolean; tier?: string | null; decided?: boolean }

/**
 * Where one agent's switch-on stands, and the words for it.
 *   on           bought (payload.agents says so, or the catalog allows agent_<key>), or on the team by agreement
 *   trial        on its two-week trial (trial_ends_at still ahead): "ARION is on a two-week trial until 29 Oct."
 *   available    the product is on Pro or above: it can be switched on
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
    const anyPaid = Object.values(products).some((p) => p?.owned === true);
    return anyPaid
      ? { state: "available", words: `${name} can be switched on for your business.` }
      : { state: "needs_plan", words: `${name} can be switched on once your business has a paid plan.` };
  }
  const product = AGENT_PRODUCT[agent];
  const node = products[product];
  const productName = AGENT_NAME[agent];
  if (!node || node.decided === false) return { state: "unknown", words: `We couldn't read your plan just now, so we can't say whether ${name} can be switched on.` };
  if (node.owned !== true) return { state: "needs_plan", words: `${name} works inside ${productName}. Add ${productName} Pro or above first.` };
  if ((RANK[String(node.tier || "").toLowerCase()] || 0) < RANK[AGENT_MIN_TIER]) {
    return { state: "needs_plan", words: (entry?.needs || "").trim() ? `Needs ${entry?.needs}.` : `${name} can be switched on from ${productName} Pro.` };
  }
  return { state: "available", words: `${name} can be switched on for your business.` };
}

/** Prices for the agents are not set yet: the switch-on is a request, said plainly (lib/team.ts, where the agent page reads it too). */
export { SWITCH_ON_CONTACT_WORDS };

/** One line per agent's switch-on feature key, for the test and the page. */
export const AGENT_SWITCH_KEYS: ReadonlyArray<{ agent: AgentKey; featureKey: string }> =
  AGENT_KEYS.map((agent) => ({ agent, featureKey: AGENT_FEATURE_KEY[agent] }));
