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
// v2 (MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026 with each question's Recommended answer; Brandon
// changes any of them): the bubble opens the bigger panel straight away (460 wide, question 1; the small
// chat stays behind the person's switch askIda.smallChatFirst until Brandon says yes to retiring it);
// "Open full chat" in Ultraviolet (question 2); Needs you, everything waiting for the owner's OK, in the
// panel, the full chat and the phone, with the amber count on the bubble (question 3, option b); "How IDA
// did this" on the right of the full chat and "Looked at: ... Show work" on each answer (question 4);
// Search chats (question 5); the project strip (question 6); light only (question 7); "Recent" (question 8).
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
export const ASK_IDA_FOOT = "IDA asks before it sends, posts or changes anything.";

/** The header's buttons and their titles (the mockup's words). */
export const PANEL_LABEL = "Panel";
/** v2 question 2: "Open full chat", in Ultraviolet (was "Full page" until 16 Nov 2026). */
export const FULL_PAGE_LABEL = "Open full chat";
export const CLOSE_LABEL = "Close";
export const PANEL_TITLE = "Open the side panel";
export const FULL_PAGE_TITLE = "Open the full chat";
export const CLOSE_SMALL_TITLE = "Close";
export const CLOSE_PANEL_TITLE = "Back to the bubble";
export const SHRINK_TITLE = "Shrink to the side panel";

/** The bigger panel's width (v2: 460, was 420). */
export const PANEL_WIDTH = 460;

/**
 * The bigger panel's switch: Recent (was "This chat" until 16 Nov 2026, question 8: it lists recent
 * things, not this chat), Chats, Projects, Needs you (new, question 3).
 */
export type PanelList = "recent" | "chats" | "projects" | "needs";
export const PANEL_LISTS: ReadonlyArray<{ key: PanelList; label: string }> = Object.freeze([
  { key: "recent", label: "Recent" },
  { key: "chats", label: "Chats" },
  { key: "projects", label: "Projects" },
  { key: "needs", label: "Needs you" },
]);
/** Recent's link to every chat (the full chat page). */
export const ALL_CHATS_LABEL = "All chats";
/** The bar under the lists: the chat takes the full height, and back. */
export const HIDE_LIST_LABEL = "Hide the list";
export const SHOW_LIST_LABEL = "Show the list";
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

/** v2 question 4: the right column is "How IDA did this", Where this went its first part. */
export const WORK_LIVE = "Shows its work";
export const WORK_TITLE = "How IDA did this";
export const LOOKED_HEAD = "What IDA looked at";
export const USED_HEAD = "What this chat used";
export const RULES_HEAD = "Rules IDA followed";
export const NO_WEB_WORDS = "No web pages were used in this chat.";
export const LOOKED_EMPTY = "When IDA reads a page, a report or a list to answer, it is listed here with Open.";
export const RULES_EMPTY = "When IDA asks before it does something, the rule it followed is listed here.";
export const RULES_LINK_LABEL = "What IDA may do (Settings > IDA)";
export const SHOW_WORK_LABEL = "Show work";
export const HIDE_WORK_LABEL = "Hide work";
export const SEE_IT_ALL_LABEL = "See it all in the full chat";

/** v2 question 3: Needs you, everything waiting for the owner's OK. */
export const NEEDS_LABEL = "Needs you";
export const NEEDS_HEAD = "Waiting for your OK";
export const NEEDS_FULL_LIST = "Open the full list";
export const NEEDS_INTRO = "Everything waiting for your OK, from every chat, agent and workflow. Answer it here; the chat it came from shows your answer too. The same list is on Home (\"IDA, this morning\") and in Automations & Integrations > Workflows > Needs you.";
/** NEEDS_INTRO while the new Home is on (HOME_TEAM, 12 Dec 2026): the same list is Home > Work, not "IDA, this morning". */
export const NEEDS_INTRO_HOME_TEAM = "Everything waiting for your OK, from every chat, agent and workflow. Answer it here; the chat it came from shows your answer too. The same list is on Home > Work and in Automations & Integrations > Workflows > Needs you.";
export const NEEDS_EMPTY = "Nothing is waiting for your OK right now.";
export const BACK_TO_CHAT = "Back to the chat";
export const OPEN_NEEDS_LABEL = "Open Needs you";

/** v2 question 5: Search chats (names and words of your own chats, on this device: no AI usage). */
export const SEARCH_LABEL = "Search chats";
export const SEARCH_EMPTY = "No chat has those words.";

/** v2 question 6: the project strip under a chat's name. */
export const EDIT_PROJECT_LABEL = "Edit the project";

/**
 * The person's switch for the small chat (v2 question 1: retiring it needs Brandon's yes, so it stays, off by
 * default): Settings > IDA > How IDA works for you.
 */
export const SMALL_CHAT_TITLE = "How Ask IDA opens";
export const SMALL_CHAT_LABEL = "Open a small chat first";
export const SMALL_CHAT_HELP = "The Ask IDA bubble opens the bigger panel beside the page. Turn this on to open a small chat above the bubble first, as it did before; Panel in its top docks it.";

/** The phone (v2 section 4): the chat list and the Show work screen. */
export const PHONE_CHATS_LABEL = "Chats";
export const PHONE_CHATS_TITLE = "Your chats";
export const PHONE_BACK_LABEL = "Back";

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

// -- search (v2 question 5) ---------------------------------------------------------------------------

/** What a chat can be found by: its name, the words kept in it, and the questions asked in it. */
export interface SearchableChat {
  id: string;
  title: string;
  messages?: ReadonlyArray<{ text?: string | null }>;
  asks?: ReadonlyArray<string> | null;
}

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/**
 * The chats whose name or words hold every word typed (in any order, any case), in the order given.
 * `extra(id)` adds words this device already has for a chat (a conversation read from the server in this
 * page load). An empty search is every chat. PURE: nothing leaves the device, so it uses no AI usage.
 */
export function searchChats<C extends SearchableChat>(chats: readonly C[], query: string, extra?: (id: string) => string): C[] {
  const words = fold(String(query || "")).split(/\s+/).filter(Boolean);
  if (!words.length) return [...chats];
  return chats.filter((c) => {
    const hay = fold([c.title, ...(c.messages || []).map((m) => m.text || ""), ...(c.asks || []), extra ? extra(c.id) : ""].join("\n"));
    return words.every((w) => hay.includes(w));
  });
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

/**
 * The full page's Panel docks THE OPEN CHAT (Codex 8 Dec 2026 follow-up-correction: Panel went to Home and the side
 * panel showed only its chat list, the chat pushed out of sight). Set by the full page, read once by the panel,
 * which then opens with its list folded so the chat shows.
 */
let dockChat = false;
export function dockOpenChat(): void { dockChat = true; }
export function takeDockChat(): boolean { const d = dockChat; dockChat = false; return d; }
