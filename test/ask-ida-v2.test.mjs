// test/ask-ida-v2.test.mjs - Ask IDA v2 (MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026 with each question's
// Recommended answer), the pure parts:
//   A  question 1: the bubble opens the bigger panel; the small chat only by the person's switch
//   B  question 3: Needs you, everything waiting (chats, agents, workflows), its store and its failures
//   C  question 4: How IDA did this (looked at, the chat's use, the rules) and LUMEN's new fields read
//   D  question 5: Search chats (names, kept words, a doer chat's questions, this page's conversations)
//   E  question 8 and the words: Recent, Open full chat, 460 wide
// Tests named GUARD were broken on purpose to see them go red (the build report lists the mutants).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bubbleOpens } from "../src/components/argus/ArgusChatbot.tsx";
import {
  FULL_PAGE_LABEL, PANEL_LISTS, PANEL_WIDTH, SMALL_CHAT_LABEL, searchChats,
} from "../src/lib/askIda.ts";
import { ASKS_KEPT, EMPTY_STATE, keepAsk, newChat, touchChat } from "../src/lib/askArgus.ts";
import {
  agentItems, agoWords, chatItems, countsOf, createNeedsStore, filterLabel, productOfFlow, workflowItems,
} from "../src/lib/idaNeedsYou.ts";
import {
  chatLookedAt, chatUsage, keptChatUsage, kindsOfTurns, lookedAtOfParts, lookedAtOfSources, lookedLine, productOfSource,
  rulesFollowed, shareWordsOf, usageLines,
} from "../src/lib/idaWork.ts";
import { createArgusDoApi, doEmptyStarts, readAnswer, readConversation, readPart, readWaiting } from "../src/lib/argusDo.ts";
import { addUsage, createDoStore } from "../src/lib/argusDoStore.ts";
import { PREFERENCE_DEFAULTS } from "../src/lib/userPreferences.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const NOW = new Date("2026-11-16T15:00:00Z");
const REQ = (id, over = {}) => ({ id, kind: "send.campaign", tool: "schedule_campaign", title: `Send "Snow routes are open" to 42 people?`, bullets: [], previews: [], usageText: "Uses about 0.1% of this month's AI usage.", undoText: "", alwaysLabel: "Always allow up to 50 people", limit: null, ...over });

describe("A. question 1: one press opens the bigger panel", () => {
  test("GUARD the bubble opens the panel; only the person's switch makes it the small chat", () => {
    assert.equal(bubbleOpens(false), "panel");
    assert.equal(bubbleOpens(true), "small");
    assert.equal(PREFERENCE_DEFAULTS["askIda.smallChatFirst"], false, "off unless the person turns it on");
    const bot = read("src/components/argus/ArgusChatbot.tsx");
    assert.match(bot, /usePreference\("askIda\.smallChatFirst"\)/);
    assert.match(bot, /chatSize\.set\(size === "closed" \? opens : "closed"\)/);
  });
  test("the switch is on Settings > IDA > How IDA works for you, in plain words", () => {
    const page = read("src/pages/ida/IdaSettingsPage.tsx");
    assert.match(page, /<SmallChatRow \/>/);
    assert.match(page, /usePreference\("askIda\.smallChatFirst"\)/);
    assert.match(page, /data-pref="askIda\.smallChatFirst"/);
    assert.equal(SMALL_CHAT_LABEL, "Open a small chat first");
  });
});

describe("B. question 3: Needs you, everything waiting for your OK", () => {
  const chats = [{ id: "c1", title: "Open snow season", do_conversation_id: "conv-1" }];
  const card = (id, at, over = {}) => ({ id, conversationId: "conv-1", createdAt: at, product: "spark", kind: "send.campaign", request: REQ(id), ...over });
  test("agoWords: just now, minutes, hours, yesterday, days", () => {
    assert.equal(agoWords("2026-11-16T14:59:40Z", NOW), "just now");
    assert.equal(agoWords("2026-11-16T14:48:00Z", NOW), "12 min ago");
    assert.equal(agoWords("2026-11-16T13:00:00Z", NOW), "2 h ago");
    assert.equal(agoWords("2026-11-15T13:00:00Z", NOW), "yesterday");
    assert.equal(agoWords("2026-11-12T13:00:00Z", NOW), "4 days ago");
    assert.equal(agoWords(null, NOW), "");
  });
  test("from your chats: newest first, named by the chat it was asked in; a card from no chat says so", () => {
    const items = chatItems([card("r1", "2026-11-16T13:00:00Z"), card("r2", "2026-11-16T14:00:00Z", { conversationId: "conv-x", product: null, kind: "helpers.turn_on", request: REQ("r2", { kind: "helpers.turn_on", tool: "turn_on_helper", title: "Turn on the Friday watch?" }) })], chats, NOW);
    assert.deepEqual(items.map((i) => i.key), ["chat:r2", "chat:r1"]);
    assert.equal(items[1].source, `Chat "Open snow season" · 2 h ago`);
    assert.equal(items[1].title, `Send "Snow routes are open" to 42 people`, "the card's question, as a line");
    assert.equal(items[1].action.chatId, "c1");
    assert.equal(items[0].source, "Asked of IDA · 1 h ago");
    assert.equal(items[0].product, "argus", "a helper is ARGUS's, from its tool when the server names no product");
  });
  test("from your agents: Review opens the role's Needs you; the row's own page is offered", () => {
    const items = agentItems([{ source: "arion", id: "d1", agent: "arion", agent_label: "Social Marketing agent", product: "arion", kind: "proposal", summary: "3 posts for next week are drafted", detail: { subject: "Frost is coming" }, job_key: "arion.social", proposed_at: "2026-11-16T12:00:00Z", links: [{ label: "Open in Social Content", href: "/app/services/arion_social" }] }], NOW);
    assert.equal(items[0].from, "agent");
    assert.equal(items[0].product, "arion");
    assert.equal(items[0].source, "Social Marketing agent · 3 h ago");
    assert.equal(items[0].sub, `"Frost is coming"`);
    assert.equal(items[0].action.kind, "review");
    assert.match(items[0].action.href, /^\/app\/services\/argus_agent_arion\?role=arion\.social/);
    assert.deepEqual([items[0].action.openHref, items[0].action.openLabel], ["/app/services/arion_social", "Open in Social Content"]);
  });
  test("from workflows: a send-day card (Send them), a decision step (Approve), a held website chat step (Send it now)", () => {
    const flow = { flow_id: "f1", name: "Late invoices", tags: ["oliver"] };
    const items = workflowItems([
      { kind: "approval", flow, approval_id: "a1", send_day: "2026-11-17", held_runs: 4, people: [{ flow_run_id: "x", contact_id: 1, name: "Okafor", first_name: null, last_name: null, company: null }] },
      { kind: "draft", flow, run_id: "run-1", person: "Lee", step: "Ask me first", sentence: null, since: "2026-11-16T14:00:00Z", decision: true },
      { kind: "draft", flow, run_id: "run-2", person: null, step: "A step", sentence: null, since: null },
    ], [{ kind: "held", run_id: "h1", workflow_name: "Website chat", lead_id: 9, visitor_name: "Ruiz", action_label: "a quote", waiting_since: "2026-11-16T14:30:00Z", summary_plain: null }], NOW);
    assert.deepEqual(items.map((i) => i.action.kind), ["approval", "decision", "open", "held"]);
    assert.equal(items[0].title, "4 emails are held for your OK (2026-11-17)");
    assert.equal(items[0].source, `Workflow "Late invoices" · send day`);
    assert.equal(items[0].product, "oliver", "the flow's tag names its product");
    assert.equal(productOfFlow(["journeys"]), "argus", "else ARGUS (automations)");
    assert.equal(items[3].title, "Ruiz asked for a quote. It's waiting for you.");
  });
  test("the counts and the filters' words (All 4, From your chats 2 ...)", () => {
    const items = [...chatItems([card("r1", null), card("r2", null)], chats, NOW), { key: "x", from: "agent" }, { key: "y", from: "workflow" }];
    const counts = countsOf(items);
    assert.deepEqual(counts, { all: 4, chat: 2, agent: 1, workflow: 1 });
    assert.deepEqual(["all", "chat", "agent", "workflow"].map((k) => filterLabel(k, counts)), ["All 4", "From your chats 2", "From your agents 1", "From workflows 1"]);
  });
  test("GUARD the store: every source read together; a source that fails says so in its own line, never a silent empty list", async () => {
    const store = createNeedsStore();
    await store.load({
      waiting: async () => { throw new Error("down"); },
      agents: async () => ({ rows: [], failures: ["We couldn't load what's waiting from OLIVER. Try again."] }),
      flows: async () => ({ items: [], failed: 2 }),
      chatWorkflows: async () => [{ kind: "held", run_id: "h1", workflow_name: "Website chat", lead_id: null, visitor_name: null, action_label: "a quote", waiting_since: null, summary_plain: null }],
      chats: () => [],
    });
    const s = store.get();
    assert.equal(s.loaded, true);
    assert.equal(s.counts.all, 1, "what could be read is listed");
    assert.deepEqual(s.failures, [
      "What your chats are waiting on could not be read just now.",
      "We couldn't load what's waiting from OLIVER. Try again.",
      "2 workflows could not be read, so they are not in this list.",
    ]);
  });
  test("GUARD an answer: busy while it goes, its words kept on the row, then the list read again; a second press waits", async () => {
    const store = createNeedsStore();
    let reads = 0;
    const r = { waiting: async () => { reads += 1; return []; }, agents: async () => ({ rows: [], failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] };
    await store.load(r);
    let release;
    const p = store.act(r, "chat:r1", () => new Promise((res) => { release = res; }));
    assert.equal(store.get().busy, "chat:r1");
    await store.act(r, "chat:r2", async () => ({ ok: true, words: "no" }));
    assert.equal(store.get().said["chat:r2"], undefined, "one answer at a time");
    release({ ok: true, words: "You allowed it once." });
    await p;
    assert.deepEqual(store.get().said["chat:r1"], { ok: true, words: "You allowed it once." });
    assert.equal(store.get().busy, null);
    assert.equal(reads, 2, "read again after the answer");
    await store.act(r, "chat:r3", async () => { throw new Error("That did not go through."); });
    assert.deepEqual(store.get().said["chat:r3"], { ok: false, words: "That did not go through." });
  });
  test("a fresh list is not read again when the list is opened within a minute", async () => {
    const store = createNeedsStore();
    let reads = 0;
    const r = { waiting: null, agents: async () => { reads += 1; return { rows: [], failures: [] }; }, flows: null, chatWorkflows: async () => [], chats: () => [] };
    await store.load(r);
    await store.load(r, 60_000);
    assert.equal(reads, 1);
    await store.load(r, 0);
    assert.equal(reads, 2);
  });
  test("GET /argus/do/waiting is read; a row without a card the Portal can draw is left out", async () => {
    const rows = readWaiting({ data: { rows: [{ id: "a", conversationId: "conv-1", createdAt: "2026-11-16T13:00:00Z", product: "spark", kind: "send.campaign", request: REQ("a") }, { id: "b", request: { id: "b" } }] } });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].conversationId, "conv-1");
    const calls = [];
    const api = createArgusDoApi({ get: async (p) => { calls.push(p); return { data: { rows: [] } }; }, post: async () => ({}), put: async () => ({}) });
    await api.waiting();
    assert.deepEqual(calls, ["/api/v1/argus/do/waiting"]);
  });
});

describe("C. question 4: How IDA did this", () => {
  const SRC = { type: "sources", text: "From: SPARK > Sales forecast, Insights > Intelligence > Cash Forecast (OLIVER), Your customers by stage", items: [
    { source: "SPARK > Sales forecast", href: "/app/services/spark_sales_forecast", label: "Open the Sales forecast" },
    { source: "Insights > Intelligence > Cash Forecast (OLIVER)", href: "javascript:alert(1)", label: "x" },
    { source: "Your customers by stage", href: null, label: null },
  ] };
  test("GUARD LUMEN's sources items are read; a page that is not a Portal path is never a link", () => {
    const p = readPart(SRC);
    assert.equal(p.items[1].href, null);
    assert.equal(p.items[0].href, "/app/services/spark_sales_forecast");
    assert.deepEqual(readPart({ type: "sources", text: "From: x" }), { type: "sources", text: "From: x" }, "an older server's line reads as before");
    assert.equal(readPart({ type: "done", summary: "Sent.", links: [], undo: null, kind: "send.campaign" }).kind, "send.campaign");
    assert.equal(readAnswer({ data: { turn: { parts: [] }, usage: { percentOfMonth: 18, costUsd: 0.01, ofMonth: 0.12 } } }).usage.ofMonth, 0.12);
    assert.deepEqual(readConversation({ data: { turns: [], usage: { freeAnswers: 2, advancedAnswers: 3, ofMonth: 0.4 } } }).usage, { freeAnswers: 2, advancedAnswers: 3, ofMonth: 0.4 });
    assert.equal(readConversation({ data: { turns: [] } }).usage, null);
  });
  test("what one answer looked at: the items, each with its product; an older answer's From line read name by name", () => {
    const items = lookedAtOfParts([readPart(SRC)]);
    assert.deepEqual(items.map((i) => [i.source, i.product, i.href]), [
      ["SPARK > Sales forecast", "spark", "/app/services/spark_sales_forecast"],
      ["Insights > Intelligence > Cash Forecast (OLIVER)", "oliver", null],
      ["Your customers by stage", null, null],
    ]);
    assert.deepEqual(lookedAtOfParts([{ type: "sources", text: "From: OLIVER > Invoices, STELLA > Inbox" }]).map((i) => i.product), ["oliver", "stella"]);
    assert.equal(productOfSource("x", "/app/services/stella_ledger_inbox"), "stella", "the page first");
  });
  test("the line on an answer: up to three named, else a count with the products", () => {
    const items = lookedAtOfParts([readPart(SRC)]);
    assert.equal(lookedLine(items), "Looked at: SPARK > Sales forecast, Insights > Intelligence > Cash Forecast (OLIVER), Your customers by stage");
    const four = [...items, { source: "STELLA > Inbox", href: null, label: null, product: "stella" }];
    assert.equal(lookedLine(four), "Looked at: 4 things in SPARK, OLIVER and STELLA");
    assert.equal(lookedLine([]), null);
  });
  test("the chat's list: every thing once, a later answer naming the page fills it in", () => {
    const turns = [
      { from: "argus", parts: [{ type: "sources", text: "From: OLIVER > Invoices" }] },
      { from: "you", text: "x" },
      { from: "argus", parts: [{ type: "sources", text: "From: OLIVER > Invoices", items: [{ source: "OLIVER > Invoices", href: "/app/services/oliver_invoices", label: "Open Invoices" }] }] },
    ];
    assert.deepEqual(chatLookedAt(turns).map((i) => [i.source, i.href]), [["OLIVER > Invoices", "/app/services/oliver_invoices"]]);
    assert.deepEqual(lookedAtOfSources([{ title: "A web page", url: "https://x.example", route: null, kind: "web" }])[0].web, true);
  });
  test("GUARD what the chat used: the server's count plus the free help answers here; never credits", () => {
    const entries = [{ from: "you" }, { from: "help" }, { from: "argus" }, { from: "help" }];
    assert.deepEqual(chatUsage(entries, { freeAnswers: 1, advancedAnswers: 3, ofMonth: 0.4 }), { freeAnswers: 3, advancedAnswers: 3, ofMonth: 0.4 });
    assert.deepEqual(chatUsage(entries, null), { freeAnswers: 2, advancedAnswers: 0, ofMonth: null }, "an older server: the share is not known");
    const lines = usageLines({ freeAnswers: 2, advancedAnswers: 3, ofMonth: 0.4 });
    assert.deepEqual(lines, { basic: "IDA Basic · 2 answers, free", advanced: "IDA Advanced · 3 jobs, about 0.4% of this month's AI usage" });
    assert.equal(usageLines({ freeAnswers: 1, advancedAnswers: 0, ofMonth: 0 }).advanced, "IDA Advanced · no jobs yet, nothing used");
    assert.equal(shareWordsOf(0.03), "less than 0.1%");
    assert.equal(shareWordsOf(null), "some");
    for (const w of Object.values(lines)) assert.doesNotMatch(w, /credit/i);
    assert.deepEqual(keptChatUsage([{ from: "argus", credits: 4 }, { from: "argus" }, { from: "you" }]), { freeAnswers: 1, advancedAnswers: 1, ofMonth: null });
  });
  test("GUARD each answer adds its use: a share of the month is IDA Advanced, none is free", () => {
    let u = { freeAnswers: 0, advancedAnswers: 0, ofMonth: 0 };
    u = addUsage(u, { percentOfMonth: 18, costUsd: 0, ofMonth: 0 });
    u = addUsage(u, { percentOfMonth: 18.2, costUsd: 0.01, ofMonth: 0.25 });
    u = addUsage(u, { percentOfMonth: 18.3, costUsd: 0.01, ofMonth: 0.15 });
    assert.deepEqual(u, { freeAnswers: 1, advancedAnswers: 2, ofMonth: 0.4 });
    assert.equal(addUsage(null, { percentOfMonth: 1, costUsd: 0, ofMonth: 1 }), null, "not known stays not known");
  });
  test("rules IDA followed: the kinds the chat touched, with the business's mode, else the default", () => {
    const turns = [{ from: "argus", parts: [{ type: "permission", request: REQ("r1") }, { type: "done", summary: "x", links: [], undo: null, ok: true, kind: "helpers.turn_on" }] }, { from: "argus", parts: [{ type: "permission", request: REQ("r2") }] }];
    const kinds = kindsOfTurns(turns);
    assert.deepEqual(kinds, ["send.campaign", "helpers.turn_on"]);
    assert.deepEqual(rulesFollowed(kinds, [{ kind: "helpers.turn_on", label: "Turn helpers on or off (follow-ups, reminders)", mode: "never" }]).map((r) => r.words), [
      "Send campaigns: Ask first",
      "Turn helpers on or off: Never on its own",
    ]);
  });
  test("the empty chat's starts name the page you are on, then IDA's examples, then I'm stuck", () => {
    assert.deepEqual(doEmptyStarts("Home").map((s) => s.label), ["How does Home work?", "What are my projected sales next quarter?", "Chase my late invoices", "Write this month's blog posts", "I'm stuck"]);
    assert.deepEqual(doEmptyStarts(null).map((s) => s.label), ["What are my projected sales next quarter?", "How can we increase sales?", "Chase my late invoices", "Write this month's blog posts", "I'm stuck"]);
  });
  test("an answer given in Needs you shows in its chat when the chat is open on this page (and only then)", () => {
    const s = createDoStore("conv-1");
    s.answeredElsewhere("r1", "allow_once", null, [{ type: "done", summary: "Sent.", links: [], undo: null, ok: true }]);
    assert.equal(s.get().entries.length, 0, "a chat not read yet reads the answer back from the server");
  });
});

describe("D. question 5: Search chats", () => {
  const chats = [
    { id: "a", title: "Open snow season", messages: [], asks: ["Tell last year's snow customers routes are open"] },
    { id: "b", title: "Who owes me money?", messages: [{ text: "Okafor owes $420 for aeration" }] },
    { id: "c", title: "Café specials", messages: [] },
  ];
  test("GUARD every word typed, in any order and case, in the name, the kept words or the questions asked", () => {
    assert.deepEqual(searchChats(chats, "").map((c) => c.id), ["a", "b", "c"]);
    assert.deepEqual(searchChats(chats, "CUSTOMERS snow").map((c) => c.id), ["a"]);
    assert.deepEqual(searchChats(chats, "okafor aeration").map((c) => c.id), ["b"]);
    assert.deepEqual(searchChats(chats, "cafe").map((c) => c.id), ["c"], "accents fold");
    assert.deepEqual(searchChats(chats, "snow money").map((c) => c.id), []);
    assert.deepEqual(searchChats(chats, "plow", (id) => (id === "b" ? "the plow invoice" : "")).map((c) => c.id), ["b"], "this page's conversation words");
  });
  test("a doer chat keeps its questions for search (the newest last, at most twelve, clipped)", () => {
    let s = newChat(EMPTY_STATE, { id: "c1", now: "2026-11-16T10:00:00Z", doer: true, title: "Open snow season" });
    assert.deepEqual(s.chats[0].asks, ["Open snow season"]);
    s = touchChat(s, "c1", "2026-11-16T10:01:00Z", "Also remind me every Friday");
    assert.deepEqual(s.chats[0].asks, ["Open snow season", "Also remind me every Friday"]);
    for (let i = 0; i < 20; i += 1) s = touchChat(s, "c1", "2026-11-16T10:02:00Z", `q${i}`);
    assert.equal(s.chats[0].asks.length, ASKS_KEPT);
    assert.equal(keepAsk([], "x".repeat(500))[0].length, 200);
    const kept = touchChat(newChat(EMPTY_STATE, { id: "k", now: "n" }), "k", "n2", "hello");
    assert.equal(kept.chats[0].asks, undefined, "a chat whose messages are kept here needs none");
  });
});

describe("E. question 8 and the words", () => {
  test("Recent, Chats, Projects, Needs you; Open full chat; 460 wide", () => {
    assert.deepEqual(PANEL_LISTS.map((l) => l.key), ["recent", "chats", "projects", "needs"]);
    assert.equal(FULL_PAGE_LABEL, "Open full chat");
    assert.equal(PANEL_WIDTH, 460);
  });
  test("no em or en dash, never 'tenant' or 'credits' in the new screens' words", () => {
    for (const f of ["src/lib/idaNeedsYou.ts", "src/lib/idaWork.ts", "src/components/ida/IdaNeedsYou.tsx", "src/components/ida/IdaWork.tsx", "src/hooks/useIdaNeedsYou.ts", "src/hooks/useIdaWork.ts", "src/lib/askIda.ts", "src/components/argus/AskArgusPanel.tsx", "src/pages/argus/AskArgusPage.tsx", "src/help/howto/ask-ida.ts", "src/journeys/askIdaJourney.ts"]) {
      const code = read(f).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^import [\s\S]*?;$/gm, "");
      const strings = [...code.matchAll(/"([^"\n]*)"|`([^`]*)`|>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((x) => x[1] ?? x[2] ?? x[3]);
      for (const s of strings) {
        assert.doesNotMatch(s, /[—–]/, `${f}: ${s}`);
        assert.doesNotMatch(s, /\btenant/i, `${f}: ${s}`);
        // Words only: a template's code (${r.credits}) is not something a person reads.
        assert.doesNotMatch(s.replace(/\$\{[^}]*\}/g, ""), /\bcredits?\b/i, `${f}: ${s}`);
      }
    }
  });
});
