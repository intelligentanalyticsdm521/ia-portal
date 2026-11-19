// askArgusOpenChat.ts - which Ask IDA chat is open, kept for THIS visit only.
//
// Brandon, 19 Nov 2026: "just like a regular AI it opens to a new screen on every login".
// The note of the open chat lives in sessionStorage (this tab, this visit), never in
// localStorage, and it is forgotten at sign-out. So every sign-in opens Ask IDA on a new
// chat; the earlier chats stay in its list (they are saved with the business, not here).
//
// Tiny on purpose: auth/pca.ts imports it, and must not pull in the chat library.

/** The key prefix of the open-chat note (one per business). */
export const OPEN_CHAT_PREFIX = "ask-argus:current:v1:";

interface KeyedStorage {
  readonly length: number;
  key(index: number): string | null;
  removeItem(key: string): void;
}

/** Forgets every business's open-chat note in each storage given. Never throws. */
export function forgetOpenChats(...stores: Array<KeyedStorage | null | undefined>): void {
  for (const s of stores) {
    if (!s) continue;
    try {
      const keys: string[] = [];
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k && k.startsWith(OPEN_CHAT_PREFIX)) keys.push(k);
      }
      keys.forEach((k) => s.removeItem(k));
    } catch { /* a private window may refuse storage */ }
  }
}

/** The browser's storages, or null where the page has none (tests, private windows). */
export function browserStores(): { local: Storage | null; session: Storage | null } {
  const pick = (f: () => Storage) => { try { return typeof window !== "undefined" ? f() : null; } catch { return null; } };
  return { local: pick(() => window.localStorage), session: pick(() => window.sessionStorage) };
}
