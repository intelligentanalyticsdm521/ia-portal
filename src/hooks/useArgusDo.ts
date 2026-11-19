// useArgusDo - the React side of ARGUS does it (lib/argusDo.ts is the contract,
// lib/argusDoStore.ts one chat's conversation).
//
//   useArgusDoApi()            the /argus/do* client on the SPARK/LUMEN transport (hooks/useSparkApi.ts)
//   useArgusDoEnabled(id)      GET /argus/do/enabled once per business per page load; null while it is read,
//                              false when it can't be read (the Portal then stays exactly as today)
//   useArgusDoConversation(id, chat) one chat's own conversation, shared by the bubble and AI Projects and Chat
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSparkApi } from "./useSparkApi";
import { createArgusDoApi, type ArgusDoApi } from "../lib/argusDo";
import type { WorkingIn } from "../lib/idaInClient";
import { doStoreFor, type DoState, type DoStore } from "../lib/argusDoStore";

export function useArgusDoApi(): ArgusDoApi & { ready: boolean } {
  const spark = useSparkApi();
  return useMemo(() => ({ ...createArgusDoApi({ get: spark.get, post: spark.post, put: spark.put }), ready: spark.ready }), [spark]);
}

const ENABLED = new Map<string, boolean>();
const ASKING = new Map<string, Promise<boolean>>();
/** Consultant mode (17 Nov 2026): the working-in strip the same read answered, per business (null: your own business). */
const WORKING = new Map<string, WorkingIn | null>();

/** Tests only: forget what was read. */
export function forgetArgusDoEnabled(): void {
  ENABLED.clear();
  ASKING.clear();
  WORKING.clear();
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
      // One read answers both: is IDA on here, and (consultant mode) the working-in strip.
      const read = api.session ? api.session().then((s) => { WORKING.set(key, s.workingIn); return s.enabled; }) : api.enabled();
      asking = read.catch(() => false).then((on) => { ENABLED.set(key, on); ASKING.delete(key); return on; });
      ASKING.set(key, asking);
    }
    void asking.then((on) => { if (!gone) setEnabled(on); });
    return () => { gone = true; };
  }, [businessId, key, api]);
  return enabled;
}

/**
 * Consultant mode: the strip for a consultant's own IDA working in the client business that is open
 * ("Working in Rolling In It. On your plan and your usage. ..."); null in your own business, and while it is read.
 */
export function useIdaWorkingIn(businessId: string | null): WorkingIn | null {
  const on = useArgusDoEnabled(businessId);
  return on && businessId ? WORKING.get(businessId) || null : null;
}

/**
 * One chat's ARGUS does it conversation (lib/argusDoStore.ts), shared by the
 * bubble and AI Projects and Chat. `chatId` is the chat's id (a new chat's is the
 * session's draft id), `conversationId` the one kept on the chat, and
 * `onConversation` keeps the id the server gives the chat's first question.
 */
export function useArgusDoConversation(
  businessId: string | null,
  chat: { id: string; conversationId: string | null; onConversation?: (id: string) => void },
  api: ArgusDoApi & { ready?: boolean },
): { store: DoStore; state: DoState } {
  const store = useMemo(() => doStoreFor(businessId, chat.id, chat.conversationId), [businessId, chat.id, chat.conversationId]);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => {
    store.setOnConversation(chat.onConversation || null);
  }, [store, chat.onConversation]);
  useEffect(() => {
    if (api.ready === false) return;
    void store.load(api);
  }, [store, api]);
  return { store, state };
}
