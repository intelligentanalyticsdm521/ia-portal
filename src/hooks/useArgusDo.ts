// useArgusDo - the React side of ARGUS does it (lib/argusDo.ts is the contract,
// lib/argusDoStore.ts one chat's conversation).
//
//   useArgusDoApi()            the /argus/do* client on the SPARK/LUMEN transport (hooks/useSparkApi.ts)
//   useArgusDoEnabled(id)      GET /argus/do/enabled once per business per page load; null while it is read,
//                              false when it can't be read (the Portal then stays exactly as today)
//   useArgusDoConversation(id, chat) one chat's own conversation, shared by the bubble and AI Projects and Chat
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSparkApi } from "./useSparkApi";
import { createArgusDoApi, type ArgusDoApi } from "../lib/argusDo";
import { doStoreFor, type DoState, type DoStore } from "../lib/argusDoStore";
import type { ChatMessage } from "../lib/askArgus";

export function useArgusDoApi(): ArgusDoApi & { ready: boolean } {
  const spark = useSparkApi();
  return useMemo(() => ({ ...createArgusDoApi({ get: spark.get, post: spark.post, put: spark.put }), ready: spark.ready }), [spark]);
}

const ENABLED = new Map<string, boolean>();
const ASKING = new Map<string, Promise<boolean>>();

/** Tests only: forget what was read. */
export function forgetArgusDoEnabled(): void {
  ENABLED.clear();
  ASKING.clear();
}

export function useArgusDoEnabled(businessId: string | null): boolean | null {
  const api = useArgusDoApi();
  const key = businessId || "";
  const [enabled, setEnabled] = useState<boolean | null>(() => (businessId && ENABLED.has(key) ? ENABLED.get(key)! : null));
  useEffect(() => {
    if (!businessId) { setEnabled(false); return; }
    if (ENABLED.has(key)) { setEnabled(ENABLED.get(key)!); return; }
    if (!api.ready) return;
    let gone = false;
    let asking = ASKING.get(key);
    if (!asking) {
      asking = api.enabled().catch(() => false).then((on) => { ENABLED.set(key, on); ASKING.delete(key); return on; });
      ASKING.set(key, asking);
    }
    void asking.then((on) => { if (!gone) setEnabled(on); });
    return () => { gone = true; };
  }, [businessId, key, api]);
  return enabled;
}

/**
 * One chat's ARGUS does it conversation (lib/argusDoStore.ts), shared by the
 * bubble and AI Projects and Chat. `chatId` is the chat's id (a new chat's is the
 * session's draft id), `conversationId` the one kept on the chat, and
 * `onConversation` keeps the id the server gives the chat's first question.
 */
/**
 * The chat a doer conversation belongs to: its id, the conversation id kept on it and the callback that keeps a
 * new one, and (19 Nov 2026) its kept messages, IDA Basic's free answers, with the callback that keeps new ones.
 */
export interface DoChatRef {
  id: string;
  conversationId: string | null;
  onConversation?: (id: string) => void;
  kept?: readonly ChatMessage[] | null;
  onKept?: (msgs: ChatMessage[]) => void;
  /**
   * The chat's project, its name and instructions (ask-ida-owner-words-1208, 8 Dec 2026): sent with EVERY message so
   * IDA keeps them in a long chat (the IA Articles chat forgot "draft first, then the questions" past 8 turns).
   */
  project?: { name: string; instructions: string | null } | null;
}

export function useArgusDoConversation(
  businessId: string | null,
  chat: DoChatRef,
  api: ArgusDoApi & { ready?: boolean },
): { store: DoStore; state: DoState } {
  const store = useMemo(() => doStoreFor(businessId, chat.id, chat.conversationId), [businessId, chat.id, chat.conversationId]);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => {
    store.setOnConversation(chat.onConversation || null);
  }, [store, chat.onConversation]);
  // IDA Basic's free answers are kept with the chat (N-IDA-BASIC-BUBBLE-CHAT-EMPTY-AFTER-RELOAD, 19 Nov 2026).
  useEffect(() => {
    store.setOnKept(chat.onKept || null);
  }, [store, chat.onKept]);
  const keptRef = useRef(chat.kept);
  keptRef.current = chat.kept;
  useEffect(() => {
    if (api.ready === false) return;
    void store.load(api, keptRef.current);
  }, [store, api]);
  // The chats document read after the store was: its kept answers are added once.
  useEffect(() => {
    if (chat.kept) store.keep(chat.kept);
  }, [store, chat.kept, state.loaded]);
  return { store, state };
}
