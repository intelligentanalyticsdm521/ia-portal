// argusDoStore.ts - one chat's ARGUS does it conversation (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06; per chat since 9 Nov 2026,
// SCOPE_ARGUS_RUNS_THE_BUSINESS section 2: every Ask ARGUS is a new chat).
//
// One store per chat, in memory for this page load: the bubble and AI Projects
// and Chat draw the same chat from the same store, so a permission answered on
// one is answered on the other. The conversation's id is kept on the chat in
// the chats document (lib/askArgus.ts Chat.do_conversation_id): the store
// starts with it, reads its turns back on the first open, and when the server
// starts the conversation (the chat's first question) hands the new id to
// onConversation so the chat keeps it. A new chat is a new store: there is no
// "start over" of a conversation any more.
//
// Entries:
//   you    what the owner typed or pressed (Do it sends its words)
//   argus  one Turn's parts, drawn by components/argus/do/ArgusDoParts.tsx
//   help   a free answer from the help index (never sent to the server)
//   note   a failure in plain words (lib/argusDo.ts doFailure)
//
// PURE: no React (hooks/useArgusDo.ts subscribes to it), so the tests drive it directly.
import type { ChatMessage } from "./askArgus";
import {
  DO_GONE_WORDS, doFailure,
  type ArgusDoApi, type AskOptions, type CardAnswer, type ConversationUsage, type DoFailure, type DoUsage, type Part, type PermissionChoice, type SchedulePicked,
} from "./argusDo";
import { publishWebsite, type WebsitePublish } from "./idaWebsiteChanges";

export type DoEntry = (
  | { id: string; from: "you"; text: string }
  | { id: string; from: "argus"; parts: Part[] }
  | { id: string; from: "help"; message: Omit<ChatMessage, "id" | "at" | "from"> }
  | { id: string; from: "note"; words: string; tone: DoFailure["tone"] }
) & { at?: string };

// -- IDA Basic's free answers, kept with the chat (N-IDA-BASIC-BUBBLE-CHAT-EMPTY-AFTER-RELOAD, 19 Nov 2026) -----------
// A free answer is never sent to the server (no AI), so the server's conversation does not have it. It and the words
// that asked it are kept with the chat in the chats document (Chat.messages, saved like every other chat's messages):
// addLocal hands them to onKept, and a chat read back (load, keep) shows them with the server's turns in time order.
// Without this, a doer chat's free answers lived only in this page load: after a reload the chat was empty.

/** The chat's kept messages as entries (a free answer is a help entry). PURE. */
export function keptEntries(messages: readonly ChatMessage[] | null | undefined): DoEntry[] {
  const out: DoEntry[] = [];
  for (const m of messages || []) {
    if (!m || !m.id) continue;
    if (m.from === "you") out.push({ id: m.id, from: "you", text: m.text, at: m.at });
    else {
      const { id, at, from: _from, ...message } = m;
      out.push({ id, from: "help", message, at });
    }
  }
  return out;
}

/** The entries kept with the chat (what was asked here and IDA Basic's answers; never a failure note). PURE. */
export function keptMessages(entries: readonly DoEntry[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const e of entries) {
    const at = e.at || new Date().toISOString();
    if (e.from === "you") out.push({ id: e.id, from: "you", text: e.text, at });
    else if (e.from === "help") out.push({ ...e.message, id: e.id, from: "argus", at });
  }
  return out;
}

/**
 * The entries shown, in time order: `base` (the server's turns, in their order) with `kept` (the chat's kept
 * messages) placed by their time; an entry without a time stays after the one before it. Anything already shown
 * (by id) is not added again. PURE.
 */
export function withKept(base: readonly DoEntry[], kept: readonly DoEntry[]): DoEntry[] {
  const seen = new Set(base.map((e) => e.id));
  const add = [...kept].filter((e) => !seen.has(e.id)).sort((a, b) => (a.at || "").localeCompare(b.at || ""));
  if (!add.length) return [...base];
  const out: DoEntry[] = [];
  let j = 0;
  for (const e of base) {
    while (j < add.length && e.at && add[j].at && add[j].at! < e.at) out.push(add[j++]);
    out.push(e);
  }
  while (j < add.length) out.push(add[j++]);
  return out;
}

/** An entry before it has its id (Omit kept per kind of entry). */
export type NewDoEntry = DoEntry extends infer E ? (E extends DoEntry ? Omit<E, "id"> : never) : never;

export interface Answered { choice: PermissionChoice; change: string | null; sending: boolean; expired?: boolean }

export interface DoState {
  conversationId: string | null;
  entries: DoEntry[];
  /** A question or an answer is on its way: Send and the card's buttons wait. */
  busy: boolean;
  /** The conversation's turns are being read from the server. */
  loading: boolean;
  loaded: boolean;
  /** Each permission card's answer, by request id. */
  answered: Record<string, Answered>;
  /** Each Undo pressed, by action id: sending, or what the server said it undid. */
  undone: Record<string, { sending: boolean; words: string | null }>;
  /** Each playbook card answered (the proposal job's cards), by card id: the owner's words. */
  cards: Record<string, { words: string; sending: boolean }>;
  /**
   * What this chat's answers from the server used (Ask IDA v2 "What this chat used", 16 Nov 2026): read
   * with the conversation, then each new answer added. null: not known (an older server said nothing).
   * Free help answers given on this device are counted from the entries (lib/idaWork.ts chatUsage).
   */
  usage: ConversationUsage | null;
}

export const EMPTY_DO_STATE: DoState = Object.freeze({
  conversationId: null, entries: [], busy: false, loading: false, loaded: false, answered: {}, undone: {}, cards: {},
  usage: Object.freeze({ freeAnswers: 0, advancedAnswers: 0, ofMonth: 0 }),
}) as DoState;

/**
 * One more answer's use added to the chat's. An answer that used some of the month counts as IDA
 * Advanced; one that used none (or an older server that did not say) as free. PURE.
 */
export function addUsage(prev: ConversationUsage | null, u: DoUsage | null | undefined): ConversationUsage | null {
  if (!prev) return null;
  const share = typeof u?.ofMonth === "number" && Number.isFinite(u.ofMonth) ? u.ofMonth : null;
  if (share !== null && share > 0) {
    return { freeAnswers: prev.freeAnswers, advancedAnswers: prev.advancedAnswers + 1, ofMonth: prev.ofMonth === null ? null : Math.round((prev.ofMonth + share) * 100) / 100 };
  }
  return { freeAnswers: prev.freeAnswers + 1, advancedAnswers: prev.advancedAnswers, ofMonth: prev.ofMonth };
}

let seq = 0;
const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq += 1)}`;

export interface DoStore {
  get: () => DoState;
  subscribe: (fn: () => void) => () => void;
  /**
   * Reads the chat's conversation back from the server once (the bubble or the page opening first); a chat with none
   * yet has nothing to read. `kept`: the chat's kept messages (its free answers), shown with the server's turns.
   */
  load: (api: ArgusDoApi, kept?: readonly ChatMessage[] | null) => Promise<void>;
  /** Sends a message to /argus/do (a typed question, or a suggestion's ask). */
  ask: (api: ArgusDoApi, text: string, page?: { path: string; title?: string } | null, help?: AskOptions["help"], extra?: Pick<AskOptions, "content" | "earlier" | "project">) => Promise<void>;
  /** The owner's answer on a permission card: Allow once, Always, No, or a change (sent as No with the change). */
  answer: (api: ArgusDoApi, requestId: string, choice: PermissionChoice, change?: string | null, pick?: SchedulePicked) => Promise<void>;
  undo: (api: ArgusDoApi, actionId: string) => Promise<void>;
  /** A playbook card's answer (a pick, a form, Use these words, Review and send): its words show as the owner's. */
  answerCard: (api: ArgusDoApi, cardId: string, answer: CardAnswer, words: string) => Promise<void>;
  /** A free answer and the words that asked it (no server call); handed to onKept so the chat keeps them. */
  addLocal: (entries: NewDoEntry[]) => void;
  /** The chat keeps the free answers (called with each one addLocal adds). */
  setOnKept: (fn: ((messages: ChatMessage[]) => void) | null) => void;
  /** The chat's kept messages arrived after the store was read: any not shown yet are added, in time order. */
  keep: (kept: readonly ChatMessage[] | null | undefined) => void;
  /** The chat that holds this conversation keeps its id (called when the server starts it). */
  setOnConversation: (fn: ((id: string) => void) | null) => void;
  /** The permission card still waiting for the owner, newest first, if any. */
  pendingRequestId: () => string | null;
  /**
   * A card answered somewhere else on this page (Ask IDA's Needs you): the chat shows the answer and what IDA
   * did next, as if it were pressed here. Only for a store already read from the server (one not read yet
   * reads the answer back from the server when it opens).
   */
  answeredElsewhere: (requestId: string, choice: PermissionChoice, change: string | null, parts: Part[], usage?: DoUsage | null) => void;
  /**
   * Consultant mode (17 Nov 2026): a card sent to the client's owner is answered in THEIR portal. The chat reads
   * its conversation again and adds the owner's answer ("Nathan approved ...") it does not show yet.
   */
  refreshOwnerAnswers: (api: ArgusDoApi) => Promise<void>;
}

/**
 * Said on the window when an owner's answer reaches a consultant's chat (D-IDA-NEEDS-YOU-STALE-AFTER-OWNER-ANSWER,
 * found clicking feat/ida-in-client-r1 on review/1117, 19 Nov 2026): the chat said "Dana approved" while Needs you
 * above it still said "Waiting on Dana ... Take it back" with its count of 1. Needs you reads its list again on it.
 */
export const OWNER_ANSWER_EVENT = "ida:owner-answer";
/**
 * IDA did something the owner approved in the chat (a Done part came back, or an Undo went through): a screen
 * showing that thing reads it again (N-HANDOFF-DRAFT-STALE-AFTER-REWRITE, found clicking on :5173 19 Nov 2026:
 * after Put it on the draft the open draft kept the old words and score until it was closed).
 */
export const IDA_DID_EVENT = "ida:did";
function saidDone(parts: ReadonlyArray<{ type: string; ok?: boolean }>): void {
  if (typeof window === "undefined" || !parts.some((p) => p.type === "done" && p.ok !== false)) return;
  try { window.dispatchEvent(new CustomEvent(IDA_DID_EVENT)); } catch { /* no window events (a test or the server) */ }
}

export function createDoStore(conversationId: string | null, opts: { onConversation?: (id: string) => void } = {}): DoStore {
  let state: DoState = { ...EMPTY_DO_STATE, conversationId: conversationId || null };
  let onConversation = opts.onConversation || null;
  let onKept: ((messages: ChatMessage[]) => void) | null = null;
  const subs = new Set<() => void>();
  const set = (patch: Partial<DoState> | ((s: DoState) => Partial<DoState>)) => {
    state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
    subs.forEach((f) => f());
  };
  const push = (...entries: NewDoEntry[]) =>
    set((s) => ({ entries: [...s.entries, ...entries.map((e) => ({ ...e, id: nextId(e.from) }) as DoEntry)] }));
  const keepId = (id: string | null) => {
    if (!id || id === state.conversationId) return;
    set({ conversationId: id });
    onConversation?.(id);
  };
  let loading: Promise<void> | null = null;
  // 7.6: publish after an approved (or undone) website change, and say how it went in the chat.
  const publishAndSay = async (p: WebsitePublish) => {
    const r = await publishWebsite(p);
    if (!r) return;
    if (r.ok) push({ from: "help", message: { text: r.words } });
    else push({ from: "note", words: r.words, tone: "warn" });
  };

  const store: DoStore = {
    get: () => state,
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
    load: (api, kept) => {
      if (state.loaded || loading) return loading || Promise.resolve();
      const id = state.conversationId;
      const keptNow = keptEntries(kept);
      // A new chat, or one IDA Basic answered on its own: nothing on the server yet (its first question for IDA's AI
      // starts the conversation); its free answers are the chat's kept messages.
      if (!id) { set((s) => ({ loaded: true, entries: withKept(s.entries, keptNow) })); return Promise.resolve(); }
      set({ loading: true });
      loading = api.conversation(id).then(
        (c) => {
          // Anything said while it loaded stays after what the server had.
          const earlier = c.turns.map((t) => ({ ...t, id: nextId(t.from) }) as DoEntry);
          // Cards answered or undone before (here or on another device) show what they became; anything pressed while loading wins.
          const answered: Record<string, Answered> = {};
          const undone: DoState["undone"] = {};
          for (const [id, d] of Object.entries(c.decisions || {})) {
            answered[id] = d.answer === "expired" ? { choice: "no", change: null, sending: false, expired: true }
              : d.answer === "change" ? { choice: "no", change: d.change, sending: false }
              : { choice: d.answer, change: null, sending: false };
            if (d.undone) undone[id] = { sending: false, words: d.undone };
          }
          const cards: DoState["cards"] = {};
          for (const [id, w] of Object.entries(c.cards || {})) cards[id] = { words: w, sending: false };
          // What the chat used, as the server counts it (null from an older server: not known).
          const usage = c.usage ? { ...c.usage } : null;
          set((s) => ({ entries: [...withKept(earlier, keptNow), ...s.entries.filter((e) => !keptNow.some((k) => k.id === e.id))], loading: false, loaded: true, answered: { ...answered, ...s.answered }, undone: { ...undone, ...s.undone }, cards: { ...cards, ...s.cards }, usage }));
          if (!state.conversationId && c.conversationId) keepId(c.conversationId);
        },
        () => {
          // Not opened here (another person's chat, or gone): said once; the chat is never re-pointed
          // at a new conversation, so + New chat starts another.
          set((s) => ({ loading: false, loaded: true, entries: withKept(s.entries, keptNow) }));
          push({ from: "note", words: DO_GONE_WORDS, tone: "warn" });
        },
      ).finally(() => { loading = null; });
      return loading;
    },
    ask: async (api, text, page, help, extra) => {
      const words = text.trim();
      if (!words || state.busy) return;
      push({ from: "you", text: words });
      set({ busy: true });
      try {
        const a = await api.ask(words, { conversationId: state.conversationId, page: page || null, ...(help?.length ? { help } : {}), ...(extra?.content ? { content: extra.content } : {}), ...(!state.conversationId && extra?.earlier?.length ? { earlier: extra.earlier } : {}), ...(extra?.project ? { project: extra.project } : {}) });
        keepId(a.conversationId);
        set((s) => ({ usage: addUsage(s.usage, a.usage) }));
        if (a.turn.parts.length) push({ from: "argus", parts: a.turn.parts });
        else push({ from: "note", words: "IDA didn't send an answer. Try asking again.", tone: "bad" });
      } catch (err) {
        const f = doFailure(err);
        push({ from: "note", words: f.words, tone: f.tone });
      } finally {
        set({ busy: false });
      }
    },
    answer: async (api, requestId, choice, change, pick) => {
      const words = (change || "").trim() || null;
      const was = state.answered[requestId];
      if (state.busy || (was && !was.sending && !words)) return;
      if (words) push({ from: "you", text: words });
      set((s) => ({ busy: true, answered: { ...s.answered, [requestId]: { choice, change: words, sending: true } } }));
      try {
        const a = await api.answer(requestId, choice, words || undefined, pick);
        keepId(a.conversationId);
        set((s) => ({ answered: { ...s.answered, [requestId]: { choice, change: words, sending: false } }, usage: addUsage(s.usage, a.usage) }));
        if (a.turn.parts.length) push({ from: "argus", parts: a.turn.parts });
        saidDone(a.turn.parts as ReadonlyArray<{ type: string; ok?: boolean }>);
        // 7.6: an approved website change is published now, with the Portal's own compile (only for this answer).
        for (const p of a.turn.parts) if (p.type === "done" && p.publish) void publishAndSay(p.publish);
      } catch (err) {
        // Not answered after all: the card's buttons come back, with what went wrong.
        set((s) => {
          const answered = { ...s.answered };
          delete answered[requestId];
          return { answered };
        });
        const f = doFailure(err);
        push({ from: "note", words: f.words, tone: f.tone });
      } finally {
        set({ busy: false });
      }
    },
    undo: async (api, actionId) => {
      if (state.undone[actionId]) return;
      set((s) => ({ undone: { ...s.undone, [actionId]: { sending: true, words: null } } }));
      try {
        const r = await api.undo(actionId);
        if (r.ok) {
          set((s) => ({ undone: { ...s.undone, [actionId]: { sending: false, words: r.summary || "Undone." } } }));
          saidDone([{ type: "done" }]);
          if (r.publish) void publishAndSay(r.publish);
        } else {
          set((s) => { const undone = { ...s.undone }; delete undone[actionId]; return { undone }; });
          push({ from: "note", words: r.summary || "IDA couldn't undo that.", tone: "warn" });
        }
      } catch (err) {
        set((s) => { const undone = { ...s.undone }; delete undone[actionId]; return { undone }; });
        const f = doFailure(err);
        push({ from: "note", words: f.words, tone: f.tone });
      }
    },
    answerCard: async (api, cardId, answer, words) => {
      const id = cardId.toLowerCase();
      if (state.busy || state.cards[id]) return;
      push({ from: "you", text: words });
      set((s) => ({ busy: true, cards: { ...s.cards, [id]: { words, sending: true } } }));
      try {
        const a = await api.answerCard(cardId, answer);
        keepId(a.conversationId);
        set((s) => ({ cards: { ...s.cards, [id]: { words, sending: false } }, usage: addUsage(s.usage, a.usage) }));
        if (a.turn.parts.length) push({ from: "argus", parts: a.turn.parts });
      } catch (err) {
        // Not answered after all: the card's buttons come back, with what went wrong.
        set((s) => { const cards = { ...s.cards }; delete cards[id]; return { cards }; });
        const f = doFailure(err);
        push({ from: "note", words: f.words, tone: f.tone });
      } finally {
        set({ busy: false });
      }
    },
    answeredElsewhere: (requestId, choice, change, parts, usage = null) => {
      if (!state.loaded || state.answered[requestId]) return;
      if (change) push({ from: "you", text: change });
      set((s) => ({ answered: { ...s.answered, [requestId]: { choice, change: change || null, sending: false } }, usage: usage ? addUsage(s.usage, usage) : s.usage }));
      if (parts.length) push({ from: "argus", parts });
    },
    refreshOwnerAnswers: async (api) => {
      const id = state.conversationId;
      if (!id || !state.loaded || state.busy) return;
      try {
        const c = await api.conversation(id);
        const shown = new Set<string>();
        for (const e of state.entries) if (e.from === "argus") for (const p of e.parts) if (p.type === "owner_answer" && p.actionId) shown.add(p.actionId);
        const fresh = c.turns.filter((t) => t.from === "argus" && t.parts.some((p) => p.type === "owner_answer" && !!p.actionId && !shown.has(p.actionId)));
        if (!fresh.length) return;
        const answered = { ...state.answered };
        for (const t of fresh) {
          if (t.from !== "argus") continue;
          for (const p of t.parts) if (p.type === "owner_answer" && p.actionId) answered[p.actionId] = { choice: p.approved ? "allow_once" : "no", change: null, sending: false };
        }
        set({ answered });
        for (const t of fresh) if (t.from === "argus") push({ from: "argus", parts: t.parts });
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OWNER_ANSWER_EVENT, { detail: { conversationId: id } }));
      } catch { /* the next look tries again; the chat is unchanged */ }
    },
    addLocal: (entries) => {
      const at = new Date().toISOString();
      const made = entries.map((e) => ({ ...e, id: nextId(e.from), at }) as DoEntry);
      set((s) => ({ entries: [...s.entries, ...made] }));
      const msgs = keptMessages(made);
      if (msgs.length) onKept?.(msgs);
    },
    setOnKept: (fn) => { onKept = fn; },
    keep: (kept) => {
      if (!state.loaded) return;
      const add = keptEntries(kept).filter((k) => !state.entries.some((e) => e.id === k.id));
      if (add.length) set((s) => ({ entries: withKept(s.entries, add) }));
    },
    setOnConversation: (fn) => { onConversation = fn; },
    pendingRequestId: () => {
      for (let i = state.entries.length - 1; i >= 0; i -= 1) {
        const e = state.entries[i];
        if (e.from !== "argus") continue;
        const p = [...e.parts].reverse().find((x) => x.type === "permission");
        if (p && p.type === "permission") return state.answered[p.request.id] ? null : p.request.id;
        // Only the newest answer can still be waiting.
        return null;
      }
      return null;
    },
  };
  return store;
}

const STORES = new Map<string, DoStore>();

/**
 * The chat's store, made on first use and shared by everything on the page
 * (keyed by business and chat id; a new chat's id is the session's draft id,
 * so the store is the same before and after the chat is made).
 */
export function doStoreFor(businessId: string | null, chatId: string, conversationId: string | null): DoStore {
  const key = `${businessId || ""}:${chatId}`;
  let s = STORES.get(key);
  if (!s) {
    s = createDoStore(conversationId);
    STORES.set(key, s);
  }
  return s;
}

/**
 * The words this page load already has for a chat (its conversation, once read from the server or said
 * here), for Search chats (Ask IDA v2 question 5): searched on this device, so no AI usage. "" when none.
 */
export function loadedWords(businessId: string | null, chatId: string): string {
  const s = STORES.get(`${businessId || ""}:${chatId}`);
  if (!s) return "";
  return s.get().entries.map((e) => (e.from === "you" ? e.text : e.from === "argus" ? e.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ") : e.from === "help" ? e.message.text : "")).join("\n");
}

/** Every chat's store already made on this page, by conversation id (Needs you answers a card in its chat). */
export function storeForConversation(businessId: string | null, conversationId: string): DoStore | null {
  for (const [key, s] of STORES) {
    if (key.startsWith(`${businessId || ""}:`) && s.get().conversationId === conversationId) return s;
  }
  return null;
}

/** Tests only: forget every chat's store. */
export function forgetDoStores(): void {
  STORES.clear();
}
