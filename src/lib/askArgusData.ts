// askArgusData.ts - Ask ARGUS answers questions about the business's OWN setup
// from the business's own data, never a model (Brandon, 21 Oct 2026: "where is
// my call list or how does my journey work and then it should use our internal
// IL to determine that").
//
//   "how does my journey work" / "what does <workflow> do"
//        platform-api /me/flows: the workflow in plain steps from its own
//        definition (the builder's stepSummary / nodeSummary, never a model):
//        the trigger, each step, each Condition's ways, the waits, the End;
//        plus on or paused, when it next runs, how many people are in it, and
//        how many send days wait for approval.
//   "where is my call list" / "who should I call today"
//        LUMEN /api/v1/call-tasks?status=open: the count, the hottest names.
//   "how many leads do I have left"
//        LUMEN /api/v1/leadgen/credits and /api/v1/leads?status=new: the
//        month's leads left and the Lead Inbox count.
//   "what campaigns are scheduled"   LUMEN /api/v1/campaigns
//   "what's waiting for my approval" LUMEN /api/v1/approvals?status=pending
//        and each switched-on workflow's send days (/me/flows/:id/approvals)
//   "what plan am I on" / "what am I signed up for" / "how many social accounts can I connect"
//        each plan and its billing, add-ons, the usage meter (a percentage) and every limit with
//        used of allowed, or the one limit asked about, with the way up (lib/planStatus.ts,
//        D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, 16 Nov 2026).
//
// Each answer carries the page's card from the help index (its path, a
// button that opens it, Show me). A page the plan doesn't include is
// answered with the plan that has it, and nothing is read.
//
// PURE: no React, no fetch, no import.meta. The page hands in the readers;
// test/ask-argus-help-answer.test.mjs hands in fakes and records every path.

import { nodeSummary, stepSummary, catalogIndex, endIdOf, nodeExits, WEEKDAYS, timeWords, type CatalogConnector, type FlowDefinition, type FlowNodeDef, type CatalogStep } from "./flowDefinition";
import { normalizeCallTask, sortCallTasks, bandOfRow, whyNowWords, dueBucketMatch, type CallTask } from "./callList";
import { leadsBucketLines, hasLeadsPackage, type LeadGenCredits } from "./leadgenBilling";
import { usedWords, usageFullWords, type CreditBalance } from "./usagePlan";
import { toCard, type HelpCard, type HelpEntry, type HelpIndex, type FeatureAnswerLike, editDistance } from "./helpAnswer";
import { connectAnswer, connectCard, connectIntentOf, type SocialConnectionLike } from "./socialConnect";
import type { GoogleBusinessState } from "./googleBusinessConnect";
import { accountAnswer, accountQuestion, limitAnswer, LIMIT_BY_KEY, type AccountSources, type FeatureLimitLike } from "./planStatus";
import {
  HANDOFF_ROUTE, appOfAsk, handoffAskOf, learnedAnswer, offBrandAnswer, readBatch, readRow, rewriteOffer, waitingAnswer, weekAnswer,
  type AnswerLink, type Batch, type DraftRow, type HandoffAnswer, type Learned,
} from "./handoffBatches";
import { owedAskOf, type OwedView } from "./owedAsk";

// 16 Nov 2026 (D-ASKIDA-CANNED-HELP-MISSES-QUESTION): "channel", connecting a social
// network, answered with its live state and the steps (lib/socialConnect.ts).
// 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): "today", what to work on, from the business's own records.
// 16 Nov 2026 (AI hand-off batches, approved question 11) and 17 Nov 2026 (approved client Consulting mockup, Gate B+): "handoff" answers from the batches (lib/handoffBatches.ts); "consulting" answers what waits on a client from its agency (oliver-api GET /consulting/client-home).
// ask-ida-pass2-1208 (test bank B17): "who owes me money" is "owed", the number from Invoices > Who to chase, never a How To.
export type DataIntent = "flow" | "call_list" | "leads" | "campaigns" | "approvals" | "plan" | "channel" | "today" | "handoff" | "consulting" | "owed";

// -- which question is about the business's own data ------------------------------------

const WF = "(?:journeys?|workflows?|automations?|flows?|sequences?|drips?)";
const INTENTS: ReadonlyArray<[DataIntent, RegExp]> = [
  // Before approvals: "what needs me in consulting" is the agency's work, not the drafts queue.
  ["consulting", /\b(consulting|my agency)\b.{0,40}\b(waiting|needs?|working on|coming up|next|due|status)\b|\b(waiting|needs?|working on|coming up|next|due)\b.{0,40}\b(consulting|my agency)\b|\bwhat (is|are) (my agency|you) working on( for me)?\b/i],
  ["owed", /\bwho (still )?owes (me|us)\b|\bhow much (am i|are we|is) (still )?owed\b|\bwho hasn'?t paid\b|^\s*(show me |list |what are |any )?(my |the )?(unpaid|overdue|outstanding|past[- ]due|late) invoices\s*\??\s*$|\bmoney (i'?m|we'?re|i am|we are) owed\b/i],
  ["approvals", /\b(waiting|wait|pending|needs?|need)\b.{0,30}\b(approv\w*|my ok|my okay|sign.?off)|\bwhat('?s| is| are)? (waiting|pending) (for|on) me\b|\bapprovals? (waiting|pending)\b|\banything (for me )?to approve\b|\bwhat (do|should|must) i (need to )?approve\b|\bwhat needs me\b/i],
  ["call_list", /\bmy call ?list\b|\bwho (should|do|must|can) i (call|phone|ring)\b|\bwho (i )?(should|need to) call\b|\bhow many calls\b|\bcalls? (for |to make )?(today|this week)\b|\bmy calls\b|\bwho to call\b|\bmy call tasks\b/i],
  ["leads", /\bhow many (new )?(leads|inquiries)\b|\bleads? (do i have )?(left|remaining)\b|\b(lead|leads) (allowance|balance|left)\b|\bleads? (have i|did i) used?\b|\bmy lead inbox\b|\bnew leads (today|this week)\b/i],
  ["campaigns", /\b(campaigns?|emails?|newsletters?) (are |is )?(scheduled|going out|queued|planned|lined up)\b|\bscheduled (campaigns?|emails?|sends?)\b|\bwhat('?s| is| am i) (going out|sending)\b|\b(next|upcoming) (campaigns?|emails?|sends?)\b|\bmy campaigns\b/i],
  // "my plan for 2027" / "my plan for next year" is the Strategic Business Plan (18 Nov 2026), not the subscription.
  ["plan", /\b(what|which) plan\b(?! for (next year|\d{4}))|\bmy (plan|subscription)\b(?! for (next year|\d{4}))|\b(my|ai|agent) usage\b|\busage (left|meter|is)\b|\bam i (out of|running out of|near)\b|\bhow much (usage|ai)\b|\bhow much (have|did) i use\b/i],
  ["flow", new RegExp(`\\bhow (does|do|is|are) my ${WF}\\b|\\bwhat (does|do) my ${WF}\\b|\\b(explain|describe|walk me through) my ${WF}\\b|\\bmy ${WF}\\b.{0,30}\\b(work|working|doing|running|on|off|set up)\\b|\\bis my ${WF} (on|running|working|live)\\b|\\bwhat ${WF} (do i have|are (on|running|switched on))\\b|\\bwhich ${WF} (are|is) (on|running)\\b`, "i")],
];

/**
 * The data question in a text, or null. `flowNames`: the business's workflow
 * names, so "what does New leads - weekly outreach do" is read as that workflow.
 * A how-do-I question ("how do I add someone to the call list") is never a data
 * question: it asks where, not how many.
 */
export function dataIntentOf(text: string, flowNames: string[] = []): { intent: DataIntent; flowName?: string; limit?: string | null; limitAsked?: boolean } | null {
  const t = String(text || "").trim();
  if (!t) return null;
  // The business's own plan, usage and limits (16 Nov 2026): "how many social media accounts can I
  // connect" is the plan's number, before it is a connect question; "how do I change my plan" stays a How To.
  const acct = accountQuestion(t);
  if (acct && (acct.limit || acct.limitAsked || !connectIntentOf(t))) return { intent: "plan", limit: acct.limit, ...(acct.limitAsked ? { limitAsked: true } : {}) };
  // "How do I connect my LinkedIn page": the steps AND whether it is connected (a how-do-I that reads the business's state).
  if (connectIntentOf(t)) return { intent: "channel" };
  if (/^\s*(how (do|can|should) i|how to|where (do|can) i|can i|show me how|teach me)\b/i.test(t)) return null;
  if (handoffAskOf(t)) return { intent: "handoff" };
  const named = flowNameIn(t, flowNames);
  if (named && /\b(what|how|explain|describe|tell me|walk me)\b/i.test(t)) return { intent: "flow", flowName: named };
  // Money owed TO the business, in the owner's own words (lib/owedAsk.ts; D-ASK-IDA-OWED-ANSWERS-HOWTO, 14 Dec 2026):
  // "Which customers owe me the most money and what should I do about it this week?" is the Who to chase list.
  if (owedAskOf(t)) return { intent: "owed" };
  for (const [intent, re] of INTENTS) if (re.test(t)) return { intent };
  return null;
}

/** The workflow named in a question: the longest name it contains (case and punctuation aside). */
export function flowNameIn(text: string, names: string[]): string | null {
  const norm = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const t = ` ${norm(text)} `;
  let best: string | null = null;
  for (const n of names) {
    const k = norm(n);
    if (k.length < 4) continue;
    if (t.includes(` ${k} `) && (!best || k.length > norm(best).length)) best = n;
  }
  return best;
}

/** The workflow a question means: named, else the closest name by words, else null. */
export function pickFlow<T extends { name: string; status: string }>(flows: T[], question: string, named?: string | null): T | null {
  if (named) return flows.find((f) => f.name === named) || null;
  const q = String(question || "").toLowerCase();
  let best: T | null = null, bestScore = 0;
  for (const f of flows) {
    const words = f.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    const score = words.filter((w) => q.split(/[^a-z0-9]+/).some((x) => x === w || (x.length > 4 && editDistance(x, w, 1) <= 1))).length;
    if (score > bestScore) { best = f; bestScore = score; }
  }
  return bestScore >= 2 ? best : null;
}

// -- what an answer looks like -----------------------------------------------------

export interface LocalAnswer {
  text: string;
  /** The page(s) this answer is about: path, open, Show me. */
  pages?: HelpCard[];
  /** Questions to ask next, as buttons. */
  suggestions?: string[];
  tone?: "warn" | "bad";
  /** Said under the answer. A free answer has none (Brandon, 16 Nov 2026: usage shows in the usage meter only). */
  note?: string;
  /** What the answer was about, for the next question ("these" after social accounts). */
  basic?: { objects?: string[]; action?: string | null; limit?: string | null };
}

/**
 * The line every free answer used to carry until 16 Nov 2026 ("From the platform's
 * help. No AI usage was used."). Brandon: "we don't need that piece in there. Just
 * show the usage in the usage meter". No answer sets it now; chats saved before
 * still hold it, so the chat never draws a note that is one of these (isFreeNote).
 */
export const LEGACY_FREE_NOTES: ReadonlyArray<string> = Object.freeze([
  "From your own data and the platform's help. No AI usage was used.",
  "From the platform's help. No AI usage was used.",
]);

/** Is this the old "No AI usage was used" line (never drawn)? */
export function isFreeNote(note: string | null | undefined): boolean {
  return !!note && (LEGACY_FREE_NOTES.includes(note.trim()) || /\bno ai usage was used\b/i.test(note));
}

/** The readers the page hands in. Each one is a GET on our own APIs; none reaches a model. */
export interface DataSources {
  lumenGet: <T = unknown>(path: string) => Promise<T>;
  flows: {
    list: () => Promise<Array<{ flow_id: string; name: string; status: string; runs_active: number; runs_done: number; tags: string[] }>>;
    get: (id: string) => Promise<{ flow_id: string; name: string; status: string; definition: FlowDefinition; published_definition: FlowDefinition | null; approval_required: boolean; runs_active: number; runs_done: number }>;
    catalog: () => Promise<CatalogConnector[]>;
    approvals: (id: string) => Promise<Array<{ status: string; send_day: string; held_runs: number }>>;
    /** A flow's runs held at a step that waits for the owner (an agent's draft, Ask me first). */
    held?: (id: string) => Promise<unknown[]>;
  } | null;
  /** The items waiting in Needs you outside the flows (the chat's and the agents' drafts), or null when unread. */
  needsYou?: () => Promise<number | null>;
  usage: { balance: () => Promise<CreditBalance> } | null;
  /** /me/entitlements features (lib/entitlements featuresOf) and the plan answer. */
  features: Record<string, FeatureAnswerLike> | null;
  products?: Record<string, { owned?: boolean; tier?: string | null }> | null;
  usagePlan?: { tier?: string | null; used_percent?: number | null; at_limit?: boolean | null } | null;
  /** platform-api GET /api/v1/social-oauth/connections (what Social Channels draws); null when it can't be read here. */
  socialConnections?: (() => Promise<SocialConnectionLike[]>) | null;
  /** The business's name, for "LinkedIn isn't connected yet for Intelligent Analytics". */
  business?: string | null;
  /** OLIVER's API (invoices, jobs), for "what should I work on today"; null when it can't be read here. */
  oliverGet?: (<T = unknown>(path: string) => Promise<T>) | null;
  /** The last 30 days' failed social posts, as "LinkedIn: token_expired" (for a support ticket, never on screen). */
  recentSocialErrors?: (() => Promise<string[]>) | null;
  /** IDA Ultra's Profit plan (oliver-api GET /profit-plan), for "what's my profit per hour on <kind of job>"; null when it can't be read here. */
  profitPlan?: (() => Promise<import("./profitPlan").ProfitPayload>) | null;
  /** The last 30 days of social numbers (LUMEN /my-brand/social/analytics/summary), for "how can I increase engagement" (19 Nov 2026). */
  socialSummary?: (() => Promise<import("./idaBasic/route").SocialSummaryLike>) | null;
  /** Payroll > Time off (8 Dec 2026): the balances for "how much vacation is left". */
  timeOff?: (() => Promise<import("./stellaPayrollTimeOff").TimeOffData>) | null;
  /** Google Business Profile: connected, and whether an agency connects it for this business (hooks/useGoogleBusinessReader.ts); null when it can't be read here. */
  googleBusiness?: (() => Promise<GoogleBusinessState>) | null;
  /** oliver-api GET /billing/subscriptions rows (monthly or yearly, the renewal date, add-ons); null when unread. */
  subscriptions?: AccountSources["subscriptions"];
  /** The retail catalog's plans for a product (the way up's price). */
  catalog?: AccountSources["catalog"];
  /** Each limit's live count (social networks connected, posts this month, storage, contacts, users, workflows). */
  used?: AccountSources["used"];
  now?: number;
}

/** The feature each data question reads; a plan without it is answered with the plan that has it. */
export const DATA_GATE: Readonly<Record<DataIntent, string | null>> = Object.freeze({
  flow: null,
  call_list: "spark_call_list",
  leads: "spark_lead_inbox",
  campaigns: "spark_campaigns",
  approvals: null,
  plan: null,
  // Each network's own plan line is read in the answer (my_brand_social_connect_<network>).
  channel: null,
  today: null,
  handoff: null,
  consulting: null,
  owed: "oliver_invoices",
});

/** The help page each data answer links to. */
export const DATA_PAGE: Readonly<Record<DataIntent, string>> = Object.freeze({
  flow: "spark_journey_builder",
  call_list: "spark_call_list",
  leads: "spark_lead_inbox",
  campaigns: "spark_campaigns",
  approvals: "spark_approvals",
  plan: "settings_plan_pricing",
  channel: "my_brand_calendar",
  today: "spark_approvals",
  handoff: "my_brand_calendar",
  consulting: "consulting_client_home",
  owed: "oliver_invoices",
});

const card = (index: HelpIndex, id: string, features: DataSources["features"]): HelpCard | null => {
  const byId = new Map(index.entries.map((e) => [e.id, e] as [string, HelpEntry]));
  const e = byId.get(id);
  return e && e.path && e.route ? toCard(e, features, byId) : null;
};

const n = (v: number) => v.toLocaleString("en-US");
const plural = (k: number, one: string, many = `${one}s`) => `${n(k)} ${k === 1 ? one : many}`;

// -- the workflow, in words ------------------------------------------------------------

/**
 * The workflow's steps in reading order, one line each, with a Condition's
 * ways indented under it. A step reached twice says where it went the first
 * time ("goes to step 3"); every path ends at "End".
 */
export function describeDefinition(def: FlowDefinition, catalog: CatalogConnector[], names: Parameters<typeof stepSummary>[2] = {}): string[] {
  const index = catalogIndex(catalog);
  const lines: string[] = [];
  const startStep = index.get(def.start?.step_key);
  lines.push(`Starts: ${startStep ? `${startStep.display_name}. ${stepSummary(startStep, def.start.config || {}, names)}` : "Pick what starts it"}`);
  const byId = new Map(def.nodes.map((nd) => [nd.id, nd] as [string, FlowNodeDef]));
  const endId = endIdOf(def);
  const numberOf = new Map<string, number>();
  let counter = 0;
  const label = (nd: FlowNodeDef, step: CatalogStep | undefined) => {
    const what = nodeSummary(nd, def, index, names);
    const title = step?.display_name || "A step";
    return what && what !== title ? `${title}: ${what}` : title;
  };
  const walk = (id: string | null | undefined, depth: number, guard: number) => {
    const pad = "   ".repeat(depth);
    if (guard > 200) return;
    if (!id || id === endId) { lines.push(`${pad}End`); return; }
    const nd = byId.get(id);
    if (!nd) { lines.push(`${pad}End`); return; }
    if (numberOf.has(id)) { lines.push(`${pad}Goes to step ${numberOf.get(id)}`); return; }
    const step = index.get(nd.step_key);
    if (step?.kind === "end") { lines.push(`${pad}End${nodeSummary(nd, def, index, names) && !/leaves the flow|flow is done/i.test(nodeSummary(nd, def, index, names)) ? ` (${nodeSummary(nd, def, index, names)})` : ""}`); return; }
    numberOf.set(id, ++counter);
    lines.push(`${pad}${counter}. ${label(nd, step)}`);
    const exits = nodeExits(nd, step);
    if (exits.length === 1 && exits[0].label === "next") { walk(exits[0].to, depth, guard + 1); return; }
    for (const x of exits) {
      lines.push(`${pad}   ${exitLabel(x.label)}:`);
      walk(x.to, depth + 2, guard + 1);
    }
  };
  walk(def.entry ?? def.nodes[0]?.id ?? null, 0, 0);
  return lines;
}

function exitLabel(l: string): string {
  const k = String(l || "").toLowerCase();
  if (k === "yes" || k === "true") return "If yes";
  if (k === "no" || k === "false") return "If no";
  return `If ${l.replace(/_/g, " ")}`;
}

/** When a scheduled workflow runs next: "Tuesday, October 27 at 9:00 AM". null: it is not on a schedule. */
export function nextRunWords(def: FlowDefinition, now: number = Date.now()): string | null {
  const k = String(def.start?.step_key || "");
  const c = def.start?.config || {};
  if (k.endsWith("start_schedule")) {
    const day = Number(c.weekday);
    const [hh, mm] = String(c.time || "09:00").split(":").map((x) => Number(x) || 0);
    if (!Number.isFinite(day) || day < 0 || day > 6) return null;
    const d = new Date(now);
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm, 0, 0);
    let add = (day - next.getDay() + 7) % 7;
    if (add === 0 && next.getTime() <= now) add = 7;
    next.setDate(next.getDate() + add);
    const month = next.toLocaleString("en-US", { month: "long" });
    return `${WEEKDAYS[day]}, ${month} ${next.getDate()} at ${timeWords(c.time || "09:00")}`;
  }
  if (/start_daily|every_day/.test(k)) return `every day at ${timeWords(c.time || "09:00")}`;
  return null;
}

async function flowAnswer(q: string, flowName: string | undefined, src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.flow, src.features);
  const pages = page ? [page] : [];
  if (!src.flows) return { text: "I can't read your workflows just now.", pages, tone: "warn" };
  const flows = await src.flows.list();
  if (!flows.length) {
    return { text: "You don't have any workflows yet. Open Journeys and press New workflow, or Start from a template.", pages };
  }
  const active = flows.filter((f) => f.status === "active");
  const chosen = pickFlow(flows, q, flowName) || (flows.length === 1 ? flows[0] : active.length === 1 ? active[0] : null);
  if (!chosen) {
    // The ones people are moving through first: that is the workflow a "my journey" usually means.
    const byPeople = (x: { runs_active: number }, y: { runs_active: number }) => (y.runs_active || 0) - (x.runs_active || 0);
    const list = [...[...active].sort(byPeople), ...flows.filter((f) => f.status !== "active").sort(byPeople)].slice(0, 8);
    const lines = list.map((f) => `- ${f.name}: ${f.status === "active" ? "on" : "paused"}, ${plural(f.runs_active, "person", "people")} in it`);
    return {
      text: `You have ${plural(flows.length, "workflow")} (${n(active.length)} switched on). Which one?\n${lines.join("\n")}${flows.length > list.length ? `\n...and ${n(flows.length - list.length)} more under Workflows.` : ""}`,
      pages, suggestions: list.slice(0, 4).map((f) => `How does ${f.name} work?`),
    };
  }
  const [detail, catalog] = await Promise.all([src.flows.get(chosen.flow_id), src.flows.catalog()]);
  const def = detail.status === "active" && detail.published_definition ? detail.published_definition : detail.definition;
  const campaigns = await src.lumenGet<{ data?: Array<{ id: number | string; name: string }> }>("/api/v1/campaigns").then((r) => r?.data || []).catch(() => [] as Array<{ id: number | string; name: string }>);
  const campaignName = (id: unknown) => campaigns.find((c) => String(c.id) === String(id))?.name || null;
  const steps = describeDefinition(def, catalog, { campaign: campaignName, flow: (id) => flows.find((f) => f.flow_id === String(id))?.name || null });
  const facts: string[] = [];
  facts.push(detail.status === "active" ? "It is switched on." : "It is paused, so nobody moves through it until you Switch on.");
  const next = nextRunWords(def, src.now);
  if (next && detail.status === "active") facts.push(`It next runs ${next} (your business's time zone).`);
  // The counts come from the list (GET /me/flows): a single flow's read does not carry them.
  facts.push(`${plural(chosen.runs_active, "person is", "people are")} in it now; ${plural(chosen.runs_done, "person has", "people have")} finished it.`);
  if (detail.approval_required) {
    const appr = await src.flows.approvals(chosen.flow_id).catch(() => null);
    const waiting = (appr || []).filter((a) => a.status === "pending");
    facts.push(appr === null ? "It asks you before each day's emails go out." : waiting.length
      ? `It asks you first: ${plural(waiting.length, "send day waits", "send days wait")} for your approval (${plural(waiting.reduce((s, a) => s + (Number(a.held_runs) || 0), 0), "person", "people")}).`
      : "It asks you before each day's emails go out; nothing is waiting now.");
  }
  return {
    text: `${chosen.name}\n\n${steps.join("\n")}\n\n${facts.join(" ")}`,
    // One card: the workflow itself, opened in the builder from Workflows; its tour is the builder's.
    pages: [{
      id: `flow:${chosen.flow_id}`, name: `Open ${chosen.name}`, answer: "",
      path: `${card(index, "argus_workflows", src.features)?.path || "Automations & Integrations > Workflows > Workflows"} > ${chosen.name}`,
      route: `/app/services/argus_workflows?flow=${encodeURIComponent(chosen.flow_id)}`, stepId: page?.stepId || null, needs: null,
    }],
  };
}

// -- the Call list ------------------------------------------------------------------------

async function callListAnswer(src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.call_list, src.features);
  const body = await src.lumenGet<{ data?: Array<Record<string, unknown>> }>("/api/v1/call-tasks?status=open");
  const rows: CallTask[] = sortCallTasks((body?.data || []).map(normalizeCallTask));
  const now = src.now ?? Date.now();
  if (!rows.length) return { text: "Your Call list is empty: nobody to call right now. Calls land there when a workflow's Create a call task step runs, or when you press Add to call list on a lead or a contact.", pages: page ? [page] : [] };
  const today = rows.filter((r) => dueBucketMatch("today", r.due_at, now)).length;
  const overdue = rows.filter((r) => dueBucketMatch("overdue", r.due_at, now)).length;
  const top = rows.slice(0, 3).map((r) => {
    const why = whyNowWords(r.why_now, now);
    return `- ${r.name || r.business || "Someone"}${r.business && r.name ? ` (${r.business})` : ""}: ${bandOfRow(r).label.toLowerCase()}${why ? `, ${why.charAt(0).toLowerCase()}${why.slice(1)}` : ""}`;
  });
  const due = [today ? `${n(today)} due today` : null, overdue ? `${n(overdue)} overdue` : null].filter(Boolean).join(", ");
  return {
    text: `Your Call list has ${plural(rows.length, "call")}${due ? ` (${due})` : ""}. Hottest first:\n${top.join("\n")}`,
    pages: page ? [page] : [],
  };
}

// -- leads ----------------------------------------------------------------------------------

const totalOf = (b: unknown): number | null => {
  const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
  const meta = (o.meta && typeof o.meta === "object" ? o.meta : {}) as Record<string, unknown>;
  const pag = (o.pagination && typeof o.pagination === "object" ? o.pagination : {}) as Record<string, unknown>;
  for (const v of [o.total, meta.total, pag.total]) if (typeof v === "number" && Number.isFinite(v)) return v;
  return Array.isArray(o.data) ? o.data.length : null;
};

async function leadsAnswer(src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.leads, src.features);
  const run = card(index, "spark_leadgen_new", src.features);
  const [inbox, credits] = await Promise.all([
    src.lumenGet<unknown>("/api/v1/leads?status=new&limit=1").then(totalOf).catch(() => null),
    src.lumenGet<{ data?: LeadGenCredits }>("/api/v1/leadgen/credits").then((r) => r?.data || null).catch(() => null),
  ]);
  const lines: string[] = [];
  lines.push(inbox === null ? "I couldn't count your Lead Inbox just now." : `Your Lead Inbox has ${plural(inbox, "new lead")} waiting.`);
  if (credits && (hasLeadsPackage(credits) || (Number(credits.one_time_remaining) || 0) > 0)) {
    lines.push(`Lead searches: ${plural(Math.max(0, Number(credits.remaining) || 0), "lead")} left this month.`);
    for (const l of leadsBucketLines(credits)) lines.push(`- ${l}`);
  } else if (credits) {
    lines.push("Lead searches aren't part of your plan, so there's no monthly allowance. Your own leads (forms, chats, texts, calls) still land in the Lead Inbox.");
  }
  return { text: lines.join("\n"), pages: [page, run].filter(Boolean) as HelpCard[] };
}

// -- who owes the business (ask-ida-pass2-1208, B17) -----------------------------------------

type OwedCustomer = { label?: string; company?: string | null; people?: string[]; owed?: number; overdue?: number; late_count?: number; oldest_days_late?: number; invoice_count?: number };
type OwedInvoice = { invoice_number?: string | null; balance_due?: number; is_late?: boolean; days_late?: number; due_date?: string | null; customer_label?: string | null };

/** Where IDA Basic's owner sends the reminders (help/howto/oliver-basics.ts, Steps: see who owes you money and chase them). */
export const OWED_CHASE_STEPS = "Open Invoicing & Administration → Billing → Invoices and click Who to chase, click the customer and press Send a reminder at the bottom of their window: it says which late invoices it will email and to whom, and nothing is sent until you press Yes.";

const owedMoney = (v: number) => `$${(Math.round((Number(v) || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const owedName = (c: OwedCustomer) => c.label || (c.company ? `${c.company}${c.people?.length ? ` (${c.people[0]})` : ""}` : c.people?.[0] || "A customer");

/**
 * What to do this week, read from the same rows (LUMEN understand.js owedActionWords, IDA Basic's words): the customers
 * past due, starting with the most money past due, and where to send the reminder. null when nobody is past due and the
 * owner did not ask what to do. PURE.
 */
export function owedNextStep(customers: OwedCustomer[], overdueTotal: number, asked: boolean): string | null {
  const late = customers.filter((c) => Number(c.overdue) > 0);
  if (!late.length && !(Number(overdueTotal) > 0)) return asked ? "What to do this week: nothing is past due yet, so there is nobody to chase. Each invoice gets the automatic reminders once it is late." : null;
  const lead = asked ? "What to do this week" : "Next step";
  if (!late.length) return `${lead}: send a payment reminder to the customers past due (the Late filter on Who to chase shows them). ${OWED_CHASE_STEPS}`;
  const first = [...late].sort((a, b) => (Number(b.overdue) || 0) - (Number(a.overdue) || 0))[0];
  const days = Number(first.oldest_days_late) > 0 ? `, ${first.oldest_days_late} days late` : "";
  const who = late.length === 1 ? "the customer past due" : `the ${late.length} customers past due`;
  return `${lead}: send a payment reminder to ${who}, starting with ${owedName(first)} (${owedMoney(Number(first.overdue) || 0)} past due${days}). ${OWED_CHASE_STEPS}`;
}

/**
 * GET /invoices/owed (the Who to chase list), IDA Basic's owed reader (D-ASK-IDA-OWED-ANSWERS-HOWTO, 14 Dec 2026): the
 * count and the total first, then the customers by name with what each owes and the part past due (as the question
 * asked: biggest, oldest late, only the late ones, top N, one named customer, or the invoices), then the next step.
 */
async function owedAnswer(src: DataSources, index: HelpIndex, question = ""): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.owed, src.features);
  const pages = page ? [page] : [];
  if (!src.oliverGet) return { text: `What customers owe is on ${page?.name || "Invoices"}, under Who to chase.`, pages };
  const view: OwedView = owedAskOf(question) || { sort: null, limit: null, action: false, pastDueOnly: false, kind: "customer", name: null };
  const body = await src.oliverGet<{ data?: { owed?: number; overdue?: number; invoice_count?: number; customers?: OwedCustomer[]; invoices?: OwedInvoice[] } }>("/invoices/owed");
  const d = body?.data || {};
  const count = Number(d.invoice_count) || 0;
  if (!count) return { text: "Nobody owes you anything right now: no invoice is open.", pages };
  const all = d.customers || [];
  const lateBit = (overdue: number, days: number) => (overdue > 0 ? `, ${owedMoney(overdue)} past due${days > 0 ? ` (${days} days late)` : ""}` : "");
  const lines = [`${plural(all.length, "customer owes", "customers owe")} you ${owedMoney(Number(d.owed) || 0)} on ${plural(count, "open invoice")}${Number(d.overdue) ? ` (${owedMoney(Number(d.overdue))} of it past due)` : ""}.`];
  const next = owedNextStep(all, Number(d.overdue) || 0, view.action);
  // One customer by name ("How much does Avery Rasmussen owe me?").
  if (view.name) {
    const key = view.name.toLowerCase();
    const hit = all.find((c) => owedName(c).toLowerCase().includes(key) || (c.people || []).some((p) => p.toLowerCase().includes(key)));
    if (!hit) return { text: `${view.name} doesn't owe you anything right now: no open invoice of theirs is on Who to chase.`, pages };
    const late = Number(hit.overdue) > 0;
    return { text: `${owedName(hit)} owes you ${owedMoney(Number(hit.owed) || 0)} on ${plural(Number(hit.invoice_count) || 1, "open invoice")}${lateBit(Number(hit.overdue) || 0, Number(hit.oldest_days_late) || 0)}.${late ? `\nNext step: ${OWED_CHASE_STEPS}` : ""}`, pages };
  }
  const shown = view.limit || 3;
  // "Show me my unpaid invoices": one line per invoice, each naming its customer.
  if (view.kind === "invoice" && Array.isArray(d.invoices) && d.invoices.length) {
    const many = view.limit || 5;
    const inv = d.invoices.filter((i) => !view.pastDueOnly || i.is_late)
      .sort((a, b) => (view.sort === "amount" ? (Number(b.balance_due) || 0) - (Number(a.balance_due) || 0) : (Number(b.days_late) || 0) - (Number(a.days_late) || 0)));
    if (view.pastDueOnly && !inv.length) lines.push("None of them is past due yet.");
    for (const i of inv.slice(0, many)) lines.push(`- ${i.invoice_number ? `Invoice ${i.invoice_number}` : "An invoice"}, ${i.customer_label || "no customer on file"}: ${owedMoney(Number(i.balance_due) || 0)}${i.is_late && Number(i.days_late) > 0 ? `, ${i.days_late} days late` : ""}`);
    if (inv.length > many) lines.push(`The rest are on ${page?.name || "Invoices"}, under Who to chase.`);
    if (next) lines.push(next);
    return { text: lines.join("\n"), pages };
  }
  const people = all.filter((c) => !view.pastDueOnly || Number(c.overdue) > 0)
    .sort((a, b) => (view.sort === "days"
      ? (Number(b.oldest_days_late) || 0) - (Number(a.oldest_days_late) || 0)
      : view.pastDueOnly ? (Number(b.overdue) || 0) - (Number(a.overdue) || 0) : (Number(b.owed) || 0) - (Number(a.owed) || 0)));
  if (view.pastDueOnly && !people.length) lines.push(Number(d.overdue) > 0 ? "Some of it is past due; the Late filter on Who to chase shows who." : "None of it is past due yet.");
  for (const c of people.slice(0, shown)) lines.push(`- ${owedName(c)}: ${owedMoney(Number(c.owed) || 0)}${lateBit(Number(c.overdue) || 0, Number(c.oldest_days_late) || 0)}`);
  if (people.length > shown) lines.push(`The rest are on ${page?.name || "Invoices"}, under Who to chase.`);
  if (next) lines.push(next);
  return { text: lines.join("\n"), pages };
}

// -- campaigns ------------------------------------------------------------------------------

async function campaignsAnswer(src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.campaigns, src.features);
  const body = await src.lumenGet<{ data?: Array<{ id: number | string; name: string; status: string; scheduled_at?: string | null; type?: string }> }>("/api/v1/campaigns");
  const rows = body?.data || [];
  const sched = rows.filter((c) => String(c.status).toLowerCase() === "scheduled")
    .sort((a, b) => Date.parse(a.scheduled_at || "") - Date.parse(b.scheduled_at || ""));
  const drafts = rows.filter((c) => String(c.status).toLowerCase() === "draft").length;
  const when = (iso?: string | null) => {
    const t = iso ? Date.parse(iso) : NaN;
    if (!Number.isFinite(t)) return "time not set";
    const d = new Date(t);
    return `${d.toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric" })} at ${d.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  };
  const text = sched.length
    ? `${plural(sched.length, "campaign is", "campaigns are")} scheduled:\n${sched.slice(0, 5).map((c) => `- ${c.name}${c.type === "sms" ? " (text)" : ""}: ${when(c.scheduled_at)}`).join("\n")}${drafts ? `\nYou also have ${plural(drafts, "draft")}.` : ""}`
    : `No campaigns are scheduled.${drafts ? ` You have ${plural(drafts, "draft")} ready to finish.` : ""} Workflows send their own emails on their schedule; ask "how does my workflow work" to see one.`;
  return { text, pages: page ? [page] : [] };
}

// -- approvals ------------------------------------------------------------------------------

async function approvalsAnswer(src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.approvals, src.features);
  const needs = card(index, "argus_workflows#needs-you", src.features);
  const lines: string[] = [];
  const sparkOpen = src.features?.spark_approvals?.allowed !== false;
  const queue = sparkOpen
    ? await src.lumenGet<{ items?: unknown[]; total?: number }>("/api/v1/approvals?status=pending").then((r) => (typeof r?.total === "number" ? r.total : (r?.items || []).length)).catch(() => null)
    : null;
  let flowWaiting: Array<{ name: string; days: number; people: number }> | null = null;
  let held = 0;
  if (src.flows) {
    const flows = await src.flows.list().catch(() => null);
    if (flows) {
      const active = flows.filter((f) => f.status === "active");
      const reads = await Promise.allSettled(active.map((f) => src.flows!.approvals(f.flow_id).then((a) => ({ f, a }))));
      if (src.flows.held) {
        const h = await Promise.allSettled(active.map((f) => src.flows!.held!(f.flow_id)));
        for (const r of h) if (r.status === "fulfilled") held += r.value.length;
      }
      flowWaiting = [];
      for (const r of reads) {
        if (r.status !== "fulfilled") continue;
        const pend = r.value.a.filter((x) => x.status === "pending");
        if (pend.length) flowWaiting.push({ name: r.value.f.name, days: pend.length, people: pend.reduce((s, x) => s + (Number(x.held_runs) || 0), 0) });
      }
    }
  }
  if (queue !== null) lines.push(queue ? `${plural(queue, "item waits", "items wait")} in Approvals.` : "Nothing waits in Approvals.");
  if (flowWaiting) {
    if (flowWaiting.length) {
      lines.push(`Workflows waiting for your OK:`);
      for (const w of flowWaiting.slice(0, 6)) lines.push(`- ${w.name}: ${plural(w.days, "send day")}, ${plural(w.people, "person", "people")}`);
    } else lines.push("No workflow is holding a send day for you.");
  }
  const other = src.needsYou ? await src.needsYou().catch(() => null) : null;
  if (!lines.length) lines.push("I couldn't read what's waiting just now.");
  const inNeeds = held + (other || 0);
  lines.push(other === null && !held ? "Agent drafts wait in Needs you under Workflows." : inNeeds
    ? `${plural(inNeeds, "draft or held send", "drafts and held sends")} from your workflows, this chat and the marketing agent wait for you in Needs you under Workflows (the website and office agents' drafts are counted there too).`
    : "Nothing from your workflows, this chat or the marketing agent waits in Needs you (the website and office agents' drafts are counted there).");
  return { text: lines.join("\n"), pages: [page, needs].filter(Boolean) as HelpCard[] };
}

// -- the plan and the usage meter -------------------------------------------------------------

/**
 * The business's plans, billing, usage and limits, or the one limit asked (lib/planStatus.ts), from its
 * own data: the entitlement answer, /billing/subscriptions, the usage meter, the live counts and the
 * retail catalog (D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, 16 Nov 2026).
 */
async function planAnswer(src: DataSources, index: HelpIndex, limit: string | null = null): Promise<LocalAnswer> {
  const plan = card(index, "settings_plan_pricing", src.features);
  const usage = card(index, "settings_usage_plan", src.features);
  const acct: AccountSources = {
    products: src.products || null,
    features: (src.features as unknown as Record<string, FeatureLimitLike> | null) || null,
    subscriptions: src.subscriptions ?? null,
    catalog: src.catalog ?? null,
    used: src.used,
    business: src.business ?? null,
    now: src.now,
  };
  if (limit && LIMIT_BY_KEY.has(limit)) {
    const a = await limitAnswer(limit, acct);
    // Social Channels has no menu path of its own: the connect answer's card (Open Social Channels).
    const social = limit === "my_brand_social_networks" ? connectCard(null, null, null) : null;
    return { text: a.text, pages: [social, plan].filter(Boolean) as HelpCard[], basic: { objects: a.objects, action: null, limit: a.limit } };
  }
  const bal = src.usage ? await src.usage.balance().catch(() => null) : null;
  const a = await accountAnswer({ ...acct, usageLine: usedWords(bal, src.usagePlan || null), usageFull: usageFullWords(bal, src.usagePlan || null) });
  let text = a.text;
  if (Object.entries(src.products || {}).some(([k, v]) => k === "oliver" && v?.owned && String(v?.tier || "").toLowerCase() === "lite")) {
    // No fee numbers in an answer (Brandon, 21 Oct 2026): the Fees page has them.
    text = text.replace(/\n(AI and agent usage:)/, "\nOLIVER Free has no monthly price. Fees apply on payments received; see Fees under OLIVER for the rate per card payment.\n$1");
  }
  return { text, pages: [plan, usage].filter(Boolean) as HelpCard[], basic: { objects: a.objects, action: null, limit: null } };
}

// -- connecting a social network (16 Nov 2026) ------------------------------------------------

async function channelAnswer(question: string, src: DataSources): Promise<LocalAnswer> {
  const intent = connectIntentOf(question);
  let conns: SocialConnectionLike[] | null = null;
  if (src.socialConnections && intent?.network !== "google") {
    try { conns = await src.socialConnections(); } catch { conns = null; }
  }
  // Google Business Profile reads its own state (Business Profile, and who connects it), never Social Channels.
  let google: GoogleBusinessState | null = null;
  if (intent?.network === "google" && src.googleBusiness) {
    try { google = await src.googleBusiness(); } catch { google = null; }
  }
  const a = connectAnswer(intent?.network ?? null, conns, { business: src.business ?? null, features: src.features, google });
  return { text: a.text, pages: a.pages, ...(a.suggestions?.length ? { suggestions: a.suggestions } : {}), ...(a.tone ? { tone: a.tone } : {}) };
}

// -- what to work on today (16 Nov 2026) --------------------------------------------------------
//
// Brandon: IDA Basic answers "the items in the database like what should I work on today".
// Read from the business's own records, each with its count and where it is, most pressing
// first: what waits for your OK (Needs you, Approvals), invoices past due, calls due, today's
// jobs, new leads. A product the business does not have, or a read that fails, is left out
// (never a guess).

interface TodayLine { order: number; text: string; card: HelpCard | null }

const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const isToday = (iso: unknown, now: number) => {
  const t = Date.parse(String(iso || ""));
  if (!Number.isFinite(t)) return false;
  const a = new Date(t), b = new Date(now);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
};

export async function todayAnswer(src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const now = src.now ?? Date.now();
  const has = (product: string) => src.products == null || !!src.products?.[product]?.owned;
  const lines: TodayLine[] = [];
  const reads: Promise<void>[] = [];
  // 1. What waits for your OK.
  reads.push((async () => {
    const queue = src.features?.spark_approvals?.allowed !== false
      ? await src.lumenGet<{ items?: unknown[]; total?: number }>("/api/v1/approvals?status=pending").then((r) => (typeof r?.total === "number" ? r.total : (r?.items || []).length)).catch(() => null)
      : null;
    const other = src.needsYou ? await src.needsYou().catch(() => null) : null;
    const n = (queue || 0) + (other || 0);
    if (n > 0) lines.push({ order: 1, text: `${plural(n, "thing waits", "things wait")} for your OK in Needs you and Approvals.`, card: card(index, "argus_workflows#needs-you", src.features) || card(index, "spark_approvals", src.features) });
  })());
  if (src.oliverGet && has("oliver")) {
    // 2. Invoices past due (OLIVER's own rule for "late", /invoices/summary).
    reads.push((async () => {
      const sum = await src.oliverGet!<Record<string, unknown>>("/invoices/summary").catch(() => null);
      const o = (sum && typeof sum === "object" && "data" in sum ? (sum as { data: Record<string, unknown> }).data : sum) as Record<string, unknown> | null;
      const count = Number(o?.overdue_count) || 0;
      if (count > 0) lines.push({ order: 2, text: `${plural(count, "invoice is", "invoices are")} past due (${money(Number(o?.overdue) || 0)}). Send a reminder or call.`, card: card(index, "oliver_invoices", src.features) });
    })());
    // 4. Today's jobs.
    reads.push((async () => {
      const rows = await src.oliverGet!<unknown>("/jobs?status=scheduled&per_page=200").then((r) => (Array.isArray(r) ? r : ((r as { data?: unknown[] })?.data || []))).catch(() => null);
      if (!rows) return;
      const today = (rows as Array<Record<string, unknown>>).filter((j) => isToday(j.scheduledDate ?? j.scheduled_start ?? j.scheduled_date, now)).length;
      if (today > 0) lines.push({ order: 4, text: `${plural(today, "job is", "jobs are")} on today's schedule.`, card: card(index, "oliver_job_board", src.features) || card(index, "oliver_schedule", src.features) });
    })());
  }
  // 3. Calls due.
  if (src.features?.spark_call_list?.allowed !== false && has("spark")) {
    reads.push((async () => {
      const body = await src.lumenGet<{ data?: Array<Record<string, unknown>> }>("/api/v1/call-tasks?status=open").catch(() => null);
      if (!body) return;
      const rows = (body.data || []).map(normalizeCallTask);
      const due = rows.filter((r) => dueBucketMatch("today", r.due_at, now) || dueBucketMatch("overdue", r.due_at, now)).length;
      if (due > 0) lines.push({ order: 3, text: `${plural(due, "call is", "calls are")} due on your Call list.`, card: card(index, "spark_call_list", src.features) });
    })());
  }
  // 5. New leads.
  if (src.features?.spark_lead_inbox?.allowed !== false && has("spark")) {
    reads.push((async () => {
      const n = await src.lumenGet<unknown>("/api/v1/leads?status=new&limit=1").then(totalOf).catch(() => null);
      if (n && n > 0) lines.push({ order: 5, text: `${plural(n, "new lead waits", "new leads wait")} in your Lead Inbox. Reply while they are warm.`, card: card(index, "spark_lead_inbox", src.features) });
    })());
  }
  await Promise.all(reads);
  lines.sort((a, b) => a.order - b.order);
  if (!lines.length) {
    return { text: "Nothing is waiting on you right now: no approvals, nothing past due, no calls due and no new leads. A good day to get ahead: ask me how to send a campaign or write a post." };
  }
  const pages = lines.map((l) => l.card).filter((c, i, a): c is HelpCard => !!c && a.findIndex((x) => x?.id === c.id) === i).slice(0, 4);
  return { text: `Here's what needs you today, most pressing first:\n${lines.map((l, i) => `${i + 1}. ${l.text}`).join("\n")}`, pages };
}

// -- drafts from your AI apps (AI hand-off batches, 16 Nov 2026) ---------------------------------

/** An answer's link as a page card: the page's own card from the help index, opened at the link's address. */
function linkCards(links: readonly AnswerLink[], index: HelpIndex, features: DataSources["features"]): HelpCard[] {
  const out: HelpCard[] = [];
  for (const l of links) {
    const id = l.href.startsWith("/app/services/my_brand_voice") ? "my_brand_voice"
      : l.href.startsWith("/app/services/arion_website_posts") ? "arion_website_posts"
        : l.href.startsWith("/app/services/spark_campaigns") ? "spark_campaigns" : "my_brand_calendar";
    const c = card(index, id, features);
    if (c) out.push({ ...c, route: l.href, open: l.label });
  }
  return out;
}

/** The four questions (and the rewrite offer), from the business's own batches. No model, no usage. */
export async function handoffAnswer(question: string, src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const ask = handoffAskOf(question) || "waiting";
  const app = appOfAsk(question);
  const q = encodeURIComponent(question.slice(0, 300));
  let a: HandoffAnswer;
  if (ask === "waiting" || ask === "week") {
    const r = await src.lumenGet<{ data?: { batches?: unknown[] } }>(`/api/v1/drafts/answers?ask=${ask}&q=${q}`);
    const batches = (r?.data?.batches || []).map(readBatch).filter((x): x is Batch => !!x);
    a = ask === "week" ? weekAnswer(batches) : waitingAnswer(batches, app);
  } else if (ask === "off_brand") {
    const r = await src.lumenGet<{ data?: { drafts?: unknown[] } }>("/api/v1/drafts/answers?ask=off_brand");
    a = offBrandAnswer((r?.data?.drafts || []).map(readRow).filter((x): x is DraftRow => !!x));
  } else if (ask === "learned") {
    const r = await src.lumenGet<{ data?: { learned?: Learned } }>("/api/v1/drafts/answers?ask=learned");
    a = learnedAnswer(r?.data?.learned || null, src.business ?? null);
  } else {
    // The rewrite: the newest waiting social draft from that app (off brand first), with its quick fixes and the button.
    const r = await src.lumenGet<{ data?: { rows?: unknown[] } }>("/api/v1/drafts/items?others=0");
    const rows = (r?.data?.rows || []).map(readRow).filter((x): x is DraftRow => !!x)
      .filter((d) => d.home === "social_post" && d.state === "waiting" && (!app || d.chip.toLowerCase().includes(app.toLowerCase())))
      .sort((x, y) => (Date.parse(y.createdAt || "") || 0) - (Date.parse(x.createdAt || "") || 0));
    const pick = rows.find((d) => d.band === "off") || rows.find((d) => d.band === "drift") || rows[0] || null;
    a = rewriteOffer(pick, app);
  }
  const pages = linkCards(a.links.length ? a.links : [{ label: "Open Social Hub > Drafts", href: HANDOFF_ROUTE }], index, src.features);
  return { text: a.text, pages, ...(a.suggestions?.length ? { suggestions: a.suggestions } : {}) };
}

// -- the one door ------------------------------------------------------------------------------

/**
 * Answer a data question from the business's own data. A page the plan
 * doesn't include is answered with the plan that has it, and nothing is read.
 * A read that fails says so plainly (warn); it never falls through to a model.
 */
// -- a client's consulting (17 Nov 2026) --------------------------------------------------

interface ConsultingHomeRead {
  needs_you?: Array<{ kind: string; title: string }>;
  working_on?: Array<{ title: string }>;
  working_on_total?: number;
  coming_up?: Array<{ kind: string; title: string; at: string }>;
}

/** "What needs me in consulting": the client's own Consulting Home, read from oliver-api. */
export async function consultingAnswer(src: DataSources, index: HelpIndex): Promise<LocalAnswer> {
  const page = card(index, DATA_PAGE.consulting, src.features);
  if (!src.oliverGet) return { text: `Your consulting work is on ${page?.name || "Consulting Home"}${page ? `: ${page.path}` : ""}.`, pages: page ? [page] : [] };
  const h = await src.oliverGet<ConsultingHomeRead>("/consulting/client-home");
  const needs = h?.needs_you || [];
  const working = h?.working_on || [];
  const next = (h?.coming_up || [])[0];
  const lines: string[] = [];
  if (needs.length) {
    const reviews = needs.filter((x) => x.kind === "review").length;
    const forms = needs.filter((x) => x.kind === "form").length;
    const files = needs.filter((x) => x.kind === "file").length;
    const bits = [reviews ? plural(reviews, "review") : "", forms ? plural(forms, "form to fill in", "forms to fill in") : "", files ? plural(files, "file") : ""].filter(Boolean);
    lines.push(`${plural(needs.length, "thing waits", "things wait")} on you: ${bits.join(", ")}. The first is ${needs[0].title}.`);
  } else {
    lines.push("Nothing from your agency is waiting on you right now.");
  }
  if (working.length) lines.push(`Your agency is working on ${working.slice(0, 3).map((w) => w.title).join(", ")}${(h?.working_on_total || working.length) > 3 ? " and more" : ""}.`);
  if (next) lines.push(`Coming up: ${next.title}, ${new Date(next.at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}.`);
  return { text: lines.join(" "), pages: page ? [page] : [] };
}

export async function answerData(intent: DataIntent, question: string, src: DataSources, index: HelpIndex, flowName?: string, limit: string | null = null): Promise<LocalAnswer> {
  const gate = DATA_GATE[intent];
  const g = gate ? src.features?.[gate] : null;
  if (g && g.allowed === false) {
    const c = card(index, DATA_PAGE[intent], src.features);
    return { text: `Your plan doesn't include ${c?.name || "that page"} yet. It comes with ${g.needs || c?.needs || "a bigger plan"}; change it under Plan & Pricing.`, pages: [c, card(index, "settings_plan_pricing", null)].filter(Boolean) as HelpCard[] };
  }
  try {
    switch (intent) {
      case "flow": return await flowAnswer(question, flowName, src, index);
      case "call_list": return await callListAnswer(src, index);
      case "leads": return await leadsAnswer(src, index);
      case "campaigns": return await campaignsAnswer(src, index);
      case "approvals": return await approvalsAnswer(src, index);
      case "plan": return await planAnswer(src, index, limit);
      case "channel": return await channelAnswer(question, src);
      case "today": return await todayAnswer(src, index);
      case "handoff": return await handoffAnswer(question, src, index);
      case "consulting": return await consultingAnswer(src, index);
      case "owed": return await owedAnswer(src, index, question);
    }
  } catch {
    const c = card(index, DATA_PAGE[intent], src.features);
    return { text: `I couldn't read that from your account just now. ${c ? `It's on ${c.name}: ${c.path}.` : ""}`.trim(), pages: c ? [c] : [], tone: "warn" };
  }
  return { text: "" };
}
