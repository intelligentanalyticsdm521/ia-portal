// test/argus-do-lib.test.mjs - ARGUS does it, the Portal's half of the
// contract (scope SCOPE_ARGUS_DOES_IT_2026-11-06, section THE CONTRACT and
// Portal), with the server faked: what is sent where, how every answer is read,
// the standing rules the screens keep, free help first, and the shared
// conversation's store.
//
//   1  the client: each call's method, path and body, exactly the contract's
//   2  reading: every Part type; an unknown Part, a bad link and a missing id are dropped
//   3  failures in plain words, never the raw body
//   4  the rules: Always only with a limit where nothing can be undone; defaults; words
//   5  free help first (how do I / where is / this page / I'm stuck) and the rest to ARGUS
//   6  the shared store: one conversation per business, its id kept, answers and Undo
//
// Mutation-checked: scripts/dev/argus-do-mutation-check.mjs (each rule broken turns this red).
import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  STUCK_ASK,
  DO_PATHS, createArgusDoApi, readAnswer, readPart, readRules, readSummary, readConversation, readEnabled, isPortalPath,
  doFailure, DO_FAILED_WORDS, DO_OFF_WORDS, ruleProblem, ruleFixed, limitFor, limitWords, limitFromTyped, limitToTyped, KIND_LIMITS, setWords, permissionButtons,
  answeredWords, showMeFirstAsk, undoLabel, yesterdayIso, doRoute, FREE_HELP, legacyConversationKey, takeLegacyConversationId, DO_GONE_WORDS, KIND_ORDER, DEFAULT_MODES,
  PERMISSIONS_ROUTE,
} from "../src/lib/argusDo.ts";
import { createDoStore, doStoreFor, forgetDoStores } from "../src/lib/argusDoStore.ts";
import { OUT_OF_CREDITS_WORDS } from "../src/lib/askArgus.ts";
import { NOT_HERE_WORDS } from "../src/lib/askArgusBubble.ts";
import { ALL_PARTS } from "./helpers/argusDoParts.mjs";

const INDEX = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const deps = () => ({ matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] } });

/** A recorded transport: every call, and an answer per path. */
function fakeTransport(answers = {}) {
  const calls = [];
  const reply = (method, path, body) => {
    calls.push({ method, path, body });
    const a = answers[`${method} ${path}`] ?? answers[path];
    if (a instanceof Error) return Promise.reject(a);
    return Promise.resolve(typeof a === "function" ? a(body) : a);
  };
  return { calls, get: (p) => reply("GET", p), post: (p, b) => reply("POST", p, b), put: (p, b) => reply("PUT", p, b) };
}


describe("1. the client sends the contract, exactly", () => {
  test("ask: POST /api/v1/argus/do { conversationId?, message, page? }", async () => {
    const t = fakeTransport({ "POST /api/v1/argus/do": { data: { conversationId: "conv-1", turn: { parts: [ALL_PARTS[0]] }, usage: { percentOfMonth: 14, costUsd: 0.02 } } } });
    const api = createArgusDoApi(t);
    const a = await api.ask("What are my projected sales next quarter?", { page: { path: "/app/overview", title: "Home" } });
    assert.deepEqual(t.calls[0], { method: "POST", path: "/api/v1/argus/do", body: { message: "What are my projected sales next quarter?", page: { path: "/app/overview", title: "Home" } } });
    assert.equal(a.conversationId, "conv-1");
    assert.deepEqual(a.usage, { percentOfMonth: 14, costUsd: 0.02 });
    await api.ask("and the quarter after?", { conversationId: "conv-1" });
    assert.deepEqual(t.calls[1].body, { message: "and the quarter after?", conversationId: "conv-1" });
  });
  test("a permission answer: POST /argus/do/permissions/:requestId { choice, change? }", async () => {
    const t = fakeTransport({});
    const api = createArgusDoApi(t);
    await api.answer("req 1", "allow_once");
    await api.answer("req-1", "always");
    await api.answer("req-1", "no");
    await api.answer("req-1", "no", "  send it Wednesday instead ");
    assert.deepEqual(t.calls.map((c) => [c.method, c.path, c.body]), [
      ["POST", "/api/v1/argus/do/permissions/req%201", { choice: "allow_once" }],
      ["POST", "/api/v1/argus/do/permissions/req-1", { choice: "always" }],
      ["POST", "/api/v1/argus/do/permissions/req-1", { choice: "no" }],
      ["POST", "/api/v1/argus/do/permissions/req-1", { choice: "no", change: "send it Wednesday instead" }],
    ]);
  });
  test("undo, the rules, one rule, the summary, the conversation and enabled", async () => {
    const t = fakeTransport({
      "GET /api/v1/argus/do/enabled": { data: { enabled: true } },
      "POST /api/v1/argus/do/actions/act-1/undo": { data: { ok: true, summary: "Unscheduled." } },
    });
    const api = createArgusDoApi(t);
    assert.equal(await api.enabled(), true);
    assert.deepEqual(await api.undo("act-1"), { ok: true, summary: "Unscheduled." });
    await api.rules();
    await api.setRule("send.campaign", "always", { maxRecipients: 200 });
    await api.setRule("send.invoice", "ask", null);
    await api.summary("2026-11-05");
    await api.conversation("conv-1");
    assert.deepEqual(t.calls.map((c) => [c.method, c.path, c.body]), [
      ["GET", "/api/v1/argus/do/enabled", undefined],
      ["POST", "/api/v1/argus/do/actions/act-1/undo", undefined],
      ["GET", "/api/v1/argus/do/permissions", undefined],
      ["PUT", "/api/v1/argus/do/permissions/send.campaign", { mode: "always", limit: { maxRecipients: 200 } }],
      ["PUT", "/api/v1/argus/do/permissions/send.invoice", { mode: "ask" }],
      ["GET", "/api/v1/argus/do/summary?date=2026-11-05", undefined],
      ["GET", "/api/v1/argus/do/conversations/conv-1", undefined],
    ]);
    assert.equal(DO_PATHS.rule("money.refund"), "/api/v1/argus/do/permissions/money.refund");
  });
  test("enabled is only a yes when the server says true", () => {
    assert.equal(readEnabled({ data: { enabled: true } }), true);
    for (const b of [{ data: { enabled: "true" } }, { data: {} }, null, { enabled: 1 }]) assert.equal(readEnabled(b), false, JSON.stringify(b));
  });
});

describe("2. reading every Part", () => {
  test("each of the eight Part types is read as sent", () => {
    const a = readAnswer({ data: { conversationId: "c", turn: { parts: ALL_PARTS }, usage: {} } });
    assert.deepEqual(a.turn.parts.map((p) => p.type), ["text", "link", "sources", "suggestions", "permission", "steps", "done", "refused"]);
    const perm = a.turn.parts[4].request;
    assert.equal(perm.alwaysLabel, "Always allow campaigns under 200 people");
    assert.deepEqual(perm.previews, [{ label: "See it", href: "/app/services/spark_campaigns?id=c1" }]);
    assert.deepEqual(a.turn.parts[6].undo, { actionId: "act-1", until: "it sends" });
    assert.deepEqual(a.usage, { percentOfMonth: null, costUsd: 0 });
  });
  test("an unknown Part, an empty one and a link off the Portal are left out, never shown raw", () => {
    assert.equal(readPart({ type: "html", html: "<b>x</b>" }), null);
    assert.equal(readPart({ type: "text", text: "  " }), null);
    assert.equal(readPart({ type: "link", label: "Pay", href: "javascript:alert(1)" }), null);
    assert.equal(readPart({ type: "link", label: "Elsewhere", href: "https://evil.example" }), null);
    assert.equal(readPart({ type: "link", label: "Protocol relative", href: "//evil.example/x" }), null);
    assert.equal(readPart({ type: "permission", request: { title: "No id" } }), null);
    assert.equal(readPart({ type: "suggestions", items: [{ title: "No ask" }] }), null);
    const p = readPart({ type: "permission", request: { id: "r", title: "T", previews: [{ label: "x", href: "https://evil.example" }, { label: "ok", href: "/app/x" }] } });
    assert.deepEqual(p.request.previews, [{ label: "ok", href: "/app/x" }]);
    assert.equal(p.request.alwaysLabel, null, "no Always offered unless the server names it");
    assert.ok(isPortalPath("/app/services/insights"));
    assert.ok(!isPortalPath("app/x"));
  });
  test("a step with a state the Portal does not know is working; done with no actionId has no Undo", () => {
    assert.deepEqual(readPart({ type: "steps", items: [{ label: "x", state: "weird" }] }).items, [{ label: "x", state: "working" }]);
    assert.equal(readPart({ type: "done", summary: "Done it", links: [], undo: { until: "x" } }).undo, null);
  });
  test("the summary: lines as words or { text, href }, the waiting requests, the usage", () => {
    const s = readSummary({ data: { done: ["Sent \"Spring is coming\" to 142 customers.", { text: "Sorted 37 bank lines", href: "/app/services/stella_inbox" }, { text: "x", href: "https://evil.example" }], waiting: [ALL_PARTS[4].request, { title: "no id" }], worthALook: ["Fertilizer costs are up 18% this month."], usagePercent: 14 } });
    assert.deepEqual(s.done, [{ text: "Sent \"Spring is coming\" to 142 customers.", href: null }, { text: "Sorted 37 bank lines", href: "/app/services/stella_inbox" }, { text: "x", href: null }]);
    assert.deepEqual(s.waiting.map((w) => w.id), ["req-1"]);
    assert.equal(s.usagePercent, 14);
  });
  test("the conversation as LUMEN sends it: { id, from: you|argus, text, parts, at }", () => {
    const c = readConversation({ data: { conversationId: "c-1", turns: [
      { id: "t1", from: "you", text: "Chase my late invoices", parts: null, at: "2026-11-06T15:00:00Z" },
      { id: "t2", from: "argus", text: null, parts: [ALL_PARTS[4]], at: "2026-11-06T15:00:04Z" },
    ] } });
    assert.deepEqual(c.turns.map((t) => t.from), ["you", "argus"]);
    assert.equal(c.turns[0].text, "Chase my late invoices");
    assert.equal(c.turns[1].parts[0].type, "permission");
  });
  test("the conversation: the owner's words and ARGUS's parts, in order", () => {
    const c = readConversation({ data: { conversationId: "conv-1", turns: [
      { role: "user", message: "What are my projected sales?" },
      { role: "argus", parts: [ALL_PARTS[0]] },
      { message: "How can we increase sales?", turn: { parts: [ALL_PARTS[3]] } },
    ] } });
    assert.equal(c.conversationId, "conv-1");
    assert.deepEqual(c.turns.map((t) => t.from), ["you", "argus", "you", "argus"]);
    assert.equal(c.turns[2].text, "How can we increase sales?");
  });
  test("the rules come in the table's order, with defaults marked", () => {
    const rules = readRules({ data: { rules: [
      { kind: "money.refund", label: "Refunds and payments", mode: "never", default: true },
      { kind: "read", mode: "always" },
      { kind: "send.campaign", mode: "always", limit: { maxRecipients: 200 }, setBy: "owner@example.com", setAt: "2026-11-06T15:00:00Z", default: false },
    ] } });
    assert.deepEqual(rules.map((r) => r.kind), ["read", "send.campaign", "money.refund"]);
    assert.equal(rules[0].label, "Answer questions and open reports", "the mockup's words when the server sends none");
    assert.equal(rules[0].default, true, "read Always with nobody's name is the default");
    assert.equal(rules[1].default, false);
  });
});

describe("3. failures in plain words", () => {
  test("out of usage, a plan refusal, the server's own sentence, an outage, a missing route", () => {
    assert.deepEqual(doFailure(new Error("LUMEN API 402: {}")), { words: OUT_OF_CREDITS_WORDS, tone: "warn" });
    assert.deepEqual(doFailure({ type: "tier_gate", message: "Campaigns come with SPARK Pro." }), { words: "Campaigns come with SPARK Pro.", tone: "warn" });
    assert.deepEqual(doFailure(new Error('SPARK API 409: {"error":{"message":"That campaign already went out."}}')), { words: "That campaign already went out.", tone: "warn" });
    assert.deepEqual(doFailure(new Error("SPARK API 500: <html>stack trace</html>")), { words: DO_FAILED_WORDS, tone: "bad" });
    assert.deepEqual(doFailure(new TypeError("Failed to fetch")), { words: DO_FAILED_WORDS, tone: "bad" });
    assert.deepEqual(doFailure(new Error("SPARK API 404: Not Found")), { words: DO_OFF_WORDS, tone: "warn" });
    assert.deepEqual(doFailure(new Error('SPARK API 403: {"error":{"code":"not_enabled","message":"ARGUS does is not on.","status":403}}')), { words: DO_OFF_WORDS, tone: "warn" }, "outside the pilot list");
    assert.deepEqual(doFailure(new Error('SPARK API 400: {"error":{"code":"limit_required","message":"Always for \\"Refunds\\" needs a limit, because it can\'t be undone once it happens.","status":400}}')).tone, "warn");
    for (const w of [DO_FAILED_WORDS, DO_OFF_WORDS]) assert.doesNotMatch(w, /tenant|—|API|\d{3}/);
  });
});

describe("4. the rules the screens keep", () => {
  test("Always on a kind that sends, charges or refunds needs its limit (LUMEN kinds.js); the rest go Always on their own", () => {
    // send.proposal: Review and send on a proposal ARGUS drafted (ARGUS runs the business, 9 Nov 2026).
    assert.deepEqual({ ...KIND_LIMITS }, { "send.campaign": "maxRecipients", "send.invoice": "maxAmountCents", "send.proposal": "maxAmountCents", "send.invoice_reminder": "maxPerDay", "send.inquiry_reply": "maxPerDay", "money.refund": "maxAmountCents" });
    for (const k of Object.keys(KIND_LIMITS)) {
      assert.ok(ruleProblem(k, "always", null), `${k} on Always with no limit`);
      assert.ok(ruleProblem(k, "always", 0), `${k} on Always with 0`);
      assert.equal(ruleProblem(k, "always", 5), null, k);
      assert.equal(ruleProblem(k, "ask", null), null, k);
      assert.equal(ruleProblem(k, "never", null), null, k);
    }
    for (const k of ["draft", "internal.bank_lines", "helpers.turn_on", "website.publish"]) assert.equal(ruleProblem(k, "always", null), null, k);
    assert.match(ruleProblem("send.invoice", "always", null), /most money.*can't be undone/);
    assert.match(ruleProblem("send.inquiry_reply", "always", null), /how many a day/);
    assert.match(ruleProblem("send.campaign", "always", null), /most people/);
    assert.match(ruleProblem("send.campaign", "always", 1000001), /1,000,000 people/);
    assert.match(ruleProblem("send.inquiry_reply", "always", 1001), /1,000 a day/);
    assert.match(ruleProblem("money.refund", "always", 100000001), /\$1,000,000/);
  });
  test("read can't change; the limit goes in the PUT as its one field", () => {
    assert.equal(ruleFixed("read"), true);
    assert.equal(ruleFixed("draft"), false);
    assert.match(ruleProblem("read", "ask", null), /can't change/);
    assert.deepEqual(limitFor("send.campaign", 200), { maxRecipients: 200 });
    assert.deepEqual(limitFor("send.invoice", 50000), { maxAmountCents: 50000 });
    assert.deepEqual(limitFor("send.invoice_reminder", 20), { maxPerDay: 20 });
    assert.equal(limitFor("draft", 200), null);
    assert.equal(limitFor("send.campaign", null), null);
  });
  test("money is typed in dollars and kept in cents; counts are whole numbers", () => {
    assert.equal(limitFromTyped("send.invoice", "1,000"), 100000);
    assert.equal(limitFromTyped("money.refund", "$12.50"), 1250);
    assert.equal(limitFromTyped("send.invoice", "12.345"), null);
    assert.equal(limitFromTyped("send.campaign", "200"), 200);
    assert.equal(limitFromTyped("send.campaign", "2.5"), null);
    assert.equal(limitFromTyped("send.invoice_reminder", "0"), null);
    assert.equal(limitFromTyped("send.campaign", "lots"), null);
    assert.equal(limitToTyped("send.invoice", 100000), "1000");
    assert.equal(limitToTyped("send.campaign", 200), "200");
  });
  test("the scope's defaults: refunds Never, read and draft Always, the rest ask", () => {
    assert.equal(DEFAULT_MODES["money.refund"], "never");
    assert.equal(DEFAULT_MODES.read, "always");
    assert.equal(DEFAULT_MODES.draft, "always");
    for (const k of ["send.invoice", "send.proposal", "send.inquiry_reply", "send.campaign", "helpers.turn_on", "website.publish"]) assert.equal(DEFAULT_MODES[k], "ask", k);
    // 11 Nov 2026 (approved IDA settings mockup, its defaults): bank lines and payment reminders Always.
    assert.equal(DEFAULT_MODES["internal.bank_lines"], "always");
    assert.equal(DEFAULT_MODES["send.invoice_reminder"], "always");
    // 11 Nov 2026 (Settings > IDA): the website proposals' own kind, Always as when they were drafts.
    assert.equal(DEFAULT_MODES["website.edit"], "always");
    // 17 Nov 2026 (D-ASK-IDA-POST-CATEGORY-MISROUTE): a post's categories and tags, Ask first.
    assert.equal(DEFAULT_MODES["website.post_terms"], "ask");
    // 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): IDA runs your social media, live since 16 Nov, Ask first.
    assert.equal(DEFAULT_MODES["arion.social_post"], "ask");
    assert.equal(KIND_ORDER.length, 14);
  });
  test("the words: limits, who set it, the buttons, the answered line, Undo until", () => {
    assert.equal(limitWords({ kind: "send.campaign", limit: { maxRecipients: 200 } }), "Up to 200 people");
    assert.equal(limitWords({ kind: "money.refund", limit: null }), "No limit set");
    assert.equal(limitWords({ kind: "send.invoice", limit: { maxAmountCents: 50000 } }), "Up to $500 each");
    assert.equal(limitWords({ kind: "send.invoice_reminder", limit: { maxPerDay: 20 } }), "Up to 20 a day");
    assert.equal(limitWords({ kind: "draft", limit: null }), "Drafts wait for you");
    assert.equal(setWords({ default: true }), "Default");
    assert.match(setWords({ default: false, setAt: "2026-11-06T15:00:00Z", setBy: "owner@example.com" }), /^Set Nov \d+ by owner@example\.com$/);
    assert.deepEqual(permissionButtons({ kind: "send.campaign", alwaysLabel: "Always allow campaigns under 200 people" }).map((b) => b.label), ["Allow once", "Always allow campaigns under 200 people", "Change something", "No"]);
    assert.deepEqual(permissionButtons({ kind: "send.invoice", alwaysLabel: null }).map((b) => b.key), ["allow_once", "change", "no"]);
    assert.deepEqual(permissionButtons({ kind: "helpers.turn_on", alwaysLabel: null }).map((b) => b.label), ["Turn it on", "Change something", "Not now"]);
    assert.equal(answeredWords("no", null, null), "You said no. Nothing was done.");
    assert.equal(answeredWords("no", "Wednesday", null), "You asked for a change: Wednesday");
    assert.equal(answeredWords("always", null, "Always allow campaigns under 200 people"), "You said: Always allow campaigns under 200 people.");
    assert.equal(undoLabel("it sends"), "Undo (until it sends)");
    assert.equal(undoLabel(null), "Undo");
    assert.match(undoLabel("2026-11-10T15:00:00Z"), /^Undo \(until (Mon|Tue), Nov (9|10|11), \d{1,2}:00 (am|pm)\)$/);
    assert.match(showMeFirstAsk("Email the 142"), /^Show me first.*Email the 142$/);
    assert.equal(yesterdayIso(new Date(2026, 10, 1, 8)), "2026-10-31");
    // 11 Nov 2026: What IDA may do is the first tab of Settings > IDA (the old ?view=permissions redirects there).
    assert.equal(PERMISSIONS_ROUTE, "/app/services/argus_settings?view=ida&tab=do");
  });
});

describe("5. free help first, everything else to ARGUS", () => {
  test("how do I, where is, this page and I'm stuck stay free", () => {
    for (const q of ["how do I send an email campaign", "where is my call list", "How does this work?", "take a tour"]) {
      const r = doRoute(q, "/app/services/spark_call_list", deps());
      assert.equal(r.kind, "free", q);
    }
    // ask-ida-pass2-1208 (Codex im-stuck): "I'm stuck" asks what is wrong in the chat; a ticket is the button beside it.
    assert.deepEqual(doRoute("I'm stuck", "/app/overview", deps()), { kind: "free", route: { kind: "answer", message: { text: STUCK_ASK, suggestions: ["Send a support ticket"] } } });
    assert.deepEqual(doRoute("Send a support ticket", "/app/overview", deps()), { kind: "free", route: { kind: "ticket" } });
  });
  test("questions about the business and work go to ARGUS (the scope's own examples)", () => {
    for (const q of ["What are my projected sales next quarter?", "How can we increase sales?", "Chase my late invoices", "Send an invoice to Lee", "Write a social post about spring", "what is my open rate", "yes"]) {
      assert.deepEqual(doRoute(q, "/app/overview", deps()), { kind: "do" }, q);
    }
  });
  test("a how-to the help index can't answer goes to ARGUS, never 'open ARGUS AI'", () => {
    const r = doRoute("how do I make the quarterly numbers better for my zebra business", "/app/overview", deps());
    if (r.kind === "free") assert.notEqual(r.route.kind === "answer" && r.route.message.text, NOT_HERE_WORDS);
    assert.ok(FREE_HELP.test("how do I export"));
  });
});

describe("6. each chat's own conversation (9 Nov 2026: every Ask ARGUS is a new chat)", () => {
  const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
  beforeEach(() => forgetDoStores());

  test("one store per chat: the bubble and AI Projects and Chat get the same one for a chat, another chat gets its own", () => {
    assert.equal(doStoreFor("biz-1", "chat_a", null), doStoreFor("biz-1", "chat_a", "conv-1"), "the id arriving later is the same chat's store");
    assert.notEqual(doStoreFor("biz-1", "chat_a", null), doStoreFor("biz-1", "chat_b", null));
    assert.notEqual(doStoreFor("biz-1", "chat_a", null), doStoreFor("biz-2", "chat_a", null));
  });
  test("a new chat's first question starts its conversation: the id goes to the chat (onConversation) and is sent next time; nothing is kept in this browser", async () => {
    const t = fakeTransport({ "POST /api/v1/argus/do": { data: { conversationId: "conv-9", turn: { parts: [ALL_PARTS[0]] } } } });
    const api = createArgusDoApi(t);
    const kept = [];
    const store = createDoStore(null, { onConversation: (id) => kept.push(id) });
    await store.load(api);
    assert.equal(t.calls.length, 0, "a new chat has nothing on the server to read (never 'latest')");
    await store.ask(api, "What are my projected sales next quarter?", { path: "/app/overview" });
    assert.equal(t.calls[0].body.conversationId, undefined, "the first question starts one");
    assert.deepEqual(kept, ["conv-9"]);
    assert.deepEqual(store.get().entries.map((e) => e.from), ["you", "argus"]);
    await store.ask(api, "and after that?");
    assert.equal(t.calls[1].body.conversationId, "conv-9");
    assert.deepEqual(kept, ["conv-9"], "told once");
    assert.equal(typeof store.reset, "undefined", "no start over: + New chat is a new chat");
    const late = createDoStore(null);
    late.setOnConversation((id) => kept.push(`late:${id}`));
    await late.ask(api, "hi");
    assert.equal(kept.at(-1), "late:conv-9");
  });
  test("a chat's conversation is read back once; one the server will not open here says so and is never re-pointed", async () => {
    const t = fakeTransport({ "GET /api/v1/argus/do/conversations/conv-1": { data: { turns: [{ role: "user", message: "hi", at: "2026-11-06T15:00:00Z" }, { parts: [ALL_PARTS[0]] }] } } });
    const api = createArgusDoApi(t);
    const store = createDoStore("conv-1");
    await Promise.all([store.load(api), store.load(api)]);
    assert.equal(t.calls.length, 1, "read once");
    assert.deepEqual(store.get().entries.map((e) => e.from), ["you", "argus"]);
    const g2 = createDoStore("conv-x");
    await g2.load(createArgusDoApi(fakeTransport({ "GET /api/v1/argus/do/conversations/conv-x": new Error("SPARK API 404: {}") })));
    assert.equal(g2.get().conversationId, "conv-x", "the chat keeps its own conversation");
    assert.equal(g2.get().entries.at(-1).words, DO_GONE_WORDS);
  });
  test("the old shared conversation's id is taken out of this browser once (the import reads it)", () => {
    const storage = mem();
    storage.setItem(legacyConversationKey("biz-1"), "conv-old");
    assert.equal(takeLegacyConversationId(storage, "biz-1"), "conv-old");
    assert.equal(storage.getItem(legacyConversationKey("biz-1")), null);
    assert.equal(takeLegacyConversationId(storage, "biz-1"), null);
    assert.equal(takeLegacyConversationId(null, "biz-1"), null);
  });
  test("a conversation read back shows what its cards became: allowed, undone, changed, expired (dev click 6 Nov 2026)", async () => {
    const t = fakeTransport({ "GET /api/v1/argus/do/conversations/conv-7": { data: { conversationId: "conv-7", turns: [{ from: "you", text: "hi" }, { from: "argus", parts: [ALL_PARTS[4]] }], decisions: {
      "REQ-1": { answer: "allow_once", change: null, undone: "\"Spring\" is back to a draft. Nothing was sent." },
      "req-2": { answer: "change", change: "make it Friday", undone: null },
      "req-3": { answer: "expired", change: null, undone: null },
      "req-4": { answer: "maybe", change: null, undone: null },
    } } } });
    const store = createDoStore("conv-7");
    await store.load(createArgusDoApi(t));
    const st = store.get();
    assert.deepEqual(st.answered["req-1"], { choice: "allow_once", change: null, sending: false });
    assert.deepEqual(st.undone["req-1"], { sending: false, words: "\"Spring\" is back to a draft. Nothing was sent." });
    assert.deepEqual(st.answered["req-2"], { choice: "no", change: "make it Friday", sending: false });
    assert.deepEqual(st.answered["req-3"], { choice: "no", change: null, sending: false, expired: true });
    assert.equal(st.answered["req-4"], undefined, "an answer the Portal does not know is left open");
    assert.equal(store.pendingRequestId(), null, "the read-back card is not waiting");
    assert.equal(answeredWords("no", null, null, true), "This waited too long and expired. Nothing was done.");
  });
  test("a permission answered is marked; a failed answer gives the buttons back and says why; the pending card is found", async () => {
    const t = fakeTransport({
      "POST /api/v1/argus/do": { data: { conversationId: "c1", turn: { parts: [ALL_PARTS[4]] } } },
      "POST /api/v1/argus/do/permissions/req-1": { data: { conversationId: "c1", turn: { parts: [ALL_PARTS[5], ALL_PARTS[6]] } } },
    });
    const api = createArgusDoApi(t);
    const store = createDoStore(null);
    await store.ask(api, "Do it");
    assert.equal(store.pendingRequestId(), "req-1");
    await store.answer(api, "req-1", "allow_once");
    assert.deepEqual(store.get().answered["req-1"], { choice: "allow_once", change: null, sending: false });
    assert.equal(store.pendingRequestId(), null);
    await store.answer(api, "req-1", "always");
    assert.equal(t.calls.filter((c) => c.path.includes("permissions")).length, 1, "an answered card is not answered twice");

    const bad = createDoStore(null);
    const t2 = fakeTransport({ "POST /api/v1/argus/do": { data: { turn: { parts: [ALL_PARTS[4]] } } }, "POST /api/v1/argus/do/permissions/req-1": new Error("SPARK API 500: x") });
    const api2 = createArgusDoApi(t2);
    await bad.ask(api2, "Do it");
    await bad.answer(api2, "req-1", "allow_once");
    assert.equal(bad.get().answered["req-1"], undefined, "the buttons come back");
    assert.equal(bad.get().entries.at(-1).from, "note");
    assert.equal(bad.get().entries.at(-1).words, DO_FAILED_WORDS);
    assert.equal(bad.pendingRequestId(), "req-1", "the card still waits for an answer");
  });
  test("Undo says what the server undid; a refused Undo says why and keeps the button", async () => {
    const store = createDoStore(null);
    await store.undo(createArgusDoApi(fakeTransport({ "POST /api/v1/argus/do/actions/act-1/undo": { data: { ok: true, summary: "Unscheduled. Nothing was sent." } } })), "act-1");
    assert.deepEqual(store.get().undone["act-1"], { sending: false, words: "Unscheduled. Nothing was sent." });
    await store.undo(createArgusDoApi(fakeTransport({ "POST /api/v1/argus/do/actions/act-2/undo": { data: { ok: false, summary: "It already went out." } } })), "act-2");
    assert.equal(store.get().undone["act-2"], undefined);
    assert.equal(store.get().entries.at(-1).words, "It already went out.");
  });
  test("busy: a second question waits for the first", async () => {
    let release;
    const t = fakeTransport({ "POST /api/v1/argus/do": () => new Promise((r) => { release = () => r({ data: { turn: { parts: [ALL_PARTS[0]] } } }); }) });
    const api = createArgusDoApi(t);
    const store = createDoStore(null);
    const first = store.ask(api, "one");
    assert.equal(store.get().busy, true);
    await store.ask(api, "two");
    assert.equal(t.calls.length, 1);
    release();
    await first;
    assert.equal(store.get().busy, false);
  });
});


test("the Undo button uses the server's words for the deadline (the business's zone) when it sends them (7 Nov 2026)", () => {
  const p = readPart({ type: "done", summary: "x", links: [], undo: { actionId: "a1", until: "2026-11-10T22:00:00.000Z", untilText: "Tuesday, Nov 10 at 2:00 pm" } });
  assert.equal(p.undo.untilText, "Tuesday, Nov 10 at 2:00 pm");
  assert.equal(undoLabel(p.undo.until, p.undo.untilText), "Undo (until Tuesday, Nov 10 at 2:00 pm)");
  assert.match(undoLabel("2026-11-10T22:00:00.000Z"), /^Undo \(until /, "older answers still read");
});

// Series video 13 Nov 2026: a waiting card took the next message as its answer. Only a whole plain yes or no
// answers it now. Mutation check: typedCardAnswer returning "no" for anything unknown turns this red.
describe("typedCardAnswer: only a plain yes or no answers a waiting card", async () => {
  const { typedCardAnswer } = await import("../src/lib/argusDo.ts");
  test("yes words allow it once; no words say no", () => {
    for (const t of ["yes", "Yes.", "YES!", "ok", "Okay", "go ahead", "Yes, go ahead.", "do it", "Allow once", "approve", "send them", "yes please", "Sure thanks"]) assert.equal(typedCardAnswer(t), "allow_once", t);
    for (const t of ["no", "No.", "nope", "no thanks", "Don't", "don’t send it", "cancel", "not now", "never mind"]) assert.equal(typedCardAnswer(t), "no", t);
  });
  test("anything else is a new question (null), including a yes with more to it", () => {
    for (const t of ["", "Put STELLA's suggested categories on the bank lines", "yes, but only the ones in Plano", "Only the ones in Plano", "Send it Wednesday instead", "no, send it Wednesday", "What did I invoice last month?", "okay so what about the bank lines"]) assert.equal(typedCardAnswer(t), null, t);
  });
});
