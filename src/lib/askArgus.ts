// askArgus.ts - ARGUS -> ARGUS AI (the menu page; until 21 Oct 2026 it was
// called "Ask ARGUS", which is now the chat bubble: lib/askArgusBubble.ts), the one chat for the whole business
// (scope SCOPE_PLATFORM_AGENTS_2026-10-15 sections 2.6 and 2.7; agents phase B).
//
//   Chats       listed on the left, a New chat from anywhere; a chat can be
//               moved into a project.
//   Projects    made by the person, never by us: a folder with its own
//               instructions and pinned things (a promotion, the blog
//               program, "Admin"). Routing never depends on the project:
//               every chat can reach every agent and role.
//   Routing     cheapest first. (1) Our own code answers what it already
//               knows at no model cost (routeLocally): the help answers and
//               the guided tours the old floating chat gave, the support
//               ticket, and the exact commands ("post it", "no"). (2-4) Every
//               other question goes to POST /api/v1/argus/research (LUMEN),
//               which classifies with the small model, writes with the big one
//               and meters every stage in credits as the argus agent and the
//               research role (or the role it hands the work to).
//   Post it?    an answer may propose an action (post this, send that). It
//               never happens without the person's yes, unless the role is
//               Automatic and the server says it is already done (actionCall).
//   Entry points  "Ask about this post" (Social Hub), "Ask about this month"
//               (an Insights report), "Draft a reply" (an inquiry) open a new
//               chat with the thing already in it. The thing travels in the
//               router's state, never in the address (its words can be a
//               customer's message).
//
// PURE: no React, no fetch, no import.meta, so test/ask-argus.test.mjs reads
// exactly what the page says and sends. Nothing here names a business.
//
// Where chats and projects live: on the server, per business (platform-api
// GET / PUT /me/argus/chats: one document { chats, projects } with a version).
// The page loads it first (firstLoad) and saves every change about a second
// after the last one (createChatSaver), naming the version it read; a save
// that finds a newer version merges by id (mergeStates) and saves once more.
// This browser keeps a copy per business (readCache / writeCache), used only
// as the offline copy: chats this browser held before the server kept them
// are imported once (merged by id when the server already has some); a load
// that fails shows the copy; a save that fails keeps it and says so.
//
// Phase C round 2 (D-CHAT-NO-CONTEXT, D-CHAT-NO-WORK): every question carries
// the chat's last turns (researchBody turns); a work answer carries the role's
// draft and ONE proposed action whose label is the product's own door
// ("Save to Social Content"), and the link to where the product keeps it
// (normalizeAnswer draft); the chat document is kept under the server's cap
// by dropping the oldest chats in no project (pruneToFit); and a chat that
// keeps coming back is offered as a project once (offersProject).
//
// LUMEN's work answer (services/argus/chatWork.js handOff) is marked by its
// `work` object ({ kind, role_key, agent }); its draft is `draft.text` when it
// sends one, else the answer's words without the lead line ("ARION's Social
// Media wrote this draft:"), which stays as the answer's own line above the card.

// -- where things are ---------------------------------------------------------------

/** The catalog key and the page's address (ARGUS -> ARGUS AI). */
import { SWITCH_ON_CONTACT_WORDS, agentStanding, type AgentAnswerLike } from "./team";
import { isPlanChat } from "./planHome";
import { strategyFlowOf, type StrategyFlowRef } from "./strategyFlow";
// 21 Oct 2026: "how do I / where is" and the business's own setup are answered from our help index and its data, never a model.
import { answerHelp, helpWords, asksHowItWorks, correctWords, prepareIndex, toCard, helpCovers, wordsCover, type HelpCard, type HelpIndex, type FeatureAnswerLike } from "./helpAnswer";
import { dataIntentOf, type DataIntent } from "./askArgusData";
import type { Owns } from "./idaBasic/corpus";

/**
 * ARGUS -> ARGUS AI, the menu page (Brandon, 21 Oct 2026: "ask argus is
 * not a freaking nav menu ... it's the bottom right chat bubble"). The catalog
 * key and the address are unchanged, so every old link lands on it.
 * "Ask ARGUS" is the chat bubble (components/argus/ArgusChatbot.tsx,
 * lib/askArgusBubble.ts): free help, no model.
 */
export const ARGUS_AI_KEY = "argus_chat";
export const ARGUS_AI_ROUTE = "/app/services/argus_chat";
/** The old names of the page's key and address (kept so nothing that still says them breaks). */
export const ASK_ARGUS_KEY = ARGUS_AI_KEY;
export const ASK_ARGUS_ROUTE = ARGUS_AI_ROUTE;
/** LUMEN: the Research answer (agents phase B). */
export const RESEARCH_PATH = "/api/v1/argus/research";
/** LUMEN: a support ticket to the platform's team (the old floating chat's form). */
export const TICKETS_PATH = "/api/v1/argus/tickets";

/** ARGUS's Research role (scope 2.1): it is this chat, never a card with a switch. */
export const CHAT_ROLE_KEY = "argus.research";

/** The chat bubble's name (bottom right, every page). 11 Nov 2026: Ask IDA (lib/askIda.ts), approved mockup. */
export const ASK_ARGUS_TITLE = "Ask IDA";
/** The page's name in sentences: since 11 Nov 2026 it is Ask IDA's full page, its own entry at the top of the left rail. */
export const ARGUS_AI_TITLE = "Ask IDA's full page";
export const ARGUS_AI_INTRO =
  "Your AI assistant. Uses your AI usage.";
/** The one line in the page's header that points at the bubble. */
export const ARGUS_AI_BUBBLE_LINE = "For quick how-do-I questions, use the Ask IDA bubble, which is free (IDA Basic).";
/** The same line where ARGUS does work too (ARGUS does it, 6 Nov 2026): the bubble now does work, not only questions. */
export const ARGUS_AI_BUBBLE_LINE_DO = "IDA Basic answers questions for free; IDA Advanced does work for you when you allow it.";

// -- the shapes -------------------------------------------------------------------

export type ContextKind = "post" | "report" | "inquiry";

/** The thing a chat is about, brought from the page it was opened on. */
export interface ChatContext {
  kind: ContextKind;
  id: string;
  title: string;
  /** The words of the thing (the post's text, the report's summary, the inquiry's message), cut to a sane size. */
  text?: string | null;
  /** Where the thing lives, to link back to it. */
  route?: string | null;
}

export interface Source {
  title: string;
  /** A web page (opens in a new tab). */
  url: string | null;
  /** A page of the business's own (opens here). */
  route: string | null;
  kind: "web" | "yours";
}

export interface WorkLink { label: string; to: string }

/** Something an answer offers to do; it waits for "Post it?". */
export interface ProposedAction {
  id: string;
  /** The button's words ("Post it", "Send it"). */
  label: string;
  /** What will happen, in a sentence. */
  words: string;
  /** The question on the card ("Post it?"). */
  ask: string;
  agent: string | null;
  role: string | null;
  /** The server's own address for the yes, when it sends one (a LUMEN /api/v1 path). */
  path: string | null;
  body: unknown;
  /** Already done by an Automatic role: no question is asked. */
  done: boolean;
  /** "playbook": a role's Playbook change; the yes approves that version on platform-api. */
  kind?: string | null;
  /** The proposed Playbook version (kind playbook). */
  documentId?: string | null;
}

export type ActionState = "asking" | "sending" | "done" | "declined" | "failed";

/**
 * A role's draft in a work answer (a social post, a blog post, a campaign, a
 * reply): its words, and where the product keeps it. The chat never keeps the
 * work: the product does (Social Content, Campaigns, Needs you), and `where`
 * links there.
 */
export interface Draft {
  text: string;
  title: string | null;
  /** Where the product keeps it ("Social Content"). */
  where: WorkLink | null;
  /**
   * The product's own ids for the draft (LUMEN's draft_refs) and the role that
   * wrote it: the next question sends them (researchBody draft), so "change
   * xyz" revises this draft instead of writing a new one. Only on an answer that sent them.
   */
  refs?: string[];
  role_key?: string | null;
}

export interface HelpOffer { stepId: string; label: string; productLabel: string; hasDoIt: boolean }

export interface ChatMessage {
  id: string;
  from: "you" | "argus";
  text: string;
  at: string;
  sources?: Source[];
  links?: WorkLink[];
  action?: ProposedAction & { state: ActionState; result?: string | null; resultLinks?: WorkLink[] };
  /** A work answer: the role's draft, shown in the card with the action's one button. */
  draft?: Draft;
  /** The month plan in the chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT): progress, topics, questions and drafts. */
  contentPlan?: ContentPlanRef;
  /** The strategy interview in the chat (A-SBP-CONSULTANT-FLOW): the cards one at a time, then the goal and the plan. */
  strategyFlow?: StrategyFlowRef;
  /** warn: held (out of credits, the plan could not be confirmed); bad: it did not work. */
  tone?: "warn" | "bad";
  /** The agent and role that answered, in words ("ARION, Social Media"). */
  by?: string | null;
  /** A plain note beside the answer ("Web search is not switched on yet, so this answer uses your business's own data only."). */
  note?: string | null;
  credits?: number | null;
  /** The answer's logged AI call (LUMEN argus.ai_call_audit.call_id), so the thumbs land on it. */
  callId?: string | null;
  /** The person's thumbs on this answer: up, down, or not said. */
  rating?: "up" | "down" | null;
  help?: HelpOffer;
  alsoTry?: HelpOffer[];
  cta?: WorkLink;
  tourId?: string;
  ticket?: boolean;
  /** A help answer's pages (lib/helpAnswer.ts): the path, Open, Show me, and the plan line. */
  pages?: HelpCard[];
  /** Questions to ask next, as buttons (the workflow picker). */
  suggestions?: string[];
  /** No page matched: offer the walkthroughs. */
  walkthroughs?: boolean;
  /**
   * IDA Basic's memory of this answer (16 Nov 2026, lib/idaBasic/route.ts): what it was about,
   * so "disconnect it" knows what "it" is; a troubleshooting step's place; the ticket's prefill.
   */
  basic?: import("./idaBasic/route").BasicMessageMeta | null;
}

export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  context: ChatContext | null;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
  /** "Save this chat as a project?" was answered here (yes or not now): it is never offered again for this chat. */
  project_offer?: "yes" | "no";
  /**
   * "bubble": the chat was started in Ask ARGUS (the chat bubble). It is listed
   * in AI Projects and Chat like every other chat, with the line "Started in
   * Ask ARGUS" (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 2).
   */
  via?: "bubble";
  /**
   * ARGUS does it (the doer, LUMEN argus.do_conversation): the chat's own
   * conversation on the server. Present (null until the first question reaches
   * the server) on a chat made while ARGUS does it is on; its turns live on the
   * server and the chat here keeps only its title, its times and this id.
   * Absent on a chat whose messages are kept in this document.
   */
  do_conversation_id?: string | null;
  /** This chat is a strategy's interview (one per strategy and plan year; lib/strategyFlow.ts findStrategyChat). */
  strategy?: { piece: "arion" | "spark" | "oliver" | "stella"; year: number } | null;
  /**
   * The questions asked in a doer chat, newest last (at most ASKS_KEPT, each clipped to ASK_KEPT_CHARS): its
   * words live on the server, so Search chats (Ask IDA v2 question 5) finds the chat by them on this
   * device without asking the server or a model. Absent on older chats (their name still matches).
   */
  asks?: string[];
  /**
   * Put away on its own (16 Nov 2026, D-ASKIDA-ARCHIVED-PROJECT-CHATS-STILL-LISTED:
   * a single chat could only be deleted): out of every chat list, kept with its
   * messages, listed under Archived chats with Restore and Delete. Null or
   * absent: in the lists.
   */
  archived_at?: string | null;
}

/** How many of a doer chat's questions are kept for Search chats, and how long each may be. */
export const ASKS_KEPT = 12;
export const ASK_KEPT_CHARS = 200;

/** A doer chat's kept questions with one more (the newest last, the oldest dropped). PURE. */
export function keepAsk(asks: readonly string[] | undefined, asked: string | null | undefined): string[] | undefined {
  const q = String(asked || "").trim().replace(/\s+/g, " ").slice(0, ASK_KEPT_CHARS);
  if (!q) return asks ? [...asks] : undefined;
  return [...(asks || []).filter((a) => a !== q), q].slice(-ASKS_KEPT);
}

export interface PinnedThing { kind: ContextKind | "link"; id: string; title: string; route: string | null }

export interface Project {
  id: string;
  name: string;
  instructions: string;
  pinned: PinnedThing[];
  created_at: string;
  /** The last change (name, instructions, a pin): the newer copy wins a merge. Older saved projects have none (created_at counts). */
  updated_at?: string;
  /**
   * Put away (AI Projects and Chat → Projects, 31 Oct 2026, Brandon: "where
   * they can create new ones, remove/archive old ones"): out of the chat list
   * and the Project picker, its chats and documents kept, Restore brings it back.
   */
  archived_at?: string | null;
}

export interface AskArgusState {
  chats: Chat[];
  projects: Project[];
  /** The ids of chats and projects deleted here, so a merge with an older copy never brings them back. */
  deleted?: string[];
}

export const EMPTY_STATE: AskArgusState = Object.freeze({ chats: [], projects: [] }) as AskArgusState;

// -- small helpers -------------------------------------------------------------------

const str = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s ? s : null;
};

/** A short id for a chat, a message or a project (the browser's own store; never sent as a key to anything else). */
export function newId(prefix: string, rand: () => number = Math.random, now: number = Date.now()): string {
  return `${prefix}_${now.toString(36)}${Math.floor(rand() * 1e9).toString(36)}`;
}

/** The longest text a context carries into a chat (the model reads it; the page shows its start). */
export const CONTEXT_TEXT_MAX = 4000;

// -- context-aware entry points ---------------------------------------------------------

/** The router state key a page sets when it opens the chat with a thing in it. */
export const CONTEXT_STATE_KEY = "askArgus";

/** A context from a page, checked and cut; null when it isn't one. */
export function toContext(raw: unknown): ChatContext | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const kind = o.kind === "post" || o.kind === "report" || o.kind === "inquiry" ? o.kind : null;
  const id = str(o.id);
  const title = str(o.title);
  if (!kind || !id || !title) return null;
  const text = str(o.text);
  return {
    kind, id, title: title.slice(0, 160),
    text: text ? text.slice(0, CONTEXT_TEXT_MAX) : null,
    route: str(o.route) && String(o.route).startsWith("/") ? String(o.route) : null,
  };
}

/** The context in the router's state (location.state), if a page put one there. */
export function contextFromState(state: unknown): ChatContext | null {
  if (!state || typeof state !== "object") return null;
  return toContext((state as Record<string, unknown>)[CONTEXT_STATE_KEY]);
}

/** The words on each entry point's button. */
export const ENTRY_LABEL: Readonly<Record<ContextKind, string>> = Object.freeze({
  post: "Ask about this post",
  report: "Ask about this month",
  inquiry: "Draft a reply",
});

/** The first question a chat opened from a page offers (typed in the box, sent only when the person sends it). */
export function contextQuestion(ctx: ChatContext): string {
  if (ctx.kind === "post") return "How is this post doing, and what would make the next one do better?";
  if (ctx.kind === "report") return "What changed this month, and what should I do about it?";
  return "Draft a reply to this inquiry in our voice. Don't send anything until I say so.";
}

/** "About: the post 'Spring clean-ups…'" above a chat opened from a page. */
export function contextLine(ctx: ChatContext): string {
  const noun = ctx.kind === "post" ? "the post" : ctx.kind === "report" ? "the report" : "the inquiry from";
  return `About ${noun} ${ctx.kind === "inquiry" ? ctx.title : `"${ctx.title}"`}`;
}

/** A chat's title before it has one of its own: the thing it is about, else its first question. */
export function chatTitleFrom(ctx: ChatContext | null, firstQuestion?: string | null): string {
  if (ctx) return ctx.kind === "inquiry" ? `Reply to ${ctx.title}` : ctx.title;
  const q = (firstQuestion || "").trim().replace(/\s+/g, " ");
  if (!q) return "New chat";
  // Short, and cut at a word boundary (9 Nov 2026: a chat started in the bubble is named from its ask).
  if (q.length <= TITLE_MAX) return q;
  return `${cutAtWord(q, TITLE_MAX - 1)}…`;
}

/** The longest title made from a question. */
export const TITLE_MAX = 48;

// -- the store (pure reducers) -------------------------------------------------------------

/**
 * A new chat at the top of the list. `via: "bubble"` marks one started in Ask
 * ARGUS; `doer` makes it an ARGUS does it chat (its conversation id is set when
 * the server answers the first question); `title` names it from its first
 * question at once (a doer chat keeps no messages here, so nothing else would).
 */
export function newChat(state: AskArgusState, opts: { id: string; now: string; context?: ChatContext | null; projectId?: string | null; via?: "bubble"; doer?: boolean; title?: string | null; strategy?: Chat["strategy"] }): AskArgusState {
  const chat: Chat = {
    id: opts.id, title: opts.title ? chatTitleFrom(null, opts.title) : chatTitleFrom(opts.context || null), project_id: opts.projectId ?? null,
    context: opts.context || null, messages: [], created_at: opts.now, updated_at: opts.now,
    ...(opts.via ? { via: opts.via } : {}),
    ...(opts.doer ? { do_conversation_id: null } : {}),
    ...(opts.doer && opts.title ? { asks: keepAsk(undefined, opts.title) } : {}),
    ...(opts.strategy ? { strategy: opts.strategy } : {}),
  };
  return { ...state, chats: [chat, ...state.chats] };
}

/** Mark a chat as a strategy's interview and name it for it ("2027 plan: Digital Brand"). PURE. */
export function markStrategyChat(state: AskArgusState, chatId: string, strategy: NonNullable<Chat["strategy"]>, title: string, now: string): AskArgusState {
  const c = state.chats.find((x) => x.id === chatId);
  if (!c || (c.strategy && c.strategy.piece === strategy.piece && c.strategy.year === strategy.year && c.title === title)) return state;
  return { ...state, chats: state.chats.map((x) => (x.id === chatId ? { ...x, strategy, title, updated_at: now } : x)) };
}

/** An ARGUS does it chat (its turns are the doer conversation's), not one whose messages are kept here. */
export function isDoChat(c: Pick<Chat, "do_conversation_id"> | null | undefined): boolean {
  return !!c && c.do_conversation_id !== undefined;
}

/** The doer conversation the server started for a chat (the first answer's conversationId); the chat counts as changed. */
export function setDoConversation(state: AskArgusState, chatId: string, conversationId: string, now: string = isoNow()): AskArgusState {
  const c = state.chats.find((x) => x.id === chatId);
  if (!c || !conversationId || c.do_conversation_id === conversationId) return state;
  return { ...state, chats: state.chats.map((x) => (x.id === chatId ? { ...x, do_conversation_id: conversationId, updated_at: now } : x)) };
}

/** A doer chat was used (a question asked): it moves to the top of the list, and a chat still called New chat is named from the question. */
export function touchChat(state: AskArgusState, chatId: string, now: string = isoNow(), asked: string | null = null): AskArgusState {
  if (!state.chats.some((x) => x.id === chatId)) return state;
  return {
    ...state,
    chats: state.chats.map((x) => (x.id !== chatId ? x : {
      ...x, updated_at: now, ...(x.title === "New chat" && asked ? { title: chatTitleFrom(null, asked) } : {}),
      ...(asked && isDoChat(x) ? { asks: keepAsk(x.asks, asked) } : {}),
    })),
  };
}

const isoNow = () => new Date().toISOString();

/** The most deleted ids remembered (the oldest go first). */
export const MAX_DELETED = 500;

function withDeleted(state: AskArgusState, id: string): string[] {
  return [...(state.deleted || []).filter((x) => x !== id), id].slice(-MAX_DELETED);
}

/**
 * A doer chat keeps IDA Basic's free answers and the words that asked them (lib/argusDoStore.ts addLocal; never sent
 * to the server, so the server's conversation does not have them): added once each (by id), the title kept
 * (N-IDA-BASIC-BUBBLE-CHAT-EMPTY-AFTER-RELOAD, 19 Nov 2026). Unchanged when the chat is not here. PURE.
 */
export function keepDoMessages(state: AskArgusState, chatId: string, msgs: readonly ChatMessage[]): AskArgusState {
  const c = state.chats.find((x) => x.id === chatId);
  if (!c) return state;
  const have = new Set(c.messages.map((m) => m.id));
  const add = msgs.filter((m) => m && m.id && !have.has(m.id));
  if (!add.length) return state;
  const last = add.reduce((t, m) => (m.at > t ? m.at : t), c.updated_at);
  return { ...state, chats: state.chats.map((x) => (x.id === chatId ? { ...x, messages: [...x.messages, ...add], updated_at: last } : x)) };
}

/** Adds a message; the chat's first question names the chat when nothing else has. */
export function addMessage(state: AskArgusState, chatId: string, msg: ChatMessage): AskArgusState {
  return {
    ...state,
    chats: state.chats.map((c) => {
      if (c.id !== chatId) return c;
      const title = c.title === "New chat" && msg.from === "you" ? chatTitleFrom(null, msg.text) : c.title;
      return { ...c, title, messages: [...c.messages, msg], updated_at: msg.at };
    }),
  };
}

/** Changes a message (an action's state); the chat counts as changed, so its newer copy wins a merge. */
export function updateMessage(state: AskArgusState, chatId: string, msgId: string, patch: Partial<ChatMessage>, now: string = isoNow()): AskArgusState {
  return {
    ...state,
    chats: state.chats.map((c) => (c.id !== chatId ? c : { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)), updated_at: now })),
  };
}

export function renameChat(state: AskArgusState, chatId: string, title: string, now: string = isoNow()): AskArgusState {
  const t = title.trim();
  if (!t) return state;
  return { ...state, chats: state.chats.map((c) => (c.id === chatId ? { ...c, title: t.slice(0, 80), updated_at: now } : c)) };
}

export function deleteChat(state: AskArgusState, chatId: string): AskArgusState {
  return { ...state, chats: state.chats.filter((c) => c.id !== chatId), deleted: withDeleted(state, chatId) };
}

/** Moves a chat into a project, or out of one (null). */
export function moveChat(state: AskArgusState, chatId: string, projectId: string | null, now: string = isoNow()): AskArgusState {
  const ok = projectId === null || state.projects.some((p) => p.id === projectId);
  if (!ok) return state;
  return { ...state, chats: state.chats.map((c) => (c.id === chatId ? { ...c, project_id: projectId, updated_at: now } : c)) };
}

/** A project the person made. A blank name makes nothing. */
export function createProject(state: AskArgusState, opts: { id: string; now: string; name: string; instructions?: string }): AskArgusState {
  const name = opts.name.trim();
  if (!name) return state;
  const p: Project = { id: opts.id, name: name.slice(0, 60), instructions: (opts.instructions || "").trim().slice(0, INSTRUCTIONS_MAX), pinned: [], created_at: opts.now, updated_at: opts.now };
  return { ...state, projects: [...state.projects, p] };
}

export function updateProject(state: AskArgusState, projectId: string, patch: { name?: string; instructions?: string }, now: string = isoNow()): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      const name = patch.name !== undefined ? patch.name.trim().slice(0, 60) || p.name : p.name;
      const instructions = patch.instructions !== undefined ? patch.instructions.trim().slice(0, INSTRUCTIONS_MAX) : p.instructions;
      return { ...p, name, instructions, updated_at: now };
    }),
  };
}

/** Puts a project away (archived), or brings it back (null); its chats and documents stay with it. */
export function archiveProject(state: AskArgusState, projectId: string, archived: boolean, now: string = isoNow()): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => (p.id !== projectId ? p : { ...p, archived_at: archived ? now : null, updated_at: now })),
  };
}

/**
 * Puts one chat away (archived), or brings it back (false). Reversible: the chat
 * and its messages are kept; it leaves every chat list and waits under Archived
 * chats. A chat brought back whose project is still archived comes out of that
 * project (No project), so it really is back in the list. The chat counts as
 * changed, so the newer copy wins a merge on every device.
 */
export function archiveChat(state: AskArgusState, chatId: string, archived: boolean, now: string = isoNow()): AskArgusState {
  if (!state.chats.some((c) => c.id === chatId)) return state;
  const archivedProject = new Set(state.projects.filter((p) => !!p.archived_at).map((p) => p.id));
  return {
    ...state,
    chats: state.chats.map((c) => {
      if (c.id !== chatId) return c;
      if (archived) return { ...c, archived_at: now, updated_at: now };
      const project_id = c.project_id && archivedProject.has(c.project_id) ? null : c.project_id;
      return { ...c, archived_at: null, project_id, updated_at: now };
    }),
  };
}

/**
 * Is a chat put away (archived on its own, or in an archived project)? Such a
 * chat is in no chat list (the full page's Chats, the panel's This chat / Chats /
 * Projects); before 16 Nov an archived project's chats stayed under Chats though
 * the screen said "not in your chat list". PURE.
 */
export function isPutAway(state: Pick<AskArgusState, "projects">, c: Pick<Chat, "archived_at" | "project_id">): boolean {
  if (c.archived_at) return true;
  if (!c.project_id) return false;
  return state.projects.some((p) => p.id === c.project_id && !!p.archived_at);
}

/** Every chat a list shows: not archived, not in an archived project; newest first. PURE. */
export function listedChats(state: AskArgusState): Chat[] {
  // A strategy's interview lives INSIDE Ask IDA > Strategic Business Plan (22 Nov 2026, D-SBP-LOST-IN-SEPARATE-CHATS:
  // "it also started a digital brand chat instead of keeping it inside the business plan"): its old chat is kept in
  // the document, its conversation is the plan's thread, and it is not a row in any chat list.
  return state.chats.filter((c) => !isPutAway(state, c) && !isPlanChat(c)).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
}

/** The chats archived on their own, most recently put away first (Archived chats). PURE. */
export function archivedChats(state: AskArgusState): Chat[] {
  return state.chats.filter((c) => !!c.archived_at).sort((a, b) => ((a.archived_at || "") < (b.archived_at || "") ? 1 : -1));
}

/** Archived chats: the heading over the chats put away on their own (AI Projects and Chat > Projects). */
export const ARCHIVED_CHATS_HEAD = "Archived chats";
/** The line under it. */
export const ARCHIVED_CHATS_LINE = "Put away: not in your chat list. Their messages are kept. Restore brings one back; Delete removes it for good.";
/** The link on the left of the full page while any chat is archived. */
export function archivedChatsLink(n: number): string {
  return `Archived chats (${n})`;
}

/** The projects in use (not archived), in the order they were made. */
export function activeProjects(state: AskArgusState): Project[] {
  return state.projects.filter((p) => !p.archived_at);
}

/** The archived projects, most recently put away first. */
export function archivedProjects(state: AskArgusState): Project[] {
  return state.projects.filter((p) => !!p.archived_at).sort((a, b) => ((a.archived_at || "") < (b.archived_at || "") ? 1 : -1));
}

/** Deletes a project; its chats stay, out of any project. */
export function deleteProject(state: AskArgusState, projectId: string): AskArgusState {
  return {
    projects: state.projects.filter((p) => p.id !== projectId),
    chats: state.chats.map((c) => (c.project_id === projectId ? { ...c, project_id: null } : c)),
    deleted: withDeleted(state, projectId),
  };
}

/** Pins a thing to a project once (the same thing twice is one pin). */
export function pinThing(state: AskArgusState, projectId: string, thing: PinnedThing, now: string = isoNow()): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      if (p.pinned.some((x) => x.kind === thing.kind && x.id === thing.id)) return p;
      return { ...p, pinned: [...p.pinned, thing].slice(-25), updated_at: now };
    }),
  };
}

export function unpinThing(state: AskArgusState, projectId: string, kind: PinnedThing["kind"], id: string, now: string = isoNow()): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => (p.id !== projectId ? p : { ...p, pinned: p.pinned.filter((x) => !(x.kind === kind && x.id === id)), updated_at: now })),
  };
}

/** A chat started in Ask ARGUS (the chat bubble). It is listed with every other chat. */
export function startedInAskArgus(c: Pick<Chat, "via"> | null | undefined): boolean {
  return !!c && c.via === "bubble";
}

/** The chats on AI Projects and Chat's left: in a project, or loose (projectId null); newest first. Every chat is listed, wherever it started, except a chat archived on its own (Archived chats). */
export function chatsIn(state: AskArgusState, projectId: string | null): Chat[] {
  return state.chats.filter((c) => (c.project_id ?? null) === projectId && !c.archived_at && !isPlanChat(c)).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
}

// -- the chat list's words (mockup "Every Ask ARGUS is a new chat") ----------------------------------

/** The chip on an open chat, and the start of its list line, when it began in the bubble. */
export const STARTED_IN_ASK_ARGUS = "Started in the Ask IDA bubble";
/** The list line's start for a chat begun on the page itself. */
export const STARTED_ON_PAGE = "Started on Ask IDA's full page";
/** The phone's way back from an open chat to the list (top left). */
export const BACK_TO_CHATS = "Back to chats";
/** The one chat the old shared ARGUS does it conversation becomes, so nothing is lost. */
export const SHARED_HISTORY_TITLE = "Ask IDA history";
/** That chat's title as it was stored before the 9 Nov 2026 rename (chats saved then still hold it). */
export const LEGACY_SHARED_HISTORY_TITLE = "Ask ARGUS history";

/**
 * Since 9 Nov 2026 every chat has its own conversation, so only a conversation that STARTED before then is the old
 * shared one (Ask IDA pass 5, Codex 8 Dec 2026: the chat list held 40 "Ask IDA history" chats, one per fresh browser:
 * the import took the person's LATEST conversation, a newer one with no chat of its own, such as a conversation
 * started outside the chat list, and listed it under that name).
 */
export const OWN_CONVERSATION_SINCE = "2026-11-09T00:00:00.000Z";

/** Did this conversation start before every chat had its own (so it is the old shared one)? PURE. */
export function isSharedEra(firstAt: string | null | undefined): boolean {
  const t = firstAt ? Date.parse(firstAt) : NaN;
  return Number.isFinite(t) && t < Date.parse(OWN_CONVERSATION_SINCE);
}

/**
 * The "Ask IDA history" chats that were filed by mistake (a conversation that started on or after 9 Nov 2026) come
 * out of the list, remembered as deleted so another browser's copy never brings them back. The same state when there
 * are none. PURE.
 */
export function withoutMisfiledHistory(state: AskArgusState): AskArgusState {
  const wrong = state.chats.filter((c) => c.id.startsWith("chat_do_")
    && (c.title === SHARED_HISTORY_TITLE || c.title === LEGACY_SHARED_HISTORY_TITLE)
    && !!c.created_at && !isSharedEra(c.created_at));
  return wrong.reduce((s, c) => deleteChat(s, c.id), state);
}

/**
 * A chat's title on screen. The old shared conversation's chat (id chat_do_<id>,
 * lib/argusDoChats.ts) saved before the rename still holds "Ask ARGUS history";
 * it reads "Ask IDA history". Only that exact stored title on that chat is
 * mapped; every other title (a person's own name for a chat) shows as typed. PURE.
 */
export function chatTitle(c: Pick<Chat, "id" | "title">): string {
  return c.title === LEGACY_SHARED_HISTORY_TITLE && c.id.startsWith("chat_do_") ? SHARED_HISTORY_TITLE : c.title;
}

/** "just now", "today", "yesterday", else "Nov 6" (with the year when it is not this year). PURE: `now` is handed in. */
export function chatWhenWords(iso: string | null | undefined, now: Date = new Date()): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  if (now.getTime() - d.getTime() < 2 * 60 * 1000) return "just now";
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(now) - day(d)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return d.toLocaleDateString("en-US", d.getFullYear() === now.getFullYear() ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

/** A chat's line under its title in the list: where it started, and when it was last used. */
export function chatListLine(c: Pick<Chat, "via" | "updated_at">, now: Date = new Date()): string {
  const when = chatWhenWords(c.updated_at, now);
  const where = startedInAskArgus(c) ? STARTED_IN_ASK_ARGUS : STARTED_ON_PAGE;
  return when ? `${where} · ${when}` : where;
}

// -- "Save this chat as a project?" (scope 2.7: offered, never made on its own) ---------------

/** The offer comes once a chat holds this many messages from the person. */
export const PROJECT_OFFER_AFTER = 4;
export const PROJECT_OFFER_WORDS = "Save this chat as a project?";

/**
 * Is "Save this chat as a project?" offered under the box? Only for a chat in
 * no project that holds PROJECT_OFFER_AFTER messages from the person, and only
 * until it is answered: a Yes or a Not now is kept on the chat (project_offer),
 * so the same chat is never offered twice, on any device.
 */
export function offersProject(chat: Chat | null | undefined): boolean {
  if (!chat) return false;
  if (chat.project_id) return false;
  if (chat.project_offer) return false;
  return chat.messages.filter((m) => m.from === "you").length >= PROJECT_OFFER_AFTER;
}

/** The project's name, from the chat's title. */
export function projectNameFor(chat: Pick<Chat, "title">): string {
  const t = (chat.title || "").trim();
  return t && t !== "New chat" ? cutAtWord(t.replace(/…$/, "").trim(), 60) : "New project";
}

/** The first `max` characters of a title, cut at a word boundary so no word is left half (the first word stays whole whatever its length). PURE. */
export function cutAtWord(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max + 1);
  const space = head.lastIndexOf(" ");
  return (space > 0 ? head.slice(0, space) : t.split(/\s+/)[0]).replace(/[\s,;:.\-]+$/, "");
}

/**
 * A draft's words as plain text for the card: the chat shows plain text, so the
 * markdown marks a role writes (heading hashes, bold and italic stars or
 * underscores) are taken off; bullets and line breaks stay. PURE.
 */
export function plainOf(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s{0,3}#{1,6}\s+/, ""))
    .join("\n")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s).,;:!?]|$)/g, "$1$2")
    .replace(/(^|[\s(])_(?!\s)([^_\n]+?)_(?=[\s).,;:!?]|$)/g, "$1$2")
    .trim();
}

/**
 * The answer to the offer. Yes makes a project named from the chat's title
 * and moves the chat into it (createProject + moveChat); Not now only marks
 * the chat. Either way the chat keeps the answer and is never offered again.
 * A chat that is not being offered is left as it is.
 */
export function answerProjectOffer(state: AskArgusState, chatId: string, yes: boolean, opts: { id: string; now: string }): AskArgusState {
  const chat = state.chats.find((c) => c.id === chatId);
  if (!chat || !offersProject(chat)) return state;
  const answer: Chat["project_offer"] = yes ? "yes" : "no";
  const marked: AskArgusState = { ...state, chats: state.chats.map((c) => (c.id === chatId ? { ...c, project_offer: answer, updated_at: opts.now } : c)) };
  if (!yes) return marked;
  return moveChat(createProject(marked, { id: opts.id, now: opts.now, name: projectNameFor(chat) }), chatId, opts.id, opts.now);
}

// -- merging two copies ---------------------------------------------------------------------

const stamp = (v: { updated_at?: string; created_at?: string }): string => v.updated_at || v.created_at || "";

/** A message list from two copies of one chat: each message once (by id), in time order; the newer chat's copy of a message wins. */
function unionMessages(newer: ChatMessage[], older: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const m of older) byId.set(m.id, m);
  for (const m of newer) byId.set(m.id, m);
  const order = new Map<string, number>();
  [...older, ...newer].forEach((m, i) => { if (!order.has(m.id)) order.set(m.id, i); });
  return [...byId.values()].sort((a, b) => (a.at === b.at ? (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0) : a.at < b.at ? -1 : 1));
}

/**
 * Two copies of the chats and projects made one (a save that found a newer
 * version on the server, or this browser's unsaved copy meeting the server's).
 * By id: a chat or project in only one copy is kept; in both, the newer
 * updated_at wins (the server's on a tie), and a chat's messages are the
 * union of both lists by message id, in time order. Anything either copy
 * deleted stays deleted, and a chat whose project is gone is out of any project.
 */
export function mergeStates(mine: AskArgusState, theirs: AskArgusState): AskArgusState {
  const deleted = [...new Set([...(theirs.deleted || []), ...(mine.deleted || [])])].slice(-MAX_DELETED);
  const gone = new Set(deleted);
  const chats = new Map<string, Chat>();
  for (const c of theirs.chats) if (!gone.has(c.id)) chats.set(c.id, c);
  for (const c of mine.chats) {
    if (gone.has(c.id)) continue;
    const other = chats.get(c.id);
    if (!other) { chats.set(c.id, c); continue; }
    const mineNewer = stamp(c) > stamp(other);
    const newer = mineNewer ? c : other;
    const older = mineNewer ? other : c;
    // A doer chat's conversation id is never lost to a copy that had not heard it yet.
    const doId = newer.do_conversation_id || older.do_conversation_id;
    chats.set(c.id, { ...newer, messages: unionMessages(newer.messages, older.messages), ...(doId ? { do_conversation_id: doId } : {}) });
  }
  const projects = new Map<string, Project>();
  for (const p of theirs.projects) if (!gone.has(p.id)) projects.set(p.id, p);
  for (const p of mine.projects) {
    if (gone.has(p.id)) continue;
    const other = projects.get(p.id);
    if (!other || stamp(p) > stamp(other)) projects.set(p.id, p);
  }
  const out: AskArgusState = {
    chats: [...chats.values()]
      .map((c) => (c.project_id && !projects.has(c.project_id) ? { ...c, project_id: null } : c))
      .sort((a, b) => (a.updated_at < b.updated_at ? 1 : a.updated_at > b.updated_at ? -1 : 0)),
    projects: [...projects.values()],
  };
  if (deleted.length) out.deleted = deleted;
  return out;
}

// -- the document's cap ---------------------------------------------------------------------------

/** platform-api refuses a chat document over this many characters (413; JSON.stringify(state).length). */
export const CHATS_SERVER_CAP = 1_000_000;
/** The page makes room before a save would pass this (about 900,000 characters), well under the server's cap. */
export const PRUNE_AT = 900_000;
/** The one line the page shows when it made room. */
export const PRUNED_WORDS = "Older chats were removed to make room; pin a chat to a project to keep it.";

/** The document's size as the server measures it. */
export function docSize(state: AskArgusState): number {
  return JSON.stringify(state).length;
}

/**
 * Makes room before a save. While the document would pass `limit`, the
 * oldest chats in no project go first (a chat moved into a project is kept);
 * their ids join `deleted`, so a merge with another device's copy never
 * brings them back. Under the limit nothing changes. When dropping every
 * loose chat is still not enough, what is left is sent as it is and the
 * server's refusal is shown as before.
 */
export function pruneToFit(state: AskArgusState, limit: number = PRUNE_AT): { state: AskArgusState; removed: string[] } {
  let size = docSize(state);
  if (size <= limit) return { state, removed: [] };
  const loose = state.chats.filter((c) => !c.project_id).sort((a, b) => (stamp(a) < stamp(b) ? -1 : stamp(a) > stamp(b) ? 1 : 0));
  const gone = new Set<string>();
  const build = (): AskArgusState => ({
    ...state,
    chats: state.chats.filter((c) => !gone.has(c.id)),
    deleted: [...(state.deleted || []).filter((x) => !gone.has(x)), ...gone].slice(-MAX_DELETED),
  });
  let i = 0;
  while (i < loose.length) {
    // An estimate first (a chat's own characters out, its id in deleted), then the real measure.
    while (i < loose.length && size > limit) {
      const c = loose[i++];
      gone.add(c.id);
      size -= JSON.stringify(c).length - JSON.stringify(c.id).length;
    }
    const next = build();
    size = docSize(next);
    if (size <= limit) return { state: next, removed: [...gone] };
  }
  return gone.size ? { state: build(), removed: [...gone] } : { state, removed: [] };
}

/** Holds nothing worth importing: no chat and no project. */
export function isEmptyState(state: AskArgusState): boolean {
  return state.chats.length === 0 && state.projects.length === 0;
}

/** Chats and projects from any stored copy; anything unreadable is dropped, never a broken page. */
export function cleanState(raw: unknown): AskArgusState {
  const o = (raw && typeof raw === "object" ? raw : {}) as Partial<AskArgusState>;
  const chats = Array.isArray(o.chats) ? o.chats.filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages)) : [];
  const projects = Array.isArray(o.projects)
    ? o.projects.filter((p) => p && typeof p.id === "string" && typeof p.name === "string").map((p) => ({ ...p, pinned: Array.isArray(p.pinned) ? p.pinned : [] }))
    : [];
  const deleted = Array.isArray(o.deleted) ? o.deleted.filter((x): x is string => typeof x === "string").slice(-MAX_DELETED) : [];
  return deleted.length ? { chats, projects, deleted } : { chats, projects };
}

// -- this browser's copy (the offline copy), per business ------------------------------------

export interface StorageLike { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function storageKey(businessId: string): string {
  return `ask-argus:v1:${businessId}`;
}

/** The most chats kept in this browser's copy (the oldest go first; the server keeps them all). */
export const MAX_CHATS = 100;

/**
 * This browser's copy: the chats and projects, whether they were ever sent to
 * the server (imported), and whether the last change has not reached it yet
 * (pending).
 */
export interface CacheEntry { state: AskArgusState; imported: boolean; pending: boolean }

/** This business's copy in this browser. Anything unreadable (no storage, a private window, a damaged value) is an empty copy. */
export function readCache(storage: StorageLike | null | undefined, businessId: string | null | undefined): CacheEntry {
  const empty: CacheEntry = { state: { chats: [], projects: [] }, imported: false, pending: false };
  if (!storage || !businessId) return empty;
  try {
    const raw = storage.getItem(storageKey(businessId));
    if (!raw) return empty;
    const o = JSON.parse(raw) as Record<string, unknown>;
    return { state: cleanState(o), imported: o.imported === true, pending: o.pending === true };
  } catch {
    return empty;
  }
}

/** Writes the copy; false when this browser would not keep it. */
export function writeCache(
  storage: StorageLike | null | undefined,
  businessId: string | null | undefined,
  state: AskArgusState,
  flags: { imported: boolean; pending: boolean },
): boolean {
  if (!storage || !businessId) return false;
  try {
    const chats = [...state.chats].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)).slice(0, MAX_CHATS);
    storage.setItem(storageKey(businessId), JSON.stringify({ chats, projects: state.projects, deleted: state.deleted || [], imported: flags.imported, pending: flags.pending }));
    return true;
  } catch {
    return false;
  }
}

/** One business's copy in this browser, as the store reads and writes it. */
export interface ChatCache {
  read(): CacheEntry;
  /** Writes the state; `pending` says the server does not have it yet. False when this browser would not keep it. */
  write(state: AskArgusState, pending: boolean): boolean;
}

export function chatCache(storage: StorageLike | null | undefined, businessId: string | null | undefined): ChatCache {
  let imported = readCache(storage, businessId).imported;
  return {
    read: () => readCache(storage, businessId),
    write: (state, pending) => {
      if (!pending) imported = true;
      return writeCache(storage, businessId, state, { imported, pending });
    },
  };
}

// -- the server's copy (platform-api GET / PUT /me/argus/chats) -----------------------------------

/** GET answers { data: { state, version } }; PUT { state, version } answers { data: { version } }. */
export const CHATS_PATH = "/me/argus/chats";

export interface ChatStoreApi {
  /** GET /me/argus/chats: the raw answer. */
  load(): Promise<unknown>;
  /** PUT /me/argus/chats { state, version }: the raw answer; a refusal throws (status, body). */
  save(state: AskArgusState, version: number): Promise<unknown>;
}

const dataOf = (body: unknown): Record<string, unknown> => {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return (b.data && typeof b.data === "object" && !Array.isArray(b.data) ? b.data : b) as Record<string, unknown>;
};

/** The server's document: its chats and projects, and its version (0: it has nothing yet). */
export function serverCopy(body: unknown): { state: AskArgusState; version: number } {
  const d = dataOf(body);
  const v = Number(d.version);
  return { state: cleanState(d.state), version: Number.isFinite(v) && v > 0 ? Math.floor(v) : 0 };
}

/** The version a save answered with; the next one after `sent` when it said none. */
function savedVersion(body: unknown, sent: number): number {
  const v = Number(dataOf(body).version);
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : sent + 1;
}

/** A 409 { error: 'stale', data: { state, version } }: the newer document the save ran into; null for any other refusal. */
export function staleOf(err: unknown): { state: AskArgusState; version: number } | null {
  const e = (err && typeof err === "object" ? err : {}) as { status?: unknown; body?: unknown };
  if (e.status !== 409 || !e.body || typeof e.body !== "object") return null;
  const b = e.body as Record<string, unknown>;
  if (!b.data || typeof b.data !== "object") return null;
  return serverCopy(b.data);
}

/** A refusal's sentence (413 too big, 400 not a chat document), when the server wrote one. */
export function refusalSentence(err: unknown): string | null {
  const e = (err && typeof err === "object" ? err : {}) as { status?: unknown; body?: unknown };
  if (typeof e.status !== "number" || e.status < 400 || e.status >= 500 || e.status === 409) return null;
  const b = (e.body && typeof e.body === "object" ? e.body : {}) as Record<string, unknown>;
  const err2 = b.error && typeof b.error === "object" ? (b.error as Record<string, unknown>) : null;
  return str(b.words) || str(b.message) || str(err2?.message) || (typeof b.error === "string" && /\s/.test(b.error) ? b.error : null);
}

export type SaveResult =
  | { ok: true; state: AskArgusState; version: number; merged: boolean; pruned: string[] }
  | { ok: false; sentence: string | null; pruned: string[] };

/**
 * One save with the version it read. Room is made first (pruneToFit) when
 * the document would pass PRUNE_AT. A 409 (another tab or device saved
 * first) merges this copy with the server's newer one, makes room again, and
 * saves that once more, with the newer version; any other refusal is a failed
 * save with the server's sentence. `pruned`: the chats dropped to make room.
 */
export async function saveWithMerge(api: ChatStoreApi, state: AskArgusState, version: number | null): Promise<SaveResult> {
  const sent = version ?? 0;
  const first = pruneToFit(state);
  try {
    return { ok: true, state: first.state, version: savedVersion(await api.save(first.state, sent), sent), merged: false, pruned: first.removed };
  } catch (err) {
    const stale = staleOf(err);
    if (!stale) return { ok: false, sentence: refusalSentence(err), pruned: first.removed };
    const second = pruneToFit(mergeStates(first.state, stale.state));
    const pruned = [...new Set([...first.removed, ...second.removed])];
    try {
      return { ok: true, state: second.state, version: savedVersion(await api.save(second.state, stale.version), stale.version), merged: true, pruned };
    } catch (again) {
      return { ok: false, sentence: refusalSentence(again), pruned };
    }
  }
}

export const LOAD_FAILED_WORDS = "Your saved chats couldn't be read just now, so this shows the copy this browser kept. Your changes are saved to your account once it answers again.";
export const NOT_SAVED_WORDS = "Your chats couldn't be saved to your account just now, so another device won't see the latest ones yet. This browser keeps its copy, and your next change tries again.";
export const NOT_KEPT_WORDS = "Your chats couldn't be saved just now, and this browser isn't keeping them either, so they will be gone when you leave the page.";

/** The line above the chat while a save has not reached the server: the server's own sentence after it, when it sent one. */
export function notSavedWords(localKept: boolean, sentence?: string | null): string {
  const base = localKept ? NOT_SAVED_WORDS : NOT_KEPT_WORDS;
  return sentence ? `${base} ${sentence}` : base;
}

export interface FirstLoad {
  state: AskArgusState;
  /** The server's version (null: it could not be read, so the next save names 0 and merges if the server had more). */
  version: number | null;
  /** The one-line notice when the server could not be read. */
  notice: string | null;
  /** The state still has to be saved (this browser held changes the server never got). */
  saveNow: boolean;
  /** The import or merge save failed: the not-saved line, with the server's sentence. */
  notSaved: { sentence: string | null } | null;
  /** Older chats were dropped to make room (the page shows PRUNED_WORDS once). */
  pruned: boolean;
}

/**
 * Opening Ask ARGUS: the server's copy first. When this browser holds chats
 * or projects it never sent, they are imported once (one PUT): as they are
 * when the server has nothing yet (version 0), merged by id into the server's
 * copy when another browser got there first, so neither side loses a chat. A
 * browser that imported once never imports again. When this browser holds a
 * change the server never got (a save that failed), it is merged into the
 * server's copy and saved. When the server cannot be read, this browser's copy
 * shows, with LOAD_FAILED_WORDS.
 */
export async function firstLoad(api: ChatStoreApi, cache: ChatCache): Promise<FirstLoad> {
  const local = cache.read();
  let server: { state: AskArgusState; version: number };
  try {
    server = serverCopy(await api.load());
  } catch {
    return { state: local.state, version: null, notice: LOAD_FAILED_WORDS, saveNow: false, notSaved: null, pruned: false };
  }
  if (!local.imported && !isEmptyState(local.state)) {
    const importing = server.version === 0 ? local.state : mergeStates(local.state, server.state);
    const r = await saveWithMerge(api, importing, server.version);
    if (!r.ok) {
      cache.write(importing, true);
      return { state: importing, version: server.version, notice: null, saveNow: false, notSaved: { sentence: r.sentence }, pruned: false };
    }
    cache.write(r.state, false);
    return { state: r.state, version: r.version, notice: null, saveNow: false, notSaved: null, pruned: r.pruned.length > 0 };
  }
  // A change that never reached the server (a failed save, then a reload) is
  // merged in whatever the server's version: at version 0 the merge is this
  // copy and the save that follows is the first one (phase C round 1 fix: the
  // old condition needed version > 0, so a browser whose first save failed lost
  // its chats to the empty server copy on the next visit).
  if (local.pending && !isEmptyState(local.state)) {
    return { state: mergeStates(local.state, server.state), version: server.version, notice: null, saveNow: true, notSaved: null, pruned: false };
  }
  cache.write(server.state, false);
  return { state: server.state, version: server.version, notice: null, saveNow: false, notSaved: null, pruned: false };
}

/** About a second after the last change, the change is saved. */
export const SAVE_DELAY_MS = 1000;

export interface Timers { set(fn: () => void, ms: number): unknown; clear(handle: unknown): void }

const realTimers: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export interface SaveReport {
  ok: boolean;
  /** This browser kept its copy. */
  localKept: boolean;
  /** The server's sentence for a refused save (413, 400). */
  sentence: string | null;
  /** A save came back changed (merged with a newer version, or older chats dropped to make room): the page shows this state. */
  merged: AskArgusState | null;
  /** Older chats were dropped to make room (the page shows PRUNED_WORDS once). */
  pruned: boolean;
}

export interface ChatSaver {
  /** The page's state changed: kept in this browser at once, saved to the server about a second after the last change. */
  change(state: AskArgusState): void;
  /** Saves now whatever is waiting (leaving the page, another business). */
  flushNow(): Promise<void>;
  /** The version the next save names. */
  version(): number | null;
}

/**
 * The saver for one business's chats. Every change is written to this
 * browser's copy at once (marked pending) and saved to the server SAVE_DELAY_MS
 * after the last change, naming the version it read. A 409 merges and saves
 * once more (saveWithMerge) and hands the merged state to the page; a save
 * that fails says so (onReport ok false) and keeps the pending copy, so
 * nothing is dropped; the next change, or the next visit, saves it.
 */
export function createChatSaver(opts: {
  api: ChatStoreApi;
  cache: ChatCache;
  version: number | null;
  /** The state the page starts with, already on the server (not saved again). */
  initial?: AskArgusState | null;
  onReport: (r: SaveReport) => void;
  delayMs?: number;
  timers?: Timers;
}): ChatSaver {
  const timers = opts.timers || realTimers;
  const delay = opts.delayMs ?? SAVE_DELAY_MS;
  let version = opts.version;
  let latest: AskArgusState | null = opts.initial || null;
  let onServer: AskArgusState | null = opts.initial || null;
  let localKept = true;
  let timer: unknown = null;
  let inFlight: Promise<void> | null = null;
  let again = false;

  const flush = async (): Promise<void> => {
    if (inFlight) { again = true; return inFlight; }
    if (!latest || latest === onServer) return;
    const sending = latest;
    inFlight = (async () => {
      const r = await saveWithMerge(opts.api, sending, version);
      if (!r.ok) {
        opts.onReport({ ok: false, localKept, sentence: r.sentence, merged: null, pruned: false });
        return;
      }
      version = r.version;
      onServer = r.state;
      let merged: AskArgusState | null = null;
      const pruned = r.pruned.length > 0;
      if (r.merged || pruned) {
        // A change made while the save was out is kept on top of the saved copy
        // (the dropped chats stay dropped: their ids are in its deleted list).
        merged = latest === sending ? r.state : mergeStates(latest as AskArgusState, r.state);
        latest = merged;
        if (merged !== r.state) again = true;
      } else if (latest === sending) {
        latest = r.state;
      }
      if (latest === onServer) localKept = opts.cache.write(onServer, false);
      opts.onReport({ ok: true, localKept, sentence: null, merged, pruned });
    })();
    try {
      await inFlight;
    } finally {
      inFlight = null;
    }
    if (again) { again = false; await flush(); }
  };

  return {
    change(state) {
      if (state === latest) return;
      latest = state;
      localKept = opts.cache.write(state, true);
      if (timer !== null) timers.clear(timer);
      timer = timers.set(() => { timer = null; void flush(); }, delay);
    },
    async flushNow() {
      if (timer !== null) { timers.clear(timer); timer = null; }
      await flush();
    },
    version: () => version,
  };
}

// -- routing, step 1: what our own code answers --------------------------------------------------

export interface IntentLike {
  intent: { id: string; reply: string; cta?: { label: string; to: string }; tour?: string; openTicket?: boolean } | null;
  score: number;
  smalltalk?: { reply: string };
}
export interface StepHitLike {
  journey: { productLabel: string };
  step: { id: string; label: string; explain: { title: string; body: string }; doIt?: unknown[] };
  score: number;
}
export interface LocalDeps {
  matchIntent: (text: string) => IntentLike;
  searchSteps: (text: string, limit: number) => StepHitLike[];
  /**
   * The help index (src/help/helpIndex.json), the business's feature answer
   * (to say which plan has a page) and its workflow names (so "what does
   * <workflow> do" is read as that workflow). With it, a how-do-I / where-is
   * question is ALWAYS answered here and never reaches Research.
   */
  help?: {
    index: HelpIndex; features?: Record<string, FeatureAnswerLike> | null; flowNames?: string[];
    /** The product lines the business has, for IDA Basic's ranking (lib/idaBasic/ownedLines.ts); null = not known. */
    owns?: Owns | null;
  };
}

export type LocalRoute =
  | { kind: "confirm" }
  | { kind: "decline" }
  | { kind: "ticket" }
  | { kind: "answer"; message: Omit<ChatMessage, "id" | "at" | "from"> }
  /** A question about the business's own setup, answered from its data (lib/askArgusData.ts answerData). */
  | { kind: "data"; intent: DataIntent; flowName?: string; limit?: string | null }
  | { kind: "research" };

/** The exact words that say yes to a pending "Post it?" (and no). */
const YES = /^(yes|yep|yeah|ok|okay|sure|do it|go ahead|post it|send it|publish it|yes,? (please|post it|send it|do it))[.! ]*$/i;
const NO = /^(no|nope|don'?t|do not|cancel|stop|not now|no thanks)[.! ]*$/i;
/** A how-to question about the platform itself (not a request to do the work). */
const HOW_TO = /^(how (do|can|should) i|how to|where (do|can|is|are)|what (is|are|does)|what's|can i|show me how|teach me|walk me through|take me to|i need help|help with|help me find|take a tour|tour)\b/i;
/**
 * A question about finding or using the platform. These never reach Research
 * (Brandon, 21 Oct 2026: no model for "how do I"): a good match answers with
 * the page, anything else says so plainly and offers the walkthroughs and the
 * team. "What is / what does" is left out: "what are my best customers" is a
 * question about the business, so it is local only when the index matches well.
 */
const NAVIGATE = /^(how (do|can|should|would) i|how to|how does|how do|where('?s| (do|can|is|are|did|would|should)\b)|show me|teach me|walk me through|take me to|i need help|help (me )?(with|find)|help me|i can'?t find|i cannot find|is there (a|an) (page|way|place)|which page|find (the|my)|go to|open (the|my)|navigate)\b/i;
/**
 * Asking for advice about the business ("how can I increase sales?", "how do I get more leads?")
 * is a question for IDA, not a hunt for a page (13 Nov 2026: "increase sales" answered with Sales tax).
 */
/** The business's own number ("my projected sales", "how much profit did I make"): a data question, never a page. */
export const BUSINESS_NUMBER = /\b(my|our)\s+(projected|expected|forecast(ed)?)\s+(sales|revenue|income|cash)\b|\b(projected|forecast(ed)?|expected)\s+(sales|revenue|income)\b|\bhow much (profit|revenue|money|cash|sales)\b|\bhow much (did|have) (i|we) (make|made|earn|earned|sell|sold)\b/i;
export const ADVICE = /\b(increase|grow|improve|boost|raise|double|get more|win more|make more|bring in|attract|keep more|retain|reduce|cut|lower|save)\b.*\b(sales|revenue|leads?|customers?|clients?|jobs?|bookings?|profit|margin|money|cash|costs?|expenses?|churn|reviews?|traffic|reach)\b|\b(more|better) (sales|leads|customers|clients|jobs|revenue|profit|reviews)\b/i;
/** Words a misspelled question is read against, beside the index's own words. */
const QUESTION_WORDS = ["where", "what", "which", "how", "does", "call", "calls", "list", "journey", "workflow", "workflows", "automation", "leads", "left", "many", "approval", "approve", "waiting", "campaign", "campaigns", "scheduled", "plan", "usage", "lifecycle", "change", "find", "show", "work", "works", "today"];
const STUCK = /\b(i'?m stuck|i am stuck|submit a ticket|open a ticket|support ticket|talk to (a )?(person|human|someone))\b/i;

const offer = (h: StepHitLike): HelpOffer => ({
  stepId: h.step.id, label: h.step.label, productLabel: h.journey.productLabel, hasDoIt: (h.step.doIt?.length ?? 0) > 0,
});

/**
 * Step 1 of the routing (scope 2.7): what our own code answers at no model
 * cost. A yes or a no is only a command while a "Post it?" waits; a short
 * greeting, "I'm stuck", and a how-to question the help already answers well
 * are answered here; everything else goes to Research.
 */
export function routeLocally(text: string, pendingAction: boolean, deps: LocalDeps): LocalRoute {
  const t = text.trim();
  if (!t) return { kind: "research" };
  if (pendingAction && YES.test(t)) return { kind: "confirm" };
  if (pendingAction && NO.test(t)) return { kind: "decline" };
  if (STUCK.test(t)) return { kind: "ticket" };
  const words = t.split(/\s+/).length;
  const m = deps.matchIntent(t);
  if (m.smalltalk && words <= 4) return { kind: "answer", message: { text: m.smalltalk.reply } };
  if (deps.help) {
    const h = helpRoute(t, deps, m);
    if (h) return h;
  }
  if (!HOW_TO.test(t) || ADVICE.test(t) || BUSINESS_NUMBER.test(t)) return { kind: "research" };
  const hits = deps.searchSteps(t, 3);
  // A walkthrough step answers only when its words cover the question (D-ASKIDA-CANNED-HELP-MISSES-QUESTION).
  if (hits.length && hits[0].score >= 12 && wordsCover(t, `${hits[0].step.label}\n${hits[0].step.explain.title}\n${hits[0].step.explain.body}`)) {
    const top = hits[0];
    return {
      kind: "answer",
      message: { text: `${top.step.explain.title}\n\n${top.step.explain.body}`, help: offer(top), alsoTry: hits.slice(1).map(offer) },
    };
  }
  if (m.intent && m.score >= 10 && (m.intent.openTicket || wordsCover(t, m.intent.reply))) {
    if (m.intent.openTicket) return { kind: "ticket" };
    return { kind: "answer", message: { text: m.intent.reply, cta: m.intent.cta, tourId: m.intent.tour } };
  }
  return { kind: "research" };
}

/**
 * Step 1 with the help index: the business's own setup from its data, then
 * the platform's help. null = not a help question (Research may answer it).
 */
function helpRoute(text: string, deps: LocalDeps, m: IntentLike): LocalRoute | null {
  const help = deps.help!;
  const t = correctWords(text, prepareIndex(help.index).words, QUESTION_WORDS);
  const data = dataIntentOf(t, help.flowNames || []);
  if (data) return { kind: "data", intent: data.intent, ...(data.flowName ? { flowName: data.flowName } : {}), ...(data.limit ? { limit: data.limit } : {}) };
  // "Take a tour" answers with the tour's Help topic (31 Oct 2026): Start the tour,
  // and the topic's Tour | Self Guided | How To | Open <page>.
  if (/\btour\b/i.test(t) && m.intent?.tour && m.score >= 10) {
    const topic = prepareIndex(help.index).byId.get(`topic:${m.intent.tour}`);
    return { kind: "answer", message: { text: m.intent.reply, cta: m.intent.cta, tourId: m.intent.tour, ...(topic ? { pages: [toCard(topic, help.features ?? null, prepareIndex(help.index).byId)] } : {}) } };
  }
  if (ADVICE.test(t)) return null;
  // "What are my projected sales?" asks for the business's number, never where the Sales menu is (test bank b06: IDA
  // Basic answered "Sales: the Sales section of the menu"). ask-ida-pass3-1208.
  if (BUSINESS_NUMBER.test(t) && !/^\s*(how (do|can|should) i|how to|where (is|are|do|can)|show me how)\b/i.test(t)) return null;
  const navigate = (NAVIGATE.test(t) || (HOW_TO.test(t) && !/^(what|can i)\b/i.test(t)));
  // "Tell me about my revenue", "what is my open rate": about the business's own numbers, not where a page is.
  if (!navigate && /\bmy\b/i.test(t) && !/^(change|add|set|update|edit|delete|remove|connect|invite|turn|cancel|upgrade|import|reset|find|open)\b/i.test(t)) return null;
  const result = answerHelp(t, help.index, help.features ?? null, { strict: !navigate });
  const short = t.split(/\s+/).length <= 5;
  // THE GUARD (Brandon, 16 Nov 2026: "I'm selling this as a smart AI and it can't even help me get
  // this stuff connected"): a help card answers only when what it shows covers the question's action
  // and the service it names. Anything else, a how-do-I included, goes to IDA's AI answer (Research
  // here; the bubble keeps it free in lib/askArgusBubble.ts freeOnly). Until 16 Nov a how-do-I the
  // index had no page for was answered "I couldn't find a page" and never reached the AI (21 Oct 2026).
  if (result.kind !== "none" && helpCovers(t, result) && (navigate || short || /^(what (is|are|does)|what'?s|can i)\b/i.test(t))) {
    return { kind: "answer", message: { text: helpWords(result, asksHowItWorks(t)), pages: result.cards } };
  }
  return null;
}

/**
 * The quick starts on an empty chat (the old floating chat's options, plus the
 * work the agents do). `data`: answered by ARGUS over the business's data
 * (Research), so hidden while ARGUS is not switched on; the tour and "I'm
 * stuck" are answered here for free and always stay.
 */
export const QUICK_STARTS: ReadonlyArray<{ label: string; text: string; data?: true }> = Object.freeze([
  { label: "How did last month go?", text: "How did my business do last month compared with the month before?", data: true },
  { label: "Write a social post", text: "Write a social post about our most popular service for this week.", data: true },
  { label: "Plan a blog post", text: "Suggest three blog posts our customers would search for this season.", data: true },
  { label: "Take a tour", text: "Take a tour of the platform" },
  { label: "I'm stuck", text: "I'm stuck" },
]);

/**
 * Is ARGUS switched off for this business? Only a plan answer that says its
 * switch-on is not bought (or its trial ended) counts: nothing read, or not
 * decided, is never "off" (lib/team.ts agentStanding).
 */
export function argusIsOff(answer: AgentAnswerLike | null | undefined, now: number = Date.now()): boolean {
  return !!answer && agentStanding("argus", null, [], answer, now) === "not_bought";
}

/** The quick starts to show: the data suggestions only while ARGUS may answer them. */
export function quickStartsFor(argusOff: boolean): ReadonlyArray<{ label: string; text: string }> {
  return argusOff ? QUICK_STARTS.filter((q) => !q.data) : QUICK_STARTS;
}

// -- routing, steps 2-4: Research ------------------------------------------------------------------

/** The last messages a question carries (D-CHAT-NO-CONTEXT), so a follow-up ("Irrigation tune-ups. Write the post.") has its place. */
export const TURNS_SENT = 8;
/** The longest text one turn carries. */
export const TURN_TEXT_MAX = 2000;

/** A turn's words: an answer's draft travels with it, so "make it shorter" knows what "it" is. */
function turnText(m: ChatMessage): string {
  const draft = m.draft?.text && m.draft.text !== m.text ? m.draft.text : "";
  return [m.text, draft].filter(Boolean).join("\n\n");
}

/**
 * The body of POST /api/v1/argus/research. The question; the project (its id,
 * and the instructions and pinned things it holds, sent along so LUMEN never
 * reads the chat store); the thing the chat is about; and `turns`: the last
 * TURNS_SENT messages of the open chat before this question, as
 * { from: "you" | "argus", text } with each text cut to TURN_TEXT_MAX
 * characters (a held or failed line is not part of the conversation); and
 * `draft`: the chat's waiting draft (waitingDraft), so the engine revises it.
 */
export function researchBody(question: string, chat: Chat | null, project: Project | null): Record<string, unknown> {
  const body: Record<string, unknown> = { question: question.trim() };
  if (project) {
    body.project_id = project.id;
    body.project = {
      name: project.name,
      instructions: project.instructions || null,
      pinned: project.pinned.map((p) => ({ kind: p.kind, id: p.id, title: p.title })),
    };
  }
  if (chat?.context) body.context = { kind: chat.context.kind, id: chat.context.id, title: chat.context.title, text: chat.context.text || null };
  const turns = (chat?.messages || []).filter((m) => !m.tone && turnText(m)).slice(-TURNS_SENT);
  if (turns.length) body.turns = turns.map((m) => ({ from: m.from, text: turnText(m).slice(0, TURN_TEXT_MAX) }));
  const waiting = waitingDraft(chat);
  if (waiting) body.draft = waiting;
  return body;
}

/**
 * The draft the chat is working on (27 Oct 2026: the owner gets a draft, says
 * "change xyz", and the same draft is revised): the newest ARGUS answer whose
 * draft carries the product's ids, while its action has not been said yes to
 * (asking, Not now, or a yes that did not go through). A newer draft that was
 * saved ends it: an older one is never picked up again. null when there is none.
 *
 * A chat BOUND to a draft it did not write (D-CHAT-CANT-SEE-DRAFTS: a draft
 * from Needs you or the month plan, opened into a chat with no offer yet)
 * carries the draft's ids and role with no action: it is sent with action_id
 * null, so the owner's answers change THAT draft and LUMEN offers its yes.
 */
export function waitingDraft(chat: Chat | null): { role_key: string; output_id: string; action_id: string | null } | null {
  const m = [...(chat?.messages || [])].reverse().find((x) => x.from === "argus" && x.draft?.refs?.length && (x.action || x.draft?.role_key));
  if (!m) return null;
  const a = m.action;
  if (!a) return m.draft!.role_key ? { role_key: m.draft!.role_key, output_id: m.draft!.refs![0], action_id: null } : null;
  if (a.done || a.state === "done" || a.state === "sending") return null;
  const roleKey = m.draft!.role_key || a.role;
  return roleKey ? { role_key: roleKey, output_id: m.draft!.refs![0], action_id: a.id } : null;
}

export interface ResearchAnswer {
  text: string;
  sources: Source[];
  links: WorkLink[];
  action: ProposedAction | null;
  by: string | null;
  credits: number | null;
  /** Held: out of credits, or the plan could not be confirmed (nothing was spent). The sentence. */
  held: string | null;
  /** The server's note beside the answer (web search off, a source it could not read). */
  note: string | null;
  /** A work answer: the role's draft and where the product keeps it (null for a plain answer). */
  draft: Draft | null;
  /** The answer's logged AI call, for the thumbs (null when no model answered). */
  callId: string | null;
  /** Buttons that send their words as the next message ("Open \"<title>\"", "Ask me your questions..."). */
  suggestions: string[];
  /** The month plan the yes started, drawn in the chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026). */
  contentPlan: ContentPlanRef | null;
  /** The strategy interview the answer opens in the chat (A-SBP-CONSULTANT-FLOW, 20 Nov 2026). */
  strategyFlow: StrategyFlowRef | null;
}

/** A month plan in the chat: ContentPlanChatCard draws it from ARION's own plan API. */
export interface ContentPlanRef { month: string; roles: string[] }
/** The answer's content_plan, checked (a month and ARION's plans only). PURE. */
export function contentPlanOf(v: unknown): ContentPlanRef | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const month = typeof o.month === "string" ? o.month.trim() : "";
  const roles = [...new Set((Array.isArray(o.roles) ? o.roles : []).filter((r): r is string => r === "arion.blog" || r === "arion.social"))].sort();
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && roles.length ? { month, roles } : null;
}

/** The most suggestion buttons an answer shows, and the longest one's words. */
export const ANSWER_SUGGESTIONS_MAX = 6;
const SUGGESTION_MAX = 200;

const CALL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/**
 * Where the person's thumbs on an answer go (LUMEN POST /api/v1/argus/calls/:callId/rating,
 * the model-refinement loop of 21 Oct 2026). null for anything that is not a call id. Pure.
 */
export function ratingPath(callId: string | null | undefined): string | null {
  return callId && CALL_ID.test(callId) ? `/api/v1/argus/calls/${callId}/rating` : null;
}

function toSource(raw: unknown): Source | null {
  if (typeof raw === "string") return /^https:\/\//.test(raw) ? { title: raw, url: raw, route: null, kind: "web" } : null;
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const url = str(o.url) || str(o.href) || str(o.link);
  const route = str(o.route) || str(o.to);
  const safeUrl = url && /^https?:\/\//.test(url) ? url : null;
  const safeRoute = route && route.startsWith("/") ? route : null;
  // LUMEN names a source by its label (services/argus/research.js: "Your posts (ARION)").
  const named = str(o.title) || str(o.label) || str(o.name);
  if (!safeUrl && !safeRoute) return named ? { title: named, url: null, route: null, kind: "yours" } : null;
  const kindRaw = String(o.kind || o.type || "").toLowerCase();
  const ours = ["data", "yours", "business", "platform"].includes(kindRaw);
  return {
    title: named || safeUrl || safeRoute || "Source",
    url: safeUrl, route: safeRoute,
    kind: kindRaw === "web" || (!!safeUrl && !ours) ? "web" : "yours",
  };
}

function toLink(raw: unknown): WorkLink | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const to = str(o.to) || str(o.route) || str(o.href) || str(o.url);
  const label = str(o.label) || str(o.title) || str(o.name);
  if (!to || !label || !(to.startsWith("/") || /^https:\/\//.test(to))) return null;
  return { label, to };
}

function toAction(raw: unknown): ProposedAction | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = str(o.id) || str(o.action_id) || str(o.key);
  const words = str(o.words) || str(o.summary) || str(o.description) || str(o.label);
  if (!id || !words) return null;
  const path = str(o.path) || str(o.confirm_path);
  const label = str(o.label) || str(o.button) || "Post it";
  return {
    id, label, words,
    ask: str(o.ask) || str(o.confirm_words) || `${label.replace(/[.?!]+$/, "")}?`,
    agent: str(o.agent) || str(o.agent_key),
    role: str(o.role) || str(o.role_key),
    path: path && path.startsWith("/api/v1/") ? path : null,
    body: o.body ?? null,
    done: o.done === true || o.status === "done" || o.status === "published" || o.status === "sent",
    kind: str(o.kind),
    documentId: str(o.document_id) || str(o.documentId),
  };
}

// -- a role's Playbook, changed in the chat (27 Oct 2026) -----------------------------------------
// LUMEN answers a change to how one of ARION's roles does its job with what
// changes (Was / Now) and ONE action of kind "playbook" naming the proposed
// version. The yes approves that version on platform-api (POST
// /me/team/:role/knowledge/:document_id/approve); Not now rejects it. Nothing
// changes without the yes.

/** The action is a Playbook change the yes can approve. PURE. */
export function isPlaybookAction(a: Pick<ProposedAction, "kind" | "documentId" | "role"> | null | undefined): boolean {
  return !!a && a.kind === "playbook" && !!a.documentId && !!a.role;
}

/** What the yes did, from platform-api's approve answer. PURE. */
export function playbookUpdatedWords(body: unknown): string {
  const b = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const o = (b.data && typeof b.data === "object" ? b.data : b) as Record<string, unknown>;
  const approved = o.approved && typeof o.approved === "object" ? (o.approved as Record<string, unknown>) : null;
  const active = (o.playbook as { active?: { version?: unknown } } | undefined)?.active;
  const n = Number(approved?.version ?? active?.version);
  return Number.isFinite(n) && n > 0 ? `Updated. Version ${n} is now the Playbook.` : "Updated. The new version is now the Playbook.";
}

export const PLAYBOOK_NOT_NOW_WORDS = "Not now: the Playbook stays as it was.";
export const PLAYBOOK_OPEN_LABEL = "Open the Playbook";

/** A link to where a product keeps a draft: an object { label, to }, or an address with a label beside it. */
function toWhere(raw: unknown, label: string | null): WorkLink | null {
  if (!raw) return null;
  if (typeof raw === "string") return toLink({ label: label || "Open it", to: raw });
  if (typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  return toLink({ label: str(o.label) || str(o.title) || str(o.name) || label || "Open it", to: str(o.to) || str(o.route) || str(o.href) || str(o.url) });
}

/** The line LUMEN puts above a role's draft ("ARION's Social Media wrote this draft:"). */
export const DRAFT_LEAD = /^[^\n]*wrote this draft:[ \t]*(?:\n+|$)/;

/** An answer's words without the lead line, when it starts with one. */
function withoutLead(text: string | null): string | null {
  return text ? str(text.replace(DRAFT_LEAD, "")) : null;
}

/** A work answer: LUMEN's `work: { kind, role_key, agent }`, or the older marks (`work: true`, `kind: "work"`). */
function isWorkAnswer(o: Record<string, unknown>): boolean {
  const w = o.work && typeof o.work === "object" && !Array.isArray(o.work) ? (o.work as Record<string, unknown>) : null;
  return o.work === true || o.kind === "work" || o.type === "work" || !!str(w?.kind);
}

/**
 * The draft in a work answer. LUMEN sends the role's draft as `draft` (its
 * words, a title, and where the product keeps it), or, when it sends only the
 * answer and one action, the answer's words without the lead line are the
 * draft (isWorkAnswer). Where the product keeps it comes from the draft, else
 * the action, else the answer's first link.
 */
function toDraft(o: Record<string, unknown>, text: string | null, action: ProposedAction | null, links: WorkLink[]): (Draft & { raw: string }) | null {
  const raw = o.draft;
  const isWork = isWorkAnswer(o);
  let words: string | null = null;
  let title: string | null = null;
  let where: WorkLink | null = null;
  if (typeof raw === "string") words = str(raw);
  else if (raw && typeof raw === "object") {
    const d = raw as Record<string, unknown>;
    words = str(d.text) || str(d.words) || str(d.body) || str(d.content);
    title = str(d.title) || str(d.subject);
    const whereLabel = str(d.where_label) || str(d.place) || str(d.door_label);
    where = toWhere(d.where, whereLabel) || toWhere(d.link ?? d.route ?? d.to ?? d.url ?? null, whereLabel);
  } else if (isWork && action && action.kind !== "playbook") {
    // A Playbook change is not a draft: its card is the action's own.
    words = withoutLead(text);
  }
  if (!words || !action) return null;
  if (!where) {
    const a = (o.proposed_action ?? o.action ?? (Array.isArray(o.actions) ? o.actions[0] : null)) as Record<string, unknown> | null;
    const aLabel = a && typeof a === "object" ? str(a.where_label) || str(a.place) : null;
    where = (a && typeof a === "object" ? toWhere(a.where, aLabel) || toWhere(a.link ?? a.route ?? a.to ?? null, aLabel) : null) || links[0] || null;
  }
  // The card is plain text: a role's markdown marks never show raw. `raw` is the draft as the answer's words carry it.
  return { text: plainOf(words), title, where, raw: words };
}

/** The Research answer, whatever it calls its fields; null when there is no answer in it. */
export function normalizeAnswer(body: unknown): ResearchAnswer | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const o = (b.data && typeof b.data === "object" && !Array.isArray(b.data) ? b.data : b) as Record<string, unknown>;
  const heldWords = o.held === true || o.status === "held" ? (str(o.message) || str(o.words) || str(o.reason) || HELD_WORDS) : null;
  const text = str(o.answer) || str(o.text) || str(o.words) || str(o.reply) || (heldWords ? null : str(o.message));
  if (!text && !heldWords) return null;
  const actions = Array.isArray(o.actions) ? o.actions : [];
  const action = toAction(o.proposed_action ?? o.action ?? actions[0] ?? null);
  const links = (Array.isArray(o.links) ? o.links : Array.isArray(o.work) ? o.work : []).map(toLink).filter((l): l is WorkLink => !!l);
  const found = heldWords ? null : toDraft(o, text, action, links);
  const draft: Draft | null = found ? { text: found.text, title: found.title, where: found.where } : null;
  // The draft's ids in the product, and the role that wrote it, so a follow-up revises this draft.
  const refs = (Array.isArray(o.draft_refs) ? o.draft_refs : []).map((r) => str(r)).filter((r): r is string => !!r);
  if (draft && refs.length) {
    const w = o.work && typeof o.work === "object" && !Array.isArray(o.work) ? (o.work as Record<string, unknown>) : null;
    draft.refs = refs;
    draft.role_key = str(w?.role_key) || action?.role || null;
  }
  const meter = o.meter && typeof o.meter === "object" ? (o.meter as Record<string, unknown>) : null;
  const credits = Number(o.credits ?? o.credits_used ?? meter?.credits);
  // Research's own answer (it carries its routing tier) is ARGUS's Research role when it names no other.
  const agent = str(o.agent) || str(o.agent_name) || str(o.agent_key) || (o.tier ? "ARGUS" : null);
  const role = str(o.role_name) || str(o.role) || str(o.role_key) || (o.tier && !str(o.agent) ? "Research" : null);
  // The draft is drawn in its card, so the answer keeps only its own line ("ARION's Social Media wrote this draft:").
  const own = found && text && text.includes(found.raw) ? text.replace(found.raw, "").replace(/\n{3,}/g, "\n\n").trim() : text;
  return {
    text: own || "",
    sources: (Array.isArray(o.sources) ? o.sources : []).map(toSource).filter((s): s is Source => !!s),
    // The draft's own link is shown with the draft, not twice.
    links: draft?.where ? links.filter((l) => l.to !== draft.where!.to) : links,
    action,
    by: agent ? (role ? `${agent}, ${role}` : agent) : null,
    credits: Number.isFinite(credits) && credits > 0 ? credits : null,
    held: heldWords,
    note: str(o.note) || str(o.notice) || (o.web && typeof o.web === "object" ? str((o.web as Record<string, unknown>).note) || str((o.web as Record<string, unknown>).message) || str((o.web as Record<string, unknown>).reason) : null),
    draft,
    callId: ratingPath(str(o.call_id)) ? str(o.call_id) : null,
    suggestions: (Array.isArray(o.suggestions) ? o.suggestions : []).map((x) => (typeof x === "string" ? str(x) : null)).filter((x): x is string => !!x && x.length <= SUGGESTION_MAX).slice(0, ANSWER_SUGGESTIONS_MAX),
    contentPlan: contentPlanOf(o.content_plan),
    strategyFlow: strategyFlowOf(o.strategy_flow),
  };
}

export const HELD_WORDS = "IDA couldn't answer just now, and nothing was spent.";
/** At 100% (scope 21 Oct 2026: customers never see credits; work waits; nothing is charged). The server's sentence, word for word. */
export const OUT_OF_CREDITS_WORDS = "This month's AI and agent usage is used up, so this waits until the month starts again. Nothing was charged. Add a boost or a bigger plan under Settings -> AI and agent usage.";
export const NO_ANSWER_WORDS = "IDA didn't send an answer. Nothing was spent. Try asking again.";
/** LUMEN's refusal when ARGUS is not switched on, when it sends no sentence of its own. */
export const ARGUS_OFF_WORDS = "ARGUS isn't switched on for your business.";

/**
 * A refused or failed Research call, in one sentence and its tone. Out of
 * credits (402, or the server's sentence) and a plan that could not be
 * confirmed are held, said in the warn tone: nothing was spent. Anything else
 * did not work, said in rose. Never the raw body.
 */
export function researchFailure(err: unknown): { words: string; tone: "warn" | "bad" } {
  const e = (err && typeof err === "object" ? err : {}) as { status?: unknown; message?: unknown; type?: unknown; needs?: unknown };
  // The SPARK client turns a plan refusal into { type: "tier_gate", needs, message } (lib/planRefusal.ts).
  if (e.type === "tier_gate") {
    const words = str(e.message) || (str(e.needs) ? `Research needs ${str(e.needs)}.` : "Research isn't part of your plan yet.");
    return { words, tone: "warn" };
  }
  const msg = typeof e.message === "string" ? e.message : "";
  const statusMatch = /^(?:SPARK|LUMEN) API (\d{3}):/.exec(msg);
  const status = typeof e.status === "number" ? e.status : statusMatch ? Number(statusMatch[1]) : null;
  const sentence = sentenceIn(msg);
  // The server's own sentence when it has one and it says no credit count; else the used-up sentence.
  if (status === 402 || /out of credits|usage is used up/i.test(msg)) return { words: sentence && !/credit/i.test(sentence) ? sentence : OUT_OF_CREDITS_WORDS, tone: "warn" };
  // ARGUS not switched on: the server's sentence and the contact line the agent cards carry.
  if (codeIn(msg) === "agent_not_switched_on") return { words: `${sentence || ARGUS_OFF_WORDS} ${SWITCH_ON_CONTACT_WORDS}`, tone: "warn" };
  if (status === 503 && sentence) return { words: sentence, tone: "warn" };
  if (status === 403) return { words: sentence || "Research isn't part of your plan yet.", tone: "warn" };
  if (status === 404) return { words: "Research isn't switched on for your business yet.", tone: "warn" };
  if (status && status >= 400 && status < 500 && sentence) return { words: sentence, tone: "bad" };
  return { words: "IDA couldn't answer just now. Nothing was spent. Try again in a minute.", tone: "bad" };
}

/** The server's refusal code inside "SPARK API 4xx: {...}" ({ error: { code } } or { error: "code" }), when it sent one. */
function codeIn(msg: string): string | null {
  const m = /^(?:SPARK|LUMEN) API \d{3}: (.*)$/s.exec(msg);
  if (!m) return null;
  try {
    const b = JSON.parse(m[1]) as Record<string, unknown>;
    const err = b.error && typeof b.error === "object" ? (b.error as Record<string, unknown>) : null;
    return str(err?.code) || str(b.code) || (typeof b.error === "string" && !/\s/.test(b.error) ? b.error : null);
  } catch {
    return null;
  }
}

/** The server's sentence inside "SPARK API 4xx: {...}", when it wrote one. */
function sentenceIn(msg: string): string | null {
  const m = /^(?:SPARK|LUMEN) API \d{3}: (.*)$/s.exec(msg);
  if (!m) return null;
  try {
    const b = JSON.parse(m[1]) as Record<string, unknown>;
    const err = b.error && typeof b.error === "object" ? (b.error as Record<string, unknown>) : null;
    return str(b.words) || str(b.message) || str(err?.message) || (typeof b.error === "string" && /\s/.test(b.error) ? b.error : null);
  } catch {
    return null;
  }
}

// -- Post it? --------------------------------------------------------------------------------------

/**
 * The call a yes makes. THE GUARD (scope 2.6: "acts only after Post it?"):
 * nothing is sent unless the person said yes to this very action. A server
 * address is used only when it is a LUMEN /api/v1 path; otherwise the yes goes
 * back to Research with the action's id.
 */
export function actionCall(
  action: Pick<ProposedAction, "id" | "path" | "body" | "done">,
  confirmed: boolean,
  ctx: { question?: string | null; projectId?: string | null } = {},
): { path: string; body: Record<string, unknown> } | null {
  if (confirmed !== true || action.done) return null;
  if (action.path) {
    const extra = action.body && typeof action.body === "object" && !Array.isArray(action.body) ? (action.body as Record<string, unknown>) : {};
    return { path: action.path, body: { ...extra, confirm: true, action_id: action.id } };
  }
  return {
    path: RESEARCH_PATH,
    body: { confirm_action_id: action.id, ...(ctx.question ? { question: ctx.question } : {}), ...(ctx.projectId ? { project_id: ctx.projectId } : {}) },
  };
}

/** What a yes did, in a sentence (the server's when it sends one). */
export function actionDoneWords(body: unknown, action: Pick<ProposedAction, "words">): { ok: boolean; words: string; links: WorkLink[]; contentPlan: ContentPlanRef | null } {
  const a = normalizeAnswer(body);
  if (a?.held) return { ok: false, words: a.held, links: [], contentPlan: null };
  return { ok: true, words: a?.text || `Done: ${action.words}`, links: a?.links || [], contentPlan: a?.contentPlan || null };
}

// -- a project's documents ------------------------------------------------------------------------
// (27 Oct 2026) A project can hold documents: platform-api keeps their text
// (routes/me/argusProjectDocs.js) and ARGUS AI and its agents read them with
// the project's instructions whenever work is done in it. Storage is capped per
// business; near the cap the server sends its warning sentence, shown as is
// with "Request more storage" (the support ticket, filled in).

export const STORAGE_PATH = "/me/argus/storage";
export const projectDocsPath = (projectId: string) => `/me/argus/projects/${encodeURIComponent(projectId)}/documents`;
export const projectDocPath = (projectId: string, documentId: string) => `${projectDocsPath(projectId)}/${encodeURIComponent(documentId)}`;

/** The largest file the server reads (platform-api lib/argus/projectDocs.js LIMITS.fileBytes). */
export const DOC_MAX_BYTES = 10 * 1024 * 1024;
/** The file picker's kinds. */
export const DOC_ACCEPT = ".pdf,.docx,.txt,.md,.csv";
/** The server's own sentences (its DOC_WORDS), said in the browser before anything is sent. */
export const DOC_TOO_BIG_WORDS = "That file is over 10 MB. Add a smaller file, or split it into parts.";
export const DOC_BAD_TYPE_WORDS = "That kind of file can't be read. Add a PDF, a Word document (.docx), or a text, Markdown or CSV file.";
/**
 * What IDA actually reads of a project (D-ASKIDA-PROJECT-DOC-CUT-SILENT, 17 Nov 2026): the answer model gets the
 * first 20,000 characters of each document and 60,000 across them, newest first (LUMEN research.js
 * PROJECT_DOC_MAX / PROJECT_TEXT_MAX); a project keeps 2,000 characters of instructions (saved here).
 * Storage takes far more, so the owner is told what is read instead of finding out from an answer.
 */
export const IDA_READS_DOC_CHARS = 20000;
export const IDA_READS_ALL_CHARS = 60000;
export const INSTRUCTIONS_MAX = 2000;
export const DOC_HELP_WORDS = "Documents you add here are read by IDA and its agents whenever you work in this project. Keep them current; remove old ones you no longer need.";
export const DOC_READS_WORDS = "IDA reads the first 20,000 characters of each document and 60,000 across them, newest first. Split a long document into parts.";
/** "N of 2,000 characters" under the Instructions box. */
export function instructionsCount(text: string): string {
  return `${(text || "").length.toLocaleString("en-US")} of ${INSTRUCTIONS_MAX.toLocaleString("en-US")} characters`;
}
/** The line under the list when the documents together pass what IDA reads, else null. */
export function docsTooLongLine(docs: ReadonlyArray<{ text_chars: number }>): string | null {
  const total = docs.reduce((n, d) => n + Math.min(Number(d.text_chars) || 0, IDA_READS_DOC_CHARS), 0);
  return total > IDA_READS_ALL_CHARS
    ? `Together these are ${total.toLocaleString("en-US")} characters. IDA stops at 60,000, so the oldest are left out. Remove or shorten some.`
    : null;
}
export const DOC_SAVE_FIRST_WORDS = "Save the project first, then add documents.";
export const DOC_FAILED_WORDS = "That didn't go through. Nothing was changed. Try again in a minute.";
/** "Request more storage": the support ticket, filled in. */
export const MORE_STORAGE_TICKET = Object.freeze({ subject: "More document storage", description: "Please add more document storage for our Ask IDA projects." });

const DOC_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
};

/** The type sent with a file, from its name (a browser often names none for .md); null for a kind the server can't read. */
export function docContentType(filename: string): string | null {
  const ext = /\.([a-z0-9]+)$/i.exec(filename || "")?.[1]?.toLowerCase() || "";
  return DOC_TYPES[ext] || null;
}

/** What is wrong with a file before it is sent, in the server's sentence; null when it can go. */
export function docFileProblem(file: { name: string; size: number }): string | null {
  if (!docContentType(file.name)) return DOC_BAD_TYPE_WORDS;
  if (file.size > DOC_MAX_BYTES) return DOC_TOO_BIG_WORDS;
  return null;
}

export interface StorageUsage {
  used_chars: number;
  limit_chars: number;
  percent: number;
  /** The server's own size words ("340 KB", "5 MB"): kept text counted as storage. */
  used_words: string;
  limit_words: string;
  state: "ok" | "near" | "full";
  warning: string | null;
}

export interface ProjectDocument {
  document_id: string;
  filename: string;
  content_type: string | null;
  file_bytes: number;
  text_chars: number;
  /** The server's own size words ("12 KB"). */
  size_words: string;
  uploaded_by: string | null;
  created_at: string;
}

const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** The storage meter's numbers, as sent; null when there are none. */
export function normalizeUsage(raw: unknown): StorageUsage | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (o.limit_words === undefined && o.limit_chars === undefined) return null;
  return {
    used_chars: num(o.used_chars), limit_chars: num(o.limit_chars), percent: num(o.percent),
    used_words: str(o.used_words) || "", limit_words: str(o.limit_words) || "",
    state: o.state === "near" || o.state === "full" ? o.state : "ok", warning: str(o.warning),
  };
}

function toDocument(raw: unknown): ProjectDocument | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = str(o.document_id);
  if (!id) return null;
  return {
    document_id: id, filename: str(o.filename) || "Document", content_type: str(o.content_type),
    file_bytes: num(o.file_bytes), text_chars: num(o.text_chars), size_words: str(o.size_words) || "",
    uploaded_by: str(o.uploaded_by), created_at: str(o.created_at) || "",
  };
}

/** GET .../documents: the project's documents and the storage meter. */
export function normalizeDocuments(body: unknown): { documents: ProjectDocument[]; usage: StorageUsage | null } {
  const d = dataOf(body);
  return {
    documents: (Array.isArray(d.documents) ? d.documents : []).map(toDocument).filter((x): x is ProjectDocument => !!x),
    usage: normalizeUsage(d.usage),
  };
}

/** POST .../documents: the document added and the storage meter. */
export function normalizeAdded(body: unknown): { document: ProjectDocument | null; usage: StorageUsage | null } {
  const d = dataOf(body);
  return { document: toDocument(d.document), usage: normalizeUsage(d.usage) };
}

/** GET /me/argus/storage ({ data: usage }), or the usage in a DELETE answer ({ data: { removed, usage } }). */
export function usageOf(body: unknown): StorageUsage | null {
  const d = dataOf(body);
  return normalizeUsage(d.usage ?? d);
}

/** The storage meter's line: "Documents: 340 KB of 5 MB used". */
export function storageLine(u: StorageUsage): string {
  return `Documents: ${u.used_words || "0 KB"} of ${u.limit_words || "your allowance"} used`;
}

/** A document's line under its name: "12 KB · Oct 27, 2026". */
export function documentLine(d: ProjectDocument): string {
  const when = d.created_at ? new Date(d.created_at) : null;
  const date = when && !Number.isNaN(when.getTime()) ? when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;
  const long = (Number(d.text_chars) || 0) > IDA_READS_DOC_CHARS ? "IDA reads only its first 20,000 characters" : null;
  return [d.size_words || null, date, long].filter(Boolean).join(" · ");
}

/** A refusal's sentence (the server's { error, message }, shown as is), else the plain failed line. */
export function docRefusal(err: unknown): string {
  const e = (err && typeof err === "object" ? err : {}) as { status?: unknown; body?: unknown };
  const b = (e.body && typeof e.body === "object" ? e.body : {}) as Record<string, unknown>;
  return (typeof e.status === "number" && e.status > 0 ? str(b.message) || str(b.words) : null) || DOC_FAILED_WORDS;
}

// -- the meter on the page ---------------------------------------------------------------------------
// (creditsWords, "This answer used 3 credits.", is gone: customers never see
// credits, the usage model of 21 Oct 2026.)

/**
 * The chats the list shows before "Show N older chats" (Ask IDA pass 5, Codex 8 Dec 2026: "the chat sidebar was a very
 * long list" on several goals): the newest CHATS_SHOWN, plus the open one wherever it is. A search shows every match.
 * PURE.
 */
export const CHATS_SHOWN = 15;
export function chatsShown<T extends { id: string }>(list: ReadonlyArray<T>, opts: { all: boolean; searching: boolean; activeId: string | null }): T[] {
  if (opts.all || opts.searching || list.length <= CHATS_SHOWN + 1) return [...list];
  const top = list.slice(0, CHATS_SHOWN);
  const open = opts.activeId ? list.slice(CHATS_SHOWN).find((c) => c.id === opts.activeId) : undefined;
  return open ? [...top, open] : top;
}
