// Ask IDA pass 5, 8 Dec 2026 (Codex r3 on the review site, goals below 4 of 5). What this file holds the Portal to:
//   history   only a conversation that STARTED before 9 Nov 2026 is "Ask IDA history"; a newer one is never filed under
//             that name, and the ones filed by mistake leave the list (the list held 40 of them, one per fresh browser)
//   schedule  ?day=YYYY-MM-DD opens the Schedule on that day (IDA links an overbooked day)
//   forecast  Dates: Next quarter, and ?dates= opens the report on the dates IDA's answer used
//   rewrite   "Still writing (N s)..." says a rewrite takes about a minute; past 90 s, that the owner can leave
//   words     IDA waits for your OK before it sends, posts or changes anything; it never says it charges
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EMPTY_STATE, SHARED_HISTORY_TITLE, LEGACY_SHARED_HISTORY_TITLE, chatsShown, deleteChat, isSharedEra, newChat, withoutMisfiledHistory } from "../src/lib/askArgus.ts";
import { historyChatId, importSharedConversation, withSharedHistory } from "../src/lib/argusDoChats.ts";
import { createChatSession } from "../src/lib/askArgusSession.ts";
import { dayFromSearch } from "../src/lib/scheduleDayLink.ts";
import { DATE_RANGES, dateRange, datesFromSearch } from "../src/lib/salesForecast.ts";
import { rewriteWaitWords } from "../src/lib/ownerWords.ts";
import { DO_INTRO, businessWhereAsk, readPart, shownBullets } from "../src/lib/argusDo.ts";
import { usedWords } from "../src/lib/contentState.ts";
import { normalizePlanItems } from "../src/lib/agentKnowledge.ts";
import { docRows, draftDocStatus } from "../src/lib/chatDocuments.ts";
import { ABOUT_WORDS } from "../src/lib/askArgusBubble.ts";

/* ── Ask IDA history ────────────────────────────────────────────────────── */

const historyChat = (s, conv, firstAt, title = SHARED_HISTORY_TITLE) => {
  const made = withSharedHistory(s, { conversationId: conv, firstAt, lastAt: firstAt }, firstAt);
  return { ...made, chats: made.chats.map((c) => (c.id === historyChatId(conv) ? { ...c, title } : c)) };
};

test("only a conversation that started before 9 Nov 2026 is the old shared one", () => {
  assert.equal(isSharedEra("2026-11-06T15:00:00Z"), true);
  assert.equal(isSharedEra("2026-11-08T23:59:59Z"), true);
  assert.equal(isSharedEra("2026-11-09T00:00:00Z"), false);
  assert.equal(isSharedEra("2026-12-08T20:00:00Z"), false);
  assert.equal(isSharedEra(null), false);
  assert.equal(isSharedEra("not a date"), false);
});

test("the Ask IDA history chats filed by mistake leave the list (remembered as deleted); the real one and every other chat stay", () => {
  let s = newChat(EMPTY_STATE, { id: "own", now: "2026-12-08T10:00:00Z", doer: true, title: "Who owes me money?" });
  s = historyChat(s, "conv-old", "2026-11-06T15:00:00Z");
  s = historyChat(s, "conv-legacy", "2026-11-05T15:00:00Z", LEGACY_SHARED_HISTORY_TITLE);
  s = historyChat(s, "conv-new-1", "2026-12-08T18:00:00Z");
  s = historyChat(s, "conv-new-2", "2026-12-08T19:00:00Z", LEGACY_SHARED_HISTORY_TITLE);
  const out = withoutMisfiledHistory(s);
  assert.deepEqual(out.chats.map((c) => c.id).sort(), ["own", historyChatId("conv-old"), historyChatId("conv-legacy")].sort());
  assert.ok(out.deleted.includes(historyChatId("conv-new-1")) && out.deleted.includes(historyChatId("conv-new-2")), "never brought back by another browser's copy");
  assert.equal(withoutMisfiledHistory(out), out, "the same state when there are none");
  // A chat opened by its link (Connect your AI) has the server's own name: it stays.
  const linked = { ...s, chats: [{ ...s.chats[0], id: historyChatId("conv-linked"), title: "Connected AI (Claude), Dec 8", created_at: "2026-12-08T10:00:00Z" }] };
  assert.equal(withoutMisfiledHistory(linked).chats.length, 1);
  assert.equal(deleteChat(s, "own").chats.some((c) => c.id === "own"), false);
});

const memStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const sessionOf = () => {
  let state = EMPTY_STATE;
  return { whenLoaded: async () => undefined, get: () => ({ state }), update: (fn) => { state = fn(state); } };
};

test("a fresh browser never files the person's newest conversation as Ask IDA history; an old one still comes in once", async () => {
  const newer = sessionOf();
  const api = (at) => ({ conversation: async () => ({ conversationId: "conv-x", turns: [{ from: "you", text: "Show them again.", at }], decisions: {}, cards: {} }) });
  assert.equal(await importSharedConversation({ businessId: "b1", api: api("2026-12-08T20:00:00Z"), session: newer, storage: memStorage() }), false);
  assert.equal(newer.get().state.chats.length, 0, "no chat added");
  const older = sessionOf();
  assert.equal(await importSharedConversation({ businessId: "b2", api: api("2026-11-06T15:00:00Z"), session: older, storage: memStorage() }), true);
  assert.equal(older.get().state.chats[0].title, SHARED_HISTORY_TITLE);
});

test("the session drops the misfiled chats on its first read and saves the cleaned list", async () => {
  let s = historyChat(EMPTY_STATE, "conv-new", "2026-12-08T18:00:00Z");
  s = newChat(s, { id: "own", now: "2026-12-08T10:00:00Z" });
  const saved = [];
  const api = { ready: true, load: async () => ({ data: { state: s, version: 3 } }), save: async (state, version) => { saved.push(state); return { data: { version: version + 1 } }; } };
  const cache = { read: () => ({ state: EMPTY_STATE, imported: true, pending: false }), write: () => undefined };
  const timers = { set: (fn) => { fn(); return 1; }, clear: () => undefined };
  const session = createChatSession({ businessId: "b1", storage: memStorage(), cache, timers, delayMs: 0 });
  session.start(api);
  await session.whenLoaded();
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(session.get().state.chats.map((c) => c.id), ["own"]);
  assert.ok(saved.length >= 1 && saved[saved.length - 1].chats.every((c) => c.id === "own"), "the cleaned list is saved");
});

/* ── the Schedule on a day, the forecast on a quarter ───────────────────── */

test("?day= opens the Schedule on that day; anything else is no day", () => {
  assert.equal(dayFromSearch("?day=2026-12-15"), "2026-12-15");
  assert.equal(dayFromSearch("day=2026-12-15&x=1"), "2026-12-15");
  for (const bad of ["", "?day=", "?day=2026-13-01", "?day=2026-02-30", "?day=tomorrow", "?date=2026-12-15"]) assert.equal(dayFromSearch(bad), null, bad);
  const page = readFileSync(new URL("../src/pages/oliver/OliverSchedulePage.tsx", import.meta.url), "utf8");
  assert.match(page, /initialDay=\{askedDay\}/, "the page hands the day to the grid");
  const grid = readFileSync(new URL("../src/components/UnifiedCalendarGrid.tsx", import.meta.url), "utf8");
  assert.match(grid, /useState<string \| null>\(startDay\)/, "the grid opens that day's calendar");
});

test("Dates: Next quarter is the quarter after this one; ?dates= picks a known choice, else Next 90 days", () => {
  assert.ok(DATE_RANGES.some((d) => d.key === "nextquarter" && d.label === "Next quarter"));
  assert.deepEqual(dateRange("nextquarter", new Date(2026, 11, 8)), { from: "2027-01-01", to: "2027-03-31" });
  assert.deepEqual(dateRange("nextquarter", new Date(2027, 1, 10)), { from: "2027-04-01", to: "2027-06-30" });
  assert.equal(datesFromSearch("?dates=nextquarter"), "nextquarter");
  assert.equal(datesFromSearch("?dates=all"), "all");
  assert.equal(datesFromSearch("?dates=lol"), "next90");
  assert.equal(datesFromSearch(""), "next90");
});

/* ── list cards: the waiting list and this month's posts ────────────────── */

test("a show card marked list keeps the mark (show only); its pieces are document cards, a first draft one too", () => {
  const base = { type: "content_action", id: "c1", month: "2026-12", roles: ["arion.blog"], action: "show", items: ["00000000-0000-4000-8000-000000000001"], refs: ["D1"], words: "Here they are" };
  assert.equal(readPart({ ...base, list: true }).list, true);
  assert.equal(readPart(base).list, undefined);
  assert.equal(readPart({ ...base, action: "write", list: true }).list, undefined);
  const rows = [
    { item_id: "a", status: "drafted", draft_status: "pending", topic: "A", draft_body: "x" },
    { item_id: "b", status: "questions", topic: "Snow mold", first_draft: "First draft words", questions: [] },
    { item_id: "c", status: "questions", topic: "Empty", first_draft: "" },
    { item_id: "d", status: "planned", topic: "Topic only" },
  ];
  const docs = docRows(rows);
  assert.deepEqual(docs.map((d) => d.item_id), ["a", "b"]);
  assert.equal(docs[1].draft_body, "First draft words", "the first draft is what Preview shows");
  assert.deepEqual(draftDocStatus({ status: "questions", draft_status: null, planned_at: null, published_at: null }, null), { words: "First draft, waiting for your notes and answers", tone: "wait" });
  const card = readFileSync(new URL("../src/components/argus/knowledge/ContentActionCard.tsx", import.meta.url), "utf8");
  assert.match(card, /drafts=\{\(listOnly \? docRows\(shown\)/, "a list card's document cards include first drafts");
  assert.match(card, /act === "show" && !listOnly && shown\.filter/, "a list card draws no article");
  assert.match(card, /!asks && act !== "answer" && !listOnly && asking\[0\] && \(/, "a list card draws no questions form");
});

/* ── what the rewrite left out from the notes ───────────────────────────── */

test("the new version says what the writer left out from the notes, beside what it used", () => {
  const left = "Left out from your notes: the fall aeration special, because it is not in your approved offers.";
  assert.equal(usedWords({ notes: "Make it shorter and mention our fall aeration special.", questions: [{ a: "x" }, { a: null }], draft_left_out: left }), `Rewritten with your notes and 1 of 2 answers (used). ${left.replace("in your approved offers", "in the offers you allow")}`, "ask-ida-pass9-1209: plain words, never the approved offers list");
  assert.equal(usedWords({ notes: "n", questions: [] }), "Rewritten with your notes (used).");
  const [row] = normalizePlanItems({ data: { items: [{ id: "00000000-0000-4000-8000-000000000001", item_id: "00000000-0000-4000-8000-000000000001", topic: "t", status: "drafted", draft_left_out: left }] } }, "arion.blog");
  assert.equal(row?.draft_left_out ?? null, left);
});

/* ── the owner's words: tabs, and the first draft in the Documents pane ─── */

test("the first draft, then the notes and the questions on ONE view (two tabs, the draft first); every part stays on the page", () => {
  const box = readFileSync(new URL("../src/components/argus/knowledge/ContentPlanChatCard.tsx", import.meta.url), "utf8");
  assert.match(box, /useState<"draft" \| "words">\(folded \? "words" : "draft"\)/);
  assert.match(box, /<section aria-label=\{OWNER_WORDS\.draftHead\} hidden=\{tab !== "draft"\} data-plan-first-draft>/);
  // The notes box and the questions are both inside the one hidden-or-shown view (ask-ida-pass7-1209: notes then answers is one step).
  assert.match(box, /<div hidden=\{tab !== "words"\} className="space-y-2" data-plan-words>[\s\S]*data-plan-notes[\s\S]*data-plan-question-list/);
  assert.match(box, /`2\. \$\{OWNER_WORDS\.wordsHead\} \(\$\{filled\} of \$\{qs\.length\} answered/);
});

test("a first draft waiting for notes is listed in the Documents pane (Preview there), never drawn twice in the chat", () => {
  const card = readFileSync(new URL("../src/components/argus/knowledge/ContentActionCard.tsx", import.meta.url), "utf8");
  assert.match(card, /paneOnly=\{listOnly \? \[\] : docRows\(shown\)\.filter\(\(i\) => i\.status === "questions"\)/);
  const docs = readFileSync(new URL("../src/components/argus/knowledge/DraftDocs.tsx", import.meta.url), "utf8");
  assert.match(docs, /const pane = useChatDocs\(paneDocs\);/);
  assert.match(docs, /\{drafts\.map\(\(\{ item \}, i\) => \(/, "only the written drafts are cards in the chat");
  const reader = readFileSync(new URL("../src/components/argus/knowledge/DraftReader.tsx", import.meta.url), "utf8");
  assert.match(reader, /item\.owner_input && !approved && item\.status === "drafted" \? "Rewritten with your answers · "/, "a first draft is never 'Rewritten'");
});

/* ── a long chat list ───────────────────────────────────────────────────── */

test("the chat list shows the newest 15 (and the open chat), then Show N older chats; a search shows every match", () => {
  const list = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}` }));
  assert.deepEqual(chatsShown(list, { all: false, searching: false, activeId: null }).map((c) => c.id), list.slice(0, 15).map((c) => c.id));
  assert.deepEqual(chatsShown(list, { all: false, searching: false, activeId: "c30" }).map((c) => c.id), [...list.slice(0, 15).map((c) => c.id), "c30"]);
  assert.equal(chatsShown(list, { all: true, searching: false, activeId: null }).length, 40);
  assert.equal(chatsShown(list, { all: false, searching: true, activeId: null }).length, 40);
  assert.equal(chatsShown(list.slice(0, 16), { all: false, searching: false, activeId: null }).length, 16);
  const page = readFileSync(new URL("../src/pages/argus/AskArgusPage.tsx", import.meta.url), "utf8");
  assert.match(page, /chatsShown\(others, \{ all: allChats, searching: !!query\.trim\(\), activeId \}\)\.map\(chatButton\)/);
  assert.match(page, /`Show \$\{others\.length - CHATS_SHOWN\} older chats`/);
});

/* ── a long permission card ─────────────────────────────────────────────── */

test("a permission card with more than six lines shows five, then Show all N; six or fewer all show", () => {
  const twelve = Array.from({ length: 12 }, (_, i) => `#INV-${i + 1}`);
  assert.deepEqual(shownBullets(twelve, false), twelve.slice(0, 5));
  assert.deepEqual(shownBullets(twelve, true), twelve);
  assert.deepEqual(shownBullets(twelve.slice(0, 6), false), twelve.slice(0, 6));
  const parts = readFileSync(new URL("../src/components/argus/do/ArgusDoParts.tsx", import.meta.url), "utf8");
  assert.match(parts, /shownBullets\(split\.plain, allLines \|\| EVERY_LINE\.has\(request\.kind\)\)/);
  assert.match(parts, /`Show all \$\{split\.plain\.length\}`/);
});

/* ── a where-question about a place stays IDA Basic's ───────────────────── */

test("'Where do I tell you what my business does ...' asks for a place (IDA Basic); 'Where is my money going?' is IDA's", () => {
  assert.equal(businessWhereAsk("where do I tell you what my business does and who I work for"), false);
  assert.equal(businessWhereAsk("Where can I see my invoices?"), false);
  assert.equal(businessWhereAsk("Where is my money going?"), true);
  assert.equal(businessWhereAsk("Where are my leads coming from?"), true);
});

/* ── rewrite feedback and the words ─────────────────────────────────────── */

test("a rewrite's wait says about a minute; past 90 seconds, that it is taking longer and the owner can leave", () => {
  assert.equal(rewriteWaitWords(39), "39 s so far. A rewrite usually takes under a minute. It shows here when it's done.");
  assert.match(rewriteWaitWords(91), /^It's taking longer than usual\. You can leave this chat: the new version shows here, and in Needs you, when it's done\.$/);
  const card = readFileSync(new URL("../src/components/argus/knowledge/ContentActionCard.tsx", import.meta.url), "utf8");
  assert.match(card, /\{rewriteWaitWords\(seconds\)\}/, "the card says it under Still writing");
});

test("IDA waits for your OK before it sends, posts or changes anything; it never says it charges", () => {
  assert.equal(DO_INTRO, "Ask about your business, or ask me to do something. I wait for your OK before I send, post or change anything.");
  assert.match(ABOUT_WORDS, /Anything that sends, posts or changes something waits for your OK on a card first, and IDA never charges a card\.$/);
  for (const f of ["../src/help/howto/ask-ida.ts", "../src/journeys/askIdaJourney.ts", "../src/components/argus/do/ArgusDoChat.tsx", "../src/lib/askIda.ts", "../src/pages/argus/AskArgusPage.tsx"]) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.doesNotMatch(src, /sends, posts,? (or )?charges|post or charge|posts, charges/, f);
  }
});

/* ── the invoice logo is in Business Setup ─────────────────────────────── */

test("'I can't find where to change my invoice logo' opens Business Setup first (the logo is there), never only Document Design", async () => {
  const { matchIntent } = await import("../src/components/argus/argusIntents.ts");
  const { searchJourneySteps } = await import("../src/journeys/index.ts");
  const { brandHelpWords } = await import("../src/help/brandHelpWords.ts");
  const { BRAND } = await import("../src/config/brand.ts");
  const AA = await import("../src/lib/askArgus.ts");
  const idx = brandHelpWords(JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8")), BRAND.platformShortName);
  const deps = { matchIntent, searchSteps: searchJourneySteps, help: { index: idx, features: null, flowNames: [], owns: undefined }, turns: [] };
  for (const m of ["I can't find where to change my invoice logo.", "how do I change my invoice logo"]) {
    const l = AA.routeLocally(m, false, deps);
    assert.equal((l.message?.pages || [])[0]?.route, "/app/services/oliver_settings", m);
  }
});
