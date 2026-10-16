// askArgus.ts - ARGUS -> Ask ARGUS, the one chat for the whole business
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
// Where chats and projects live: this browser, per business (loadState /
// saveState). platform-api and LUMEN have no chat store yet; when one exists
// it replaces these two functions and nothing else.

// -- where things are ---------------------------------------------------------------

/** The catalog key and the page's address (ARGUS -> Ask ARGUS). */
import { SWITCH_ON_CONTACT_WORDS, agentStanding, type AgentAnswerLike } from "./team";

export const ASK_ARGUS_KEY = "argus_chat";
export const ASK_ARGUS_ROUTE = "/app/services/argus_chat";
/** LUMEN: the Research answer (agents phase B). */
export const RESEARCH_PATH = "/api/v1/argus/research";
/** LUMEN: a support ticket to the platform's team (the old floating chat's form). */
export const TICKETS_PATH = "/api/v1/argus/tickets";

/** ARGUS's Research role (scope 2.1): it is this chat, never a card with a switch. */
export const CHAT_ROLE_KEY = "argus.research";

export const ASK_ARGUS_TITLE = "Ask ARGUS";
export const ASK_ARGUS_INTRO =
  "One chat for your whole business. Ask about your own numbers, posts, customers and reports, or the web. ARGUS picks the agent that does the work, and nothing is posted or sent until you say yes.";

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
}

export type ActionState = "asking" | "sending" | "done" | "declined" | "failed";

export interface HelpOffer { stepId: string; label: string; productLabel: string; hasDoIt: boolean }

export interface ChatMessage {
  id: string;
  from: "you" | "argus";
  text: string;
  at: string;
  sources?: Source[];
  links?: WorkLink[];
  action?: ProposedAction & { state: ActionState; result?: string | null };
  /** warn: held (out of credits, the plan could not be confirmed); bad: it did not work. */
  tone?: "warn" | "bad";
  /** The agent and role that answered, in words ("ARION, Social Media"). */
  by?: string | null;
  /** A plain note beside the answer ("Web search is not switched on yet, so this answer uses your business's own data only."). */
  note?: string | null;
  credits?: number | null;
  help?: HelpOffer;
  alsoTry?: HelpOffer[];
  cta?: WorkLink;
  tourId?: string;
  ticket?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  context: ChatContext | null;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface PinnedThing { kind: ContextKind | "link"; id: string; title: string; route: string | null }

export interface Project {
  id: string;
  name: string;
  instructions: string;
  pinned: PinnedThing[];
  created_at: string;
}

export interface AskArgusState { chats: Chat[]; projects: Project[] }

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
  return q.length > 48 ? `${q.slice(0, 47)}…` : q;
}

// -- the store (pure reducers) -------------------------------------------------------------

export function newChat(state: AskArgusState, opts: { id: string; now: string; context?: ChatContext | null; projectId?: string | null }): AskArgusState {
  const chat: Chat = {
    id: opts.id, title: chatTitleFrom(opts.context || null), project_id: opts.projectId ?? null,
    context: opts.context || null, messages: [], created_at: opts.now, updated_at: opts.now,
  };
  return { ...state, chats: [chat, ...state.chats] };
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

export function updateMessage(state: AskArgusState, chatId: string, msgId: string, patch: Partial<ChatMessage>): AskArgusState {
  return {
    ...state,
    chats: state.chats.map((c) => (c.id !== chatId ? c : { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) })),
  };
}

export function renameChat(state: AskArgusState, chatId: string, title: string): AskArgusState {
  const t = title.trim();
  if (!t) return state;
  return { ...state, chats: state.chats.map((c) => (c.id === chatId ? { ...c, title: t.slice(0, 80) } : c)) };
}

export function deleteChat(state: AskArgusState, chatId: string): AskArgusState {
  return { ...state, chats: state.chats.filter((c) => c.id !== chatId) };
}

/** Moves a chat into a project, or out of one (null). */
export function moveChat(state: AskArgusState, chatId: string, projectId: string | null): AskArgusState {
  const ok = projectId === null || state.projects.some((p) => p.id === projectId);
  if (!ok) return state;
  return { ...state, chats: state.chats.map((c) => (c.id === chatId ? { ...c, project_id: projectId } : c)) };
}

/** A project the person made. A blank name makes nothing. */
export function createProject(state: AskArgusState, opts: { id: string; now: string; name: string; instructions?: string }): AskArgusState {
  const name = opts.name.trim();
  if (!name) return state;
  const p: Project = { id: opts.id, name: name.slice(0, 60), instructions: (opts.instructions || "").trim().slice(0, 2000), pinned: [], created_at: opts.now };
  return { ...state, projects: [...state.projects, p] };
}

export function updateProject(state: AskArgusState, projectId: string, patch: { name?: string; instructions?: string }): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      const name = patch.name !== undefined ? patch.name.trim().slice(0, 60) || p.name : p.name;
      const instructions = patch.instructions !== undefined ? patch.instructions.trim().slice(0, 2000) : p.instructions;
      return { ...p, name, instructions };
    }),
  };
}

/** Deletes a project; its chats stay, out of any project. */
export function deleteProject(state: AskArgusState, projectId: string): AskArgusState {
  return {
    projects: state.projects.filter((p) => p.id !== projectId),
    chats: state.chats.map((c) => (c.project_id === projectId ? { ...c, project_id: null } : c)),
  };
}

/** Pins a thing to a project once (the same thing twice is one pin). */
export function pinThing(state: AskArgusState, projectId: string, thing: PinnedThing): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => {
      if (p.id !== projectId) return p;
      if (p.pinned.some((x) => x.kind === thing.kind && x.id === thing.id)) return p;
      return { ...p, pinned: [...p.pinned, thing].slice(-25) };
    }),
  };
}

export function unpinThing(state: AskArgusState, projectId: string, kind: PinnedThing["kind"], id: string): AskArgusState {
  return {
    ...state,
    projects: state.projects.map((p) => (p.id !== projectId ? p : { ...p, pinned: p.pinned.filter((x) => !(x.kind === kind && x.id === id)) })),
  };
}

/** The chats on the left: in a project, or loose (projectId null); newest first. */
export function chatsIn(state: AskArgusState, projectId: string | null): Chat[] {
  return state.chats.filter((c) => (c.project_id ?? null) === projectId).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
}

// -- this browser's copy, per business --------------------------------------------------------

export interface StorageLike { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function storageKey(businessId: string): string {
  return `ask-argus:v1:${businessId}`;
}

/** The most chats kept in this browser (the oldest go first). */
export const MAX_CHATS = 100;

/**
 * This business's chats and projects, from this browser. Anything unreadable
 * (no storage, a private window, a damaged value) is an empty start, never a
 * broken page.
 */
export function loadState(storage: StorageLike | null | undefined, businessId: string | null | undefined): AskArgusState {
  if (!storage || !businessId) return { chats: [], projects: [] };
  try {
    const raw = storage.getItem(storageKey(businessId));
    if (!raw) return { chats: [], projects: [] };
    const o = JSON.parse(raw) as Partial<AskArgusState>;
    const chats = Array.isArray(o.chats) ? o.chats.filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages)) : [];
    const projects = Array.isArray(o.projects) ? o.projects.filter((p) => p && typeof p.id === "string" && typeof p.name === "string").map((p) => ({ ...p, pinned: Array.isArray(p.pinned) ? p.pinned : [] })) : [];
    return { chats, projects };
  } catch {
    return { chats: [], projects: [] };
  }
}

/** Saves; false when this browser would not keep it (the page says so once). */
export function saveState(storage: StorageLike | null | undefined, businessId: string | null | undefined, state: AskArgusState): boolean {
  if (!storage || !businessId) return false;
  try {
    const chats = [...state.chats].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)).slice(0, MAX_CHATS);
    storage.setItem(storageKey(businessId), JSON.stringify({ chats, projects: state.projects }));
    return true;
  } catch {
    return false;
  }
}

export const NOT_SAVED_WORDS = "This browser isn't keeping your chats, so they will be gone when you leave the page.";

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
}

export type LocalRoute =
  | { kind: "confirm" }
  | { kind: "decline" }
  | { kind: "ticket" }
  | { kind: "answer"; message: Omit<ChatMessage, "id" | "at" | "from"> }
  | { kind: "research" };

/** The exact words that say yes to a pending "Post it?" (and no). */
const YES = /^(yes|yep|yeah|ok|okay|sure|do it|go ahead|post it|send it|publish it|yes,? (please|post it|send it|do it))[.! ]*$/i;
const NO = /^(no|nope|don'?t|do not|cancel|stop|not now|no thanks)[.! ]*$/i;
/** A how-to question about the platform itself (not a request to do the work). */
const HOW_TO = /^(how (do|can|should) i|how to|where (do|can|is|are)|what (is|are|does)|what's|can i|show me how|teach me|walk me through|take me to|i need help|help with|help me find|take a tour|tour)\b/i;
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
  if (!HOW_TO.test(t)) return { kind: "research" };
  const hits = deps.searchSteps(t, 3);
  if (hits.length && hits[0].score >= 12) {
    const top = hits[0];
    return {
      kind: "answer",
      message: { text: `${top.step.explain.title}\n\n${top.step.explain.body}`, help: offer(top), alsoTry: hits.slice(1).map(offer) },
    };
  }
  if (m.intent && m.score >= 10) {
    if (m.intent.openTicket) return { kind: "ticket" };
    return { kind: "answer", message: { text: m.intent.reply, cta: m.intent.cta, tourId: m.intent.tour } };
  }
  return { kind: "research" };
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

/** The last turns a question carries, so a follow-up ("make it shorter") has its place. */
export const HISTORY_TURNS = 6;

/**
 * The body of POST /api/v1/argus/research. The question; the project (its id,
 * and the instructions and pinned things it holds, since they live in this
 * browser); the thing the chat is about; and the last turns.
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
  const turns = (chat?.messages || []).filter((m) => !m.tone && m.text).slice(-HISTORY_TURNS);
  if (turns.length) body.history = turns.map((m) => ({ role: m.from === "you" ? "user" : "assistant", text: m.text.slice(0, 2000) }));
  return body;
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
  };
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
  const meter = o.meter && typeof o.meter === "object" ? (o.meter as Record<string, unknown>) : null;
  const credits = Number(o.credits ?? o.credits_used ?? meter?.credits);
  // Research's own answer (it carries its routing tier) is ARGUS's Research role when it names no other.
  const agent = str(o.agent) || str(o.agent_name) || str(o.agent_key) || (o.tier ? "ARGUS" : null);
  const role = str(o.role_name) || str(o.role) || str(o.role_key) || (o.tier && !str(o.agent) ? "Research" : null);
  return {
    text: text || "",
    sources: (Array.isArray(o.sources) ? o.sources : []).map(toSource).filter((s): s is Source => !!s),
    links: (Array.isArray(o.links) ? o.links : Array.isArray(o.work) ? o.work : []).map(toLink).filter((l): l is WorkLink => !!l),
    action,
    by: agent ? (role ? `${agent}, ${role}` : agent) : null,
    credits: Number.isFinite(credits) && credits > 0 ? credits : null,
    held: heldWords,
    note: str(o.note) || str(o.notice) || (o.web && typeof o.web === "object" ? str((o.web as Record<string, unknown>).note) || str((o.web as Record<string, unknown>).message) || str((o.web as Record<string, unknown>).reason) : null),
  };
}

export const HELD_WORDS = "ARGUS couldn't answer just now, and nothing was spent.";
export const OUT_OF_CREDITS_WORDS = "Out of credits. Add credits under Settings -> Usage plan.";
export const NO_ANSWER_WORDS = "ARGUS didn't send an answer. Nothing was spent. Try asking again.";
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
  if (status === 402 || /out of credits/i.test(msg)) return { words: OUT_OF_CREDITS_WORDS, tone: "warn" };
  // ARGUS not switched on: the server's sentence and the contact line the agent cards carry.
  if (codeIn(msg) === "agent_not_switched_on") return { words: `${sentence || ARGUS_OFF_WORDS} ${SWITCH_ON_CONTACT_WORDS}`, tone: "warn" };
  if (status === 503 && sentence) return { words: sentence, tone: "warn" };
  if (status === 403) return { words: sentence || "Research isn't part of your plan yet.", tone: "warn" };
  if (status === 404) return { words: "Research isn't switched on for your business yet.", tone: "warn" };
  if (status && status >= 400 && status < 500 && sentence) return { words: sentence, tone: "bad" };
  return { words: "ARGUS couldn't answer just now. Nothing was spent. Try again in a minute.", tone: "bad" };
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
export function actionDoneWords(body: unknown, action: Pick<ProposedAction, "words">): { ok: boolean; words: string; links: WorkLink[] } {
  const a = normalizeAnswer(body);
  if (a?.held) return { ok: false, words: a.held, links: [] };
  return { ok: true, words: a?.text || `Done: ${action.words}`, links: a?.links || [] };
}

// -- the meter on the page ---------------------------------------------------------------------------

/** "This answer used 3 credits." */
export function creditsWords(n: number | null | undefined): string | null {
  if (n === null || n === undefined || !Number.isFinite(n) || n <= 0) return null;
  const v = Math.round(n * 100) / 100;
  return `${v.toLocaleString("en-US")} ${v === 1 ? "credit" : "credits"}`;
}
