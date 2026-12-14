// test/ask-ida-v2-parity.test.mjs - Gate D for Ask IDA v2 (WORK_PROCESS section 9; Brandon, 12 Nov 2026: a
// rewrite never drops a feature). The 57 rows are the mockup's own table (MOCKUP_IDA_CHAT_2026-11-16 section
// 5, "Nothing dropped", read from the code on main: ArgusChatbot.tsx, AskArgusPanel.tsx, AskArgusPage.tsx,
// ArgusDoChat.tsx, ArgusDoParts.tsx, ArgusDoCards.tsx, IdaParts.tsx, askIda.ts, argusDo.ts, idaRouting.ts,
// MobileTabBar.tsx). Each row: [#, today, what the design does, same | changed | new | kept, check]. A row
// that goes missing from the screens turns this red, and that blocks switching people to the new chat.
//
// Row 6 (the small chat, 380 x 600) is the table's one DROP, which needs Brandon's own yes. Until he says it,
// it is KEPT, working, behind the person's switch askIda.smallChatFirst (Settings > IDA > How IDA works for
// you), and this test checks it still works there. Row 56 (dark) is built as question 7's Recommended answer:
// light now, dark with the whole Portal later.
//
// MUTATION RUN (16 Nov 2026, build report): removing the Panel button from the small chat's head
// (AskArgusPanel.tsx) turned row 6 RED; removing the search box from the full chat turned row 23 RED; removing
// "What IDA looked at" from the column (IdaWork.tsx) turned row 51 RED; each restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PANEL_LISTS, PANEL_WIDTH, FULL_PAGE_LABEL, ASK_IDA_ROUTE } from "../src/lib/askIda.ts";
import { CHAT_VIEWS } from "../src/lib/agentNav.ts";
import { bubbleOpens } from "../src/components/argus/ArgusChatbot.tsx";
import { PREFERENCE_DEFAULTS } from "../src/lib/userPreferences.ts";
import { DO_PAGE_STARTS } from "../src/lib/argusDo.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const BOT = read("src/components/argus/ArgusChatbot.tsx");
const PANEL = read("src/components/argus/AskArgusPanel.tsx");
const PAGE = read("src/pages/argus/AskArgusPage.tsx");
const DOCHAT = read("src/components/argus/do/ArgusDoChat.tsx");
const PARTS = read("src/components/argus/do/ArgusDoParts.tsx");
const CARDS = read("src/components/argus/do/ArgusDoCards.tsx");
const IDA = read("src/components/ida/IdaParts.tsx");
const WORK = read("src/components/ida/IdaWork.tsx");
const NEEDS = read("src/components/ida/IdaNeedsYou.tsx");
const TAB = read("src/components/mobile/MobileTabBar.tsx");
const SHELL = read("src/components/AppShell.tsx");
const ROUTING = read("src/lib/idaRouting.ts");
const ASKIDA = read("src/lib/askIda.ts");
const SESSION = read("src/lib/askArgusSession.ts");
const CHATS = read("src/lib/argusDoChats.ts");
const SETTINGS = read("src/pages/ida/IdaSettingsPage.tsx");
const RAIL = read("src/components/IconRail.tsx");
const has = (src, s) => src.includes(s);

const ROWS = [
  // The bubble
  [1, "Dark pill, bottom right, node + Ask IDA (words hidden on small screens)", "same pill, plus an amber count of things waiting", "changed", () => has(BOT, "data-ask-argus-bubble") && has(BOT, '<span className="hidden md:inline">{ASK_IDA_TITLE}</span>') && has(BOT, "<NeedsBadge n={waiting} floor={floor} />")],
  [2, "Steps aside for a builder or a pop-up; never on a printed page", "same", "same", () => has(BOT, "if (builderOpen) return null;") && has(BOT, "!modalOpen") && has(BOT, "data-app-chrome")],
  [3, "Hidden on the full chat page", "same", "same", () => has(BOT, "!onChatPage") && has(BOT, 'if (onChatPage) chatSize.set("closed")')],
  [4, "Phone: no floating bubble; the tab bar's Ask IDA tab opens the chat", "same, the tab carries the count", "changed", () => has(BOT, "showBubble && !phoneBar") && has(TAB, "askCount") && has(TAB, "data-tab-count") && has(SHELL, "askCount={askWaiting}")],
  [5, "A screen can open it on a new chat (Or ask IDA to change it)", "same (opens the panel on a new chat)", "same", () => has(BOT, "if (o.newChat) setNewChatAsk((n) => n + 1);") && has(BOT, 'if (chatSize.get() === "closed") chatSize.set(opens);')],
  // The small chat
  [6, "The bubble opens a small chat (380 x 600); head: Panel, Full page, Close", "the bubble opens the bigger panel; the small chat KEPT behind the person's switch until Brandon's yes", "kept", () => bubbleOpens(false) === "panel" && bubbleOpens(true) === "small" && PREFERENCE_DEFAULTS["askIda.smallChatFirst"] === false && has(PANEL, "width: 380, height: 600") && has(PANEL, '{ label: PANEL_LABEL, title: PANEL_TITLE, onClick: () => onSize("panel"), data: "panel", tour: "ida-panel-button" }, fullButton, closeButton') && has(SETTINGS, 'data-pref="askIda.smallChatFirst"')],
  [7, "Free answers (IDA Basic) when IDA cannot do work: No AI usage was used", "same rule, in the panel", "same", () => has(PANEL, "assertFree(route);") && has(PANEL, "routeBubble(text, pathname, { ...free.localDeps, turns, business: free.business, idaBasicOnly, meaning: semanticMap(near) })")],
  [8, "Starts that know the page: How does <page> work?, What is Ask IDA?, Take a tour, I'm stuck", "same, in the panel's empty chat", "same", () => has(PANEL, "bubbleStarts(entry).map") && has(DOCHAT, "doEmptyStarts(entry?.name || null)")],
  [9, "Answer buttons: Tour, Self Guided, How To, Open <page>, Show me (the chat steps aside)", "same", "same", () => has(PANEL, "onShowMe={showMe}") && has(PANEL, "onTopic={runTopic}") && has(DOCHAT, "onStepAside")],
  [10, "Ticket form in the chat, ticket number back in the chat", "same", "same", () => has(PANEL, "<TicketForm") && has(PANEL, "Your ticket #${ref} is in.")],
  // The side panel
  [11, "Docked right, 420 px, in the page's row: the page narrows", "docked right, 460 px", "changed", () => PANEL_WIDTH === 460 && has(PANEL, '"relative z-[45] flex h-full flex-none flex-col') && has(PANEL, "{ width: PANEL_WIDTH, display:")],
  [12, "Head buttons: Full page, Close", "Open full chat (Ultraviolet), Close", "changed", () => FULL_PAGE_LABEL === "Open full chat" && has(PANEL, "accent: true") && has(PANEL, ": docked\n      ? [fullButton, closeButton]") && has(IDA, "b.accent ?")],
  [13, "Switch: This chat | Chats | Projects | + New chat", "Recent | Chats | Projects | Needs you | + New chat", "changed", () => PANEL_LISTS.map((l) => l.label).join("|") === "Recent|Chats|Projects|Needs you" && has(PANEL, "data-ask-argus-new data-tour=\"argus-do-new\"")],
  [14, "This chat lists 2 projects and 3 recent chats", "Recent lists the same, plus All chats and Hide the list", "changed", () => has(PANEL, "slice(0, THIS_CHAT_PROJECTS)") && has(PANEL, "slice(0, THIS_CHAT_RECENT)") && has(PANEL, "data-ida-all-chats") && has(PANEL, "data-ida-hide-list")],
  [15, "Projects: open a project to its chats, + New chat here, + New project", "same", "same", () => has(PANEL, "+ New chat here") && has(PANEL, "data-new-project") && has(PANEL, "data-project-chats={p.id}")],
  [16, "Strong line between the lists and the chat (walk 11 Nov, 1.3)", "same", "same", () => has(PANEL, "const LISTS_EDGE = { borderBottomColor: `${IDA_DARK}99` };") && has(PANEL, "data-ida-lists-divider")],
  [17, "Reply to IDA box; Enter sends", "same", "same", () => has(PANEL, "ASK_IDA_REPLY_PLACEHOLDER") && has(DOCHAT, 'if (e.key === "Enter" && !e.shiftKey)')],
  [18, "(none)", "Needs you: everything waiting for your OK, answered in the panel", "new", () => has(PANEL, 'list === "needs"') && has(NEEDS, "export function NeedsPanelList") && has(NEEDS, "data-ida-needs-quick")],
  // The full chat page
  [19, "Its own entry at the top of the left rail: Ask IDA", "same", "same", () => has(RAIL, '{ key: "ida", label: "Ask IDA", tagline: "IDA", icon: PRODUCT_ICONS.ida }')],
  [20, "Address /app/services/argus_chat (?view=new, chats, projects)", "same, adds ?view=needs", "same", () => ASK_IDA_ROUTE === "/app/services/argus_chat" && CHAT_VIEWS.map((v) => v.key).join(",").startsWith("new,chats,projects,needs")],
  // (18 Nov 2026) the Strategic Business Plan (approved 17 Nov 2026, question 2 A) adds ?view=plan after these; row 20 keeps its four.
  [21, "Three columns on a wide screen, stacked under 1000 px", "same", "same", () => has(PAGE, "min-[1000px]:grid-cols-[250px_minmax(0,1fr)_340px]") && has(PAGE, 'wide ? "three-columns" : "stacked"')],
  [22, "+ New chat (Ultraviolet button)", "same", "same", () => has(PAGE, 'data-tour="argus-new-chat"') && has(PAGE, "style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}")],
  [23, "(none)", "Search chats (titles and words of your chats)", "new", () => has(PAGE, "data-ida-search") && has(PAGE, "searchChats(cs, query, (id) => loadedWords(businessId, id))")],
  [24, "(none)", "Needs you at the top of the left column; the approvals view in the middle", "new", () => has(PAGE, "data-ida-needs-head") && has(PAGE, '<NeedsPageView needs={needs}') && has(NEEDS, "data-ida-needs-filters")],
  [25, "Projects + New project; Edit, archive or delete projects (Open, Edit, Archive / Restore, Delete, Archived)", "same", "same", () => has(PAGE, "data-manage-projects") && has(PAGE, "data-project-archive=") && has(PAGE, "data-project-delete=") && has(PAGE, "data-projects-archived")],
  [26, "Chats in <project> and Other chats with their short time; Started in the Ask IDA bubble on hover", "same", "same", () => has(PAGE, "chatsInHead(focus.name)") && has(PAGE, "OTHER_CHATS_HEAD") && has(PAGE, "title: chatListLine(c)")],
  [27, "Project editor: name, instructions, pinned (Remove), documents, storage, Delete the project", "same pop-up, opened from Edit the project", "same", () => has(PAGE, "function ProjectEditor(") && has(PAGE, "<ProjectDocuments") && has(PAGE, "Delete the project") && has(PAGE, "onEdit={() => setEditing(stripProject)}")],
  [28, "Chat head: node, title, project chip; Project picker, Rename, Delete; Panel", "same", "same", () => has(PAGE, "data-chat-project-chip") && has(PAGE, 'aria-label="Project"') && has(PAGE, 'aria-label="Rename this chat"') && has(PAGE, 'aria-label="Delete this chat"') && has(PAGE, 'data-tour="ida-shrink"')],
  [29, "About: <post> line with Open it and Pin to <project>; the question typed in", "same", "same", () => has(PAGE, "data-chat-context={c.context.kind}") && has(PAGE, "setInput(contextQuestion(ctx));")],
  [30, "One line under the head: <project>'s instructions (older chats only)", "project strip on every chat in a project: instructions, documents, pinned, Edit the project", "changed", () => has(PAGE, "function ProjectStrip(") && (PAGE.match(/\{projectStrip\}/g) || []).length === 2 && has(PAGE, "data-ida-project-strip")],
  [31, "Empty chat: the small node, What can I do for you?, 3 starts", "same words and starts, with the HD IDA AI logo", "changed", () => has(PAGE, "<IdaHdLogo size={96} />") && has(DOCHAT, "<IdaHdLogo") && has(IDA, 'IDA_HD_LOGO_SRC = "/ida-logo-hd-400.webp"')],
  [32, "Your words on the right in Ultraviolet; IDA's beside its node", "same", "same", () => has(DOCHAT, "rounded-[14px_14px_4px_14px]") && has(PARTS, "<IdaOrb />")],
  [33, "IDA asked OLIVER / IDA sent this to / IDA split this into N jobs, a card per product", "same", "same", () => has(IDA, "export function RouteBlock(") && has(IDA, "split this into")],
  [34, "Permission card: Allow once | Always allow ... | Change something | No; a helper's Turn it on | Not now", "same (also in Needs you)", "same", () => has(PARTS, "export function PermissionCard(") && has(NEEDS, "<PermissionCard request={a.request}")],
  [35, "A typed yes or no answers a waiting card; Say yes or no, or ask something else...", "same", "same", () => has(DOCHAT, "typedCardAnswer(text)") && has(DOCHAT, "DO_CHANGE_PLACEHOLDER")],
  [36, "Suggestions: Do it / Show me first / Turn it on", "same", "same", () => has(PARTS, 'data-do-suggest="do"') && has(PARTS, 'data-do-suggest="show"') && has(PARTS, 'data-do-suggest="turn_on"')],
  [37, "Steps; Done with Open it and Undo (until ...); Refused", "same", "same", () => has(PARTS, "export function DoneCard(") && has(PARTS, 'data-do-part="steps"') && has(PARTS, 'data-do-part="refused"')],
  [38, "Proposal job cards (customer, sizes, measured, map, template, words, draft)", "same", "same", () => has(PARTS, "<PlaybookCardView") && has(CARDS, "export function PlaybookCardView")],
  [39, "Older chats: the draft card with the product's door, the preview, Post it? Yes / No", "same", "same", () => has(PAGE, "<DraftAnswer") && has(PAGE, "chatPreviewOf(m.draft)") && has(PAGE, 'data-post-it={a.state}')],
  [40, "Playbook change: Yes / Not now, then Open the Playbook", "same", "same", () => has(PAGE, "data-open-playbook") && has(PAGE, "<RoleKnowledgeModal")],
  [41, "Sources under an answer: Sources list or From: line", "kept, and one line Looked at: ... Show work that opens the list", "changed", () => has(PAGE, "function SourcesWork(") && has(PAGE, '· {s.kind === "web" ? "the web" : "your data"}') && has(PARTS, '<ShowWork items={lookedAtOfParts([p])}') && has(WORK, "data-ida-show-work")],
  [42, "Work links with Pin to <project>", "same", "same", () => has(PAGE, "data-chat-work") && has(PAGE, "Pin to {project.name}")],
  [43, "Was this helpful? thumbs and who answered", "same (on the Looked at line)", "same", () => has(PAGE, "function Thumbs(") && has(PAGE, "rating={onRate && ratingPath(m.callId) ? <Thumbs m={m} onRate={onRate} /> : null}") && has(PAGE, "{m.by || \"\"}")],
  [44, "A product the business does not have: a plain answer and a link to its plans", "same", "same", () => has(DOCHAT, "missingProductFor(text, locked)") && has(ROUTING, "export function notOwnedMessage(")],
  [45, "Save this chat as a project? Yes / Not now", "same", "same", () => has(PAGE, "<ProjectOffer") && has(PAGE, "offersProject(chat)")],
  [46, "Notices: Loading your chats, couldn't load, not saved yet, older chats removed (Close)", "same", "same", () => has(PAGE, "data-chats-load-notice") && has(PAGE, "data-chats-not-saved") && has(PAGE, "data-chats-pruned")],
  [47, "Quick asks above the box: Who owes me money? / Write this month's blog posts / Plan this month's social posts / Make a proposal", "same", "same", () => DO_PAGE_STARTS.join("|") === "Who owes me money?|Write this month's blog posts|Plan this month's social posts|Make a proposal" && has(DOCHAT, "DO_PAGE_STARTS.map")],
  [48, "IDA asks before it sends, posts or changes anything. under the box (Ask IDA pass 5: never charges)", "same", "same", () => has(ASKIDA, 'ASK_IDA_FOOT = "IDA asks before it sends, posts or changes anything."') && has(DOCHAT, "{ASK_IDA_FOOT}")],
  [49, "Usage line: IDA Advanced usage this month, by agent and role, Usage plan, the warning", "same under the box; the chat's own share also in the right column", "same", // 20 Nov 2026, Brandon: "we don't have to show the model and the what this chat used. It just uses IDA and they get the model they pay for." DROPPED with his words: only the used-up warning stays under the box; the header's AI usage meter is the one place usage shows.
    () => has(PAGE, "function UsageOut()") && has(PAGE, "foot={<UsageOut />}") && !has(PAGE, "function Meter()") && !has(WORK, "data-ida-used")],
  [50, "Right column Where this went: IDA, then each product, each line opens the item; always open", "same, as the first part of How IDA did this", "same", () => has(WORK, 'data-ida-work-block="where"') && has(WORK, "data-ida-hop-open") && has(PAGE, "how={<HowIdaColumn routing=")],
  [51, "(none)", "What IDA looked at: each page, report or list read, with Open; No web pages were used", "new", () => has(WORK, 'data-ida-work-block="looked"') && has(WORK, "data-ida-no-web")],
  [52, "(none)", "What this chat used: IDA Basic (free) and IDA Advanced with their share of the month", "new", // DROPPED 20 Nov 2026 with Brandon's words (row 49).
    () => !has(WORK, 'data-ida-work-block="used"')],
  [53, "(none here; the list is at Settings > IDA > What IDA may do)", "Rules IDA followed, with a link there", "new", () => has(WORK, 'data-ida-work-block="rules"') && has(WORK, "data-ida-rules-link")],
  // Shared by every size
  [54, "One chat in every size: saved about a second after each change; this browser's copy if the server can't be reached", "same", "same", () => has(PANEL, "useAskArgusChats(businessId)") && has(PAGE, "useAskArgusChats(businessId)") && SESSION.length > 0],
  [55, "The old shared conversation kept as one chat, Ask IDA history", "same", "same", () => has(PANEL, "importSharedConversation") && has(CHATS, "history")],
  [56, "Light only (the Portal has no dark mode)", "light now, dark with the whole Portal later (question 7, Recommended)", "same", () => !/\sdark:[a-z]/.test(PANEL + WORK + NEEDS)],
  // Phone
  [57, "The chat is the whole screen with Full page and Close; no chat list inside it", "whole-screen chat with Chats (search, Needs you, projects, chats) and a Show work screen", "changed", () => has(PANEL, 'data-ida-phone="list"') && has(PANEL, 'data-ida-phone="work"') && has(PANEL, 'data-ida-phone="needs"') && has(PANEL, "data-ida-search") && has(PANEL, 'onShowWork={isPhone ? () => setPhone("work") : null}')],
];

test("57 rows, as the mockup's table marks them: 40 the same, 10 changed, 6 new, 1 dropped only with Brandon's yes (kept until then)", () => {
  assert.equal(ROWS.length, 57);
  assert.deepEqual(ROWS.map((r) => r[0]), Array.from({ length: 57 }, (_, i) => i + 1));
  const n = (k) => ROWS.filter((r) => r[3] === k).length;
  // The mockup's summary line says 37 / 12 / 7 / 1, but its own table marks 39 same, 11 changed (1, 4, 11, 12,
  // 13, 14, 30, 31, 41, 56, 57), 6 new (18, 23, 24, 51, 52, 53) and 1 drop: the table is the contract. Row 56
  // is built as question 7's Recommended answer (light now), so it reads "same" here.
  assert.deepEqual({ same: n("same"), changed: n("changed"), new: n("new"), kept: n("kept") }, { same: 40, changed: 10, new: 6, kept: 1 });
});

test("GUARD every feature of today's Ask IDA is on the new screens (Gate D: blocks the switch while a row is missing)", () => {
  const missing = ROWS.filter((r) => !r[4]()).map((r) => `row ${r[0]}: ${r[1]} -> ${r[2]}`);
  assert.deepEqual(missing, []);
});

test("row 6 is not retired: the small chat still opens, docks with Panel and opens the full chat, behind the switch", () => {
  assert.match(PANEL, /: \{ bottom: "calc\(1\.25rem \+ var\(--iadm-tabbar-h, 0px\) \+ 58px\)", width: 380, height: 600/);
  assert.match(BOT, /const showBubble = \(size === "closed" \|\| \(size === "small" && !isPhone\)\)/, "the bubble stays under the small chat and closes it");
});
