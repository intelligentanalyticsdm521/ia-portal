// useAskArgusChats - the React side of lib/askArgusSession.ts: the business's
// chats, the chat you were last in and the next new chat's id, shared by the Ask
// ARGUS bubble and ARGUS > AI Projects and Chat (one copy per page load).
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useArgusChatsApi } from "./useTeam";
import { chatCache, type StorageLike } from "../lib/askArgus";
import { chatSessionFor, createChatSession, type ChatSession, type ChatSessionState } from "../lib/askArgusSession";
import { browserStores, forgetOpenChats } from "../lib/askArgusOpenChat";

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function useAskArgusChats(businessId: string | null): { session: ChatSession; snap: ChatSessionState } {
  const chatStore = useArgusChatsApi(businessId);
  const session = useMemo(() => {
    const storage = browserStorage();
    // 19 Nov 2026 (Brandon: "just like a regular AI it opens to a new screen on every login"):
    // the chats stay in this browser's cache (localStorage) and on the server, but WHICH chat is
    // open is noted for this visit only (sessionStorage), so a new sign-in opens on a new chat.
    // An older note in localStorage is forgotten once.
    const { local, session: visit } = browserStores();
    forgetOpenChats(local);
    return chatSessionFor(businessId, () => createChatSession({ businessId, cache: chatCache(storage, businessId), storage: visit }));
  }, [businessId]);
  const snap = useSyncExternalStore(session.subscribe, session.get, session.get);
  useEffect(() => { session.start(chatStore); }, [session, chatStore]);
  return { session, snap };
}
