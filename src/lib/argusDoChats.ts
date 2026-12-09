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
import { SHARED_HISTORY_TITLE, isSharedEra, newChat, type AskArgusState, type StorageLike } from "./askArgus";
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
    // Only the old shared conversation (started before 9 Nov 2026) is "Ask IDA history"; a newer one is never filed
    // under that name (Ask IDA pass 5).
    if (!isSharedEra(at[0] || null)) return false;
    const nowIso = (opts.now || (() => new Date().toISOString()))();
    const before = session.get().state;
    session.update((s) => withSharedHistory(s, { conversationId: conv.conversationId as string, firstAt: at[0] || null, lastAt: at[at.length - 1] || null }, nowIso));
    return session.get().state !== before;
  } finally {
    running.delete(businessId);
  }
}

// -- a conversation opened by its link (Connect your AI, 16 Nov 2026) --------------------------------

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** ?conversation=<id> on Ask IDA's address, or null (only a conversation id is read). PURE. */
export function linkedConversationId(search: string): string | null {
  const v = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("conversation") || "";
  return GUID.test(v.trim()) ? v.trim().toLowerCase() : null;
}

/**
 * The chat for a conversation opened by its link (a connected AI app's request waits there:
 * walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html step 4, "Ask IDA > Chats > Connected AI (Claude), Nov 10").
 * The chat that already holds it, else a new one named as the server named it, at the top of the list.
 * A chat deleted from the list comes back: the link asked for it. -> { state, chatId }. PURE.
 */
export function withLinkedConversation(
  state: AskArgusState,
  conv: { conversationId: string; title: string | null; firstAt: string | null; lastAt: string | null },
  now: string,
): { state: AskArgusState; chatId: string } {
  const have = state.chats.find((c) => c.do_conversation_id === conv.conversationId);
  if (have) return { state, chatId: have.id };
  const id = historyChatId(conv.conversationId);
  const base = { ...state, deleted: (state.deleted || []).filter((d) => d !== id) };
  const made = newChat(base, { id, now: conv.firstAt || now, doer: true, title: conv.title || null });
  return {
    chatId: id,
    state: { ...made, chats: made.chats.map((c) => (c.id === id ? { ...c, do_conversation_id: conv.conversationId, updated_at: conv.lastAt || now } : c)) },
  };
}

/**
 * Opens the linked conversation in the chat list (reads it once: only the person who started it, or
 * an admin, may; otherwise nothing changes and false comes back).
 */
export async function openLinkedConversation(opts: {
  conversationId: string;
  api: Pick<ArgusDoApi, "conversation">;
  session: ChatSession;
  now?: () => string;
}): Promise<boolean> {
  await opts.session.whenLoaded();
  const known = opts.session.get().state.chats.find((c) => c.do_conversation_id === opts.conversationId);
  if (known) { opts.session.setCurrent(known.id); return true; }
  let conv;
  try { conv = await opts.api.conversation(opts.conversationId); } catch { return false; }
  if (!conv.conversationId) return false;
  const at = conv.turns.map((t) => (t as { at?: string | null }).at || null).filter((x): x is string => !!x);
  const nowIso = (opts.now || (() => new Date().toISOString()))();
  let chatId = "";
  opts.session.update((s) => {
    const out = withLinkedConversation(s, { conversationId: conv.conversationId as string, title: conv.title || null, firstAt: at[0] || null, lastAt: at[at.length - 1] || null }, nowIso);
    chatId = out.chatId;
    return out.state;
  });
  if (chatId) opts.session.setCurrent(chatId);
  return !!chatId;
}

/** Tests only. */
export function forgetImports(): void {
  running.clear();
}
