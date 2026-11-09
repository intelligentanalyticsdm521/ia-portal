// argusDoStore.ts - the ONE conversation the Ask ARGUS bubble and the ARGUS AI
// page share when ARGUS can do work (scope SCOPE_ARGUS_DOES_IT_2026-11-06,
// Portal: "One shared conversation (conversationId kept in the business's
// session store + server)").
//
// One store per business, in memory for this page load: the bubble and the
// page draw the same entries, so a permission answered on one is answered on
// the other. The conversation's id is kept in this browser (lib/argusDo.ts
// conversationKey) and its turns on the server, read back on the first open.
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
  doFailure, readConversationId, writeConversationId,
  type ArgusDoApi, type CardAnswer, type DoFailure, type DoStorage, type Part, type PermissionChoice,
} from "./argusDo";

export type DoEntry =
  | { id: string; from: "you"; text: string }
  | { id: string; from: "argus"; parts: Part[] }
  | { id: string; from: "help"; message: Omit<ChatMessage, "id" | "at" | "from"> }
  | { id: string; from: "note"; words: string; tone: DoFailure["tone"] };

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
}

export const EMPTY_DO_STATE: DoState = Object.freeze({
  conversationId: null, entries: [], busy: false, loading: false, loaded: false, answered: {}, undone: {}, cards: {},
}) as DoState;

let seq = 0;
const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq += 1)}`;

export interface DoStore {
  get: () => DoState;
  subscribe: (fn: () => void) => () => void;
  /** Reads the conversation back from the server once (the bubble or the page opening first). */
  load: (api: ArgusDoApi) => Promise<void>;
  /** Sends a message to /argus/do (a typed question, or a suggestion's ask). */
  ask: (api: ArgusDoApi, text: string, page?: { path: string; title?: string } | null) => Promise<void>;
  /** The owner's answer on a permission card: Allow once, Always, No, or a change (sent as No with the change). */
  answer: (api: ArgusDoApi, requestId: string, choice: PermissionChoice, change?: string | null) => Promise<void>;
  undo: (api: ArgusDoApi, actionId: string) => Promise<void>;
  /** A playbook card's answer (a pick, a form, Use these words, Review and send): its words show as the owner's. */
  answerCard: (api: ArgusDoApi, cardId: string, answer: CardAnswer, words: string) => Promise<void>;
  /** A free answer and the words that asked it (no server call). */
  addLocal: (entries: NewDoEntry[]) => void;
  /** New conversation: the next message starts one on the server. */
  reset: () => void;
  /** The permission card still waiting for the owner, newest first, if any. */
  pendingRequestId: () => string | null;
}

export function createDoStore(businessId: string | null, storage: DoStorage | null): DoStore {
  let state: DoState = { ...EMPTY_DO_STATE, conversationId: readConversationId(storage, businessId) };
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
    writeConversationId(storage, businessId, id);
  };
  let loading: Promise<void> | null = null;

  const store: DoStore = {
    get: () => state,
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
    load: (api) => {
      if (state.loaded || loading) return loading || Promise.resolve();
      // No id kept in this browser (a new device, a cleared browser): the person's latest
      // conversation (GET /argus/do/conversations/latest); New chat starts another.
      const id = state.conversationId;
      set({ loading: true });
      loading = api.conversation(id || "latest").then(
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
          set((s) => ({ entries: [...earlier, ...s.entries], loading: false, loaded: true, answered: { ...answered, ...s.answered }, undone: { ...undone, ...s.undone }, cards: { ...cards, ...s.cards } }));
          if (!state.conversationId && c.conversationId) keepId(c.conversationId);
        },
        () => {
          // A conversation the server no longer has (or can't read now): start a fresh one.
          if (id) writeConversationId(storage, businessId, null);
          set({ conversationId: null, loading: false, loaded: true });
        },
      ).finally(() => { loading = null; });
      return loading;
    },
    ask: async (api, text, page) => {
      const words = text.trim();
      if (!words || state.busy) return;
      push({ from: "you", text: words });
      set({ busy: true });
      try {
        const a = await api.ask(words, { conversationId: state.conversationId, page: page || null });
        keepId(a.conversationId);
        if (a.turn.parts.length) push({ from: "argus", parts: a.turn.parts });
        else push({ from: "note", words: "ARGUS didn't send an answer. Try asking again.", tone: "bad" });
      } catch (err) {
        const f = doFailure(err);
        push({ from: "note", words: f.words, tone: f.tone });
      } finally {
        set({ busy: false });
      }
    },
    answer: async (api, requestId, choice, change) => {
      const words = (change || "").trim() || null;
      const was = state.answered[requestId];
      if (state.busy || (was && !was.sending && !words)) return;
      if (words) push({ from: "you", text: words });
      set((s) => ({ busy: true, answered: { ...s.answered, [requestId]: { choice, change: words, sending: true } } }));
      try {
        const a = await api.answer(requestId, choice, words || undefined);
        keepId(a.conversationId);
        set((s) => ({ answered: { ...s.answered, [requestId]: { choice, change: words, sending: false } } }));
        if (a.turn.parts.length) push({ from: "argus", parts: a.turn.parts });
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
        } else {
          set((s) => { const undone = { ...s.undone }; delete undone[actionId]; return { undone }; });
          push({ from: "note", words: r.summary || "ARGUS couldn't undo that.", tone: "warn" });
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
        set((s) => ({ cards: { ...s.cards, [id]: { words, sending: false } } }));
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
    addLocal: (entries) => push(...entries),
    reset: () => {
      writeConversationId(storage, businessId, null);
      state = { ...EMPTY_DO_STATE, loaded: true };
      subs.forEach((f) => f());
    },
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

/** The business's store, made on first use and shared by everything on the page. */
export function doStoreFor(businessId: string | null, storage: DoStorage | null): DoStore {
  const key = businessId || "";
  let s = STORES.get(key);
  if (!s) {
    s = createDoStore(businessId, storage);
    STORES.set(key, s);
  }
  return s;
}

/** Tests only: forget every business's store. */
export function forgetDoStores(): void {
  STORES.clear();
}
