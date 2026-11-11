// argusDoChats.ts - the old shared ARGUS does it conversation becomes one chat.
//
// Until 9 Nov 2026 the Ask ARGUS bubble and ARGUS AI shared ONE doer
// conversation per person (its id kept in this browser). Now every chat has its
// own (lib/askArgus.ts Chat.do_conversation_id). So nothing is lost, that old
// conversation is added to the chat list once, as "Ask IDA history" (saved before
// the rename as "Ask ARGUS history", shown as Ask IDA history: askArgus.chatTitle), started
// in Ask ARGUS, pointing at the same conversation on the server (which still
// opens it only for the person who started it, or an admin).
//
// Once per business per browser (IMPORTED_KEY); safe on several devices: the
// chat's id is made from the conversation's (chat_do_<id>), so two devices add
// the same chat, and a chat deleted from the list is never brought back.
//
// PURE: no React; the api, the session and the storage are handed in.
import { SHARED_HISTORY_TITLE, newChat, type AskArgusState, type StorageLike } from "./askArgus";
import { takeLegacyConversationId, type ArgusDoApi, type DoStorage } from "./argusDo";
import type { ChatSession } from "./askArgusSession";

export const importedKey = (businessId: string) => `ask-argus:do-history-imported:v1:${businessId}`;

/** The chat id the old shared conversation takes in the list. */
export const historyChatId = (conversationId: string) => `chat_do_${conversationId}`;

/** Adds the old conversation as a chat, unless it is already there (or was deleted). PURE. */
export function withSharedHistory(
  state: AskArgusState,
  conv: { conversationId: string; firstAt: string | null; lastAt: string | null },
  now: string,
): AskArgusState {
  const id = historyChatId(conv.conversationId);
  if (state.chats.some((c) => c.id === id || c.do_conversation_id === conv.conversationId)) return state;
  if ((state.deleted || []).includes(id)) return state;
  const made = newChat(state, { id, now: conv.firstAt || now, via: "bubble", doer: true });
  return {
    ...made,
    chats: made.chats.map((c) => (c.id === id
      ? { ...c, title: SHARED_HISTORY_TITLE, do_conversation_id: conv.conversationId, updated_at: conv.lastAt || conv.firstAt || now }
      : c)),
  };
}

const running = new Set<string>();

/**
 * Reads the old conversation (this browser's kept id, else the person's latest
 * on the server) once the chats are loaded, and adds it as a chat. Marked done
 * in this browser when the server answered (with or without a conversation);
 * an unreachable server tries again on the next visit.
 */
export async function importSharedConversation(opts: {
  businessId: string | null;
  api: Pick<ArgusDoApi, "conversation">;
  session: ChatSession;
  storage: (StorageLike & DoStorage) | null;
  now?: () => string;
}): Promise<boolean> {
  const { businessId, storage, session } = opts;
  if (!businessId || running.has(businessId)) return false;
  try {
    if (storage?.getItem(importedKey(businessId)) === "1") return false;
  } catch { /* no storage: try, the chat id keeps it to one */ }
  running.add(businessId);
  try {
    await session.whenLoaded();
    const kept = takeLegacyConversationId(storage, businessId);
    let conv;
    try {
      conv = await opts.api.conversation(kept || "latest");
    } catch {
      if (kept) {
        // The kept one is gone: the person's latest, if any.
        try { conv = await opts.api.conversation("latest"); } catch { return false; }
      } else {
        return false;
      }
    }
    try { storage?.setItem(importedKey(businessId), "1"); } catch { /* fine */ }
    if (!conv.conversationId || conv.turns.length === 0) return false;
    const at = conv.turns.map((t) => (t as { at?: string | null }).at || null).filter((x): x is string => !!x);
    const nowIso = (opts.now || (() => new Date().toISOString()))();
    const before = session.get().state;
    session.update((s) => withSharedHistory(s, { conversationId: conv.conversationId as string, firstAt: at[0] || null, lastAt: at[at.length - 1] || null }, nowIso));
    return session.get().state !== before;
  } finally {
    running.delete(businessId);
  }
}

/** Tests only. */
export function forgetImports(): void {
  running.clear();
}
