// askIda.ts - Ask IDA: one chat in three sizes (approved mockup
// walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html; Brandon 11 Nov 2026: "the chat bot
// is familiar to everyone the panel view for if they need to see a bit more and
// then the full page looks just like the LLM's they are used to seeing. Approved").
//
//   A  small    the bubble, bottom right, opens a small chat above it (Panel,
//               Full page, Close). On a phone the small chat is the whole screen.
//   B  panel    the chat docks on the right and the page narrows beside it;
//               nothing is covered. This chat | Chats | Projects switch what the
//               top of the panel lists; + New chat. On a phone: the whole screen.
//   C  page     the full chat page (ASK_IDA_ROUTE), its own entry at the top of
//               the left rail: projects and chats on the left, the conversation in
//               the middle, "Where this went" on the right (stacks on small screens).
//
// It is the same chat in all three: the business's chats session
// (lib/askArgusSession.ts) and each chat's conversation (lib/argusDoStore.ts)
// are shared, so the chat follows you from the bubble to the panel to the page.
// IDA is the AI the owner talks to (Brandon, 10 Nov 2026: IDA is the "CEO");
// ARGUS stays a product IDA routes work to (automations, watches and alerts).
//
// PURE: no React, no DOM (components/argus/ArgusChatbot.tsx subscribes).

/** The chat's name, everywhere it is shown. */
export const ASK_IDA_TITLE = "Ask IDA";
/** The AI's name in the conversation ("IDA asked OLIVER"). */
export const IDA_NAME = "IDA";
/** The two levels where usage is mentioned (never "credits"). */
export const IDA_BASIC = "IDA Basic";
export const IDA_ADVANCED = "IDA Advanced";
export const IDA_LEVELS_LINE = `${IDA_BASIC} answers and guides for free; ${IDA_ADVANCED} does the work and uses your AI usage.`;

/** The full chat page (the catalog key and address are unchanged, so every old link lands on it). */
export const ASK_IDA_KEY = "argus_chat";
export const ASK_IDA_ROUTE = "/app/services/argus_chat";
/** The rail entry at the top of the left rail. */
export const ASK_IDA_RAIL_KEY = "ida";

export const ASK_IDA_PLACEHOLDER = "Ask IDA anything, or ask it to do it.";
export const ASK_IDA_REPLY_PLACEHOLDER = "Reply to IDA";
export const ASK_IDA_FOOT = "IDA asks before it sends, posts or charges anything.";

/** The header's buttons and their titles (the mockup's words). */
export const PANEL_LABEL = "Panel";
export const FULL_PAGE_LABEL = "Full page";
export const CLOSE_LABEL = "Close";
export const PANEL_TITLE = "Open the side panel";
export const FULL_PAGE_TITLE = "Open the full page";
export const CLOSE_SMALL_TITLE = "Close";
export const CLOSE_PANEL_TITLE = "Back to the bubble";
export const SHRINK_TITLE = "Shrink to the side panel";

/** The side panel's switch ("This chat", "Chats", "Projects"). */
export type PanelList = "this" | "chats" | "projects";
export const PANEL_LISTS: ReadonlyArray<{ key: PanelList; label: string }> = Object.freeze([
  { key: "this", label: "This chat" },
  { key: "chats", label: "Chats" },
  { key: "projects", label: "Projects" },
]);
export const NEW_CHAT_LABEL = "+ New chat";
export const NEW_PROJECT_LABEL = "+ New project";
export const PROJECTS_HEAD = "Projects";
export const RECENT_HEAD = "Recent chats";
export const OTHER_CHATS_HEAD = "Other chats";
export const chatsInHead = (projectName: string) => `Chats in ${projectName}`;
/** How many projects and chats "This chat" lists (the mockup draws 2 and 3). */
export const THIS_CHAT_PROJECTS = 2;
export const THIS_CHAT_RECENT = 3;

/** The routing column (state C). */
export const ROUTING_LIVE = "Where this went";
export const ROUTING_TITLE = "IDA's routing for this chat";
export const ROUTING_FOOT = "Each line opens that item in its own product.";
export const ROUTING_EMPTY = "When IDA sends part of a request to a product, it is listed here in that product's color.";

/** "now", "today", "Mon", else "Nov 3": the short time beside a chat in the lists. PURE. */
export function shortWhen(iso: string | null | undefined, now: Date = new Date()): string {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  if (now.getTime() - d.getTime() < 2 * 60 * 1000) return "now";
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(now) - day(d)) / 86_400_000);
  if (days <= 0) return "today";
  if (days < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// -- the size the chat is open in ---------------------------------------------------------------------

/** closed: the bubble only; small: state A; panel: state B. The full page is a page, not a size. */
export type ChatSize = "closed" | "small" | "panel";

export interface ChatSizeStore {
  get(): ChatSize;
  set(next: ChatSize): void;
  subscribe(fn: () => void): () => void;
}

export function createChatSizeStore(initial: ChatSize = "closed"): ChatSizeStore {
  let size = initial;
  const subs = new Set<() => void>();
  return {
    get: () => size,
    set: (next) => {
      if (next === size) return;
      size = next;
      subs.forEach((f) => f());
    },
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
  };
}

/** The one size for the page load (the bubble, the panel and the full page's Panel button share it). */
export const chatSize: ChatSizeStore = createChatSizeStore();

/** The full chat page is open: the bubble and the panel step aside (the page IS the chat). */
export function isChatPage(pathname: string): boolean {
  return String(pathname || "").split(/[?#]/)[0].replace(/\/+$/, "") === ASK_IDA_ROUTE;
}

/** Where the full page's Panel button goes back to: the last page that was not the chat page. */
let lastPage = "/app/overview";
export function notePage(pathname: string): void {
  if (pathname && !isChatPage(pathname) && pathname.startsWith("/app")) lastPage = pathname;
}
export function pageBeforeChat(): string {
  return lastPage;
}
