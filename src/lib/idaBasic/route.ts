// idaBasic/route.ts - IDA Basic's one door: a question (and the conversation so far)
// in, what the chat does out. Used by the bubble (lib/askArgusBubble.ts routeBubble),
// the doer chat (lib/argusDo.ts doRoute) and the question bank checker.
//
//   ticket   "I'm stuck", "open a ticket": the ticket form
//   data     the business's own records: today's work, the Call list, leads,
//            approvals, the plan, a workflow, connecting a network (lib/askArgusData.ts)
//   answer   IDA Basic's answer (engine.ts) as a chat message: the How To steps with
//            Tour | Self Guided | Read it | Open, a "Do you mean X or Y?" with a button
//            each, one clarifying question, or a troubleshooting step with That didn't
//            work / That fixed it and, after two tries, Open a support ticket
//   pass     not IDA Basic's (smalltalk, a tour): the bubble's own routing answers
//
// Live state (connected or not) is added after, by withLiveState, from the readers the
// page hands in. A question IDA Basic could not place is logged anonymized (misses.ts).
//
// PURE: no React, no fetch.

import { idaBasic, intentOf, resolve, TODAY, ENGAGEMENT_SECTION, type BasicMeta, type BasicResult, type Turn } from "./engine";
import { buildCorpus, type Owns, type SectionDoc } from "./corpus";
import { AREAS } from "./areas";
import { CONCEPT_BY_ID, NETWORK_OBJECTS } from "./vocab";
import { dataIntentOf, type DataIntent } from "../askArgusData";
import { accountQuestion, limitKeyIn, limitKeyOfObjects } from "../planStatus";
import { prepareIndex, toCard, type FeatureAnswerLike, type HelpCard, type HelpIndex } from "../helpAnswer";
import { connectCard, networkCapReached, networkCapWords, stateOf, NETWORK_NAMES, PLAN_PRICING_CARD, type Network, type SocialConnectionLike } from "../socialConnect";
import type { ChatMessage } from "../askArgus";
import { profitAnswer, type ProfitPayload } from "../profitPlan";
import { timeOffAnswer, asksTimeOffBalance } from "../timeOffAnswer";
import type { TimeOffData } from "../stellaPayrollTimeOff";
import { owedAskOf } from "../owedAsk";

/** What IDA Basic keeps on an answer: what it was about, and what the ticket needs. */
export interface BasicMessageMeta extends BasicMeta {
  /** Live state to read before the answer is shown ("profit": the business's own Profit plan, 17 Nov 2026). */
  state?: "social" | "profit" | "engagement" | "timeoff" | null;
  /** The question as asked, for a "profit" answer (which kind of job it names) or a "timeoff" one (which person it names). */
  asked?: string | null;
  network?: string | null;
  /** The ticket form's prefill (Open a support ticket). */
  ticket?: TicketPrefill | null;
}

export interface TicketPrefill {
  subject: string;
  description: string;
  /** Goes to the ticket's internal note (LUMEN POST /argus/tickets context). */
  area: string;
  tried: string[];
}

export type Message = Omit<ChatMessage, "id" | "at" | "from">;

export type BasicRoute =
  | { kind: "ticket" }
  | { kind: "data"; intent: DataIntent | "today"; asked: string; flowName?: string; limit?: string | null }
  | { kind: "answer"; message: Message; result: BasicResult; log: LogEntry | null }
  | { kind: "pass" };

/** A question for the learning log (misses.ts anonymizes it before it leaves the browser). */
export interface LogEntry {
  event: "miss" | "clarify" | "choose" | "ticket_offered" | "ticket_sent" | "fixed" | "not_fixed";
  question: string;
  intent: string;
  sections: string[];
  confidence: number;
}

export const STUCK = /\b(i'?m stuck|i am stuck|submit a ticket|open a ticket|open a support ticket|support ticket|talk to (a )?(person|human|someone))\b/i;

/** The buttons a troubleshooting step offers. */
export const DIDNT_WORK_LABEL = "That didn't work";
export const FIXED_LABEL = "That fixed it";
export const TICKET_LABEL = "Open a support ticket";

export interface RouteDeps {
  index: HelpIndex;
  features?: Record<string, FeatureAnswerLike> | null;
  flowNames?: string[];
  business?: string | null;
  /** The meaning model's near sections for this question (LUMEN; semanticClient.ts semanticMap), or null. */
  meaning?: ReadonlyMap<string, number> | null;
  /** The product lines the business has (lib/idaBasic/ownedLines.ts); null = not known, ranked as before. */
  owns?: Owns | null;
  /** The page the chat is open on (a pathname): its own How To sections lead (engine.ts HERE_BOOST). null = not known. */
  here?: string | null;
}

/** The Help topic's card for a section: Tour | Self Guided | Read it | Open <page>. */
function topicCard(doc: SectionDoc, deps: RouteDeps): HelpCard | null {
  const p = prepareIndex(deps.index);
  const e = p.byId.get(`topic:${doc.topicId}`);
  if (!e) return null;
  const card = toCard(e, deps.features ?? null, p.byId);
  // The section's own page, when its steps start somewhere else than its topic's (HowToSection.open): the button goes
  // where the steps begin. Tour, Self Guided and Read it stay the topic's.
  return doc.open ? { ...card, route: doc.open.route, open: doc.open.label } : card;
}

const SOCIAL_SECTIONS = new Set(["creative-studio-posts#steps-disconnect-a-social-channel", "creative-studio-posts#steps-reconnect-a-channel-that-expired", "creative-studio-posts#troubleshooting-social-posts"]);

/**
 * Answers whose job IDA Advanced can do for the owner (D-ASK-IDA-POST-CATEGORY-MISROUTE, Brandon 17 Nov 2026:
 * "ask if I want IDA to update the category"). IDA Basic never changes a record: it gives the steps, says
 * IDA Advanced can do it (the How To's own last step) and offers the button to Ask IDA's full page, where
 * IDA Advanced shows the change on a card and does nothing until the owner presses Allow once
 * (LUMEN doer: change_post_terms, What IDA may do > ARION > Website).
 */
export const ADVANCED_CAN_DO: Readonly<Record<string, string>> = Object.freeze({
  "blog-page#steps-change-add-or-remove-a-post-s-category-or-tag": "Ask IDA Advanced to change it",
  // N-ASK-IDA-ENGAGEMENT (19 Nov 2026): IDA Advanced reads the business's posts and writes the engagement plan with the owner.
  [ENGAGEMENT_SECTION]: "Ask IDA Advanced for an engagement plan",
});
/** Where IDA Advanced works: a new chat on Ask IDA's full page (help/howto/ask-argus-do-it.ts open). */
export const ADVANCED_ROUTE = "/app/services/argus_chat?view=new";

/** The cards under an answer: Social Channels first for a channel job, then the topic. */
function cardsFor(doc: SectionDoc | null, network: string | null, deps: RouteDeps): HelpCard[] {
  const out: HelpCard[] = [];
  if (doc && SOCIAL_SECTIONS.has(doc.id)) out.push(connectCard(null, null, null));
  const t = doc ? topicCard(doc, deps) : null;
  if (t) out.push(t);
  void network;
  return out;
}

/** The ticket's words: the question, the business, the area, what was tried. */
export function ticketPrefill(question: string, area: string, tried: string[], deps: RouteDeps, extra: string[] = []): TicketPrefill {
  const a = AREAS[area] || AREAS.general;
  return {
    subject: `Ask IDA: ${a.label} ${tried.length ? "still not working" : "need help"}`.slice(0, 120),
    description: [
      `Question: ${question}`,
      deps.business ? `Business: ${deps.business}` : null,
      `Area: ${a.label}`,
      tried.length ? `What we tried (from IDA's steps):\n${tried.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : null,
      ...extra,
    ].filter(Boolean).join("\n\n"),
    area: a.key,
    tried,
  };
}

/**
 * The line in front of an answer whose page is not switched on yet (D-PBP-S5-MAILBOXES-IDA, 29 Nov 2026: "does my plan
 * come with email", asked on Hosting > Mailboxes, gave the plan counts and never said what the page says, Business
 * mailboxes: Coming Soon). The How To's topic carries its catalog row (help index feature.availability); the business's
 * own answer wins when it has one. null: the page is live (or nobody knows). PURE.
 */
export function comingSoonLine(doc: Pick<SectionDoc, "topicId">, deps: Pick<RouteDeps, "index" | "features">): string | null {
  const e = prepareIndex(deps.index).byId.get(`topic:${doc.topicId}`);
  const key = e?.feature?.key;
  const mine = key ? deps.features?.[key]?.availability : null;
  const availability = String(mine || e?.feature?.availability || "").toLowerCase();
  if (availability !== "coming_soon") return null;
  return `Coming soon: ${e?.name || "this page"}. Its page is there to look around, and what you ask for there waits until it is switched on. Here is how it will work:`;
}

/** IDA Basic's result as a chat message. */
export function messageOf(r: BasicResult, question: string, deps: RouteDeps): Message {
  switch (r.kind) {
    case "answer": {
      const pages = cardsFor(r.doc, r.network, deps);
      const can = ADVANCED_CAN_DO[r.doc.id];
      const soon = comingSoonLine(r.doc, deps);
      return { text: soon ? `${soon}

${r.text}` : r.text, pages, ...(can ? { cta: { label: can, to: ADVANCED_ROUTE } } : {}), basic: { ...r.meta, state: r.state, network: r.network, ...(r.state === "profit" || r.state === "timeoff" ? { asked: question } : {}) } } as Message;
    }
    case "choose":
      return { text: r.text, suggestions: r.suggestions, basic: { ...r.meta, offered: r.suggestions } } as Message;
    case "clarify":
      return { text: r.text, walkthroughs: true, ticket: true, basic: { ...r.meta, ticket: ticketPrefill(question, "general", [], deps) } } as Message;
    case "thanks":
      return { text: r.text, basic: { ...r.meta } } as Message;
    case "trouble": {
      const pages = cardsFor(r.doc, r.network, deps);
      const prefill = r.ticket ? ticketPrefill(question, r.area, r.tried, deps) : null;
      return {
        text: r.text,
        pages,
        ...(r.ticket ? { ticket: true } : { suggestions: [DIDNT_WORK_LABEL, FIXED_LABEL] }),
        basic: { ...r.meta, state: r.state, network: r.network, ticket: prefill },
      } as Message;
    }
    default:
      return { text: "" };
  }
}

/** The first question of a trouble conversation (what the ticket says was asked). */
function firstTroubleQuestion(turns: readonly Turn[], fallback: string): string {
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (t.from === "ida" && t.basic?.trouble?.step === 1) {
      const asked = turns[i - 1];
      return asked && asked.from === "you" ? asked.text : fallback;
    }
  }
  return fallback;
}

/** "What plan am I on", "how much usage is left": the business's plan as it stands, never what a plan includes or how to change it. */
export const PLAN_STATE = /\b(what|which) plan (am i|are we|do i have|is (this|mine|my business))\b|\bwhat('?s| is) my (plan|subscription)\b|\bhow much (ai |agent )?usage\b|\busage (do i have )?left\b|\bam i (out of|running out of|near)\b|\bhow much (have|did) i use\b|\b(invoices?|receipts?|bills?) from you\b/i;
/** "What campaigns are scheduled", "what's going out": what is lined up to send, never how a campaign is set up. */
export const CAMPAIGN_STATE = /\b(scheduled|queued|upcoming|planned|lined up|next)\b|\bwhat('?s| is| am i) (going out|sending)\b/i;

/**
 * Is a question the data reader matched really about the business's own records right now (17 Nov 2026)?
 * Until now any question with no action verb went to the reader its words matched, so "which plan has the crew
 * app", "does the website chat use my AI usage" and "where do replies to my campaigns go" were answered with the
 * plan card or the list of scheduled campaigns. A reader answers when the question asks about the records (it
 * starts with what / which / how many / who ..., or the intent is a data question), or it is a few words naming
 * the list ("my call list"); the plan and the campaigns readers also need the words that ask for their state.
 */
export function readerFits(intent: DataIntent, text: string, f: { job: number; data: boolean; aboutRecords: boolean }): boolean {
  // Drafts from the person's own AI apps (16 Nov 2026): handoffAskOf matched whole questions, so it always fits.
  if (intent === "handoff") return true;
  // "What am I signed up for", "what are my plans and usage": the account as it stands, too (lib/planStatus.ts
  // accountQuestion; D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, 19 Nov 2026).
  if (intent === "plan") return PLAN_STATE.test(text) || !!accountQuestion(text);
  if (intent === "campaigns" && !CAMPAIGN_STATE.test(text)) return false;
  const words = text.trim().split(/\s+/).length;
  return f.aboutRecords || f.data || (!f.job && words <= 6);
}

/**
 * The one door. `turns`: the conversation before this question (oldest first).
 * `pass` when IDA Basic is not the one to answer (the bubble's own routing goes on).
 */
export function basicRoute(text: string, turns: readonly Turn[], deps: RouteDeps): BasicRoute {
  const t = String(text || "").trim();
  if (!t) return { kind: "pass" };
  if (STUCK.test(t)) return { kind: "ticket" };
  const it = intentOf(t, turns);
  // A problem, or how the last step went: IDA Basic's troubleshooting, before anything else
  // (Brandon, 16 Nov 2026: "I'm having problems getting my linked in posts to work" got "LinkedIn is connected").
  // "How much vacation is left" is never the plan's limits ("left"): the Balances answer (8 Dec 2026).
  if (it.intent !== "troubleshoot" && it.intent !== "feedback_bad" && it.intent !== "feedback_good" && !asksTimeOffBalance(t)) {
    // Money owed to the business, in any wording, before today's list (D-ASK-IDA-OWED-ANSWERS-HOWTO, 14 Dec 2026: "who owes
    // me money" got "11 invoices are past due ($2,385)" with no names, and "which customers owe me the most money and what
    // should I do about it this week" got the Who to chase How To): the owed reader names the customers and the amounts.
    if (owedAskOf(t)) return { kind: "data", intent: "owed", asked: t };
    if (TODAY.test(t)) return { kind: "data", intent: "today", asked: t };
    const q = resolve(t, turns);
    // A job to do ("cancel my subscription", "reconnect LinkedIn") is the How To's, not a reader's;
    // a question about the records ("what plan am I on", "who should I call") is the reader's.
    const job = q.actions.filter((a) => a !== "find" && a !== "approve");
    const data = dataIntentOf(t, deps.flowNames || []);
    // The plan, usage and limits (D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, 16 Nov 2026): a limit question is
    // always the business's own numbers. "Is there a limit on how many of these I can have connected":
    // "these" is the conversation's subject (social accounts), so the limit is the social networks'.
    if (data && data.intent === "plan" && (data.limit || data.limitAsked)) {
      const limit = data.limit || limitKeyOfObjects(q.objects, t) || null;
      return { kind: "data", intent: "plan", asked: t, limit };
    }
    // "What about posts?" after a limit answer: that limit.
    const lastLimit = [...turns].reverse().find((x) => x.from === "ida")?.basic?.limit;
    if (lastLimit && /^\s*(and|also|what about|how about|same for|and for|what of)\b/i.test(t)) {
      const limit = limitKeyIn(t) || limitKeyOfObjects(q.objects, t);
      if (limit) return { kind: "data", intent: "plan", asked: t, limit };
    }
    const aboutRecords = /^\s*(what|which|how many|how much|who|whom|is|are|am|do i have|did|any)\b/i.test(t);
    if (data && (data.intent === "channel" ? !q.actions.includes("reconnect") && !q.actions.includes("disconnect") : readerFits(data.intent, t, { job: job.length, data: it.intent === "data", aboutRecords }))) {
      return { kind: "data", intent: data.intent, asked: t, ...(data.flowName ? { flowName: data.flowName } : {}) };
    }
    // "And Facebook?" after a connect question: the connect answer for Facebook, with its live state.
    const net = q.objects.find((o) => NETWORK_OBJECTS.has(o));
    if (q.followUp && q.actions[0] === "connect" && net && (net === "linkedin" || net === "facebook" || net === "instagram")) {
      return { kind: "data", intent: "channel", asked: `connect ${NETWORK_NAMES[net as Network]}` };
    }
  }
  const r = idaBasic(t, turns, { meaning: deps.meaning ?? null, owns: deps.owns ?? null, here: deps.here ?? null });
  if (r.kind === "pass") return { kind: "pass" };
  // The engine's own data answer is the one it names (it only names today's list), never every data answer turned into it.
  if (r.kind === "data") return { kind: "data", intent: r.intent, asked: t };
  const asked = r.kind === "trouble" && r.step > 1 ? firstTroubleQuestion(turns, t) : t;
  const message = messageOf(r, asked, deps);
  const log: LogEntry | null = r.kind === "clarify" ? { event: "miss", question: t, intent: it.intent, sections: [], confidence: 0 }
    : r.kind === "choose" ? { event: r.confidence === 0 ? "clarify" : "choose", question: t, intent: it.intent, sections: r.options.map((d) => d.id), confidence: Number(r.confidence.toFixed(3)) }
      : r.kind === "trouble" && r.ticket ? { event: "ticket_offered", question: t, intent: it.intent, sections: r.doc ? [r.doc.id] : [], confidence: 1 }
        : r.kind === "answer" && r.confidence < 0.12 ? { event: "choose", question: t, intent: it.intent, sections: [r.doc.id, ...(r.also ? [r.also.id] : [])], confidence: Number(r.confidence.toFixed(3)) }
          : null;
  return { kind: "answer", message, result: r, log };
}

// -- live state ----------------------------------------------------------------------------

/**
 * The answer with the business's live state in front: "LinkedIn is connected for
 * Intelligent Analytics as Intelligent Analytics." and the Social Channels button named
 * for what to press. `conns` null: it could not be read (said plainly). `errors`: the
 * recent failed posts' reasons, which go into the ticket (never on screen).
 */
export function withLiveState(m: Message, conns: SocialConnectionLike[] | null, opts: { business?: string | null; errors?: string[]; features?: Record<string, FeatureAnswerLike> | null; index?: HelpIndex | null } = {}): Message {
  const meta = (m as { basic?: BasicMessageMeta }).basic;
  if (!meta || meta.state !== "social") return m;
  const who = opts.business ? ` for ${opts.business}` : "";
  const nets: Network[] = meta.network && NETWORK_OBJECTS.has(meta.network) && meta.network in NETWORK_NAMES ? [meta.network as Network] : ["linkedin", "facebook", "instagram"];
  // The plan's networks are all in use and this one is not among them (17 Nov 2026 walk, step 1):
  // the answer is the plan limit, not "press Connect" (which only shows the red box). Its Tour,
  // Self Guided and Read it are the plan limits How To's; the buttons open Social Channels and Plan & Pricing.
  const cap = nets.length === 1 ? networkCapReached(nets[0], conns, opts.features) : null;
  if (cap) {
    const p = opts.index ? prepareIndex(opts.index) : null;
    const e = p?.byId.get("topic:plan-limits");
    const topic = e && p ? toCard(e, opts.features ?? null, p.byId) : null;
    const pages = [connectCard(null, null, null), ...(topic ? [topic] : [PLAN_PRICING_CARD])];
    const rest = { ...(m as Record<string, unknown>) };
    delete rest.suggestions;
    return { ...rest, text: networkCapWords(nets[0], cap, opts.business), pages, basic: { ...meta, ticket: null } } as Message;
  }
  const lines = nets.map((n) => {
    const s = stateOf(n, conns);
    const name = NETWORK_NAMES[n];
    if (!s) return `I couldn't check ${name} just now.`;
    if (s.kind === "connected") return `${name} is connected${who}${s.name ? ` as ${s.name}` : ""}.`;
    if (s.kind === "expired") return `${name} needs to be reconnected${who}: its card says Expired: reconnect.`;
    return `${name} isn't connected${who}.`;
  });
  const one = nets.length === 1 ? stateOf(nets[0], conns) : null;
  const pages = (m.pages || []).map((p) => (p.id === "my_brand_social_channels" && nets.length === 1 ? connectCard(nets[0], one, null) : p));
  const ticket = meta.ticket ? { ...meta.ticket, description: [meta.ticket.description, `What IDA saw: ${lines.join(" ")}`, ...(opts.errors?.length ? [`Recent failed posts:\n${opts.errors.slice(0, 5).map((e) => `- ${e}`).join("\n")}`] : [])].join("\n\n") } : meta.ticket;
  return { ...m, text: `${lines.join(" ")}\n\n${m.text}`, pages, basic: { ...meta, ticket } } as Message;
}

/**
 * The answer with the business's own Profit plan numbers in front (17 Nov 2026, IDA Ultra's Profit Analyst):
 * "Weekly mowing earns $17.89 for every hour of work it takes (412 jobs, Dec 2025 to Nov 2026). See Ledger &
 * Reporting > Insights > Profit plan." Not on IDA Ultra: the locked words and Plan & Pricing. `plan` null (could
 * not be read) or switched off: the How To as it was. PURE.
 */
export function withProfitState(m: Message, plan: ProfitPayload | null): Message {
  const meta = (m as { basic?: BasicMessageMeta }).basic;
  if (!meta || meta.state !== "profit") return m;
  const a = profitAnswer(plan, meta.asked || "");
  if (!a) return m;
  const pages = a.locked ? [...(m.pages || []), PLAN_PRICING_CARD] : m.pages;
  return { ...m, text: `${a.text}\n\n${m.text}`, pages } as Message;
}

/**
 * The Balances How To with the business's own time-off balances in front (8 Dec 2026): "Time off left after the 27 Nov
 * payroll: Marcus Lee: Vacation 40 hr, Sick time 12 hr; ...", only the people the question names when it names any.
 * `data` null (could not be read, or no Payroll here): the How To alone. PURE.
 */
export function withTimeOffState(m: Message, data: TimeOffData | null): Message {
  const meta = (m as { basic?: BasicMessageMeta }).basic;
  if (!meta || meta.state !== "timeoff") return m;
  const line = timeOffAnswer(data, meta.asked || "");
  if (!line) return m;
  return { ...m, text: `${line}

${m.text}` } as Message;
}

/** The business's social numbers for the last N days (LUMEN GET /my-brand/social/analytics/summary). */
export interface SocialSummaryLike {
  window_days?: number;
  posts?: { published?: number } | null;
  reach?: number;
  impressions?: number;
  engagement?: number;
}

const count = (n: number) => Number(n || 0).toLocaleString("en-US");

/**
 * The engagement How To with the business's own social numbers in front (N-ASK-IDA-ENGAGEMENT, Brandon 19 Nov 2026:
 * "using the business's own social numbers when its networks are connected"). No network connected: said, with where
 * to connect. Numbers read: posts that went out, people reached, and likes, comments, shares, saves and clicks with
 * their share of the reach. `summary` null (could not be read, or the plan has no social numbers): the How To alone.
 * `conns` null: not known, so only the numbers decide. PURE.
 */
export function withEngagementState(m: Message, summary: SocialSummaryLike | null, conns: SocialConnectionLike[] | null): Message {
  const meta = (m as { basic?: BasicMessageMeta }).basic;
  if (!meta || meta.state !== "engagement") return m;
  const connected = conns ? (["linkedin", "facebook", "instagram"] as Network[]).filter((n) => stateOf(n, conns)?.kind === "connected") : null;
  let line: string | null = null;
  if (connected && connected.length === 0) {
    line = "None of your social accounts is connected yet, so there are no numbers of yours to read. Connect Facebook, Instagram or LinkedIn in Social Channels first; then your reach and engagement show in Digital Presence → Insights → Trends → Social Presence.";
  } else if (summary) {
    const days = Number(summary.window_days) || 30;
    const posts = Number(summary.posts?.published || 0);
    const reach = Number(summary.reach || 0);
    const eng = Number(summary.engagement || 0);
    const who = connected && connected.length ? ` (${connected.map((n) => NETWORK_NAMES[n]).join(", ")})` : "";
    if (!posts && !reach && !eng) line = `Your social numbers${who}, last ${days} days: no posts went out and nothing was counted yet, so start with a steady rhythm (step 3) and look again in a month.`;
    else {
      const share = reach > 0 ? ` (${((eng / reach) * 100).toFixed(1)}% of the people reached)` : "";
      line = `Your social numbers${who}, last ${days} days: ${count(posts)} ${posts === 1 ? "post" : "posts"} went out, ${count(reach)} people reached, ${count(eng)} likes, comments, shares, saves and clicks${share}.`;
    }
  }
  if (!line) return m;
  const pages = connected && connected.length === 0 ? [connectCard(null, null, null), ...(m.pages || [])] : m.pages;
  return { ...m, text: `${line}\n\n${m.text}`, pages } as Message;
}

/** The objects a message was about, as names ("LinkedIn"): for logs and tests. */
export function subjectNames(meta: BasicMeta | null | undefined): string[] {
  return (meta?.objects || []).map((o) => CONCEPT_BY_ID.get(o)?.label || o);
}

void buildCorpus;
