// test/ask-argus-help-answer.test.mjs - Ask ARGUS answers "how do I / where is"
// and the business's own setup with NO model (Brandon, 21 Oct 2026: "I don't
// want it to call Claude or ChatGPT because that costs us money").
//
//   1. the answerer: words, typos, BM25, one / two / none;
//   2. the routing: the eight proof questions land where they should, and a
//      how-do-I question is NEVER sent to Research;
//   3. the data answers: the workflow in plain steps from its definition, the
//      Call list, leads left, campaigns, approvals, the plan; a page the plan
//      doesn't include reads nothing;
//   4. the cost guard: fetch replaced by a thrower, every read recorded, no
//      path is the paid model's, no answer carries usage spend; the sources
//      hold no fetch and no Research address.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { tokenize, editDistance, correctWords, searchHelp, answerHelp, helpWords, prepareIndex, NO_MATCH_WORDS } from "../src/lib/helpAnswer.ts";
import { dataIntentOf, answerData, describeDefinition, nextRunWords, flowNameIn } from "../src/lib/askArgusData.ts";
import { routeLocally, RESEARCH_PATH } from "../src/lib/askArgus.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const deps = (over = {}) => ({
  matchIntent: () => ({ intent: null, score: 0 }),
  searchSteps: () => [],
  help: { index: INDEX, features: null, flowNames: ["New leads - weekly outreach", "Welcome new contacts"], ...over },
});

// -- the cost guard runs around every block: any network call throws -----------------------
const realFetch = globalThis.fetch;
const realXhr = globalThis.XMLHttpRequest;
const calls = [];
before(() => {
  globalThis.fetch = (...a) => { calls.push(String(a[0])); throw new Error("NETWORK CALL FROM THE HELP PATH"); };
  globalThis.XMLHttpRequest = function () { calls.push("xhr"); throw new Error("NETWORK CALL FROM THE HELP PATH"); };
});
after(() => { globalThis.fetch = realFetch; globalThis.XMLHttpRequest = realXhr; });

describe("1. the answerer", () => {
  test("phrases mean one thing: call list = calls to make = who to call; journey = workflow = automation; stage = lifecycle status", () => {
    assert.deepEqual(tokenize("who to call"), tokenize("call list"));
    assert.deepEqual(tokenize("my calls to make"), tokenize("call list"));
    assert.deepEqual(tokenize("journey"), tokenize("automation"));
    assert.deepEqual(tokenize("workflows"), tokenize("journeys"));
    assert.deepEqual(tokenize("stage"), tokenize("lifecycle status"));
  });
  test("edit distance and typo correction", () => {
    assert.equal(editDistance("wher", "where"), 1);
    assert.equal(editDistance("lsit", "list"), 1, "a swap is one");
    const p = prepareIndex(INDEX);
    assert.equal(correctWords("wher is my cal list", p.words, ["where", "call", "list"]), "where is my call list");
    assert.equal(correctWords("how do I chnage my lifecycel", p.words, ["change", "lifecycle"]), "how do i change my lifecycle");
  });
  test("one good answer, two close ones, or none", () => {
    const one = answerHelp("where do I approve emails before they send", INDEX);
    assert.notEqual(one.kind, "none");
    const none = answerHelp("how do I teleport my spaceship", INDEX); // 22 Oct 2026: "license" is a real word now (STELLA Accounting > Compliance Reminders)
    assert.equal(none.kind, "none");
    assert.equal(helpWords(none), NO_MATCH_WORDS);
  });
  test("the plan line: a page the business's plan doesn't include says which plan has it", () => {
    const r = answerHelp("how does the call list work", INDEX, { spark_call_list: { allowed: false, needs: "SPARK Pro" } });
    assert.equal(r.cards[0].needs, "SPARK Pro");
    assert.match(helpWords(r), /Your plan doesn't include this yet\. It comes with SPARK Pro\./);
  });
});

describe("2. the routing: the proof questions, and how-do-I never reaches Research", () => {
  const q = (text, over) => routeLocally(text, false, deps(over));
  test("where is my call list -> the Call list from the business's data", () => assert.deepEqual(q("where is my call list"), { kind: "data", intent: "call_list" }));
  test("how does my journey work -> the workflows from the business's data", () => assert.deepEqual(q("how does my journey work"), { kind: "data", intent: "flow" }));
  test("what does <workflow name> do -> that workflow", () => assert.deepEqual(q("what does New leads - weekly outreach do?"), { kind: "data", intent: "flow", flowName: "New leads - weekly outreach" }));
  test("what's waiting for my approval -> approvals", () => assert.equal(q("what's waiting for my approval").intent, "approvals"));
  test("how many leads do I have left -> leads", () => assert.equal(q("how many leads do I have left").intent, "leads"));
  test("how do I add someone to the call list -> the Add to call list button, its path, its tour", () => {
    const r = q("how do I add someone to the call list");
    assert.equal(r.kind, "answer");
    const c = r.message.pages[0];
    assert.equal(c.id, "spark_lead_inbox#add-to-call-list");
    assert.match(c.path, /^CRM & Marketing > Leads > Lead Inbox > .*Add to call list$/);
    assert.equal(c.route, "/app/services/spark_lead_inbox");
    assert.equal(c.stepId, "spark.spark_lead_inbox");
    // 16 Nov 2026 (Brandon): no "No AI usage was used" line; usage shows in the usage meter only.
    assert.equal(r.message.note, undefined);
  });
  test("where do I change my lifecycle -> Customer lifecycle in Settings, with its tour", () => {
    const r = q("where do I change my lifecycle");
    assert.equal(r.message.pages[0].id, "spark_customer_lifecycle");
    assert.equal(r.message.pages[0].path, "Settings (the gear) > SPARK > Customer lifecycle");
    assert.equal(r.message.pages[0].stepId, "settings.spark_customer_lifecycle");
  });
  test("a typo'd question still lands", () => {
    assert.deepEqual(q("wher is my cal list"), { kind: "data", intent: "call_list" });
    const ids = q("how do i chnage a contcts lifecycel").message.pages.map((c) => c.id);
    assert.ok(ids.includes("spark_contacts#modify-lifecycle-contact-window") && ids.includes("spark_customer_lifecycle"), ids.join(", "));
  });
  // 16 Nov 2026 (D-ASKIDA-CANNED-HELP-MISSES-QUESTION, Brandon: "I'm selling this as a smart AI"): on Ask
  // IDA's full page a how-do-I the help has no card for goes to IDA's AI answer. Until then it was answered
  // "I couldn't find a page" here (21 Oct 2026). The bubble keeps it free (ask-argus-bubble.test.mjs).
  test("no match on the full page: IDA's AI answers it (Research), not a no-match card", () => {
    assert.equal(q("how do I teleport my spaceship").kind, "research");
  });
  const HOW_DO_I = [
    "how do I send an invoice", "where are my contacts", "how do I import a spreadsheet", "where is the lead inbox", "how do I A/B test a subject line",
    "where are my saved searches", "how do I start a lead search", "how do I build a workflow", "how do I make a workflow wait two days",
    "where is the condition for the last email sent", "how do I end a workflow", "where do I approve emails before they send", "how do I connect my bank",
    "how do I invite my accountant", "where do I change my password", "how do I change my time zone", "where are the tutorials", "how do i fly to mars",
    "where is the thing for the stuff", "show me how to make a qr code", "walk me through the call list", "i can't find my campaigns",
  ];
  test(`${HOW_DO_I.length} how-do-I / where-is questions: every one a help card covers stays free here; the one nothing covers goes to IDA`, () => {
    for (const t of HOW_DO_I.filter((x) => x !== "how do i fly to mars")) assert.notEqual(q(t).kind, "research", t);
    assert.equal(q("how do i fly to mars").kind, "research");
  });
  test("questions about the business's own numbers still go to Research (metered there), work too", () => {
    assert.equal(q("how did my business do last month compared with the month before?").kind, "research");
    assert.equal(q("write a social post about spring cleanups").kind, "research");
    assert.equal(q("what is my open rate").kind, "research");
  });
  test("without the help index the old routing is unchanged", () => {
    assert.equal(routeLocally("where is my call list", false, { matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [] }).kind, "research");
  });
});

// -- fake readers: every path recorded -----------------------------------------------------
const CATALOG = [{ connector_key: "spark", display_name: "SPARK", sort: 1, steps: [
  { step_key: "spark.start_schedule", connector_key: "spark", kind: "start", display_name: "On a schedule", description: "", outcomes: [], form: [], allowed: true, needs: null },
  { step_key: "spark.send_campaign", connector_key: "spark", kind: "action", display_name: "Send a campaign", description: "", outcomes: [], form: [], allowed: true, needs: null },
  { step_key: "global.wait", connector_key: "global", kind: "wait", display_name: "Wait", description: "", outcomes: [], form: [], allowed: true, needs: null },
  { step_key: "spark.split_engagement", connector_key: "spark", kind: "split", display_name: "Opened or clicked?", description: "", outcomes: ["yes", "no"], form: [], allowed: true, needs: null },
  { step_key: "spark.create_call_task", connector_key: "spark", kind: "action", display_name: "Create a call task", description: "", outcomes: [], form: [], allowed: true, needs: null },
  { step_key: "global.end", connector_key: "global", kind: "end", display_name: "End", description: "", outcomes: [], form: [], allowed: true, needs: null },
] }];
const DEF = {
  version: 1, start: { step_key: "spark.start_schedule", config: { weekday: 2, time: "09:00" } }, entry: "n1", exit_tags: [], goal: null,
  nodes: [
    { id: "n1", step_key: "spark.send_campaign", config: { campaign_id: 7 }, next: "n2" },
    { id: "n2", step_key: "global.wait", config: { days: 2 }, next: "n3" },
    { id: "n3", step_key: "spark.split_engagement", config: {}, outcomes: { yes: "n4", no: "end" } },
    { id: "n4", step_key: "spark.create_call_task", config: { title: "Call {{first name}}" }, next: "end" },
    { id: "end", step_key: "global.end", config: {} },
  ],
};
// The answerer runs on a fixed clock; the fake rows must hang off the SAME clock or they rot as the real date moves on (16 Nov 2026).
const NOW = Date.parse("2026-10-21T15:00:00Z");
function fakeSources(over = {}) {
  const paths = [];
  const lumen = {
    "/api/v1/call-tasks?status=open": { data: [
      { task_id: 1, contact_id: 5, name: "Dana Fox", business: "Fox Plumbing", score: 91, due_at: new Date(NOW).toISOString(), priority: "high", why_now: { kind: "opened", at: new Date(NOW - 3600e3).toISOString(), what: "Spring offer" } },
      { task_id: 2, contact_id: 6, name: "Lee Park", business: null, score: 40, due_at: new Date(NOW - 2 * 86400e3).toISOString(), priority: "normal" },
    ] },
    "/api/v1/campaigns": { data: [{ id: 7, name: "Spring offer", status: "scheduled", scheduled_at: "2026-10-27T14:00:00Z" }, { id: 8, name: "Fall draft", status: "draft" }] },
    "/api/v1/leads?status=new&limit=1": { data: [{}], total: 12 },
    "/api/v1/leadgen/credits": { data: { package: "growth", package_source: "stripe", included: 100, remaining: 64, base_included: 100, base_remaining: 64, refills_at: "2026-11-01T00:00:00Z", one_time_grants: [], delivered_this_period: 36, reserved_in_flight: 0, period_start: null, period_end: null } },
    "/api/v1/approvals?status=pending": { items: [{}, {}], total: 2 },
  };
  const src = {
    lumenGet: async (p) => { paths.push(`lumen ${p}`); if (!(p in lumen)) throw new Error(`no fake for ${p}`); return lumen[p]; },
    flows: {
      list: async () => { paths.push("platform /me/flows"); return [{ flow_id: "f1", name: "New leads - weekly outreach", status: "active", runs_active: 14, runs_done: 3, tags: ["spark"] }, { flow_id: "f2", name: "Welcome new contacts", status: "paused", runs_active: 0, runs_done: 0, tags: ["spark"] }]; },
      get: async (id) => { paths.push(`platform /me/flows/${id}`); return { flow_id: id, name: "New leads - weekly outreach", status: "active", definition: DEF, published_definition: DEF, approval_required: true, runs_active: 14, runs_done: 3 }; },
      catalog: async () => { paths.push("platform /me/flows/catalog"); return CATALOG; },
      approvals: async (id) => { paths.push(`platform /me/flows/${id}/approvals`); return [{ status: "pending", send_day: "2026-10-27", held_runs: 9 }]; },
    },
    usage: { balance: async () => { paths.push("oliver /argus/credits/balance"); return { granted: 1, used: 1, remaining: 1, plan: null, renewal_date: null, used_percent: 37, plan_credits: 100, carry_credits: 0 }; } },
    features: {},
    products: { spark: { owned: true, tier: "pro" }, oliver: { owned: true, tier: "pro" } },
    usagePlan: null,
    now: NOW,
    ...over,
  };
  return { src, paths };
}
const MODEL = /argus\/research|anthropic|openai|claude|chatgpt|\/v1\/messages|completions/i;

describe("3. the data answers, from the business's own data", () => {
  test("the workflow in plain steps from its definition: trigger, steps, the Condition's ways, the wait, the End", () => {
    const lines = describeDefinition(DEF, CATALOG, { campaign: (id) => (String(id) === "7" ? "Spring offer" : null) });
    assert.equal(lines[0], "Starts: On a schedule. Every Tuesday at 9:00 AM");
    assert.equal(lines[1], "1. Send a campaign: Sends Spring offer");
    assert.equal(lines[2], "2. Wait: For 2 days");
    assert.match(lines[3], /^3\. Opened or clicked\?/);
    assert.equal(lines[4], "   If yes:");
    assert.match(lines[5], /^ {6}4\. Create a call task: "Call \{\{first name\}\}"/);
    assert.equal(lines[6], "      End");
    assert.equal(lines[7], "   If no:");
    assert.equal(lines[8], "      End");
  });
  test("when it next runs", () => {
    assert.match(nextRunWords(DEF, Date.parse("2026-10-21T15:00:00")), /^Tuesday, October 27 at 9:00 AM$/);
  });
  test("how does my journey work: two workflows, one switched on -> that one, with on, next run, people, approvals", async () => {
    const { src, paths } = fakeSources();
    const a = await answerData("flow", "how does my journey work", src, INDEX);
    assert.match(a.text, /^New leads - weekly outreach\n\nStarts: On a schedule\. Every Tuesday at 9:00 AM/);
    assert.match(a.text, /It is switched on\. It next runs Tuesday, October 2\d at 9:00 AM/);
    assert.match(a.text, /14 people are in it now; 3 people have finished it\./);
    assert.match(a.text, /1 send day waits for your approval \(9 people\)/);
    assert.equal(a.pages[0].route, "/app/services/argus_workflows?flow=f1");
    assert.equal(a.pages[0].path, "Automations & Integrations > Workflows > Workflows > New leads - weekly outreach");
    assert.equal(a.pages.length, 1);
    assert.equal(a.note, undefined);
    assert.ok(paths.every((p) => !MODEL.test(p)), paths.join(", "));
  });
  test("where is my call list: the count, due today, the hottest names, the link", async () => {
    const { src } = fakeSources();
    const a = await answerData("call_list", "where is my call list", src, INDEX);
    assert.match(a.text, /^Your Call list has 2 calls \(1 due today, 1 overdue\)\. Hottest first:\n- Dana Fox \(Fox Plumbing\): hot/);
    assert.equal(a.pages[0].route, "/app/services/spark_call_list");
    assert.equal(a.pages[0].path, "CRM & Marketing > Outreach > Call list");
    assert.equal(a.pages[0].stepId, "spark.spark_call_list");
  });
  test("how many leads do I have left: the inbox count and the month's leads left", async () => {
    const { src } = fakeSources();
    const a = await answerData("leads", "how many leads do I have left", src, INDEX);
    assert.match(a.text, /Your Lead Inbox has 12 new leads waiting\./);
    assert.match(a.text, /Lead searches: 64 leads left this month\./);
    assert.match(a.text, /36\/100 monthly leads · resets November 1/);
  });
  test("campaigns scheduled, and approvals waiting", async () => {
    const { src } = fakeSources();
    const c = await answerData("campaigns", "what campaigns are scheduled", src, INDEX);
    assert.match(c.text, /^1 campaign is scheduled:\n- Spring offer: /);
    assert.match(c.text, /You also have 1 draft\./);
    const ap = await answerData("approvals", "what's waiting for my approval", src, INDEX);
    assert.match(ap.text, /2 items wait in Approvals\./);
    assert.match(ap.text, /- New leads - weekly outreach: 1 send day, 9 people/);
  });
  test("the plan and the usage meter, as a percentage (never credits)", async () => {
    const { src } = fakeSources();
    const a = await answerData("plan", "what plan am I on", src, INDEX);
    assert.match(a.text, /CRM & Marketing \(SPARK\): Pro/);
    assert.match(a.text, /AI and agent usage: 37% used this month\./);
    assert.ok(!/credit/i.test(a.text));
  });
  test("a page the plan doesn't include: the plan that has it, and NOTHING is read", async () => {
    const { src, paths } = fakeSources({ features: { spark_call_list: { allowed: false, needs: "SPARK Pro" } } });
    const a = await answerData("call_list", "where is my call list", src, INDEX);
    assert.match(a.text, /Your plan doesn't include Call list yet\. It comes with SPARK Pro/);
    assert.deepEqual(paths, []);
  });
  test("a read that fails says so (warn); it never falls through to a model", async () => {
    const { src } = fakeSources({ lumenGet: async () => { throw new Error("down"); } });
    const a = await answerData("call_list", "where is my call list", src, INDEX);
    assert.equal(a.tone, "warn");
    assert.match(a.text, /couldn't read that/);
  });
});

describe("4. the cost guard", () => {
  test("no network call was made by any answer above (fetch and XHR throw and record)", () => {
    assert.deepEqual(calls, []);
  });
  test("every data question's reads are our own GETs, none a model's, and no answer carries usage spend", async () => {
    for (const intent of ["flow", "call_list", "leads", "campaigns", "approvals", "plan"]) {
      const { src, paths } = fakeSources();
      const a = await answerData(intent, "where is my call list", src, INDEX);
      for (const p of paths) assert.ok(!MODEL.test(p) && !p.includes(RESEARCH_PATH), `${intent}: ${p}`);
      assert.ok(!("credits" in a), `${intent} carries no usage spend`);
      assert.equal(a.note, undefined, `${intent}: no "No AI usage was used" line`);
    }
  });
  test("the help and data modules hold no fetch, no Research address, no model name", () => {
    for (const f of ["src/lib/helpAnswer.ts", "src/lib/askArgusData.ts"]) {
      const code = read(f).replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      assert.ok(!/\bfetch\s*\(|XMLHttpRequest|import\.meta/.test(code), `${f}: no network of its own`);
      assert.ok(!/argus\/research|RESEARCH_PATH|anthropic|openai|claude|chatgpt/i.test(code), `${f}: no model path`);
    }
  });
  test("the page sends a data question to answerData and a help answer to say(), never to Research", () => {
    const page = read("src/pages/argus/AskArgusPage.tsx");
    const dataBlock = page.slice(page.indexOf('if (route.kind === "data")'), page.indexOf("setBusy(true);\n    try {\n      const answer = normalizeAnswer"));
    assert.ok(dataBlock.includes("answerData(route.intent, text, sources, HELP_INDEX, route.flowName, route.limit ?? null)"), "the plan limit asked rides along (D-ASKIDA-BASIC-PLAN-USAGE-LIMITS)");
    assert.ok(!dataBlock.includes("RESEARCH_PATH"));
    assert.match(dataBlock, /return;\s*\}$/m, "it returns before the Research call");
    assert.ok(page.indexOf('if (route.kind === "answer") { say(chatId, route.message); return; }') < page.indexOf("spark.post<unknown>(RESEARCH_PATH"));
  });
  test("flowNameIn reads the longest workflow name in a question", () => {
    assert.equal(flowNameIn("what does new leads weekly outreach do", ["New leads", "New leads - weekly outreach"]), "New leads - weekly outreach");
    assert.equal(dataIntentOf("how do I add someone to the call list"), null, "a how-do-I is never a data question");
  });
});
