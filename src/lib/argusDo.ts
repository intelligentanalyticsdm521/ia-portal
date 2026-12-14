// argusDo.ts - ARGUS does it: the Portal's half of the contract with LUMEN's
// /api/v1/argus/do* (scope SCOPE_ARGUS_DOES_IT_2026-11-06, approved by Brandon
// 6 Nov 2026: "I want ask argus and the argus AI to be able to run everything.
// It can flip things on with client approval.").
//
//   POST /argus/do                          ask (a question, or work to do)
//   POST /argus/do/permissions/:requestId   the owner's answer to a permission card
//   POST /argus/do/actions/:actionId/undo   Undo on a done card
//   GET  /argus/do/permissions              the rules (Settings > ARGUS > What ARGUS may do)
//   PUT  /argus/do/permissions/:kind        change one rule
//   GET  /argus/do/summary?date=YYYY-MM-DD  Home's daily summary card
//   GET  /argus/do/conversations/:id        the shared conversation's turns
//   GET  /argus/do/enabled                  is it on for this business: its IDA level (Advanced or Ultra), or LUMEN's
//                                           optional ARGUS_DO_TENANTS override (19 Nov 2026); level and, for IDA Basic,
//                                           the upgrade sentence (readDoLevel)
//
// Every answer is read defensively: a Part the Portal does not know is dropped,
// a link that is not a Portal path is never made a link, and a failure is said
// in plain words, never the raw body.
//
// PURE: no React, no MSAL, no fetch of its own (the transport is handed in), so
// test/argus-do-lib.test.mjs imports it directly.
import { ADVICE, OUT_OF_CREDITS_WORDS, type StorageLike } from "./askArgus";
import { readWebsiteCard, readWebsitePublish, readWebsiteChangeView, websiteChangePath, type WebsiteCard, type WebsitePublish, type WebsiteChangeView } from "./idaWebsiteChanges";
import { AI_WORK, asksAboutThisPage, pickedOffered, routeBubble, CLOSEST_WORDS, NOT_HERE_WORDS, type BubbleDeps, type BubbleRoute } from "./askArgusBubble";
import { businessYesterdayIso } from "./businessDates";
import { connectIntentOf } from "./socialConnect";
import { accountQuestion } from "./planStatus";
import { handoffAskOf } from "./handoffBatches";
import { dataIntentOf } from "./askArgusData";
import { owedAskOf } from "./owedAsk";
import { asksSocialEngagement, intentOf, resolve, subjectOf, TODAY } from "./idaBasic/engine";
// Consultant mode ("Your IDA, working in a client's business", 17 Nov 2026).
import {
  readDoSession, readOwnerAnswer, readOwnerCard, readReadback, readSentForApproval,
  type DoSession, type OwnerAnswerPart, type OwnerCard, type ReadbackPart, type SentForApprovalPart,
} from "./idaInClient";
import { isWorkMessage, multiPart } from "./idaUnderstand";

// -- the contract's shapes ---------------------------------------------------------------------------

export interface DoLink { label: string; href: string }

export interface DoSuggestion {
  id: string;
  title: string;
  why: string;
  kind: "do" | "turn_on";
  /** The message the Portal sends when Do it (or Turn it on) is pressed. */
  ask: string;
}

export interface PermissionRequest {
  id: string;
  kind: string;
  tool: string;
  title: string;
  bullets: string[];
  /**
   * Bullets drawn under a heading you can open ("Mon Dec 14 -> Wed Dec 16: 2 jobs", push the week; Codex 9 Dec 2026: 5 of 12
   * jobs then a long list). `at` = the places in `bullets`; every other bullet is drawn as before.
   */
  groups?: { title: string; at: number[] }[];
  previews: DoLink[];
  usageText: string;
  undoText: string;
  /** "Always allow campaigns under 200 people"; null: Always is not offered for this one. */
  alwaysLabel: string | null;
  limit: Record<string, unknown> | null;
  /**
   * Who asked, when it was not this chat: "Asked by Claude for owner@yourbusiness.com." (a connected
   * AI app's request, Connect your AI 16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html step 4).
   * null: IDA asked in this chat.
   */
  askedBy: string | null;
  /** Over an Always rule's per-day limit: the limit, this request's day count, how many are on the card and how many were already done today. */
  over?: { limit: number; size: number; onCard: number; before: number };
  /** A website change (PLAN_IDA_WORK 7.6): drawn as the mockup's change card (lib/idaWebsiteChanges.ts). */
  website?: WebsiteCard;
  /**
   * A choice the owner makes on the card itself (IDA runs your social media, approved 16 Nov 2026):
   * Social Media's switch-on card asks "Write next week's drafts on ___ at ___". Both start EMPTY and
   * the owner picks them; IDA never fills them in (memory feedback_never_set_agent_cadence).
   */
  pick?: SchedulePick | null;
  /**
   * A card a CONSULTANT's IDA sent to the client's owner ("Your IDA, working in a client's business", approved
   * 17 Nov 2026): who asked, what happens, the cost to you, and the card's second yes (lib/idaInClient.ts).
   */
  owner?: OwnerCard;
}

/** The day-and-time pick on a switch-on card. */
export interface SchedulePick { kind: "schedule"; label: string; day: null; time: null }
/** What the owner picked: run_day sun..sat, run_time HH:MM (the role's own settings). */
export interface SchedulePicked { run_day: string; run_time: string }

export type StepState = "done" | "working" | "failed";

/**
 * A playbook's card (ARGUS runs the business, approved 9 Nov 2026: the proposal
 * job, LUMEN services/argus/doer/playbooks/proposal.js). Its answer goes to
 * POST /argus/do/cards/:id and comes back as a doer turn. One shape, read
 * leniently; the kind says which fields it carries.
 *   customer_pick  lead, options, picked, someoneElse
 *   customer_form  lead, fields (Name, Phone or email, Service address), add, notNow, problem
 *   sizes          lead, fields (only the sizes the services are priced by), use, map, problem
 *   measured       lead, quote, use, type, map
 *   map            lead, measure, type, saved, map (Property Maps on the address), note
 *   template       lead, options, picked, theme, use
 *   words          items (standard text / none / written, with the save tick), writeAi, writeOwn, use, problem
 *   draft          lead, lines, suggestion (Also add?), totals, review, open, usage
 */
export const CARD_KINDS = Object.freeze(["customer_pick", "customer_form", "sizes", "measured", "map", "template", "words", "draft"] as const);
export type CardKind = (typeof CARD_KINDS)[number];
export interface CardOption { id: string; title: string; detail: string }
export interface CardField { key: string; label: string; value: string }
export interface CardWordsItem { offeringId: string; name: string; status: "standard" | "none" | "written"; quote: string | null; from: "standard" | "ai" | "owner" | null; save: boolean; saveLabel: string }
export interface CardMoneyRow { label: string; amount: string }
export interface CardMap { route: string; contactId: string | null; contactName: string | null; address: string | null }
export interface PlaybookCard {
  id: string;
  job: string;
  kind: CardKind;
  lead: string;
  options: CardOption[];
  picked: string | null;
  fields: CardField[];
  items: CardWordsItem[];
  lines: CardMoneyRow[];
  totals: CardMoneyRow[];
  suggestion: CardMoneyRow | null;
  quote: string | null;
  theme: string | null;
  note: string | null;
  problem: string | null;
  usage: string | null;
  /** draft (J3, 9 Dec 2026): "Customer details needed" when the customer was added with the name only; Send is off, Finish the customer is on. */
  detailsNeeded: string | null;
  /** J3: a line with no price (a service not in the list): Price needed, and Send is off until it is priced. */
  priceNeeded: string | null; priceNote: string | null;
  open: DoLink | null;
  map: CardMap | null;
  /** The buttons' words, as the server wrote them (someoneElse, add, notNow, use, map, type, measure, saved, writeAi, writeOwn, review). */
  words: Record<string, string>;
}
/** What an answer to a card sends (the playbook reads it by the card's kind). */
export type CardAnswer = Record<string, unknown>;

export type Part =
  | { type: "text"; text: string }
  | { type: "link"; label: string; href: string }
  /** items (LUMEN since 16 Nov 2026): each source with the page it is on, for Ask IDA's "What IDA looked at". */
  | { type: "sources"; text: string; items?: SourceItem[] }
  | { type: "suggestions"; items: DoSuggestion[] }
  | { type: "permission"; request: PermissionRequest }
  | { type: "steps"; items: Array<{ label: string; state: StepState }> }
  /** kind (LUMEN since 16 Nov 2026): the rule it ran under ("Rules IDA followed"). */
  | { type: "done"; summary: string; links: DoLink[]; undo: { actionId: string; until: string | null; untilText?: string | null } | null; ok: boolean; kind?: string; started?: boolean; publish?: WebsitePublish }
  | { type: "refused"; text: string }
  | { type: "card"; card: PlaybookCard }
  /** One question with answer chips (the Social plan chat, 16 Nov 2026): a chip sends its words; Skip says skip. */
  | { type: "question"; question: string; step: number | null; total: number | null; chips: string[]; skip: boolean; note: string | null }
  /** The draft Social plan, under its headings (mockup section 1, "Your Social plan · draft"). */
  | { type: "social_plan"; saved: boolean; sections: Array<{ heading: string; text: string }>; link: DoLink | null }
  /** Consultant mode (17 Nov 2026, lib/idaInClient.ts): what IDA understood, what was sent to the owner, what the owner answered. */
  | ReadbackPart
  | SentForApprovalPart
  | OwnerAnswerPart
  /**
   * The month plan IN the chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026): after the yes on "Plan January?",
   * components/argus/knowledge/ContentPlanChatCard.tsx draws progress, the rows, the drafts and their questions
   * from ARION's own plan API. month YYYY-MM; roles arion.blog and/or arion.social.
   */
  | { type: "content_plan"; month: string; roles: string[] }
  /**
   * The strategy interview IN the chat (A-SBP-CONSULTANT-FLOW, approved 20 Nov 2026): "Let's do my 2027 business plan".
   * components/ida/StrategyFlow.tsx StrategyFlowChatCard draws the whole job (the cards one at a time, where you are,
   * the goal, who does what, the check-in, writing the plan) from LUMEN's flow. piece: one of the four strategies.
   */
  | { type: "strategy_flow"; piece: "arion" | "spark" | "oliver" | "stella"; year: number }
  /**
   * Something IDA was asked to do to rows of the month plan, in plain words (D-IDA-NOT-A-REAL-CHAT, 20 Nov 2026):
   * components/argus/knowledge/ContentActionCard.tsx does it ONCE with the owner's own sign-in (ARION's owner routes)
   * and shows the updated previews. items are plan row ids; refs the D/T numbers IDA used.
   */
  /** The newsletter IDA wrote with the owner (a draft issue in Newsletter Studio); action publish = the owner's yes, done once by the card. */
  | { type: "newsletter"; issueId: number; action: "publish" | null }
  | { type: "content_action"; id: string; month: string; roles: string[]; action: ContentActionKind; items: string[]; refs: string[]; change: string | null; date: string | null; answers: string[] | null; words: string; at?: string | null;
      /** action draft: ONE new blog piece on the owner's topic (ask-ida-owner-words-1208), with or without their questions. */
      topic?: string | null; ownerInput?: boolean; question?: number | null; keep?: boolean;
      /** action draft: asked for in the chat and NOT put on the plan (J4, 9 Dec 2026); date is the day its Put it on button offers. */
      unplaced?: boolean;
      /** action draft: a SOCIAL post (J4 social, 9 Dec 2026), with the networks the owner named. */
      role?: "arion.social"; channels?: string[];
      /** action show: the pieces as document cards only, no article or questions drawn (Ask IDA pass 5: the waiting list and this month's posts). */
      list?: boolean;
      /** action answer: the owner's notes on the piece, saved into its notes box, never sent (ask-ida-pass4-1208, bank c05#2). */
      notes?: string | null }
  /**
   * The chat's Documents pane, as IDA was asked (ask-ida-owner-words-1208, 8 Dec 2026: "can you clear the documents
   * section for anything that has been approved"): hide = true hides what is approved or sent (nothing deleted), false
   * shows all again. titles = what IDA said it hid. at = when IDA said it (the newer of this and the pane's own button wins).
   */
  | { type: "docs_filter"; hide: boolean; titles: string[]; at: string | null;
      /** all: this chat's own pane was empty, so the request is for the Documents list (every chat's pieces), which the card reads and hides. */
      scope?: "all" }
  /**
   * How IDA did this answer (Codex 8 Dec 2026: the pane said only "No web pages were used in this chat"): which IDA
   * and model, each tool that ran (ok or failed), the work it started. Drawn in How IDA did this, never in the chat.
   */
  | { type: "how"; engine: string; models: string[]; tools: Array<{ name: string; words: string; ok: boolean }>; started: string[]; route?: string };

export const CONTENT_ACTIONS = Object.freeze(["approve", "change", "move", "remove", "write", "answer", "show", "draft", "add", "questions"] as const);
export type ContentActionKind = (typeof CONTENT_ACTIONS)[number];

export interface Turn { parts: Part[] }

/** One thing IDA read to answer: its name ("SPARK > Sales forecast") and its page, when it has one. */
export interface SourceItem { source: string; href: string | null; label: string | null }

/** ofMonth (LUMEN since 16 Nov 2026): this answer's own share of the month's AI usage, when the month is known. */
export interface DoUsage { percentOfMonth: number | null; costUsd: number; ofMonth?: number }

/** What one chat used (GET /argus/do/conversations/:id usage, LUMEN since 16 Nov 2026). Never credits. */
export interface ConversationUsage { freeAnswers: number; advancedAnswers: number; ofMonth: number | null }

/** One card still waiting for the owner's OK (GET /argus/do/waiting, LUMEN since 16 Nov 2026: Ask IDA's Needs you). */
export interface WaitingCard {
  id: string; conversationId: string | null; createdAt: string | null; product: string | null; kind: string; request: PermissionRequest;
  /** A card a consultant's IDA sent to this business's owner (17 Nov 2026): answered here, never in a chat. */
  owner?: boolean;
  /** The consultant's own view of a card that waits for the client's owner: who it waits on. */
  waitingOn?: string | null;
}

export interface DoAnswer { conversationId: string | null; turn: Turn; usage: DoUsage }

/**
 * approve_alt: the owner's second yes on a card a consultant's IDA sent ("Approve, but don't invite Jim yet").
 * take_back: the consultant withdraws a card still waiting for the owner (17 Nov 2026).
 */
export type PermissionChoice = "allow_once" | "always" | "no" | "approve_alt" | "take_back";
export type PermissionMode = "always" | "ask" | "never";

export interface PermissionRule {
  kind: string;
  label: string;
  mode: PermissionMode;
  limit: Record<string, unknown> | null;
  setBy: string | null;
  setAt: string | null;
  default: boolean;
  /**
   * Where the rule sits on Settings > IDA > What IDA may do and what it is (LUMEN sends these since
   * 11 Nov 2026, services/argus/doer/registry.js). Absent from an older server: lib/idaSettings.ts
   * places it from its own copy of the registry.
   */
  product?: string | null;
  area?: string | null;
  /** false = Coming: shown, never switchable. */
  live?: boolean;
  /** One of the four things IDA never does on her own (users, delete, bank, billing). */
  guard?: string | null;
  limitField?: string | null;
  limitLabel?: string | null;
  note?: string | null;
  fixed?: boolean;
  /** Ask first or Never only: each one waits for the owner's own press (website.publish, 7.6). */
  noAlways?: boolean;
  /**
   * What happens when a CONSULTANT's IDA works in your business (LUMEN since 17 Nov 2026): "The owner approves",
   * "Done, with the consultant's name on it", "Done, on the consultant's look-ups"; null when the row says nothing.
   */
  inClient?: string | null;
}

export interface SummaryLine { text: string; href: string | null }

export interface DoSummary {
  done: SummaryLine[];
  waiting: PermissionRequest[];
  worthALook: SummaryLine[];
  usagePercent: number | null;
}

/** One turn of a chat's conversation as the server keeps it: who said it, what, and when (when the server says). */
export type ConversationTurn = ({ from: "you"; text: string } | { from: "argus"; parts: Part[] }) & { at?: string };

/** What a card in the conversation became (GET /argus/do/conversations/:id "decisions"), by request/action id. */
export interface ConversationDecision { answer: PermissionChoice | "change" | "expired"; change: string | null; undone: string | null }
export interface DoConversation {
  conversationId: string | null; turns: ConversationTurn[]; decisions: Record<string, ConversationDecision>; cards: Record<string, string>; usage?: ConversationUsage | null;
  /** The server's name for it ("Connected AI (Claude), Nov 16"), when it sent one (16 Nov 2026). */
  title?: string | null;
}

// -- the addresses -----------------------------------------------------------------------------------

export const DO_BASE = "/api/v1/argus/do";
const enc = (s: string) => encodeURIComponent(s);
/** What IDA did, narrowed (LUMEN doer/history.js pageHistory). from/to are ISO instants (a day's start and the next day's start). */
export interface HistoryQuery { before?: string | null; from?: string | null; to?: string | null; failedOnly?: boolean; q?: string }

export const DO_PATHS = Object.freeze({
  ask: DO_BASE,
  enabled: `${DO_BASE}/enabled`,
  permission: (requestId: string) => `${DO_BASE}/permissions/${enc(requestId)}`,
  undo: (actionId: string) => `${DO_BASE}/actions/${enc(actionId)}/undo`,
  rules: `${DO_BASE}/permissions`,
  rule: (kind: string) => `${DO_BASE}/permissions/${enc(kind)}`,
  summary: (date: string) => `${DO_BASE}/summary?date=${enc(date)}`,
  conversation: (id: string) => `${DO_BASE}/conversations/${enc(id)}`,
  card: (cardId: string) => `${DO_BASE}/cards/${enc(cardId)}`,
  /** Settings > IDA > What IDA did (11 Nov 2026). */
  history: `${DO_BASE}/actions?limit=50`,
  /** What IDA did, narrowed: before (the Load older cursor), from/to (ISO instants), failed only, words (Rest r2, 9 Dec 2026). */
  historyFor: (o: HistoryQuery = {}) => {
    const p = new URLSearchParams({ limit: "50" });
    if (o.before) p.set("before", o.before);
    if (o.from) p.set("from", o.from);
    if (o.to) p.set("to", o.to);
    if (o.failedOnly) p.set("status", "failed");
    if (o.q && o.q.trim()) p.set("q", o.q.trim());
    return `${DO_BASE}/actions?${p.toString()}`;
  },
  /** Ask IDA's Needs you (16 Nov 2026): every card still waiting for the owner's OK, with its chat. */
  waiting: `${DO_BASE}/waiting`,
  /** One page of Needs you (9 Dec 2026): the newest cards older than the cursor `before` (the page before's `next`). */
  waitingPage: (before?: string | null) => `${DO_BASE}/waiting${before ? `?before=${encodeURIComponent(before)}` : ""}`,
});

// -- reading the answers -----------------------------------------------------------------------------

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strOrNull = (v: unknown): string | null => str(v) || null;
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** `{ data: X }` -> X; anything else as it came. */
export function unwrap(body: unknown): unknown {
  return isRec(body) && "data" in body ? body.data : body;
}

/** Only a Portal path is a link (an address the app opens itself): never javascript:, never another site. */
export function isPortalPath(href: unknown): href is string {
  return typeof href === "string" && /^\/(?!\/)/.test(href) && !/[\s<>"]/.test(href);
}

function readLink(v: unknown): DoLink | null {
  if (!isRec(v)) return null;
  const href = str(v.href);
  const label = str(v.label);
  return isPortalPath(href) && label ? { label, href } : null;
}

/** The groups of a card's bullets, each with its heading and places; null when none is usable (a place past the bullets is dropped, a bullet is in one group only). */
function readGroups(v: unknown, n: number): { title: string; at: number[] }[] | null {
  const seen = new Set<number>();
  const out = arr(v).filter(isRec).map((g) => ({
    title: str(g.title),
    at: arr(g.at).filter((i): i is number => typeof i === "number" && Number.isInteger(i) && i >= 0 && i < n && !seen.has(i) && !!seen.add(i)),
  })).filter((g) => g.title && g.at.length);
  return out.length ? out : null;
}

export function readPermissionRequest(v: unknown): PermissionRequest | null {
  if (!isRec(v)) return null;
  const id = str(v.id);
  const title = str(v.title);
  if (!id || !title) return null;
  return {
    id,
    kind: str(v.kind),
    tool: str(v.tool),
    title,
    bullets: arr(v.bullets).map(str).filter(Boolean),
    ...(readGroups(v.groups, arr(v.bullets).map(str).filter(Boolean).length) ? { groups: readGroups(v.groups, arr(v.bullets).map(str).filter(Boolean).length)! } : {}),
    previews: arr(v.previews).map(readLink).filter((l): l is DoLink => !!l),
    usageText: str(v.usageText),
    undoText: str(v.undoText),
    alwaysLabel: strOrNull(v.alwaysLabel),
    limit: isRec(v.limit) ? v.limit : null,
    askedBy: strOrNull(v.askedBy),
    ...(isRec(v.over) && [v.over.limit, v.over.size, v.over.onCard, v.over.before].every((n) => typeof n === "number" && Number.isFinite(n)) ? { over: { limit: v.over.limit as number, size: v.over.size as number, onCard: v.over.onCard as number, before: v.over.before as number } } : {}),
    ...(readWebsiteCard(v.website) ? { website: readWebsiteCard(v.website)! } : {}),
    // Only an EMPTY schedule pick is read: a day or time sent already filled in is never shown as chosen.
    ...(isRec(v.pick) && v.pick.kind === "schedule" ? { pick: { kind: "schedule" as const, label: str(v.pick.label) || "Write next week's drafts on", day: null, time: null } } : {}),
    ...(readOwnerCard(v) ? { owner: readOwnerCard(v)! } : {}),
  };
}

const STEP_STATES: readonly StepState[] = ["done", "working", "failed"];
const BUTTON_WORDS = ["someoneElse", "add", "notNow", "use", "map", "type", "measure", "saved", "writeAi", "writeOwn", "review", "finish"] as const;

function readMoneyRow(v: unknown): CardMoneyRow | null {
  if (!isRec(v)) return null;
  const label = str(v.label);
  return label ? { label, amount: str(v.amount) } : null;
}

/** A playbook card, or null when it is not one the Portal draws. Never an id on screen: ids only ride on the answers. */
export function readCard(v: unknown): PlaybookCard | null {
  if (!isRec(v)) return null;
  const id = str(v.id);
  const kind = str(v.kind) as CardKind;
  if (!id || !CARD_KINDS.includes(kind)) return null;
  const words: Record<string, string> = {};
  for (const k of BUTTON_WORDS) { const w = typeof v[k] === "string" ? str(v[k]) : ""; if (w) words[k] = w; }
  const m = isRec(v.map) ? v.map : null;
  const route = m ? str(m.route) : "";
  return {
    id, job: str(v.job), kind, lead: str(v.lead),
    options: arr(v.options).map((o) => (isRec(o) && str(o.id) && str(o.title) ? { id: str(o.id), title: str(o.title), detail: str(o.detail) } : null)).filter((o): o is CardOption => !!o),
    picked: strOrNull(v.picked),
    fields: arr(v.fields).map((f) => (isRec(f) && str(f.key) && str(f.label) ? { key: str(f.key), label: str(f.label), value: typeof f.value === "string" ? f.value : "" } : null)).filter((f): f is CardField => !!f),
    items: arr(v.items).map((x): CardWordsItem | null => {
      if (!isRec(x) || !str(x.offeringId) || !str(x.name)) return null;
      const status = x.status === "standard" || x.status === "written" ? x.status : "none";
      const from = x.from === "standard" || x.from === "ai" || x.from === "owner" ? x.from : null;
      return { offeringId: str(x.offeringId), name: str(x.name), status, quote: strOrNull(x.quote), from, save: x.save === true, saveLabel: str(x.saveLabel) || `Save as the standard text for ${str(x.name)}` };
    }).filter((x): x is CardWordsItem => !!x),
    lines: arr(v.lines).map(readMoneyRow).filter((x): x is CardMoneyRow => !!x),
    totals: arr(v.totals).map(readMoneyRow).filter((x): x is CardMoneyRow => !!x),
    suggestion: readMoneyRow(v.suggestion),
    quote: strOrNull(v.quote), theme: strOrNull(v.theme), note: strOrNull(v.note), problem: strOrNull(v.problem), usage: strOrNull(v.usage), detailsNeeded: strOrNull(v.detailsNeeded), priceNeeded: strOrNull(v.priceNeeded), priceNote: strOrNull(v.priceNote),
    open: readLink(v.open),
    map: m && isPortalPath(route) ? { route, contactId: strOrNull(m.contactId), contactName: strOrNull(m.contactName), address: strOrNull(m.address) } : null,
    words,
  };
}

/** One Part, or null when it is not one the Portal draws (it is left out, never shown raw). */
export function readPart(v: unknown): Part | null {
  if (!isRec(v)) return null;
  switch (v.type) {
    case "text": { const text = str(v.text); return text ? { type: "text", text } : null; }
    case "sources": {
      const text = str(v.text);
      if (!text) return null;
      // Each source's page only when it is a Portal path (never another site); a source without one has no Open.
      const items = arr(v.items).map((x): SourceItem | null => {
        if (!isRec(x) || !str(x.source)) return null;
        const href = isPortalPath(x.href) ? x.href : null;
        return { source: str(x.source), href, label: href ? strOrNull(x.label) : null };
      }).filter((x): x is SourceItem => !!x);
      return items.length ? { type: "sources", text, items } : { type: "sources", text };
    }
    case "refused": { const text = str(v.text); return text ? { type: "refused", text } : null; }
    case "link": { const l = readLink(v); return l ? { type: "link", ...l } : null; }
    case "suggestions": {
      const items = arr(v.items).map((x): DoSuggestion | null => {
        if (!isRec(x)) return null;
        const title = str(x.title);
        const ask = str(x.ask);
        if (!title || !ask) return null;
        return { id: str(x.id) || title, title, why: str(x.why), kind: x.kind === "turn_on" ? "turn_on" : "do", ask };
      }).filter((x): x is DoSuggestion => !!x);
      return items.length ? { type: "suggestions", items } : null;
    }
    case "permission": { const request = readPermissionRequest(v.request); return request ? { type: "permission", request } : null; }
    case "card": { const card = readCard(v.card); return card ? { type: "card", card } : null; }
    case "question": {
      const question = str(v.question);
      if (!question) return null;
      const n = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x > 0 ? x : null);
      const chips = arr(v.chips).map(str).filter((c) => c && !/https?:|www\./i.test(c)).slice(0, 6);
      return { type: "question", question, step: n(v.step), total: n(v.total), chips, skip: v.skip !== false, note: strOrNull(v.note) };
    }
    case "newsletter": {
      const issueId = typeof v.issueId === "number" && Number.isInteger(v.issueId) && v.issueId > 0 ? v.issueId : null;
      return issueId ? { type: "newsletter", issueId, action: v.action === "publish" ? "publish" : null } : null;
    }
    case "how": {
      const tools = arr(v.tools).filter(isRec).map((t) => ({ name: str(t.name), words: str(t.words) || str(t.name), ok: t.ok !== false })).filter((t) => t.name).slice(0, 20);
      return { type: "how", engine: str(v.engine) || "IDA", models: arr(v.models).map(str).filter(Boolean).slice(0, 4), tools, started: arr(v.started).map(str).filter(Boolean).slice(0, 10), ...(str(v.route) ? { route: str(v.route) } : {}) };
    }
    case "docs_filter": {
      if (typeof v.hide !== "boolean") return null;
      return { type: "docs_filter", hide: v.hide, titles: arr(v.titles).map(str).filter(Boolean).slice(0, 60), at: str(v.at) && !Number.isNaN(Date.parse(str(v.at))) ? str(v.at) : null, ...(v.scope === "all" ? { scope: "all" as const } : {}) };
    }
    case "content_action": {
      const id = str(v.id); const month = str(v.month); const action = str(v.action) as ContentActionKind;
      const items = arr(v.items).map(str).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 40);
      const ownRow = action === "draft" || action === "add";
      const topic = ownRow ? str(v.topic).slice(0, 300) : "";
      if (!id || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !CONTENT_ACTIONS.includes(action) || (ownRow ? !topic : !items.length)) return null;
      const roles = [...new Set(arr(v.roles).map(str).filter((r) => r === "arion.blog" || r === "arion.social"))].sort();
      const date = /^\d{4}-\d{2}-\d{2}$/.test(str(v.date)) ? str(v.date) : null;
      return {
        type: "content_action", id, month, roles: roles.length ? roles : ["arion.blog", "arion.social"], action, items,
        refs: arr(v.refs).map(str).filter(Boolean).slice(0, 40), change: strOrNull(v.change), date,
        answers: Array.isArray(v.answers) ? v.answers.map((a) => (typeof a === "string" ? a : "")).slice(0, 10) : null, words: str(v.words) || "Working on it",
        // When IDA made the card (ask-ida-owner-words-1208): drawn later, it shows its rows and never does the ask again.
        at: !Number.isNaN(Date.parse(str(v.at))) && str(v.at) ? str(v.at) : null,
        ...(ownRow ? { topic, ownerInput: v.ownerInput !== false } : {}),
        ...(action === "draft" && v.unplaced === true && date ? { unplaced: true } : {}),
        ...(action === "draft" && v.role === "arion.social" ? { role: "arion.social" as const, channels: arr(v.channels).map(str).map((c) => c.toLowerCase().replace(/[^a-z0-9_]/g, "")).filter(Boolean).slice(0, 6) } : {}),
        ...(Number.isInteger(v.question) && (v.question as number) >= 1 && (v.question as number) <= 10 ? { question: v.question as number } : {}), ...(v.keep === true ? { keep: true } : {}),
        ...(action === "show" && v.list === true ? { list: true } : {}),
        ...(action === "answer" && typeof v.notes === "string" && v.notes.trim() ? { notes: v.notes.trim().slice(0, 2000) } : {}),
      };
    }
    case "strategy_flow": {
      const piece = str(v.piece);
      const year = Number(v.year);
      return (piece === "arion" || piece === "spark" || piece === "oliver" || piece === "stella") && Number.isInteger(year) && year >= 2020 && year <= 2100 ? { type: "strategy_flow", piece, year } : null;
    }
    case "content_plan": {
      const month = str(v.month);
      const roles = [...new Set(arr(v.roles).map(str).filter((r) => r === "arion.blog" || r === "arion.social"))];
      return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && roles.length ? { type: "content_plan", month, roles: roles.sort() } : null;
    }
    case "social_plan": {
      const sections = arr(v.sections).map((x) => (isRec(x) && str(x.heading) && str(x.text) ? { heading: str(x.heading), text: str(x.text) } : null)).filter((x): x is { heading: string; text: string } => !!x);
      return sections.length ? { type: "social_plan", saved: v.saved === true, sections, link: readLink(v.link) } : null;
    }
    case "readback": return readReadback(v);
    case "sent_for_approval": return readSentForApproval(v);
    case "owner_answer": return readOwnerAnswer(v);
    case "steps": {
      const items = arr(v.items).map((x) => {
        if (!isRec(x)) return null;
        const label = str(x.label);
        const state = STEP_STATES.includes(x.state as StepState) ? (x.state as StepState) : "working";
        return label ? { label, state } : null;
      }).filter((x): x is { label: string; state: StepState } => !!x);
      return items.length ? { type: "steps", items } : null;
    }
    case "done": {
      const summary = str(v.summary);
      if (!summary) return null;
      const u = isRec(v.undo) ? v.undo : null;
      const actionId = u ? str(u.actionId) : "";
      return {
        type: "done",
        summary,
        links: arr(v.links).map(readLink).filter((l): l is DoLink => !!l),
        undo: actionId ? { actionId, until: strOrNull(u!.until), ...(strOrNull(u!.untilText) ? { untilText: strOrNull(u!.untilText) } : {}) } : null,
        // A failed action is never shown as Done (dev click 6 Nov 2026); only an explicit false is a failure.
        ok: v.ok !== false,
        ...(str(v.kind) ? { kind: str(v.kind) } : {}),
        // Asked and still running (the month plan): "Started", not "Done" (Ask IDA pass 6).
        ...(v.ok !== false && v.started === true ? { started: true } : {}),
        // 7.6: an approved website change the Portal publishes now (only for an answer that just came back).
        ...(v.ok !== false && readWebsitePublish(v.publish) ? { publish: readWebsitePublish(v.publish)! } : {}),
      };
    }
    default:
      return null;
  }
}

export function readTurn(v: unknown): Turn {
  return { parts: arr(isRec(v) ? v.parts : null).map(readPart).filter((p): p is Part => !!p) };
}

/** POST /argus/do and POST /argus/do/permissions/:id: { data: { conversationId, turn, usage } }. */
export function readAnswer(body: unknown): DoAnswer {
  const d = unwrap(body);
  const r = isRec(d) ? d : {};
  const u = isRec(r.usage) ? r.usage : {};
  return {
    conversationId: strOrNull(r.conversationId),
    turn: readTurn(r.turn),
    usage: { percentOfMonth: num(u.percentOfMonth), costUsd: num(u.costUsd) ?? 0, ...(num(u.ofMonth) !== null ? { ofMonth: num(u.ofMonth)! } : {}) },
  };
}

/** GET /argus/do/waiting: { data: { rows } }; a row without a card the Portal can draw is left out. */
export function readWaiting(body: unknown): WaitingCard[] {
  const d = unwrap(body);
  const rows = isRec(d) ? arr(d.rows) : arr(d);
  const out: WaitingCard[] = [];
  for (const r of rows) {
    if (!isRec(r)) continue;
    const request = readPermissionRequest(r.request);
    if (!request) continue;
    out.push({
      id: str(r.id) || request.id, conversationId: strOrNull(r.conversationId), createdAt: strOrNull(r.createdAt), product: strOrNull(r.product), kind: str(r.kind) || request.kind, request,
      ...(r.owner === true && request.owner ? { owner: true } : {}),
      ...(strOrNull(r.waitingOn) ? { waitingOn: strOrNull(r.waitingOn) } : {}),
    });
  }
  return out;
}

/** One page of the waiting list: its cards, the TRUE total of everything waiting (null from an older server) and the cursor for the next page (null at the end). */
export interface WaitingPage { cards: WaitingCard[]; total: number | null; next: string | null }

/** GET /argus/do/waiting: { data: { rows, total, next } }. */
export function readWaitingPage(body: unknown): WaitingPage {
  const d = unwrap(body);
  const total = isRec(d) && typeof d.total === "number" && Number.isFinite(d.total) && d.total >= 0 ? Math.floor(d.total) : null;
  const next = isRec(d) ? strOrNull(d.next) : null;
  return { cards: readWaiting(body), total, next };
}

/** A conversation's usage (GET /argus/do/conversations/:id usage), or null from an older server. */
export function readConversationUsage(v: unknown): ConversationUsage | null {
  if (!isRec(v)) return null;
  const free = num(v.freeAnswers);
  const adv = num(v.advancedAnswers);
  if (free === null || adv === null) return null;
  return { freeAnswers: free, advancedAnswers: adv, ofMonth: num(v.ofMonth) };
}

/** IDA's level for doing work (19 Nov 2026: decided by the level, not a list; LUMEN services/argus/doer/gate.js). */
export type IdaLevel = "basic" | "advanced" | "ultra";
export interface DoLevel {
  /** The business's IDA level as LUMEN read it; null when it could not be read (or an older server). */
  level: IdaLevel | null;
  /** IDA Basic: the upgrade sentence LUMEN says for work ("Writing and doing the work is IDA Advanced: ..."); else null. */
  basicOnly: string | null;
}

/** GET /argus/do/enabled's level part: { level, why, words }. An older server sends none: no level, no upgrade line. PURE. */
export function readDoLevel(body: unknown): DoLevel {
  const d = unwrap(body);
  const r = isRec(d) ? d : {};
  const level = r.level === "basic" || r.level === "advanced" || r.level === "ultra" ? r.level : null;
  const basicOnly = r.enabled !== true && r.why === "basic" && typeof r.words === "string" && r.words.trim() ? r.words.trim() : null;
  return { level, basicOnly };
}

export function readEnabled(body: unknown): boolean {
  const d = unwrap(body);
  return isRec(d) && d.enabled === true;
}

export function readUndo(body: unknown): { ok: boolean; summary: string; publish?: WebsitePublish } {
  const d = unwrap(body);
  const r = isRec(d) ? d : {};
  const publish = r.ok === true ? readWebsitePublish(r.publish) : null;
  return { ok: r.ok === true, summary: str(r.summary), ...(publish ? { publish } : {}) };
}

const MODES: readonly PermissionMode[] = ["always", "ask", "never"];

export function readRule(v: unknown): PermissionRule | null {
  if (!isRec(v)) return null;
  const kind = str(v.kind);
  if (!kind) return null;
  const mode = MODES.includes(v.mode as PermissionMode) ? (v.mode as PermissionMode) : "ask";
  return {
    kind,
    label: str(v.label) || KIND_LABELS[kind] || kind,
    mode,
    limit: isRec(v.limit) ? v.limit : null,
    setBy: strOrNull(v.setBy),
    setAt: strOrNull(v.setAt),
    default: typeof v.default === "boolean" ? v.default : !v.setBy && mode === DEFAULT_MODES[kind],
    product: strOrNull(v.product),
    area: strOrNull(v.area),
    ...(typeof v.live === "boolean" ? { live: v.live } : {}),
    guard: strOrNull(v.guard),
    limitField: strOrNull(v.limitField),
    limitLabel: strOrNull(v.limitLabel),
    note: strOrNull(v.note),
    ...(typeof v.fixed === "boolean" ? { fixed: v.fixed } : {}),
    ...(v.noAlways === true ? { noAlways: true } : {}),
    ...(strOrNull(v.inClient) ? { inClient: strOrNull(v.inClient) } : {}),
  };
}

/** GET /argus/do/permissions: { data: { rules } }, in the order the table shows them. */
export function readRules(body: unknown): PermissionRule[] {
  const d = unwrap(body);
  const rows = arr(isRec(d) ? d.rules : d).map(readRule).filter((r): r is PermissionRule => !!r);
  const order = (k: string) => { const i = KIND_ORDER.indexOf(k); return i < 0 ? KIND_ORDER.length : i; };
  return rows.sort((a, b) => order(a.kind) - order(b.kind));
}

function readLine(v: unknown): SummaryLine | null {
  if (typeof v === "string") return v.trim() ? { text: v.trim(), href: null } : null;
  if (!isRec(v)) return null;
  const text = str(v.text) || str(v.summary) || str(v.label);
  if (!text) return null;
  const href = str(v.href);
  return { text, href: isPortalPath(href) ? href : null };
}

/** GET /argus/do/summary: { data: { done, waiting, worthALook, usagePercent } }. */
export function readSummary(body: unknown): DoSummary {
  const d = unwrap(body);
  const r = isRec(d) ? d : {};
  return {
    done: arr(r.done).map(readLine).filter((l): l is SummaryLine => !!l),
    waiting: arr(r.waiting).map(readPermissionRequest).filter((p): p is PermissionRequest => !!p),
    worthALook: arr(r.worthALook).map(readLine).filter((l): l is SummaryLine => !!l),
    usagePercent: num(r.usagePercent),
  };
}

const YOU = new Set(["user", "you", "owner", "human"]);

/**
 * GET /argus/do/conversations/:id: the turns. The contract's Turn is ARGUS's
 * parts; the owner's own words are read from a turn that says it is theirs
 * (role/from "user"), or from the message a turn answered (`message`).
 */
export function readConversation(body: unknown): DoConversation {
  const d = unwrap(body);
  const r = isRec(d) ? d : {};
  const rows = Array.isArray(d) ? d : arr(r.turns);
  const turns: ConversationTurn[] = [];
  for (const row of rows) {
    if (!isRec(row)) continue;
    const who = str(row.role) || str(row.from);
    // When it was said (the list line of the old shared conversation's chat, lib/argusDoChats.ts).
    const at = strOrNull(row.at);
    const when = at ? { at } : {};
    if (YOU.has(who.toLowerCase())) {
      const text = str(row.message) || str(row.text) || readTurn(row).parts.map((p) => (p.type === "text" ? p.text : "")).join("\n").trim();
      if (text) turns.push({ from: "you", text, ...when });
      continue;
    }
    const asked = str(row.message);
    if (asked) turns.push({ from: "you", text: asked, ...when });
    const parts = readTurn(isRec(row.turn) ? row.turn : row).parts;
    if (parts.length) turns.push({ from: "argus", parts, ...when });
  }
  // What each card became (dev click 6 Nov 2026: the page offered Allow once on an allowed card and Undo on an undone one).
  const decisions: Record<string, ConversationDecision> = {};
  if (isRec(r.decisions)) {
    for (const [id, v] of Object.entries(r.decisions)) {
      if (!isRec(v)) continue;
      const answer = str(v.answer);
      if (!["allow_once", "always", "no", "change", "expired"].includes(answer)) continue;
      decisions[id.toLowerCase()] = { answer: answer as ConversationDecision["answer"], change: strOrNull(v.change), undone: strOrNull(v.undone) };
    }
  }
  // What each playbook card was answered with (ARGUS runs the business, 9 Nov 2026).
  const cards: Record<string, string> = {};
  if (isRec(r.cards)) for (const [id, w] of Object.entries(r.cards)) if (typeof w === "string" && w.trim()) cards[id.toLowerCase()] = w.trim();
  return { conversationId: strOrNull(r.conversationId) || strOrNull(r.id), turns, decisions, cards, usage: readConversationUsage(r.usage), title: strOrNull(r.title) };
}

// -- the client --------------------------------------------------------------------------------------

/** The SPARK/LUMEN client's three verbs (hooks/useSparkApi.ts), or a fake in a test. */
export interface DoTransport {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
}

/**
 * `help`: the platform's How To pieces that fit the question (lib/idaHelpContext.ts), so IDA's AI
 * answers a how-to question from the real screens (16 Nov 2026, D-ASKIDA-CANNED-HELP-MISSES-QUESTION).
 */
export interface AskOptions {
  conversationId?: string | null; page?: { path: string; title?: string } | null; help?: Array<{ title: string; path: string; text: string }> | null;
  /** The month plan's state as this screen read it from ARION (lib/contentState.ts): IDA's model reads it (IDA Advanced/Ultra only, server side). */
  content?: unknown;
  /** A chat that started before IDA's work chats: its earlier messages, for the first turn on the server (20 Nov 2026). */
  earlier?: Array<{ from: "you" | "ida"; text: string; basic?: boolean }> | null;
  /** The chat's project (its name and instructions), with every message (ask-ida-owner-words-1208). */
  project?: { name: string; instructions: string | null } | null;
}

export interface ArgusDoApi {
  enabled: () => Promise<boolean>;
  /** The same read, whole: is IDA on here, the consultant's working-in strip (17 Nov 2026), and IDA's level (19 Nov 2026). */
  session?: () => Promise<DoSession & Partial<DoLevel>>;
  ask: (message: string, opts?: AskOptions) => Promise<DoAnswer>;
  answer: (requestId: string, choice: PermissionChoice, change?: string, pick?: SchedulePicked) => Promise<DoAnswer>;
  undo: (actionId: string) => Promise<{ ok: boolean; summary: string; publish?: WebsitePublish }>;
  /** Preview the page on a website change card (7.6): the change with the design that would go live. */
  websiteChange?: (proposalId: string) => Promise<WebsiteChangeView | null>;
  rules: () => Promise<PermissionRule[]>;
  setRule: (kind: string, mode: PermissionMode, limit?: Record<string, unknown> | null) => Promise<PermissionRule | null>;
  summary: (date: string) => Promise<DoSummary>;
  conversation: (id: string) => Promise<DoConversation>;
  /** A playbook card's answer (POST /argus/do/cards/:cardId). */
  answerCard: (cardId: string, answer: CardAnswer) => Promise<DoAnswer>;
  /** Settings > IDA > What IDA did: GET /argus/do/actions, the raw answer (lib/idaSettings.ts readHistory reads it). */
  history: (o?: HistoryQuery) => Promise<unknown>;
  /** Ask IDA's Needs you: every card still waiting for the owner's OK (GET /argus/do/waiting). */
  waiting: () => Promise<WaitingCard[]>;
  /** The same list a page at a time, with the true total (Needs you: Show more). */
  waitingPage: (before?: string | null) => Promise<WaitingPage>;
}

export function createArgusDoApi(t: DoTransport): ArgusDoApi {
  return {
    enabled: async () => readEnabled(await t.get<unknown>(DO_PATHS.enabled)),
    session: async () => {
      const body = await t.get<unknown>(DO_PATHS.enabled);
      return { ...readDoSession(body), ...readDoLevel(body) };
    },
    ask: async (message, opts = {}) => {
      const body: Rec = { message };
      if (opts.conversationId) body.conversationId = opts.conversationId;
      if (opts.page?.path) body.page = opts.page.title ? { path: opts.page.path, title: opts.page.title } : { path: opts.page.path };
      if (opts.help?.length) body.help = opts.help;
      if (opts.content) body.content = opts.content;
      if (opts.earlier?.length) body.earlier = opts.earlier;
      if (opts.project?.name) body.project = { name: opts.project.name.slice(0, 60), instructions: (opts.project.instructions || "").slice(0, 2000) || null };
      return readAnswer(await t.post<unknown>(DO_PATHS.ask, body));
    },
    answer: async (requestId, choice, change, pick) => {
      const words = (change || "").trim();
      return readAnswer(await t.post<unknown>(DO_PATHS.permission(requestId), words ? { choice, change: words } : pick ? { choice, pick } : { choice }));
    },
    undo: async (actionId) => readUndo(await t.post<unknown>(DO_PATHS.undo(actionId))),
    websiteChange: async (proposalId) => readWebsiteChangeView(await t.get<unknown>(websiteChangePath(proposalId))),
    rules: async () => readRules(await t.get<unknown>(DO_PATHS.rules)),
    setRule: async (kind, mode, limit) => {
      const back = unwrap(await t.put<unknown>(DO_PATHS.rule(kind), limit ? { mode, limit } : { mode }));
      return readRule(isRec(back) && isRec(back.rule) ? back.rule : back);
    },
    summary: async (date) => readSummary(await t.get<unknown>(DO_PATHS.summary(date))),
    conversation: async (id) => readConversation(await t.get<unknown>(DO_PATHS.conversation(id))),
    answerCard: async (cardId, answer) => readAnswer(await t.post<unknown>(DO_PATHS.card(cardId), { answer })),
    history: async (o) => t.get<unknown>(o ? DO_PATHS.historyFor(o) : DO_PATHS.history),
    waiting: async () => readWaiting(await t.get<unknown>(DO_PATHS.waiting)),
    waitingPage: async (before) => readWaitingPage(await t.get<unknown>(DO_PATHS.waitingPage(before))),
  };
}

// -- plain words for a failure -----------------------------------------------------------------------

export interface DoFailure { words: string; tone: "warn" | "bad" }

// Ask IDA (11 Nov 2026): the chat is IDA's; ARGUS is a product IDA routes work to. What ARGUS
// may do (the rules page) is renamed with the rest of the screens in plan item 1.9, not here.
export const DO_FAILED_WORDS = "IDA couldn't answer just now. Try again in a minute.";
export const DO_OFF_WORDS = "IDA can't do work for your business yet. You can still ask where things are and how they work.";

/** The server's sentence inside "SPARK API 4xx: {...}", when it wrote one. */
function serverSentence(msg: string): string | null {
  const m = /^(?:SPARK|LUMEN) API \d{3}: (.*)$/s.exec(msg);
  if (!m) return null;
  try {
    const b = JSON.parse(m[1]) as Rec;
    const err = isRec(b.error) ? b.error : null;
    return str(b.words) || str(b.message) || str(err?.message) || (typeof b.error === "string" && /\s/.test(b.error) ? b.error : null) || null;
  } catch {
    return null;
  }
}

/** A failed call to /argus/do*, in one plain sentence and its tone. Never the raw body. */
export function doFailure(err: unknown): DoFailure {
  const e = (isRec(err) ? err : {}) as Rec;
  if (e.type === "tier_gate") return { words: str(e.message) || "That isn't part of your plan yet.", tone: "warn" };
  const msg = typeof e.message === "string" ? e.message : "";
  const m = /^(?:SPARK|LUMEN) API (\d{3}):/.exec(msg);
  const status = num(e.status) ?? (m ? Number(m[1]) : null);
  const sentence = serverSentence(msg);
  if (/"code"\s*:\s*"not_enabled"/.test(msg)) return { words: DO_OFF_WORDS, tone: "warn" };
  if (status === 402 || /usage is used up|out of credits/i.test(msg)) return { words: sentence && !/credit/i.test(sentence) ? sentence : OUT_OF_CREDITS_WORDS, tone: "warn" };
  if (status === 404 && !sentence) return { words: DO_OFF_WORDS, tone: "warn" };
  if (status && status >= 400 && status < 500) return { words: sentence || "IDA couldn't do that. Try asking another way.", tone: "warn" };
  return { words: DO_FAILED_WORDS, tone: "bad" };
}

// -- the words on the screens ------------------------------------------------------------------------

export const DO_TITLE = "Ask IDA";
/**
 * While a permission card waits, the box takes a plain yes or no for the card, or a new question.
 * (Mockup tab 3 had the box send whatever was typed as a change to the card; series video 13 Nov 2026:
 * "Put STELLA's suggested categories on the bank lines" became a change to 15 waiting reminders, which
 * were declined, and the bank lines were never done. A change is the card's own Change something.)
 */
export const DO_CHANGE_PLACEHOLDER = "Say yes or no, or ask something else...";

const CARD_YES = new Set(["yes", "y", "yeah", "yep", "yup", "sure", "ok", "okay", "k", "go ahead", "do it", "go for it", "allow", "allow it", "allow once", "allow it once", "approve", "approved", "approve it", "confirm", "confirmed", "send it", "send them", "yes do it", "yes go ahead", "yes send it", "yes send them", "sounds good", "looks good"]);
const CARD_NO = new Set(["no", "n", "nope", "nah", "no thanks", "no thank you", "not now", "don't", "dont", "do not", "don't do it", "dont do it", "decline", "declined", "cancel", "cancel it", "stop", "never mind", "nevermind", "skip it", "don't send it", "dont send it", "do not send it"]);

/**
 * What a typed message says to a waiting permission card: "allow_once" for a plain yes, "no" for a plain no,
 * null for anything else (a new question; the card keeps waiting). Only the whole message counts, so
 * "yes, but only the ones in Plano" is not a yes. PURE.
 */
export function typedCardAnswer(text: string): "allow_once" | "no" | null {
  const t = String(text || "").toLowerCase().replace(/[‘’]/g, "'").replace(/[.!,]+/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(ok |okay )(?=yes|go|do|send)/, "").replace(/ (please|thanks|thank you)$/, "").replace(/^please /, "").trim();
  if (!t) return null;
  if (CARD_YES.has(t)) return "allow_once";
  if (CARD_NO.has(t)) return "no";
  return null;
}
// No model or plan names here (Brandon 20 Nov 2026: "It just uses IDA and they get the model they pay for.").
export const DO_INTRO = "Ask about your business, or ask me to do something. I wait for your OK before I send, post or change anything.";
export const DO_BUSY_WORDS = "IDA is working on it...";
/** Codex r13 what-needs-me-content: a send that hears nothing for this long says so, never a silent screen (ms). */
export const DO_SLOW_MS = 20_000;
export const DO_STILL_WORKING = "Still working... this one is taking longer than usual. The answer will show here when IDA is done.";
export const DO_TRY_AGAIN = "Try again";
/** The examples from the approved scope (the forecast, increasing sales, the late invoices). */
export const DO_STARTS: ReadonlyArray<string> = Object.freeze([
  "What are my projected sales next quarter?",
  "How can we increase sales?",
  "Chase my late invoices",
]);
/**
 * The empty chat's starts (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 section 1B): the first names the page you
 * are on (as the free chat's always has), then two of IDA's examples, then I'm stuck (free: a ticket).
 */
export function doEmptyStarts(pageName: string | null | undefined): ReadonlyArray<{ label: string; text: string; fill?: string }> {
  return [
    ...(pageName ? [{ label: `How does ${pageName} work?`, text: "How does this page work?" }] : []),
    { label: DO_STARTS[0], text: DO_STARTS[0] },
    ...(pageName ? [] : [{ label: DO_STARTS[1], text: DO_STARTS[1] }]),
    { label: DO_STARTS[2], text: DO_STARTS[2] },
    // The blog suggestion is on a blank chat too (Codex r12 write-this-months-posts: it showed only after a social starter).
    { label: "Write this month's blog posts", text: "Write this month's blog posts" },
    // Codex 9 Dec 2026 im-stuck: the press asked a generic question and the problem needed a second message. Now the press puts the
    // start of the sentence in the message box, cursor after it, and the owner finishes it and sends once (nothing is sent by the press).
    { label: "I'm stuck", text: "I'm stuck", fill: STUCK_FILL },
  ];
}

/** What the "I'm stuck" starter puts in the message box: the owner types the problem after it. */
export const STUCK_FILL = "I'm stuck on: ";

/** The full chat page's quick asks above the box (the approved Ask IDA mockup, state C). */
export const DO_PAGE_STARTS: ReadonlyArray<string> = Object.freeze([
  "Who owes me money?",
  // Blog and social are two asks (Codex r11 write-this-months-posts: "posts" meant both and the reply was about one).
  "Write this month's blog posts",
  "Plan this month's social posts",
  "Make a proposal",
]);

/** What a pressed choice says on the card afterwards. */
export function answeredWords(choice: PermissionChoice, change: string | null, alwaysLabel: string | null, expired = false, kind: string | null = null): string {
  if (expired) return "This waited too long and expired. Nothing was done.";
  if (change) return `You asked for a change: ${change}`;
  if (choice === "allow_once") return kind === MOVE_JOBS_KIND ? "You pressed Move these." : "You allowed it once.";
  if (choice === "no" && kind === MOVE_JOBS_KIND) return "You said no. Nothing was moved and nobody was told.";
  // A card a consultant's IDA sent to the owner (17 Nov 2026).
  if (choice === "approve_alt") return "You approved it.";
  if (choice === "take_back") return "You took it back. Nothing was sent.";
  if (choice === "always") return alwaysLabel ? `You said: ${alwaysLabel}.` : "You said always.";
  return "You said no. Nothing was done.";
}

/**
 * IDA moves jobs (approved by Brandon 9 Dec 2026: "Build it with the approval card"): the card lists each job, its old and
 * new day and who is emailed; nothing moves until the owner presses Move these. No Always (LUMEN registry noAlways).
 */
export const MOVE_JOBS_KIND = "oliver.job_schedule";

/** The permission card's buttons, in order. A helper being turned on reads Turn it on / Not now (mockup tab 4). */
export function permissionButtons(req: Pick<PermissionRequest, "kind" | "alwaysLabel">): Array<{ key: "allow_once" | "always" | "change" | "no"; label: string }> {
  // Moving jobs: Move these / Change something / No, never an Always (whatever the server sent).
  if (req.kind === MOVE_JOBS_KIND) return [{ key: "allow_once", label: "Move these" }, { key: "change", label: "Change something" }, { key: "no", label: "No" }];
  const turnOn = req.kind === "helpers.turn_on";
  // Saving the Social plan (IDA runs your social media, question 3): Save it / Change something / Not now, no Always.
  const save = req.kind === "social.plan_save";
  // Rewrite on brand (AI hand-off batches, approved mockup section 4): Put it on the draft / Change something /
  // Keep the original (found clicking it on :5173, 19 Nov 2026: the card said Allow once / No).
  const rewrite = req.kind === "draft.rewrite";
  return [
    { key: "allow_once", label: turnOn ? "Turn it on" : save ? "Save it" : rewrite ? "Put it on the draft" : "Allow once" },
    ...(req.alwaysLabel && !save && !rewrite ? [{ key: "always" as const, label: req.alwaysLabel }] : []),
    { key: "change", label: "Change something" },
    { key: "no", label: turnOn || save ? "Not now" : rewrite ? "Keep the original" : "No" },
  ];
}

/** The days and times a switch-on card offers (empty until the owner picks). PURE. */
export const PICK_DAYS: ReadonlyArray<{ value: string; label: string }> = Object.freeze([
  { value: "mon", label: "Monday" }, { value: "tue", label: "Tuesday" }, { value: "wed", label: "Wednesday" }, { value: "thu", label: "Thursday" },
  { value: "fri", label: "Friday" }, { value: "sat", label: "Saturday" }, { value: "sun", label: "Sunday" },
]);
export const PICK_TIMES: ReadonlyArray<{ value: string; label: string }> = Object.freeze(
  Array.from({ length: 24 }, (_, h) => ({ value: `${String(h).padStart(2, "0")}:00`, label: `${((h + 11) % 12) + 1}:00 ${h < 12 ? "AM" : "PM"}` })),
);
/** The plan chat's starter (Ask IDA, Social Hub's Plan with IDA, ARION - Social's banner: question 1). */
export const PLAN_SOCIAL_START = "Plan my social media";
/** What Social Hub's "Change it with IDA" asks. */
export const CHANGE_SOCIAL_PLAN_ASK = "I want to change my Social plan.";

/** The message "Show me first" sends: the suggestion's own ask, with the owner wanting to see it before anything is done. */
export function showMeFirstAsk(ask: string): string {
  return `Show me first, before you do anything: ${ask}`;
}

/** "Undo (until it sends)", "Undo (until Tue, Nov 10, 9:00 am)", or "Undo". */
export function undoLabel(until: string | null, untilText: string | null = null): string {
  // The server's words win: they are in the business's own time zone, like the rest of the card (7 Nov 2026).
  if (untilText) return `Undo (until ${untilText})`;
  if (!until) return "Undo";
  if (/^\d{4}-\d{2}-\d{2}T/.test(until)) {
    const d = new Date(until);
    if (!Number.isNaN(d.getTime())) return `Undo (until ${whenWords(d)})`;
  }
  return `Undo (until ${until})`;
}

/** Tue, Nov 10, 9:00 am */
export function whenWords(d: Date): string {
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?AM$/i, " am").replace(/\s?PM$/i, " pm");
  return `${day}, ${time}`;
}

/**
 * The day before `now`, as YYYY-MM-DD: the daily summary is about yesterday. With the business's
 * zone (lib/businessDates.ts), its yesterday (13 Nov 2026: the morning note is about the business's
 * day, not the viewer's); without one, the browser's.
 */
export function yesterdayIso(now: Date = new Date(), timeZone?: string): string {
  if (timeZone) return businessYesterdayIso(now, timeZone);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// -- the rules (Settings > IDA > What IDA may do) ----------------------------------------------------

export const PERMISSIONS_TITLE = "What IDA may do";
/**
 * The old address's view (Settings > ARGUS > What IDA may do, 6 Nov 2026). Since 11 Nov 2026 the
 * rules are the first row of Settings > IDA, What IDA may do (lib/idaSettings.ts); this view redirects there.
 */
export const PERMISSIONS_VIEW = "permissions";
export const PERMISSIONS_ROUTE = "/app/services/argus_settings?view=ida&tab=do";
export const PERMISSIONS_INTRO = 'The list you build by answering IDA ("Always allow ..."). Change any line here. The defaults are marked; anything not listed asks first.';
export const PERMISSIONS_WHY = "Anything that can't be undone once it's out (a sent email, an invoice, a refund) can be Always only with a limit, and refunds stay Never unless you change them here yourself. Only an admin can change these. Every action is listed with who allowed it and when.";
export const REFUND_NOTE = "Only you can change this.";
export const MODE_LABELS: Readonly<Record<PermissionMode, string>> = Object.freeze({ always: "Always", ask: "Ask first", never: "Never" });

/** The kinds of the pilot, in the table's order (scope "Kinds and defaults"). */
export const KIND_ORDER: readonly string[] = Object.freeze([
  "read", "draft", "internal.bank_lines", "send.campaign", "send.invoice", "send.proposal", "send.invoice_reminder", "send.inquiry_reply", "website.publish", "money.refund", "helpers.turn_on",
  // 11 Nov 2026: the website proposals' own kind (ARION > Website > Edit pages).
  "website.edit",
  // 17 Nov 2026: a post's categories and tags (ARION > Website), Ask first.
  "website.post_terms",
  // 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): IDA runs your social media, live since 16 Nov, Ask first.
  "arion.social_post",
]);

export const DEFAULT_MODES: Readonly<Record<string, PermissionMode>> = Object.freeze({
  read: "always",
  draft: "always",
  // 11 Nov 2026 (approved IDA settings mockup, its defaults): bank lines and payment reminders (10 a day) Always.
  "internal.bank_lines": "always",
  "send.invoice": "ask",
  "send.proposal": "ask",
  "send.invoice_reminder": "always",
  "send.inquiry_reply": "ask",
  "send.campaign": "ask",
  "helpers.turn_on": "ask",
  "money.refund": "never",
  "website.publish": "ask",
  "website.edit": "always",
  "website.post_terms": "ask",
  "arion.social_post": "ask",
});

/** The table's words for a kind when the server sends no label (mockup tab 6). */
export const KIND_LABELS: Readonly<Record<string, string>> = Object.freeze({
  read: "Answer questions and open reports",
  draft: "Draft anything (emails, posts, pages, invoices)",
  "internal.bank_lines": "Sort bank lines",
  "send.campaign": "Send campaigns",
  "send.invoice": "Send invoices",
  "send.proposal": "Send proposals",
  "send.invoice_reminder": "Send invoice reminders",
  "send.inquiry_reply": "Answer inquiries",
  "website.publish": "Change or publish the website",
  "money.refund": "Refunds and payments",
  "helpers.turn_on": "Turn helpers on or off (follow-ups, reminders)",
  "website.edit": "Edit pages (you approve each change)",
  "website.post_terms": "Change a post's categories and tags",
  "arion.social_post": "Write and schedule posts",
  // Asked every time (LUMEN registry eachTime): named in "Rules IDA followed", never a row on What IDA may do.
  "social.plan_save": "Save your Social plan",
  "content.plan_month": "Plan a month of posts",
});

/** The Limit column's words for a kind with no limit to set (mockup tab 6). */
export const KIND_NOTES: Readonly<Record<string, string>> = Object.freeze({
  read: "Free",
  draft: "Drafts wait for you",
  "internal.bank_lines": "Internal only",
  "helpers.turn_on": "Never on its own",
});

/**
 * The limits LUMEN keeps (src/services/argus/doer/kinds.js): one field per kind,
 * and Always on any of these kinds needs it (400 limit_required otherwise).
 *   send.campaign          { maxRecipients }   the most people one campaign goes to
 *   send.invoice           { maxAmountCents }  the most one invoice may be
 *   send.proposal          { maxAmountCents }  the most one proposal may be
 *   send.invoice_reminder  { maxPerDay }       the most reminders in a day
 *   send.inquiry_reply     { maxPerDay }       the most replies in a day
 *   money.refund           { maxAmountCents }  the most one refund may be
 */
export type LimitField = "maxRecipients" | "maxAmountCents" | "maxPerDay";
export const KIND_LIMITS: Readonly<Record<string, LimitField>> = Object.freeze({
  "send.campaign": "maxRecipients",
  "send.invoice": "maxAmountCents",
  "send.proposal": "maxAmountCents",
  "send.invoice_reminder": "maxPerDay",
  "send.inquiry_reply": "maxPerDay",
  "money.refund": "maxAmountCents",
});
export const LIMIT_MAX: Readonly<Record<LimitField, number>> = Object.freeze({ maxRecipients: 1_000_000, maxAmountCents: 100_000_000, maxPerDay: 1000 });
/** `read` is always on and can't be changed (400 fixed_kind). */
export const FIXED_KINDS: readonly string[] = Object.freeze(["read"]);
export const FIXED_NOTE = "IDA always looks at your data to answer, so this one can't change.";
export const CAMPAIGN_KIND = "send.campaign";
export const REFUND_KIND = "money.refund";

/** The words around a limit's box: "Up to [200] people", "Up to $[500] each", "Up to [20] a day". */
export const LIMIT_WORDS: Readonly<Record<LimitField, { before: string; after: string; label: string; help: string }>> = Object.freeze({
  maxRecipients: { before: "Up to", after: "people", label: "Most people per campaign", help: "The most people one campaign may go to without asking you." },
  maxAmountCents: { before: "Up to $", after: "each", label: "Most money each time", help: "The most one may be without asking you." },
  maxPerDay: { before: "Up to", after: "a day", label: "Most each day", help: "The most IDA may send in a day without asking you." },
});

/** A rule's limit as stored (people, cents, a day), or null when it has none. */
export function limitValueOf(kind: string, limit: Record<string, unknown> | null | undefined): number | null {
  const field = KIND_LIMITS[kind];
  const n = field && limit ? limit[field] : null;
  return typeof n === "number" && Number.isInteger(n) && n > 0 ? n : null;
}

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** What the owner types (dollars for money) to the stored number (cents); null when it is not a number above zero. */
export function limitFromTyped(kind: string, typed: string): number | null {
  const field = KIND_LIMITS[kind];
  const t = typed.trim().replace(/[$,\s]/g, "");
  if (!field || !t || !/^\d+(\.\d{1,2})?$/.test(t)) return null;
  if (field !== "maxAmountCents" && t.includes(".")) return null;
  const n = field === "maxAmountCents" ? Math.round(Number(t) * 100) : Number(t);
  return n > 0 ? n : null;
}

/** The stored number as the box shows it (dollars for money). */
export function limitToTyped(kind: string, value: number | null): string {
  if (value === null) return "";
  return KIND_LIMITS[kind] === "maxAmountCents" ? String(value / 100) : String(value);
}

export function limitWords(rule: Pick<PermissionRule, "kind" | "limit">): string {
  const field = KIND_LIMITS[rule.kind];
  if (!field) return KIND_NOTES[rule.kind] || "None";
  const n = limitValueOf(rule.kind, rule.limit);
  if (!n) return "No limit set";
  if (field === "maxAmountCents") return `Up to ${money(n)} each`;
  if (field === "maxPerDay") return `Up to ${n.toLocaleString("en-US")} a day`;
  return `Up to ${n.toLocaleString("en-US")} people`;
}

/** Who set a rule, in words: "Default", or "Set Nov 6 by owner@business.com". */
export function setWords(rule: Pick<PermissionRule, "default" | "setAt" | "setBy">): string {
  if (rule.default) return "Default";
  const d = rule.setAt ? new Date(rule.setAt) : null;
  const day = d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : null;
  return ["Set", day, rule.setBy ? `by ${rule.setBy}` : null].filter(Boolean).join(" ");
}

/**
 * Can this rule be saved as it is in the editor? The standing rules (the server
 * holds them too): `read` can't change; Always on a kind that sends, charges or
 * refunds needs its limit, a whole number above zero and no more than the most.
 */
export function ruleProblem(kind: string, mode: PermissionMode, value: number | null): string | null {
  if (FIXED_KINDS.includes(kind)) return mode === "always" ? null : FIXED_NOTE;
  const field = KIND_LIMITS[kind];
  if (mode !== "always" || !field) return null;
  if (!value || value < 1) {
    return field === "maxAmountCents" ? "Set the most money first: Always needs a limit, because this can't be undone once it happens."
      : field === "maxPerDay" ? "Set how many a day first: Always needs a limit, because this can't be undone once it happens."
        : "Set the most people a campaign may go to first.";
  }
  if (value > LIMIT_MAX[field]) {
    return field === "maxAmountCents" ? `The most is ${money(LIMIT_MAX[field])}.` : `The most is ${LIMIT_MAX[field].toLocaleString("en-US")}${field === "maxPerDay" ? " a day" : " people"}.`;
  }
  return null;
}

/** Is this kind fixed (shown, never changed)? */
export function ruleFixed(kind: string): boolean {
  return FIXED_KINDS.includes(kind);
}

/** The PUT body's limit: { <its field>: value } for a kind with a limit and a value; null otherwise. */
export function limitFor(kind: string, value: number | null): Record<string, unknown> | null {
  const field = KIND_LIMITS[kind];
  return field && value ? { [field]: value } : null;
}

// -- free help first ---------------------------------------------------------------------------------

/**
 * The turns IDA Basic answered here in the browser since IDA's server last answered (test bank B12: a follow-up after
 * a Basic answer lost its topic, because those turns never reached the server). Sent as `earlier` with every turn,
 * each marked basic, at most 8, newest last. PURE.
 */
export function basicTurnsSince(entries: ReadonlyArray<{ from: string; text?: string; message?: { text?: string } }>): Array<{ from: "you" | "ida"; text: string; basic: true }> {
  const list = entries || [];
  let i = list.length - 1;
  while (i >= 0 && list[i].from !== "argus") i -= 1;
  return list.slice(i + 1).flatMap((e) => {
    const text = e.from === "you" ? e.text : e.from === "help" ? e.message?.text : null;
    return typeof text === "string" && text.trim() ? [{ from: (e.from === "you" ? "you" : "ida") as "you" | "ida", text: text.slice(0, 800), basic: true as const }] : [];
  }).slice(-8);
}

/** A how-do-I or where-is question: the free help index answers it, no AI usage. */
export const FREE_HELP = /^(how (do|can|should) i|how to|how does|where('?s| (do|can|is|are)\b)|show me how|teach me|walk me through|take me to|i need help|help me find|i can'?t find|take a tour|tour\b)/i;
/** Asking for a person or a ticket by name: the support form opens. */
const TICKET = /\b(submit a ticket|open a ticket|send a ticket|support ticket|talk to (a )?(person|human|someone))\b/i;
/** "I'm stuck" alone (the starter): IDA asks what is wrong in the chat first (Codex 8 Dec 2026 im-stuck: it opened the form). */
const STUCK_ALONE = /^\s*(i'?m|i am) (so |really |a bit )?stuck( on)?\s*[.!:]*\s*$/i;
// "I'm stuck on: ..." is what the starter fills in (STUCK_FILL): the "on" goes with the "stuck", the problem after it is routed as itself.
const STUCK_WORDS = /^\s*(i'?m|i am) (so |really |a bit )?stuck\b(\s+on\b)?[\s,.!:;-]*/i;
export const STUCK_ASK = "What are you stuck on? Tell me what you were trying to do and what happened, and I'll help you here. If you'd rather a person looks at it, send a support ticket.";
export const STUCK_TICKET = "Send a support ticket";

/**
 * "No, I meant last month", "That doesn't look right", "Scratch that, I meant ...": a correction of the last answer
 * (test bank B1). It goes to IDA's server with the question before it; IDA Basic's troubleshooting answers it only
 * when IDA Basic's last answer was a troubleshooting answer (then "that didn't work" is about those steps). PURE.
 */
export const CORRECTION = /^\s*((no|nope|nah|wait|actually|sorry)\b[\s,.!-]*(i|we) (meant|mean|wanted|asked)\b|(i|we) (meant|mean)\b|what i (meant|asked|wanted)\b|scratch that\b|not that\b|wrong (one|month|week|year|number|customer|invoice|amount)\b|that('?s| is) (wrong|not right|not it|not what i (asked|meant|wanted))\b|that (doesn'?t|does not|didn'?t|did not) look right\b|that('?s| is) not correct\b|(no|nope)[\s,.!-]+(last|this|next) (month|week|year|quarter)\b|(no|nope)[,.!]?\s+(the )?(other|previous|last) one\b|not\s+[a-z][\w'.-]*( [a-z][\w'.-]*)?,\s+(the|i meant|i mean)\b|the other one\b)/i;

/**
 * A short follow-up about IDA's last answer ("How does that compare to the month before?", "and last month?", "what
 * about Avery?") when that answer came from IDA's server (the last turn here is the owner's, with no IDA Basic answer
 * after it): it goes back to the server, which has the answer it follows (test bank m05#2: IDA Basic's How To). PURE.
 */
// ask-ida-pass3-1208 (test bank x02#2): "Where do I see them?" right after "How many invoices are overdue?" means those
// invoices; IDA Basic's page finder answered "Shared customers". A short where/how/show question about "them", "it",
// "those" follows the server's answer.
const FOLLOW_UP = /^\s*(and|also|what about|how about|how does (that|this|it) compare|compared (to|with)|vs\.?|versus|same for|now)\b|\b(that|this|it|those|them|these)\b[^.?!]{0,40}\b(compare|last|before|previous|next|instead|again)\b|^\s*(where|how|when|can|could|show)\b[^.?!]{0,30}\b(them|those|these|they|it|that)\s*[?.!]*\s*$/i;
export const BARE_REPLY = /^\s*(no|nope|nah|no thanks|no thank you|not now|yes|yeah|yep|yes please|ok|okay|sure|do it|go ahead)\s*[.!]*\s*$/i;
export const VAGUE_FIX = /^\s*(please |can you |could you |just )?(fix|sort out|clean up|handle|take care of|deal with)\s+(everything|it all|all of it|all of this|all my stuff|whatever('?s| is) (wrong|broken))\b[^.?!]{0,40}[.?!]*\s*$/i;
export function followsServerAnswer(text: string, turns: ReadonlyArray<{ from: string }>): boolean {
  const last = turns.length ? turns[turns.length - 1] : null;
  return !!last && last.from === "you" && String(text || "").trim().split(/\s+/).length <= 14 && FOLLOW_UP.test(String(text || ""));
}

/**
 * A where/how question about the BUSINESS ("Where are my leads coming from?", "Where is my money going?", "How are my
 * sales doing?"), not about a page (test bank B2). The page finder answers only a question that names a page, a
 * setting or a thing to do on the screen. PURE.
 */
const BUSINESS_SUBJECT = /\b(my|our)\s+(leads?|money|cash|customers?|clients?|sales|revenue|income|profit|spend(ing)?|expenses?|costs?|jobs?|crew|hours|business|invoices|payments|bookings?|reviews?|traffic)\b/i;
const NAMES_A_PAGE = /\b(page|screen|setting|settings|menu|tab|button|link|form|template|logo|report|find|change|edit|set ?up|turn (on|off)|connect|upload|add|delete|remove|export|import|print|download)\b/i;
export function businessWhereAsk(text: string): boolean {
  const t = String(text || "").trim();
  // "Where do I tell you what my business does ..." asks for a PLACE in the app (Ask IDA pass 5: the review line's
  // D-PBP-S6-YOURBIZ-IDA went red when pass 2 sent it to IDA as a question about the business): like "how do I".
  return /^(where|how)\b/i.test(t) && BUSINESS_SUBJECT.test(t) && !NAMES_A_PAGE.test(t) && !/^(how|where) (do|can|should|would|could) (i|we)\b|^how to\b/i.test(t);
}

// A request to PLAN a month of content (D-IDA-PLAN-REQUEST-GOT-DRAFT-PICKER, 20 Nov 2026). Brandon: "We need to
// plan my December posts. This should cover How - to videos ..." IDA Basic's model read it as trouble (p 0.99)
// and answered with Ask IDA's own How To. It is IDA's: ARION's month plan with his words as the direction
// (LUMEN services/argus/planAsk.js asksForPlan, the same test: a plan verb, a month and a content word in
// ONE sentence, and not a question about a plan).
const PLAN_VERB = /\b(plan|planning|map out|lay out|put together|build out)\b|\b(content|editorial|posting|social|blog) (calendar|schedule)\b/;
const PLAN_MONTH = /\b(january|february|march|april|june|july|august|september|sept|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\b(?!\s*\d)|\b(?:in|for|of|my|plan) may\b(?!\s*\d)|\b(next|this|coming|upcoming|the) month'?s?\b/;
const PLAN_CONTENT = /\b(posts?|content|blogs?|articles?|social|series|calendar|newsletters?|videos?|reels?|infographics?|takes?)\b/;
const PLAN_OTHER = /\b(business plan|strategic|growth plan|marketing plan|digital presence|office week|my books|payroll|budget)\b/;
const PLAN_QUESTION = /^(what|when|where|which|who|is|are|does|do|did|show|open|how|why)\b/;
const PLAN_ASKING = /\b(help me|can you|could you|would you|please|let'?s|lets|we need|i need|i want|i'd like)\b/;

/** The message asks to plan a month of content ("Plan my December posts", "plan next month's content"). PURE. */
export function asksToPlanMonth(text: string): boolean {
  const t = String(text || "").toLowerCase().replace(/[‘’]/g, "'").trim();
  return t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).some((s) => PLAN_VERB.test(s) && PLAN_MONTH.test(s) && PLAN_CONTENT.test(s)
    && !PLAN_OTHER.test(s) && !/\bplanned\b/.test(s) && (!PLAN_QUESTION.test(s) || PLAN_ASKING.test(s)));
}

/**
 * An ask about a waiting draft or piece: answer or fill in its questions, finish, revise, rewrite, edit or write the post
 * (D-IDA-BASIC-INTERCEPTS-CONTENT-ASK, e2e 9 Dec 2026: "Answer the 5 questions for me and finish the cats purr post" and
 * "Can you fill in my answers to the questions on the why cats purr draft" got IDA Basic's social-channels and How Ask
 * IDA works pages). It always goes to IDA. A how-do-I or where-is question about the screens stays with the help. PURE.
 */
const DRAFT_VERB = /\b(answer|answers|fill (in|out)|finish|complete|revise|rewrite|re-write|redo|edit|polish|shorten|tighten|write|draft)\b/i;
const DRAFT_THING = /\b(questions?|answers?|drafts?|posts?|articles?|pieces?|takes?|blogs?|first draft|section)\b/i;
export function draftWorkAsk(text: string): boolean {
  const t = String(text || "").replace(/[‘’]/g, "'").trim();
  if (!t || FREE_HELP.test(t) || /^\s*(what|where|which|when|why)\b/i.test(t)) return false;
  return t.split(/(?<=[.!?])\s+|\n+/).some((s) => {
    const v = DRAFT_VERB.exec(s);
    return !!v && DRAFT_THING.test(s.slice(v.index, v.index + 120));
  });
}

/**
 * Where a typed message goes when ARGUS can do work: a how-do-I, where-is, this
 * page or I'm stuck question is answered free from the help index (the bubble's
 * own routing); everything else goes to /argus/do. A how-to question the help
 * index has no answer for goes to /argus/do too, never "ask ARGUS AI".
 */
export function doRoute(text: string, pathname: string, deps: BubbleDeps): { kind: "free"; route: BubbleRoute } | { kind: "do" } {
  const t = text.trim();
  if (!t) return { kind: "do" };
  // Work on a waiting draft or piece is IDA's, never the in-browser help answer, whatever came before it.
  if (draftWorkAsk(t)) return { kind: "do" };
  if (TICKET.test(t)) return { kind: "free", route: { kind: "ticket" } };
  // "I'm stuck": asked what is wrong, here in the chat; the ticket is the second choice (a button), never the first.
  if (STUCK_ALONE.test(t)) return { kind: "free", route: { kind: "answer", message: { text: STUCK_ASK, suggestions: [STUCK_TICKET] } } };
  // "I'm stuck, I can't find where to change my invoice logo": the question after it is routed as itself.
  if (STUCK_WORDS.test(t) && t.replace(STUCK_WORDS, "").trim()) return doRoute(t.replace(STUCK_WORDS, "").trim(), pathname, deps);
  // A correction of the last answer goes to IDA with the question before it (test bank B1), unless IDA Basic's last
  // answer was troubleshooting (then "that didn't work" is about its steps: IDA Basic's next step).
  const lastIda = [...(deps.turns || [])].reverse().find((x) => x.from === "ida");
  if (CORRECTION.test(t) && !lastIda?.basic?.trouble) return { kind: "do" };
  // A bare yes or no with no card waiting (the Portal answers a waiting card itself before this) is a reply to IDA's
  // last answer, never a problem report (ask-ida-pass3-1208, test bank m03#2: "no" got "Let's get jobs and the schedule
  // working"). IDA Basic's troubleshooting keeps its own "no" (that step did not work).
  if (BARE_REPLY.test(t) && !lastIda?.basic?.trouble) return { kind: "do" };
  // A follow-up to an answer IDA's server gave stays with it (test bank m05#2).
  if (followsServerAnswer(t, deps.turns || [])) return { kind: "do" };
  // A where/how question about the business's own numbers is IDA's to answer from its data (test bank B2).
  if (businessWhereAsk(t)) return { kind: "do" };
  // Planning a month of content is IDA's (ARION's month plan), never IDA Basic's canned How To.
  if (asksToPlanMonth(t)) return { kind: "do" };
  // Writing is IDA's work, also as a follow-up to an IDA Basic answer (Codex 8 Dec 2026, Ask IDA's full page: "write it
  // using what you know" got IDA Basic's "That's AI work ... Or ask on Ask IDA's full page", on that very page). IDA's
  // server answers it; a business on IDA Basic gets the one honest line about IDA Advanced from there.
  if (AI_WORK.test(t) || /^(ok(ay)?,? |yes,? |sure,? |then |now |so )?(just )?(write|draft|rewrite) (it|that|this|them|one|me)\b/i.test(t)) return { kind: "do" };
  // IDA Basic first for a problem, how the last step went, and a follow-up about what was just asked
  // (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING, 16 Nov 2026): "I'm having problems getting my
  // LinkedIn posts to work" is troubleshooting, never the connect answer. Where IDA does work, "who owes
  // me money" and "what should I work on today" stay IDA's: its look-ups read the same records, and more.
  // "Fix everything that's wrong", "sort it all out" (test bank v03): no problem is named, so it is not troubleshooting
  // (IDA Basic answered "Let's get Ask IDA working"); IDA looks at the business and asks what to fix first.
  if (VAGUE_FIX.test(t)) return { kind: "do" };
  // Money owed to the business, in any wording, is IDA's (D-ASK-IDA-OWED-ANSWERS-HOWTO, 14 Dec 2026, Brandon's design):
  // LUMEN's owed reader names the customers and the amounts and, asked what to do, the action. Never IDA Basic's How To
  // or today's list where IDA does work, also right after an IDA Basic answer.
  if (owedAskOf(t)) return { kind: "do" };
  const turns = deps.turns || [];
  // A strategy for more engagement on social posts is advice, IDA's to answer from the business's own posts and numbers,
  // even right after an IDA Basic answer (N-ASK-IDA-ENGAGEMENT, Brandon's walk 19 Nov 2026: the follow-up "no I mean I
  // need a strategy to increase engagement for them" got the connect-your-networks troubleshooting).
  if (asksSocialEngagement(t, subjectOf(turns).objects)) return { kind: "do" };
  const it = intentOf(t, turns);
  // A button picked from IDA Basic's last "Do you mean" is that How To section's steps, never work for the doer
  // (D-IDA-BASIC-PICK-GOES-TO-DOER, 19 Nov 2026: "Send a campaign to a list or to the people you ticked", picked from
  // the offer, went to IDA Advanced and used AI; routeBubble already knew the pick, doRoute never asked it).
  const basicTurn = (it.intent === "troubleshoot" || it.intent === "feedback_bad" || it.intent === "feedback_good"
    || pickedOffered(t, turns)
    || (turns.some((x) => x.from === "ida" && x.basic) && resolve(t, turns).followUp));
  // WORK / CONVERSATION (lib/idaUnderstand.ts, D-IDA-ROUTERS-BEFORE-MODEL 20 Nov 2026): content work, several asks in one
  // message, "where would you like to start", a reply about the rows on screen. IDA's server reads it whole; IDA Basic's
  // canned How To never answers it (Brandon's 90-word "work through my blog and social posts" got a How To).
  // A plan or limit question is the business's own numbers, free, before the work test: "how many social networks can i
  // connect on my plan" read as content work ("social" and "plan") and IDA's AI answered "I can't see which plan you're
  // on" with no Open card (D-PBP-S5-SOCIALHUB-IDA, 29 Nov 2026). Several asks in one message stay IDA's.
  if (!basicTurn && !multiPart(t) && accountQuestion(t)) {
    const route = routeBubble(t, pathname, deps);
    if (route.kind === "data") return { kind: "free", route };
  }
  if (isWorkMessage(t, { inContent: deps.inContent === true }) && (!basicTurn || multiPart(t))) return { kind: "do" };
  if (!basicTurn && (TODAY.test(t) || it.intent === "insight")) return { kind: "do" };
  // "What's my plan", "how many social accounts can I connect", "am I near my limit": the business's own
  // plan, usage and limits, free (lib/planStatus.ts, D-ASKIDA-BASIC-PLAN-USAGE-LIMITS, 16 Nov 2026).
  if (accountQuestion(t)) {
    const route = routeBubble(t, pathname, deps);
    if (route.kind === "data") return { kind: "free", route };
  }
  // "How do I connect my LinkedIn page", "is Facebook connected": the steps with this business's live state (lib/socialConnect.ts).
  if (!basicTurn && connectIntentOf(t)) return { kind: "free", route: { kind: "data", intent: "channel" } };
  // Drafts from your AI apps (approved 16 Nov 2026, question 11: IDA Basic answers them from the records, no AI): where IDA
  // does work too (found clicking on :5173, Summit, 19 Nov 2026: "What's waiting from ChatGPT?" went to IDA Advanced and used
  // AI). "<app> wrote this post, make it on brand" stays IDA's where IDA can do the rewrite.
  const handoff = handoffAskOf(t);
  if (!basicTurn && handoff && handoff !== "rewrite") return { kind: "free", route: { kind: "data", intent: "handoff", asked: t } };
  // "What needs me in consulting" (consulting client walk step 9, pre-walk 26 Nov 2026): the client's own Consulting Home from the records, free,
  // wherever IDA does work; it went to IDA's AI, which said it could not see Consulting.
  if (!basicTurn && dataIntentOf(t)?.intent === "consulting") return { kind: "free", route: { kind: "data", intent: "consulting", asked: t } };
  // Advice about the business ("how can I increase sales?") is IDA's to answer, not the help index's (13 Nov 2026).
  if (!basicTurn && ADVICE.test(t)) return { kind: "do" };
  if (!basicTurn && !asksAboutThisPage(t) && !FREE_HELP.test(t)) return { kind: "do" };
  const route = routeBubble(t, pathname, deps);
  // Nothing in the How Tos fits (IDA Basic asked a question back, or only the closest page):
  // IDA's AI answers it, with the help and the business's own data.
  if (route.kind === "answer" && (route.message.text === NOT_HERE_WORDS || route.message.text.startsWith(CLOSEST_WORDS) || route.log?.event === "miss" || (route.log?.event === "clarify" && !basicTurn))) return { kind: "do" };
  return { kind: "free", route };
}

// -- each chat's own conversation (9 Nov 2026) ---------------------------------------------------------
//
// Every chat has its own doer conversation; its id is kept on the chat in the
// chats document (lib/askArgus.ts Chat.do_conversation_id), never in this
// browser. Until 9 Nov 2026 the bubble and ARGUS AI shared ONE conversation
// whose id this browser kept under LEGACY_CONVERSATION_KEY: it is read once,
// to make that conversation one chat in the list (lib/argusDoChats.ts), then removed.

/** This browser's storage (a removeItem is used when it has one). */
export type DoStorage = StorageLike & { removeItem?: (k: string) => void };

/** Where this browser kept the old shared conversation's id (read once by the import, then removed). */
export const legacyConversationKey = (businessId: string) => `iadm.argusDo.conversation.${businessId}`;

/** The old shared conversation's id this browser kept, taken out of it (null when there was none). */
export function takeLegacyConversationId(storage: DoStorage | null, businessId: string | null): string | null {
  if (!storage || !businessId) return null;
  try {
    const id = storage.getItem(legacyConversationKey(businessId)) || null;
    if (storage.removeItem) storage.removeItem(legacyConversationKey(businessId));
    else storage.setItem(legacyConversationKey(businessId), "");
    return id;
  } catch {
    return null;
  }
}

/** A chat whose conversation the server will not open here (another person's, or gone). */
export const DO_GONE_WORDS = "This chat's conversation with IDA can't be opened here. Press + New chat to start another.";

/**
 * The lines a permission card shows before "Show all N" (Ask IDA pass 5, Codex r4 chase-late-invoices: 12 reminders in
 * one long list). Every line is one tap away; six or fewer all show. PURE.
 */
export const CARD_LINES_SHOWN = 5;
/** The bullets drawn as a plain list, and the groups with their lines: a card with groups opens each group on its own, so no "Show all". */
export function splitGroups(request: Pick<PermissionRequest, "bullets" | "groups">): { plain: string[]; groups: { title: string; lines: string[] }[] } {
  const grouped = new Set<number>((request.groups ?? []).flatMap((g) => g.at));
  return {
    plain: request.bullets.filter((_, i) => !grouped.has(i)),
    groups: (request.groups ?? []).map((g) => ({ title: g.title, lines: g.at.map((i) => request.bullets[i]).filter((x) => typeof x === "string") })),
  };
}

export function shownBullets(bullets: ReadonlyArray<string>, all: boolean): string[] {
  return all || bullets.length <= CARD_LINES_SHOWN + 1 ? [...bullets] : bullets.slice(0, CARD_LINES_SHOWN);
}

/**
 * Each piece is drawn once in a conversation, in its latest card (Ask IDA pass 6, Codex r10 notes-then-answers: "the draft
 * appeared twice in the chat"). A "show" card draws the pieces it names live from ARION, so an earlier show card for pieces a
 * LATER show card of the same kind (the full article or the small list) also names is the same work twice: it is replaced
 * by one line that says where the latest one is. Cards that carry a press or a result (approve, answer, write...) are never
 * touched. PURE: the entries are returned as they are, except those parts.
 */
export function collapseRepeatedShows<E extends { from: string; parts?: readonly Part[] }>(entries: readonly E[]): E[] {
  type Show = Extract<Part, { type: "content_action" }>;
  // A "questions" card for a whole piece (no single question number) draws the same first draft, notes box and questions as a
  // full show card does (clicked on pass 6: the show card, then "Show me the draft with its questions", the same piece twice).
  const at: Array<{ e: number; p: number; part: Show }> = [];
  entries.forEach((e, ei) => {
    if (e.from !== "argus" || !e.parts) return;
    e.parts.forEach((p, pi) => { if (p.type === "content_action" && p.items.length && (p.action === "show" || (p.action === "questions" && !p.question))) at.push({ e: ei, p: pi, part: p }); });
  });
  const gone = new Set<string>();
  at.forEach((a, i) => {
    if (a.part.action !== "show") return;
    const later = at.slice(i + 1).filter((b) => !!b.part.list === !!a.part.list);
    const later_items = new Set(later.flatMap((b) => b.part.items));
    if (a.part.items.every((id) => later_items.has(id))) gone.add(`${a.e}:${a.p}`);
  });
  if (!gone.size) return entries as E[];
  return entries.map((e, ei) => (e.from === "argus" && e.parts && e.parts.some((_, pi) => gone.has(`${ei}:${pi}`))
    ? { ...e, parts: e.parts.map((p, pi): Part => (gone.has(`${ei}:${pi}`) ? { type: "text", text: "This piece is shown again further down, as it stands now. It is drawn once, in its latest card." } : p)) }
    : e));
}
