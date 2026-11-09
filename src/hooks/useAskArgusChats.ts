// useAskArgusChats - the React side of lib/askArgusSession.ts: the business's
// chats, the chat you were last in and the next new chat's id, shared by the Ask
// ARGUS bubble and ARGUS > AI Projects and Chat (one copy per page load).
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useArgusChatsApi } from "./useTeam";
import { chatCache, type StorageLike } from "../lib/askArgus";
import { chatSessionFor, createChatSession, type ChatSession, type ChatSessionState } from "../lib/askArgusSession";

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
    return chatSessionFor(businessId, () => createChatSession({ businessId, cache: chatCache(storage, businessId), storage }));
  }, [businessId]);
  const snap = useSyncExternalStore(session.subscribe, session.get, session.get);
  useEffect(() => { session.start(chatStore); }, [session, chatStore]);
  return { session, snap };
}
