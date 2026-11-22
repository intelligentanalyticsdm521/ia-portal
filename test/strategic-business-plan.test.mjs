// test/strategic-business-plan.test.mjs - the Strategic Business Plan and the IDA Business Manager, the Portal
// (approved by Brandon 17 Nov 2026 with all 14 Recommended answers: walks/MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17;
// contract projects/BUILD_SBP_CONTRACT_2026-11-18).
//   1. the API client: every route and body exactly as the contract (one file, src/lib/businessPlan.ts)
//   2. the words and the helpers (verdicts, downstream notes, worth, Home's line, the focus lines)
//   3. the screens, drawn: the actionable plan's every button by status, the second yes, the update cards (with
//      asksOnceMore), Your focus (Off only without the product), the locked words, a finding with its note
//   4. no stubbed data in the shipped path; plain words (no dashes, never "tenant", no X/Twitter)
//
// MUTATIONS (18 Nov 2026, each made once, this file red, restored):
//   M1 decideStep posting { action } without secondYes on the second yes  -> "the second yes" RED
//   M2 stepButtons offering "done" on a waiting step                       -> "every button by status" RED
//   M3 Off offered for a product the business has (hasNot ignored)          -> "Your focus" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import {
  BP_BASE, BP_WORDS, BUSINESS_PLAN_ROUTE, approveBusinessPlan, decideStep, decideUpdate, defaultPlanYear, findingCards, findingValue, focusMeaning,
  focusSummary, fromWords, getBusinessPlan, getManagerReport, homeLine, movementLine, noteWho, planStamp, planYears, runBusinessPlan, sameRunLine,
  setPieceFocus, splitFindings, fitWords, stepButtons, stepPill, strategyLine, verdictPill, whoName, worthWords,
} from "../src/lib/businessPlan.ts";
import { chatViewRoute } from "../src/lib/agentNav.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

// The screens are drawn once, before the tests (top-level await first, as test/manager-plan-page-words.test.mjs does).
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { StepsBox, UpdatesBox, FocusBox, StrategiesBox, FindingsBox, FindingCard, LockedBox } from "./src/pages/ida/StrategicBusinessPlanPage.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);

// -- 1. the API, exactly as the contract ----------------------------------------------------------------------
function fakeApi() {
  const calls = [];
  const rec = (m) => (p, b) => { calls.push([m, p, b]); return Promise.resolve({}); };
  return { calls, get: rec("GET"), post: rec("POST"), put: rec("PUT") };
}

test("1. every route and body is the contract's, on LUMEN /api/v1", async () => {
  const api = fakeApi();
  await getBusinessPlan(api);
  await getBusinessPlan(api, 2027);
  await runBusinessPlan(api);
  await setPieceFocus(api, "arion", "watch");
  await approveBusinessPlan(api, "p1");
  await decideStep(api, "s1", { action: "skip", reason: "Not for us" });
  await decideStep(api, "s2", { action: "done", secondYes: true });
  await decideUpdate(api, "u1", { action: "decline", note: "not this spring" });
  await getManagerReport(api, "stella", { year: "2026", quarter: "4" });
  assert.equal(BP_BASE, "/api/v1/il/business-plan");
  assert.deepEqual(api.calls, [
    ["GET", "/api/v1/il/business-plan", undefined],
    ["GET", "/api/v1/il/business-plan?year=2027", undefined],
    ["POST", "/api/v1/il/business-plan/run", {}],
    ["PUT", "/api/v1/il/business-plan/focus", { piece: "arion", focus: "watch" }],
    ["POST", "/api/v1/il/business-plan/approve", { planId: "p1" }],
    ["POST", "/api/v1/il/business-plan/steps/s1/decide", { action: "skip", reason: "Not for us" }],
    ["POST", "/api/v1/il/business-plan/steps/s2/decide", { action: "done", secondYes: true }],
    ["POST", "/api/v1/il/business-plan/updates/u1/decide", { action: "decline", note: "not this spring" }],
    ["GET", "/api/v1/il/managers/stella/report?year=2026&quarter=4", undefined],
  ]);
  // The managers' pages use the same LUMEN client (useSparkApi); every API call of the plan is in the one file.
  const page = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
  assert.match(page, /const lumen = useSparkApi\(\)/);
  assert.doesNotMatch(page, /\/api\/v1\/il\//, "no route typed on the page: lib/businessPlan.ts holds them");
});

test("1. where it lives: Ask IDA > Strategic Business Plan, ?view=plan (question 2 A)", () => {
  assert.equal(BUSINESS_PLAN_ROUTE, chatViewRoute("plan"));
  assert.equal(BUSINESS_PLAN_ROUTE, "/app/services/argus_chat?view=plan");
  assert.equal(defaultPlanYear(new Date(2026, 10, 18)), 2027, "next year from November");
  assert.equal(defaultPlanYear(new Date(2026, 5, 1)), 2026);
  assert.deepEqual(planYears(new Date(2026, 10, 18)), [2026, 2027], "the mockup's 2026 | 2027");
});

// -- 2. words and helpers ------------------------------------------------------------------------------------
const F = (o) => ({ key: "k", piece: "arion", metric: "Facebook followers", value: 212, unit: "count", period: "Q4 2026", movement: "up", verdict: "watch", downstreamNote: null, fromPieces: [], words: "Facebook followers up 38%", evidence: null, ...o });

test("2. one verdict, movement as a fact, her note names where it came from (question 7)", () => {
  assert.equal(verdictPill(F({ verdict: "watch", downstreamNote: "Growing the wrong thing." })), "Keep an eye on, set by IDA"); // verdict words of 17 Nov 2026
  assert.equal(verdictPill(F({ verdict: "doing_well" })), "On track");
  assert.equal(verdictPill(F({ verdict: "focus" })), "Needs attention");
  assert.equal(noteWho(F({ fromPieces: ["spark", "stella"] })), "IDA Business Manager, downstream note · after SPARK and STELLA");
  assert.equal(movementLine(F({ movement: "up" })), "Movement: up. That is a fact. Whether it is good for the business is the shared verdict.");
  const { well, focus } = splitFindings([F({ key: "a", verdict: "doing_well" }), F({ key: "b", verdict: "watch" }), F({ key: "c", verdict: "focus" })]);
  assert.deepEqual([well.map((f) => f.key), focus.map((f) => f.key)], [["a"], ["c", "b"]]); // Needs attention ahead of Keep an eye on
  assert.deepEqual(findingCards([F({ value: null }), F({ key: "x", value: 1840, unit: "count" })]).map((c) => c.big), ["1,840"]);
  assert.equal(findingValue({ value: 8.51, unit: "usd_per_hour" }), "$8.51 an hour");
  assert.equal(findingValue({ value: 38, unit: "pct" }), "38%");
  assert.equal(findingValue({ value: 4.5, unit: "hours" }), "4.5 hours");
  assert.equal(findingValue({ value: 412800, unit: "usd" }), "$412,800");
  assert.equal(sameRunLine("2026-11-30T09:00:00Z"), "Same run as your Strategic Business Plan, Mon 30 Nov 2026");
  assert.equal(sameRunLine(null), null, "no date, no stamp: never an invented one");
  assert.equal(fromWords({ proposedFrom: "business_plan" }), "From: your Strategic Business Plan");
  assert.equal(fromWords({ proposed_from: "business_plan" }), "From: your Strategic Business Plan");
  assert.equal(fromWords({ proposedFrom: "product" }), "From: this page");
  assert.equal(fromWords({}), "From: this page");
});

test("2. the steps, the worth, who does it; Home's one line from the page's own data (scope row 15)", () => {
  assert.equal(worthWords({ worthLow: 9000, worthHigh: 14000 }), "$9,000 to $14,000 a year");
  assert.equal(worthWords({ worthLow: null, worthHigh: null }), null, "no money claimed");
  assert.equal(whoName("oliver"), "Operations Manager");
  assert.equal(whoName("ida"), "IDA Business Manager");
  assert.equal(stepPill({ status: "skipped", reason: "Not now, ask me next month", who: "spark" }), "Skipped: Not now, ask me next month");
  assert.equal(stepPill({ status: "approved", reason: null, who: "spark" }), "Approved: with the Growth Manager");
  const page = (o) => ({ gate: { ultra: true, lockedWords: null }, plan: { id: "p", year: 2027, version: 1, status: "draft", summary: null, runId: "r", runAt: "2026-11-30T00:00:00Z" }, strategies: [], findings: [], steps: [], updates: [], decisions: [], howCounted: null, notRead: [], ...o });
  const w = (status) => ({ id: Math.random().toString(), piece: "arion", was: "", now: "", why: "", status, note: null });
  assert.equal(homeLine(page({ updates: [w("waiting"), w("waiting"), w("approved")] })), "Strategic Business Plan: 2 updates wait for your yes");
  assert.equal(homeLine(page({ updates: [w("waiting")], steps: [{ id: "s", status: "waiting" }] })), "Strategic Business Plan: 1 update and 1 step wait for your yes");
  assert.equal(homeLine(page({})), "Strategic Business Plan: your 2027 plan waits for your OK");
  assert.equal(homeLine(page({ gate: { ultra: false, lockedWords: "x" } })), null, "no IDA Ultra, no line");
  // D-SBP-NOT-VISIBLE-1120 (Brandon 20 Nov 2026, A: "Home's \"IDA, this morning\" links to it"): an Ultra business with no plan
  // yet still gets the line and Open the plan (it used to get nothing, so Home never pointed at the plan).
  assert.equal(homeLine(page({ plan: null }), new Date("2026-11-20T12:00:00Z")), "Strategic Business Plan: your 2027 plan is not written yet");
  assert.equal(homeLine(page({ plan: null }), new Date("2026-05-20T12:00:00Z")), "Strategic Business Plan: your 2026 plan is not written yet");
  assert.equal(homeLine(page({ plan: null, gate: { ultra: false, lockedWords: "x" } })), null, "no IDA Ultra, no line, plan or not");
  assert.equal(homeLine(null), null, "no answer from LUMEN, no line");
  assert.equal(planStamp(page({ howCounted: { minutesPerTouch: 6, overheadShare: "By hours of work", tooFewJobs: 8, period: "Dec 2025 to Nov 2026", privacy: "Only yours." } })), "Draft · version 1 · written Mon 30 Nov 2026 · Dec 2025 to Nov 2026");
});

test("2. Your focus, one line each; the strategy card's line is its most pressing finding", () => {
  assert.equal(focusMeaning("arion", "watch"), "Report only. Posts you already switched on keep running.");
  assert.equal(focusMeaning("spark", "focus"), "Weekly campaigns, win-back and call list from the Growth Manager.");
  assert.equal(focusMeaning("oliver", "focus"), "Weekly office work, plus the job-hours and forecast checks.");
  assert.equal(focusMeaning("stella", "watch"), "Report only. Rising costs still reach your plan.");
  const S = (piece, focus, name) => ({ piece, strategyName: name, managerName: "", focus, status: "watch", goal: "the goal", version: 1, quarter: "Q1 2027", path: "/" });
  assert.equal(focusSummary([S("arion", "watch", "Digital Brand Strategy"), S("spark", "focus", "Growth Strategy"), S("oliver", "focus", "Operations Strategy")]), "Growth, Operations");
  assert.equal(focusSummary([]), "Nothing on Focus yet", "IDA never picks a focus");
  assert.equal(strategyLine(S("arion", "watch", "x"), [F({ verdict: "doing_well", words: "fine" }), F({ verdict: "focus", words: "the pressing one" })]), "the pressing one");
  assert.equal(strategyLine(S("arion", "watch", "x"), []), "the goal");
});

// -- 3. the screens, drawn ------------------------------------------------------------------------------------
const step = (o) => ({ id: "s", rank: 1, title: "Price cleanups from $425", why: "They earn the least.", worthLow: 9000, worthHigh: 14000, who: "oliver", howWeKnow: "cleanups above $20 an hour by June", status: "waiting", asksOnceMore: true, reason: null, decidedAt: null, ...o });

test("3. the actionable plan: every button by status (Approve / Skip, with a reason / Change; Undo; Mark it done) (M2)", () => {
  assert.deepEqual(stepButtons({ status: "waiting" }), ["approve", "skip", "change"]);
  assert.deepEqual(stepButtons({ status: "approved" }), ["done", "undo"]);
  assert.deepEqual(stepButtons({ status: "skipped" }), ["undo"]);
  assert.deepEqual(stepButtons({ status: "done" }), []);
  const html = ui.render(ui.StepsBox, {
    steps: [step({ id: "a", status: "waiting" }), step({ id: "b", rank: 2, status: "approved" }), step({ id: "c", rank: 3, status: "skipped", reason: "Not for us" }), step({ id: "d", rank: 4, status: "done", asksOnceMore: false })],
    decisions: [], busy: null, onDecide: () => {}, onChange: () => {},
  });
  for (const a of ['data-sbp-step-approve="a"', 'data-sbp-step-skip="a"', 'data-sbp-step-change="a"', 'data-sbp-step-done="b"', 'data-sbp-step-undo="b"', 'data-sbp-step-undo="c"']) assert.ok(html.includes(a), a);
  assert.ok(!html.includes('data-sbp-step-approve="b"') && !html.includes('data-sbp-step-done="a"'));
  assert.match(html, /Skip, with a reason/);
  assert.match(html, /Mark it done/);
  assert.match(html, /Worth <b[^>]*>\$9,000 to \$14,000 a year<\/b>/);
  assert.match(html, /Asks you once more before any price, discount or spend changes/);
  assert.match(html, /Skipped: Not for us/);
  assert.match(html, /Your actionable plan/);
});

test("3. the second yes: a price, discount or spend step is done only with secondYes: true (the 338 CHECK, ported) (M1)", () => {
  const page = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
  assert.match(page, /onClick=\{\(\) => \(s\.asksOnceMore \? setConfirming\(s\.id\) : onDecide\(s, \{ action: "done" \}\)\)\}/);
  assert.match(page, /onDecide\(s, \{ action: "done", secondYes: true \}\); setConfirming\(null\);/);
  assert.equal(BP_WORDS.secondYes, "Yes, it is done");
  // Skip, with a reason: the Profit plan's four reasons, the select, Skip it and Cancel.
  assert.match(page, /STEP_SKIP_REASONS\.map\(\(r\) => <option key=\{r\} value=\{r\}>\{r\}<\/option>\)/);
  assert.match(page, /data-sbp-skip-ok/);
  assert.match(page, /data-sbp-skip-cancel/);
});

test("3. update cards: was / now / why, Approve / Change something / note / Decline; asksOnceMore shows, missing is false", () => {
  const u = (o) => ({ id: "u", piece: "spark", was: "Paid search for cleanups, $400 a month.", now: "Paid search for aeration, $250 a month.", why: "Aeration earns more.", status: "waiting", note: null, ...o });
  const html = ui.render(ui.UpdatesBox, { updates: [u({ id: "u1", asksOnceMore: true }), u({ id: "u2" }), u({ id: "u3", status: "declined", note: "not now" })], busy: null, onDecide: () => {}, onChange: () => {} });
  for (const a of ['data-sbp-update-approve="u1"', 'data-sbp-update-change="u1"', 'data-sbp-update-note="u1"', 'data-sbp-update-decline="u1"']) assert.ok(html.includes(a), a);
  assert.ok(html.includes('data-sbp-update-asks-once-more="u1"'));
  assert.ok(!html.includes('data-sbp-update-asks-once-more="u2"'), "a missing asksOnceMore is false");
  assert.match(html, /Growth Strategy/);
  assert.match(html, /2 wait/);
  assert.match(html, /Declined\. Your note: &quot;not now&quot;/);
  assert.match(html, /Updates to the platforms, waiting for your yes/);
});

test("3. Your focus: Focus / Watch / Off per strategy; Off only for a product the business does not have (M3)", () => {
  const S = (piece, focus) => ({ piece, strategyName: `${piece} strategy`, managerName: "", focus, status: "watch", goal: null, version: 1, quarter: "Q1 2027", path: "/" });
  const html = ui.render(ui.FocusBox, { strategies: [S("arion", "watch"), S("spark", "focus")], busy: null, hasNot: (p) => p === "spark", onPick: () => {} });
  const off = (piece) => new RegExp(`<button[^>]*disabled=""[^>]*data-sbp-focus-pick="${piece}:off"`).test(html);
  assert.equal(off("arion"), true, "has ARION: Off is not offered");
  assert.equal(off("spark"), false, "no SPARK: Off is offered");
  assert.match(html, /Set by you\. IDA never picks it\./);
  assert.match(html, /Report only\. Posts you already switched on keep running\./);
});

test("3. a finding with its verdict and IDA's downstream note under it; the locked words (question 14)", () => {
  const html = ui.render(ui.FindingCard, { f: F({ downstreamNote: "24 of the 31 leads asked for cleanups.", fromPieces: ["spark", "stella"] }) });
  assert.match(html, /Keep an eye on, set by IDA/);
  assert.match(html, /IDA Business Manager, downstream note · after SPARK and STELLA/);
  assert.match(html, /Movement: up\. That is a fact\./);
  const locked = ui.render(ui.LockedBox, { words: null, onUpgrade: () => {} });
  assert.match(locked, /The IDA Business Manager comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade\./);
  assert.match(locked, /See IDA Ultra/);
});

// -- 4. no stubs, plain words -----------------------------------------------------------------------------------
test("4. no stubbed data in the shipped path; plain words", () => {
  const files = ["src/lib/businessPlan.ts", "src/pages/ida/StrategicBusinessPlanPage.tsx", "src/help/howto/strategic-business-plan.ts"].map(read).join("\n");
  const words = files.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  assert.doesNotMatch(words, /Cedar Ridge|sample|lorem|mock(ed)? data|stub/i, "nothing made up reaches a screen");
  assert.doesNotMatch(words, /tenant|—|–/i);
  assert.doesNotMatch(files, /twitter|\bX \(formerly|x\.com/i);
  assert.doesNotMatch(words, /colour|organis|favourite|greyed/i, "American spelling");
});

test("phase 2 seams: the fit check and the strategy's what render when LUMEN sends them (contract file, Contract changes)", () => {
  assert.equal(fitWords(null), null, "nothing sent, nothing drawn");
  assert.equal(fitWords({ fits: true, words: "" }), "Fits your Strategic Business Plan");
  assert.equal(fitWords({ fits: false, words: "Works against step 2 of your plan: aeration first" }), "Works against step 2 of your plan: aeration first");
  const mp = read("src/pages/insights/ManagerPlanPage.tsx");
  assert.match(mp, /data-fit-check=/);
  // 18 Nov: the strategy's sections first, the Playbook plan's otherwise (the empty check no longer hides it).
  assert.match(mp, /\(strategy\?\.sections \|\| planSections\(p\.active\?\.bodyMd \|\| ""\)\)/);
});

// Walk 18 Nov 2026: "Not read this run" read "gross profit.; Your 2026 budget ..." and "(2 billed of 3)..".
test("notReadWords: sentences joined by spaces, one period each", async () => {
  const { notReadWords } = await import("../src/lib/businessPlan.ts");
  assert.equal(notReadWords(["6 jobs have no invoice yet.", "Snow Removal (2 billed of 3).", "Growth scorecard (SPARK)"]),
    "6 jobs have no invoice yet. Snow Removal (2 billed of 3). Growth scorecard (SPARK).");
  assert.equal(notReadWords([]), "");
});

// Walk 18 Nov 2026: an approved Digital Brand Strategy for Q1 2027 showed "No Digital Brand Strategy yet" on the
// Strategy tab, because the Playbook plan's empty flag was checked before plan.strategy.
test("the Strategy tab shows plan.strategy even when the Playbook plan is empty", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/pages/insights/ManagerPlanPage.tsx", import.meta.url), "utf8");
  assert.match(src, /if \(p\.empty && !strategy\) return/);
  assert.match(src, /s\.text \|\| "Not set yet\."/);
});

// Walk 18 Nov 2026: Adjustments history said "From: this page" for a card approved from the plan (LUMEN sends `from`).
test("fromWords reads LUMEN's `from` too", async () => {
  const { fromWords } = await import("../src/lib/businessPlan.ts");
  assert.equal(fromWords({ from: "business_plan" }), "From: your Strategic Business Plan");
  assert.equal(fromWords({ from: "product" }), "From: this page");
  assert.equal(fromWords({ proposedFrom: "business_plan" }), "From: your Strategic Business Plan");
});

// Walk 18 Nov 2026: "Talk through my Strategic Business Plan" got IDA Basic's trouble answer on an Ultra business.
test("the Business Manager's and the managers' starters always go to IDA's AI", async () => {
  const { isAiStarter } = await import("../src/lib/businessPlan.ts");
  const { MANAGERS } = await import("../src/lib/managers.ts");
  const starters = MANAGERS.map((m) => m.starter);
  assert.equal(isAiStarter("Talk through my Strategic Business Plan", starters), true);
  assert.equal(isAiStarter("  talk through my strategic business plan ", starters), true);
  for (const s of starters) assert.equal(isAiStarter(s, starters), true, s);
  assert.equal(isAiStarter("how do I approve my plan", starters), false, "a typed how-to still goes to IDA Basic first");
  const { readFileSync } = await import("node:fs");
  const page = readFileSync(new URL("../src/pages/argus/AskArgusPage.tsx", import.meta.url), "utf8");
  assert.match(page, /isAiStarter\(text, MANAGERS\.map\(\(m\) => m\.starter\)\) \? \(\{ kind: "research" \} as const\) : routeLocally/);
  // ...and the do-chat beside the plan (the panel the starter actually uses when IDA can do work).
  const doChat = readFileSync(new URL("../src/components/argus/do/ArgusDoChat.tsx", import.meta.url), "utf8");
  // Before the free local route. Consultant mode's own line (everything goes to the consultant's IDA, 17 Nov 2026)
  // sits between the two and sends to IDA's AI too.
  assert.match(doChat, /if \(isAiStarter\(text, MANAGERS\.map\(\(m\) => m\.starter\)\)\) \{ ask\(text\); return; \}\n(?:\s*\/\/[^\n]*\n)*\s*if \(working\) \{ ask\(text\); return; \}\n(?:[^\n]*\n){0,8}?\s*const r = doRoute\(/);  // review/1117: IDA Basic's meaning-model lookup sits between
});
