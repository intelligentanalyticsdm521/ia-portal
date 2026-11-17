// useAskArgusChats - the React side of lib/askArgusSession.ts: the business's
// chats, the chat you were last in and the next new chat's id, shared by the Ask
// ARGUS bubble and ARGUS > AI Projects and Chat (one copy per page load).
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useArgusChatsApi } from "./useTeam";
import { chatCache, type StorageLike } from "../lib/askArgus";
import { chatSessionFor, createChatSession, type ChatSession, type ChatSessionState } from "../lib/askArgusSession";
import { consultantChatStore, consultantChatsKey, isConsultantWorkspace } from "../lib/idaInClient";

function tabStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function useAskArgusChats(businessId: string | null): { session: ChatSession; snap: ChatSessionState } {
  const serverStore = useArgusChatsApi(businessId);
  // CONSULTANT MODE (17 Nov 2026, "Your IDA, working in a client's business"): a consultant's chats in a client
  // business are the consultant's. They are kept in this browser, under their own key, and the client's chats
  // document on the server is neither read nor written from a Consultant Workspace tab (the client cannot read
  // the consultant's chat, and the consultant does not read the client's).
  const consultant = isConsultantWorkspace(tabStorage());
  const key = consultant ? consultantChatsKey(businessId) : businessId;
  const localStore = useMemo(() => (consultant ? consultantChatStore(browserStorage(), businessId) : null), [consultant, businessId]);
  const chatStore = localStore || serverStore;
  const session = useMemo(() => {
    const storage = browserStorage();
    return chatSessionFor(key, () => createChatSession({ businessId: key, cache: chatCache(storage, key), storage }));
  }, [key]);
  const snap = useSyncExternalStore(session.subscribe, session.get, session.get);
  useEffect(() => { session.start(chatStore); }, [session, chatStore]);
  return { session, snap };
}
