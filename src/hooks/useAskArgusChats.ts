// useAskArgusChats - the React side of lib/askArgusSession.ts: the business's
// chats, the chat you were last in and the next new chat's id, shared by the Ask
// ARGUS bubble and ARGUS > AI Projects and Chat (one copy per page load).
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useArgusChatsApi } from "./useTeam";
import { chatCache, type StorageLike } from "../lib/askArgus";
import { chatSessionFor, createChatSession, type ChatSession, type ChatSessionState } from "../lib/askArgusSession";
import { browserStores, forgetOpenChats } from "../lib/askArgusOpenChat";
import { consultantChatsKey, consultantServerStore, isConsultantWorkspace } from "../lib/idaInClient";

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
  // business are the consultant's. Since 19 Nov 2026 (Brandon: "Isn't that how the chats are kept now so that they
  // can see their projects and chats") they are kept ON THE SERVER: platform-api answers a consultant with their own
  // document for this business (migration 208), never the client's, so the client cannot read the consultant's chats
  // and the consultant does not read the client's. Their own key here keeps this browser's cache apart too; chats an
  // earlier build kept only in this browser move up once (lib/idaInClient.ts consultantServerStore).
  const consultant = isConsultantWorkspace(tabStorage());
  const key = consultant ? consultantChatsKey(businessId) : businessId;
  const chatStore = useMemo(() => (consultant ? consultantServerStore(serverStore, browserStorage(), businessId) : serverStore), [consultant, serverStore, businessId]);
  const session = useMemo(() => {
    const storage = browserStorage();
    // 19 Nov 2026 (Brandon: "just like a regular AI it opens to a new screen on every login"):
    // the chats stay in this browser's cache (localStorage) and on the server, but WHICH chat is
    // open is noted for this visit only (sessionStorage), so a new sign-in opens on a new chat.
    // An older note in localStorage is forgotten once.
    const { local, session: visit } = browserStores();
    forgetOpenChats(local);
    return chatSessionFor(key, () => createChatSession({ businessId: key, cache: chatCache(storage, key), storage: visit }));
  }, [key]);
  const snap = useSyncExternalStore(session.subscribe, session.get, session.get);
  useEffect(() => { session.start(chatStore); }, [session, chatStore]);
  return { session, snap };
}
