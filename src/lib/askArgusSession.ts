// askArgusSession.ts - ONE copy of a business's chats for the whole page load,
// shared by the Ask ARGUS bubble (components/argus/AskArgusPanel.tsx) and
// ARGUS > AI Projects and Chat (pages/argus/AskArgusPage.tsx).
//
// 9 Nov 2026 (SCOPE_ARGUS_RUNS_THE_BUSINESS section 2, approved mockup "Every
// Ask ARGUS is a new chat"): a new question in the bubble starts a new chat,
// listed in AI Projects and Chat with "Started in Ask ARGUS"; the bubble reopens
// the chat you were last in and + New chat starts another; the AI page and the
// bubble show the same chat. So both draw this one session:
//
//   state     the chats document (lib/askArgus.ts AskArgusState), read from the
//             server once (firstLoad) and saved about a second after each change
//             (createChatSaver), the same rules as before, now in one place
//   current   the chat you were last in, open on the page and in the bubble
//             alike; kept in this browser per business, so a reload and the
//             bubble on the next page reopen it
//   draftId   the id the next new chat will take: an empty chat is not made until
//             its first question, and the bubble and the page agree on its id
//             (an ARGUS does it chat's conversation store is keyed by it)
//
// Chats themselves are on the server, so a chat started on a phone is in the
// list on the computer. The doc is the business's (platform-api /me/argus/chats);
// `current` is this browser's.
//
// PURE: no React (hooks/useAskArgusChats.ts subscribes), so tests drive it directly.
import { OPEN_CHAT_PREFIX } from "./askArgusOpenChat";
import {
  EMPTY_STATE, LOAD_FAILED_WORDS, firstLoad, createChatSaver, isEmptyState, mergeStates, newId, notSavedWords, withoutMisfiledHistory,
  type AskArgusState, type ChatCache, type ChatSaver, type ChatStoreApi, type StorageLike, type Timers,
} from "./askArgus";

export interface ChatSessionState {
  state: AskArgusState;
  /** The first read is done (the server's copy, or this browser's when there is no server to ask). */
  loaded: boolean;
  /** The server could not be read: the one-line notice. */
  loadNotice: string | null;
  /** A save has not reached the server: the not-saved line. */
  notSaved: string | null;
  /** Older chats were dropped to make room (the page shows the line once). */
  pruned: boolean;
  /** The chat you were last in (the bubble and the page show it); null: an empty new chat. */
  currentId: string | null;
  /** The id the next new chat takes. */
  draftId: string;
}

export interface ChatSession {
  get(): ChatSessionState;
  subscribe(fn: () => void): () => void;
  /** Reads the server's copy once, when the chat store can be asked; until then (or without one) the chats are kept here only. */
  start(api: ChatStoreApi & { ready?: boolean }): void;
  /** Changes the chats (every change is saved about a second later). */
  update(fn: (s: AskArgusState) => AskArgusState): void;
  /** Opens a chat (on the page and in the bubble), or the empty new chat (null). */
  setCurrent(id: string | null): void;
  /** + New chat: the empty new chat, with a fresh id. */
  newDraft(): void;
  /** Makes the new chat with the draft's id (its first question was asked) and opens it; the next new chat gets a fresh id. */
  claimDraft(make: (s: AskArgusState, id: string) => AskArgusState): string;
  /** Saves now whatever is waiting (the server takes project documents only for a project it has). */
  flushNow(): Promise<void>;
  /** Resolves once the first read is done. */
  whenLoaded(): Promise<void>;
}

/**
 * This visit's note of the chat you were last in, per business. The storage passed in is
 * sessionStorage (hooks/useAskArgusChats.ts): every sign-in opens on a new chat (19 Nov 2026,
 * lib/askArgusOpenChat.ts).
 */
export const currentKey = (businessId: string) => `${OPEN_CHAT_PREFIX}${businessId}`;

function readCurrent(storage: StorageLike | null, businessId: string | null): string | null {
  if (!storage || !businessId) return null;
  try { return storage.getItem(currentKey(businessId)) || null; } catch { return null; }
}

function writeCurrent(storage: StorageLike | null, businessId: string | null, id: string | null): void {
  if (!storage || !businessId) return;
  try { storage.setItem(currentKey(businessId), id || ""); } catch { /* a private window may refuse it */ }
}

export function createChatSession(opts: {
  businessId: string | null;
  cache: ChatCache;
  storage: StorageLike | null;
  timers?: Timers;
  delayMs?: number;
  makeId?: () => string;
}): ChatSession {
  const makeId = opts.makeId || (() => newId("chat"));
  let snap: ChatSessionState = {
    state: EMPTY_STATE, loaded: false, loadNotice: null, notSaved: null, pruned: false,
    currentId: readCurrent(opts.storage, opts.businessId), draftId: makeId(),
  };
  const subs = new Set<() => void>();
  const set = (patch: Partial<ChatSessionState>) => { snap = { ...snap, ...patch }; subs.forEach((f) => f()); };
  let saver: ChatSaver | null = null;
  let started = false;
  let markLoaded: () => void = () => {};
  const loadedOnce = new Promise<void>((r) => { markLoaded = r; });
  const finish = (patch: Partial<ChatSessionState>) => {
    set({ ...patch, loaded: true });
    markLoaded();
  };

  const session: ChatSession = {
    get: () => snap,
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
    start: (api) => {
      if (started) return;
      if (!opts.businessId || api.ready === false) {
        // No business picked, or no store to ask yet: the chats live here until there is one.
        if (!snap.loaded) finish({});
        return;
      }
      started = true;
      void firstLoad(api, opts.cache).then((r) => {
        // Anything said before the server answered stays, merged by id into the server's copy.
        const before = snap.state;
        // A chat wrongly filed as "Ask IDA history" (a conversation newer than 9 Nov 2026) leaves the list (Ask IDA pass 5).
        const state = withoutMisfiledHistory(isEmptyState(before) ? r.state : mergeStates(before, r.state));
        saver = createChatSaver({
          api, cache: opts.cache, version: r.version, initial: r.saveNow || state !== r.state ? null : r.state,
          ...(opts.timers ? { timers: opts.timers } : {}), ...(opts.delayMs !== undefined ? { delayMs: opts.delayMs } : {}),
          onReport: (rep) => {
            set({
              ...(rep.merged ? { state: rep.merged } : {}),
              ...(rep.pruned ? { pruned: true } : {}),
              notSaved: rep.ok ? null : notSavedWords(rep.localKept, rep.sentence),
            });
          },
        });
        const current = snap.currentId && state.chats.some((c) => c.id === snap.currentId) ? snap.currentId : null;
        finish({
          state, currentId: current, loadNotice: r.notice,
          notSaved: r.notSaved ? notSavedWords(true, r.notSaved.sentence) : null,
          pruned: snap.pruned || r.pruned,
        });
        if (r.saveNow || state !== r.state) saver.change(state);
      }, () => finish({ loadNotice: LOAD_FAILED_WORDS }));
    },
    update: (fn) => {
      const next = fn(snap.state);
      if (next === snap.state) return;
      set({ state: next });
      saver?.change(next);
    },
    setCurrent: (id) => {
      if (id === snap.currentId) return;
      writeCurrent(opts.storage, opts.businessId, id);
      set({ currentId: id });
    },
    newDraft: () => {
      writeCurrent(opts.storage, opts.businessId, null);
      set({ currentId: null, draftId: makeId() });
    },
    claimDraft: (make) => {
      const id = snap.draftId;
      session.update((s) => (s.chats.some((c) => c.id === id) ? s : make(s, id)));
      writeCurrent(opts.storage, opts.businessId, id);
      set({ currentId: id, draftId: makeId() });
      return id;
    },
    flushNow: async () => { await saver?.flushNow(); },
    whenLoaded: () => loadedOnce,
  };
  return session;
}

const SESSIONS = new Map<string, ChatSession>();

/** The business's session, made on first use and shared by the bubble and the page. */
export function chatSessionFor(businessId: string | null, make: () => ChatSession): ChatSession {
  const key = businessId || "";
  let s = SESSIONS.get(key);
  if (!s) {
    s = make();
    SESSIONS.set(key, s);
  }
  return s;
}

/** Tests only: forget every business's session. */
export function forgetChatSessions(): void {
  SESSIONS.clear();
}
