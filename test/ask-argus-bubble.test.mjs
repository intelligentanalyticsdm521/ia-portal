// test/ask-argus-bubble.test.mjs - Ask ARGUS is the chat bubble (Brandon,
// 21 Oct 2026: "ask argus is not a freaking nav menu it's literally on your
// screen, it's the bottom right chat bubble"), and the menu page is ARGUS
// Research.
//
//   1. this page: the bubble knows the page it is open on;
//   2. the routing: the proof questions land where they should, from the pages
//      Brandon named;
//   3. THE NO-MODEL GUARD: whatever is asked, the bubble's route is answer, data
//      or ticket, never Research, and every answer says no AI usage was used;
//      the same questions on ARGUS AI's routing DO go to Research, so the
//      guard is what keeps the bubble free (mutation-checked in
//      scripts/dev/argus-team-mutation-check.mjs, B1-B4);
//   4. the sources: the bubble and its panel hold no POST, no fetch and no
//      Research address; fetch and XHR throw for the whole file;
//   5. the names: the menu says ARGUS AI, the help index and the tours
//      agree, and nothing calls the menu page "Ask ARGUS".
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { routeBubble, freeOnly, assertFree, pageEntryFor, asksAboutThisPage, thisPageMessage, bubbleStarts, BUBBLE_KINDS, NOT_HERE_WORDS, ABOUT_WORDS } from "../src/lib/askArgusBubble.ts";
import { routeLocally, RESEARCH_PATH, ARGUS_AI_ROUTE, ARGUS_AI_TITLE, startedInAskArgus, chatsIn, newChat, chatListLine, EMPTY_STATE } from "../src/lib/askArgus.ts";
import * as askArgusLib from "../src/lib/askArgus.ts";
import { LEGACY_FREE_NOTES, isFreeNote } from "../src/lib/askArgusData.ts";
// 16 Nov 2026 (Brandon): "we don't need that piece in there. Just show the usage in the usage meter": no answer carries a note.
const HELP_NOTE = undefined;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const code = (rel) => read(rel).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const deps = (over = {}) => ({
  matchIntent: () => ({ intent: null, score: 0 }),
  searchSteps: () => [],
  help: { index: INDEX, features: null, flowNames: ["New leads - weekly outreach", "Welcome new contacts"], ...over },
});
const CALL_LIST = "/app/services/spark_call_list";
const JOURNEYS = "/app/services/spark_journey_builder";

const realFetch = globalThis.fetch;
const realXhr = globalThis.XMLHttpRequest;
const calls = [];
before(() => {
  globalThis.fetch = (...a) => { calls.push(String(a[0])); throw new Error("NETWORK CALL FROM THE BUBBLE"); };
  globalThis.XMLHttpRequest = function () { calls.push("xhr"); throw new Error("NETWORK CALL FROM THE BUBBLE"); };
});
after(() => { globalThis.fetch = realFetch; globalThis.XMLHttpRequest = realXhr; });

describe("1. this page", () => {
  test("the bubble finds the page it is open on, with or without a query or a trailing slash", () => {
    assert.equal(pageEntryFor(CALL_LIST, INDEX)?.id, "spark_call_list");
    assert.equal(pageEntryFor(`${CALL_LIST}/`, INDEX)?.id, "spark_call_list");
    assert.equal(pageEntryFor(`${CALL_LIST}?sort=score`, INDEX)?.id, "spark_call_list");
    assert.equal(pageEntryFor(JOURNEYS, INDEX)?.id, "spark_journey_builder");
    assert.equal(pageEntryFor("/app/nowhere/at/all", INDEX), null);
  });
  test("\"how does this work\" and its cousins are about this page; a question naming a thing is not", () => {
    for (const q of ["how does this work", "How does this work?", "how does this page work", "what is this page", "explain this", "what does this do", "what am I looking at", "help"]) assert.ok(asksAboutThisPage(q), q);
    for (const q of ["how does my journey work", "where is my call list", "how does the call list work", "how many leads do I have left"]) assert.ok(!asksAboutThisPage(q), q);
  });
  test("on the Call list, \"how does this work\" explains the Call list: what it is, where, its steps, Open and Show me, free", () => {
    const r = routeBubble("how does this work", CALL_LIST, deps());
    assert.equal(r.kind, "answer");
    const m = r.message;
    assert.match(m.text, /^You're on Call list\.\n\nCall list: The people to call, hottest first/);
    assert.match(m.text, /Where: CRM & Marketing > Outreach > Call list/);
    assert.match(m.text, /\n1\. Open CRM & Marketing > Outreach > Call list\./, "the steps");
    assert.equal(m.pages.length, 1);
    assert.equal(m.pages[0].route, CALL_LIST, "Open goes to the page");
    assert.equal(m.pages[0].stepId, "spark.spark_call_list", "Show me starts the Call list's tour");
    assert.equal(m.note, HELP_NOTE);
  });
  test("a screen the index has no write-up for says so, with the walkthroughs and the team", () => {
    const m = thisPageMessage(null, INDEX, null);
    assert.match(m.text, /don't have a write-up for this screen/);
    assert.equal(m.walkthroughs, true);
    assert.equal(m.ticket, true);
    assert.equal(m.note, HELP_NOTE);
  });
  test("the empty chat offers this page's question first", () => {
    assert.equal(bubbleStarts(pageEntryFor(CALL_LIST, INDEX))[0].label, "How does Call list work?");
    assert.equal(bubbleStarts(null)[0].label, "What is Ask IDA?");
  });
});

describe("2. the proof questions", () => {
  test("from the Call list, \"where is my call list\" is answered from the business's own data (the Call list)", () => {
    const r = routeBubble("where is my call list", CALL_LIST, deps());
    assert.deepEqual(r, { kind: "data", intent: "call_list" });
  });
  test("from Journeys, \"how does my journey work\" is the business's own workflow, in plain steps from its data", () => {
    const r = routeBubble("how does my journey work", JOURNEYS, deps());
    assert.equal(r.kind, "data");
    assert.equal(r.intent, "flow");
  });
  test("a where-is question about any page answers with the page, Open and Show me", () => {
    const r = routeBubble("where do I change my email signature", CALL_LIST, deps());
    assert.equal(r.kind, "answer");
    assert.ok(r.message.pages.some((p) => p.id === "spark_signatures"), JSON.stringify(r.message.pages));
    assert.equal(r.message.note, HELP_NOTE);
  });
  test("\"what is Ask IDA\" (or the old name) says it is this chat in three sizes, IDA Basic free, and points at the full page for AI work", () => {
    for (const q of ["What can Ask IDA answer?", "What can Ask ARGUS answer?"]) {
      const r = routeBubble(q, CALL_LIST, deps());
      assert.equal(r.kind, "answer", q);
      assert.equal(r.message.text, ABOUT_WORDS, q);
    }
    const r = routeBubble("What can Ask IDA answer?", CALL_LIST, deps());
    assert.match(ABOUT_WORDS, /^Ask IDA is this chat, on every page: the bubble at the bottom right, the side panel, or the full page/);
    assert.match(ABOUT_WORDS, /IDA Basic answers where things are and how they work.*for free: no AI usage\..*IDA Advanced does it/);
    assert.deepEqual(r.message.cta, { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE });
  });
  test("I'm stuck opens the ticket form", () => {
    assert.deepEqual(routeBubble("I'm stuck", CALL_LIST, deps()), { kind: "ticket" });
  });
});

const RESEARCH_QUESTIONS = [
  "How did my business do last month compared with the month before?",
  "Write a social post about our most popular service for this week.",
  "Suggest three blog posts our customers would search for this season.",
  "what are my best customers",
  "search the web for lawn care competitors near me",
  "yes",
  "post it",
  "no",
  "summarize my reviews and draft replies",
];

describe("3. THE NO-MODEL GUARD", () => {
  test("ARGUS AI's routing sends these to Research (the guard below is what keeps the bubble free)", () => {
    const sent = RESEARCH_QUESTIONS.filter((q) => routeLocally(q, false, deps()).kind === "research");
    assert.ok(sent.length >= 6, `only ${sent.length} went to Research: ${sent.join(" | ")}`);
  });
  test("the bubble never routes anything to Research, on any page, and no answer says \"No AI usage was used\"", () => {
    for (const where of [CALL_LIST, JOURNEYS, "/app/services/argus_chat", "/app/nowhere"]) {
      for (const q of [...RESEARCH_QUESTIONS, "where is my call list", "how does this work", "hello", "", "   "]) {
        const r = routeBubble(q, where, deps());
        assert.ok(BUBBLE_KINDS.includes(r.kind), `${where} "${q}" -> ${r.kind}`);
        assert.doesNotThrow(() => assertFree(r));
        if (r.kind === "answer") assert.equal(r.message.note, undefined, `${where} "${q}"`);
        if (r.kind === "answer") assert.equal("credits" in r.message, false);
      }
    }
  });
  test("a question with no free answer says so and points at ARGUS AI, the walkthroughs and the team", () => {
    const r = routeBubble("How did my business do last month compared with the month before?", CALL_LIST, deps());
    assert.equal(r.kind, "answer");
    assert.equal(r.message.text, NOT_HERE_WORDS);
    assert.deepEqual(r.message.cta, { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE });
    assert.equal(r.message.walkthroughs, true);
    assert.equal(r.message.ticket, true);
  });
  test("an AI request is pointed at the builder that writes it and at ARGUS AI, never written here", () => {
    const cases = [
      ["write me a proposal", "oliver_proposals", "The proposal builder writes it with you: Invoicing & Administration > Billing > Quotes & Proposals > New proposal."],
      ["draft a blog", "arion_website_posts", "The blog post editor writes it with you: Digital Presence > Website > Posts."],
      ["Write a social post about our most popular service for this week.", "my_brand_calendar", "Social posts are written in the post builder: Digital Presence > Creative Studio > Social Hub."],
      ["can you write an email to my customers about spring", "spark_ai_writer", "Write with AI in the campaign composer writes it with you: CRM & Marketing > Outreach > Campaigns > New campaign > Write with AI."],
    ];
    for (const [q, id, where] of cases) {
      const r = routeBubble(q, CALL_LIST, deps());
      assert.equal(r.kind, "answer", q);
      assert.ok(r.message.text.startsWith("That's AI work. IDA Basic, the free help here, doesn't use AI, so it stays free."), q);
      assert.ok(r.message.text.includes(where), `${q}: ${r.message.text}`);
      assert.ok(r.message.text.endsWith(`Or ask on ${ARGUS_AI_TITLE}, where IDA Advanced does the work. Both use your AI usage.`), q);
      assert.equal(r.message.pages[0].id, id, q);
      assert.deepEqual(r.message.cta, { label: `Open ${ARGUS_AI_TITLE}`, to: ARGUS_AI_ROUTE });
      assert.equal(r.message.note, HELP_NOTE);
    }
  });
  test("\"I need to set up an email campaign\" finds Campaigns and offers its tutorial", () => {
    const r = routeBubble("I need to set up an email campaign", CALL_LIST, deps());
    assert.equal(r.kind, "answer");
    // Since 16 Nov 2026 IDA Basic answers a how-to with the How To section's own steps and the topic's
    // card (Tour | Self Guided | Read it | Open Campaigns), not only the page's name and path.
    assert.equal(r.message.pages[0].id, "topic:email-campaign");
    assert.equal(r.message.pages[0].topic, "email-campaign");
    assert.match(r.message.text, /^Create and send an email campaign\n1\. Open CRM & Marketing → Outreach → Campaigns, then click \+ New campaign\./);
  });
  test("freeOnly turns every non-free route into an answer", () => {
    for (const kind of ["research", "confirm", "decline"]) {
      const r = freeOnly({ kind }, "anything at all", deps());
      assert.equal(r.kind, "answer", kind);
    }
  });
  test("assertFree refuses anything but answer, data and ticket", () => {
    for (const kind of ["research", "confirm", "decline", "post"]) assert.throws(() => assertFree({ kind }), /only answers for free/);
    assert.deepEqual([...BUBBLE_KINDS], ["answer", "data", "ticket"]);
  });
  test("no network call was made by anything above", () => {
    assert.deepEqual(calls, []);
  });
});

describe("4. the sources", () => {
  test("the bubble, its panel, its routing and its data hook hold no POST, no fetch, no Research address, no model name", () => {
    for (const f of ["src/lib/askArgusBubble.ts", "src/components/argus/ArgusChatbot.tsx", "src/components/argus/AskArgusPanel.tsx", "src/hooks/useFreeAnswers.ts", "src/components/argus/HelpAnswerParts.tsx"]) {
      const c = code(f);
      assert.ok(!/\bfetch\s*\(|XMLHttpRequest|\.post\s*[<(]|method:\s*["']POST/i.test(c), `${f}: no POST and no network of its own`);
      assert.ok(!/argus\/research|RESEARCH_PATH|anthropic|openai|claude|chatgpt/i.test(c), `${f}: no model path`);
    }
  });
  test("the panel routes through routeBubble and assertFree, and a data question goes to answerData with GETs only", () => {
    const p = code("src/components/argus/AskArgusPanel.tsx");
    // 16 Nov 2026: with the conversation so far (IDA Basic follows "disconnect it") and the business's name (the ticket).
    assert.match(p, /const route = routeBubble\(text, pathname, \{ \.\.\.free\.localDeps, turns, business: free\.business, idaBasicOnly, meaning: semanticMap\(near\) \}\);\s*assertFree\(route\);/);
    assert.ok(!/routeLocally\(/.test(p), "the panel never calls the Research page's routing directly");
    assert.match(p, /await answerData\(route\.intent, route\.asked \|\| text, free\.sources\(\), HELP_INDEX, route\.flowName, route\.limit \?\? null\)/);
    const hook = code("src/hooks/useFreeAnswers.ts");
    assert.match(hook, /lumenGet: \(path\) => spark\.get\(path\)/);
    assert.equal((hook.match(/spark\.(post|put|patch|delete)\b/g) || []).length, 0);
  });
  test("the old free line is never drawn, even on a chat saved before 16 Nov 2026", () => {
    for (const n of LEGACY_FREE_NOTES) assert.ok(isFreeNote(n), n);
    assert.ok(isFreeNote(" From the platform's help. No AI usage was used. "));
    assert.ok(!isFreeNote("Answered from 3 web pages."));
    assert.ok(!isFreeNote(null));
    const parts = code("src/components/argus/HelpAnswerParts.tsx");
    assert.match(parts, /\{m\.note && !isFreeNote\(m\.note\) && <p/);
  });
  test("ARGUS AI keeps its free step first: a help answer is said before any Research call", () => {
    const page = read("src/pages/argus/AskArgusPage.tsx");
    assert.match(page, /const localDeps = free\.localDeps;/);
    assert.match(page, /const sources = free\.sources\(\);/);
    assert.ok(page.indexOf('if (route.kind === "answer") { say(chatId, route.message); return; }') < page.indexOf("spark.post<unknown>(RESEARCH_PATH"));
  });
  test("the bubble's chats live in the same document and AI Projects and Chat LISTS them, with 'Started in Ask ARGUS' (9 Nov 2026)", () => {
    let s = newChat(EMPTY_STATE, { id: "r1", now: "2026-10-21T10:00:00Z" });
    s = newChat(s, { id: "b1", now: "2026-10-21T10:01:00Z", via: "bubble" });
    assert.deepEqual(chatsIn(s, null).map((c) => c.id), ["b1", "r1"], "every chat is listed, newest first");
    assert.equal(startedInAskArgus(s.chats.find((c) => c.id === "b1")), true);
    assert.equal(startedInAskArgus(s.chats.find((c) => c.id === "r1")), false);
    const now = new Date("2026-10-21T10:01:30Z");
    assert.equal(chatListLine(s.chats.find((c) => c.id === "b1"), now), "Started in the Ask IDA bubble · just now");
    assert.equal(chatListLine(s.chats.find((c) => c.id === "r1"), now), "Started on Ask IDA's full page · just now");
    // Replace means delete: the hiding rule and the bubble-only list are gone.
    assert.equal("bubbleChats" in askArgusLib, false);
    assert.equal("isBubbleChat" in askArgusLib, false);
    const page = read("src/pages/argus/AskArgusPage.tsx");
    assert.match(page, /const chat: Chat \| null = state\.chats\.find\(\(c\) => c\.id === activeId\) \|\| null;/);
    assert.doesNotMatch(page, /isBubbleChat|bubbleChats/);
    assert.doesNotMatch(read("src/components/argus/AskArgusPanel.tsx"), /isBubbleChat|bubbleChats/);
  });
  test("it steps aside while a builder owns the screen, and a printed statement never carries it", () => {
    const l = code("src/components/argus/ArgusChatbot.tsx");
    assert.match(l, /const builderOpen = useSyncExternalStore\(subscribeBuilderOpen, builderIsOpen, builderIsOpenOnServer\);/);
    assert.match(l, /if \(builderOpen\) return null;/);
    assert.match(l, /data-app-chrome/);
    assert.match(code("src/components/argus/AskArgusPanel.tsx"), /data-app-chrome/);
    // Dev click 21 Oct 2026: Open on a workflow answer landed in the workflow builder and the panel stayed over it.
    assert.match(code("src/components/flows/FlowBuilderModal.tsx"), /useEffect\(\(\) => \(open \? openBuilder\(\) : undefined\), \[open\]\);/, "the workflow builder says it owns the screen");
  });
});

describe("5. the names", () => {
  test("the page is Ask IDA's full page (11 Nov 2026, approved Ask IDA mockup) everywhere a person reads it; the old names still find it", () => {
    const entry = INDEX.entries.find((e) => e.id === "argus_chat");
    assert.equal(entry.name, "Ask IDA");
    assert.deepEqual(entry.path, ["Ask IDA"], "the top of the left rail");
    for (const old of ["argus ai", "ai projects and chat"]) assert.ok(entry.synonyms.includes(old), `asking for ${old} still finds it`);
    // v2 (16 Nov 2026): Search chats and Needs you on the left, How IDA did this on the right.
    assert.match(entry.answer, /^Ask IDA, the full chat page: Search chats, Needs you, your projects and chats on the left, the conversation in the middle, and How IDA did this on the right\./);
    assert.equal(entry.tourStep, "askida.page", "Show me starts on Ask IDA's full page");
    assert.match(entry.answer, /IDA Basic answers for free; IDA Advanced does the work and uses your AI usage\./);
    assert.equal(INDEX.entries.some((e) => e.kind === "page" && /^Ask ARGUS$/i.test(e.name)), false, "no page is called Ask ARGUS");
    assert.match(read("src/journeys/askIdaJourney.ts"), /title: "Ask IDA's full page"/);
    const cov = JSON.parse(read("scripts/help-kb-coverage.json")).rows;
    assert.ok(cov.some((r) => /^ARGUS AI/.test(r.feature) && r.entry === "argus_chat"));
    assert.ok(cov.some((r) => /^Ask ARGUS, the chat bubble/.test(r.feature)));
    assert.equal(cov.some((r) => r.feature === "Ask ARGUS"), false);
  });
});
