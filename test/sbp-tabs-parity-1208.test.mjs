// test/sbp-tabs-parity-1208.test.mjs - GATE D for the Strategic Business Plan as plan pills + seven tabs (mockup
// "Strategy Plan Tabs", approved by Brandon 8 Dec 2026: "Approved, build it"; WORK_PROCESS section 9; memory
// feedback_rewrite_parity_gate). Every one of the 42 rows of the mockup's "Nothing dropped" table must have a HOME in the
// new screen: not just somewhere in its files, but inside the part of the screen the table's right column names
// (Summary, Where you stand, Strategy, 90 days, Monthly review, Budget, the header, Needs you, Ask IDA...). This test
// blocks the switch (VITE_SBP_TABS on in production) and the retire of the old screens; the old screens stay drawn
// and reachable until Brandon has walked both.
//
// MUTATIONS (8 Dec 2026, each made once, the GUARD red, restored):
//   M1 <SmallAccounts moved from Where you stand into the Strategy tab      -> row 21 RED (home is Where you stand)
//   M2 the Needs you panel's <NeedsYouTab removed                            -> row 40 RED
//   M3 {tab === "review" && <ReviewTab ...} removed from PlanTabsPage        -> "every part ... is drawn" RED (Monthly
//      review, home of rows 13, 32, 33, 36, would no longer be on screen)
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/sbp-tabs-parity-1208.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

import { PLAN_TABS_PARITY } from "../src/lib/planTabsParity.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const A = read("src/components/ida/planTabs/TabsA.tsx");
const B = read("src/components/ida/planTabs/TabsB.tsx");
const PAGE = read("src/pages/ida/PlanTabsPage.tsx");
const LIB = read("src/lib/planTabs.ts");
const DOC = read("src/lib/planDocument.ts");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const ASK = read("src/pages/argus/AskArgusPage.tsx");

/** One function's source: from `function NAME(` to the next top-level function or const. */
function fn(src, name) {
  const at = src.search(new RegExp(`\\n(?:export )?function ${name}\\(`));
  assert.ok(at >= 0, `function ${name} exists`);
  const rest = src.slice(at + 1);
  const end = rest.slice(1).search(/\n(?:export )?(?:function|const) /);
  return end < 0 ? rest : rest.slice(0, end + 1);
}

// The parts of the new screen. Each is the tab (or panel) the mockup's right column names, as the code draws it.
const HOMES = {
  header: { code: fn(PAGE, "PlanTabsPage"), drawn: null },
  summary: { code: fn(A, "SummaryTab"), drawn: '{tab === "summary" && <SummaryTab c={c} />}' },
  stand: { code: [fn(A, "StandTab"), fn(A, "ChartArea"), fn(A, "NotRead")].join("\n"), drawn: '{tab === "stand" && <StandTab ' },
  strategy: { code: [fn(A, "StrategyTab"), fn(A, "WholeSteps"), fn(A, "Initiative")].join("\n"), drawn: '{tab === "strategy" && <StrategyTab ' },
  days: { code: [fn(B, "DaysTab"), fn(B, "TaskRow"), fn(B, "QuarterPicker")].join("\n"), drawn: '{tab === "days" && <DaysTab c={c} />}' },
  forecast: { code: fn(B, "ForecastTab"), drawn: '{tab === "forecast" && <ForecastTab c={c} />}' },
  budget: { code: fn(B, "BudgetTab"), drawn: '{tab === "budget" && <BudgetTab c={c} />}' },
  review: { code: [fn(B, "ReviewTab"), fn(B, "QuarterPicker")].join("\n"), drawn: '{tab === "review" && <ReviewTab c={c} />}' },
  // The Watch card and the manager's own notes sit inside every strategy tab.
  watch: { code: [fn(A, "WatchCard"), fn(A, "ManagerNote")].join("\n"), drawn: "<WatchCard c={c} piece={" },
  // Needs you and How it's counted are side panels of the header; Ask IDA is the panel beside the content.
  needs: { code: PAGE.slice(PAGE.indexOf('<SidePanel open={panel === "needs"}'), PAGE.indexOf('<SidePanel open={panel === "counted"}')), drawn: null },
  counted: { code: PAGE.slice(PAGE.indexOf('<SidePanel open={panel === "counted"}')), drawn: null },
  ida: { code: PAGE.slice(PAGE.indexOf("const idaShown"), PAGE.indexOf('<SidePanel open={panel === "needs"}')), drawn: null },
  // The address book and the client document (the PDF prints the same seven tabs).
  lib: { code: LIB, drawn: null },
  pdf: { code: DOC, drawn: null },
  // The entry from each product's Insights > Strategy row.
  entry: { code: fn(MP, "ManagerPlanPage"), drawn: null },
};

/**
 * Row -> where its feature lives. `say` is a word of the table's right column that names that home, so the map can
 * never drift from what Brandon approved; `at` is [home, mark] pairs that must be found IN that home.
 */
const ROW_HOMES = {
  1: { say: "before the tabs", at: [["header", "if (!ultra)"], ["header", "<LockedBox"]] },
  2: { say: "Header", at: [["header", "data-sbp-crumb"], ["header", "data-sbp-title"], ["header", "data-sbp-status"], ["header", "PLAN_PAGE_WORDS.status"]] },
  3: { say: "Summary", at: [["summary", "data-pt-stand-line"], ["summary", "PLAN_HEADLINES"], ["summary", "PLAN_PERIOD_WORDS"]] },
  4: { say: "Working / not", at: [["summary", "<TopFive"], ["summary", 'sub: "wl", f: key'], ["stand", "<FindingCard"], ["stand", "<FindingsBox"]] },
  5: { say: "every part of the full report is a tab", at: [["header", "SEVEN_TABS.map"], ["header", "data-seven-tab"]] },
  6: { say: "The seven tabs", at: [["lib", '{ key: "summary", label: "Summary" }'], ["lib", '{ key: "stand", label: "Where you stand" }'], ["lib", '{ key: "strategy", label: "Strategy" }'], ["lib", '{ key: "days", label: "90 days" }'], ["lib", '{ key: "review", label: "Monthly review" }']] },
  7: { say: "Top 3 moves", at: [["summary", "data-pt-goals"], ["summary", "data-pt-priorities"], ["summary", "data-pt-move-open"], ["summary", "PT_WORDS.topMoves"]] },
  8: { say: "Approve the plan", at: [["header", "data-sbp-approve-plan"], ["header", "data-sbp-change-plan"], ["header", "data-sbp-not-now"], ["header", "data-sbp-decide-now"], ["header", "BP_WORDS.approveNote"], ["header", 'kind: "plan"'], ["needs", 'n.kind === "plan"']] },
  9: { say: "PDF button in the header", at: [["header", "data-plan-pdf"], ["header", "printPlanDocument(doc)"], ["pdf", "DOC_SECTIONS"]] },
  10: { say: "Strategy tab", at: [["strategy", "The goal"], ["strategy", "<b>How:</b>"], ["lib", "`IDA, in ${c.product}`"], ["strategy", "Gaps it closes:"], ["strategy", "What's working:"], ["strategy", "What you told IDA"], ["strategy", "Consultant work asked for:"], ["strategy", "On Watch:"], ["watch", "data-plan-watch"]] },
  11: { say: "Strategy tab", at: [["strategy", "data-sbp-start-interview"], ["strategy", "Work on it with IDA"], ["strategy", "onDataOnly={c.runFromData}"], ["header", 'panel: "interview"']] },
  12: { say: "90 days", at: [["days", "planMonths"], ["days", "data-pt-month-picker"], ["days", "monthNotes"]] },
  13: { say: "Monthly review", at: [["review", "data-pt-checkins"], ["review", "day ${track.day} of each month"], ["review", "changes wait"], ["review", "decisionLine"]] },
  14: { say: "Year in the header", at: [["header", "data-sbp-year"], ["strategy", "data-sbp-focus-summary"], ["strategy", "data-pt-focus-change"], ["header", "data-plan-pill"]] },
  15: { say: "Where you stand", at: [["stand", "<Stands page={c.page} profit={c.profit}"]] },
  16: { say: "Summary strategy cards", at: [["summary", "From your interview:"], ["summary", "data-pt-open-plan"]] },
  17: { say: "Financial > Where you stand", at: [["stand", "<JobsEarn"], ["stand", "<StellaEarnings"], ["stand", "data-pt-open-fin-jobs"]] },
  18: { say: "Whole business > Strategy", at: [["strategy", "<StepsBox"], ["strategy", "stepChangeStarter"], ["strategy", "BP_WORDS.lastMonth"], ["header", 'kind: "step"'], ["needs", 'n.kind === "step"']] },
  19: { say: "Whole business > Summary", at: [["summary", "data-pt-strategies"]] },
  20: { say: "Working / not", at: [["stand", "<FindingsBox"], ["stand", "<FindingCard"]] },
  21: { say: "Financial > Where you stand", at: [["stand", "<SmallAccounts small={c.page.smallAccounts}"]] },
  22: { say: "Strategy > Changes", at: [["strategy", "<UpdatesBox"], ["strategy", "decideUpdate"], ["strategy", "<AdjustmentsTab"], ["header", 'kind: "update"'], ["needs", 'n.kind === "update"']] },
  23: { say: "Set to Focus", at: [["strategy", "<FocusBox"], ["strategy", "<ManagerOfferBox"], ["watch", "data-plan-set-focus"]] },
  24: { say: "Foot of Where you stand", at: [["stand", "data-pt-not-read"], ["stand", "<NotRead"]] },
  25: { say: "Run again", at: [["header", "data-sbp-run-again"], ["header", "runBusinessPlan"]] },
  26: { say: "How it's counted", at: [["header", "data-plan-counted"], ["counted", "<CountedTab"]] },
  27: { say: "History", at: [["strategy", "<HistoryTab"], ["header", "data-plan-version"], ["header", 'sub: "history"']] },
  28: { say: "under the tabs", at: [["header", "data-sbp-notice"]] },
  29: { say: "Ask IDA panel", at: [["ida", "data-plan-ida-panel"], ["ida", "data-plan-ida-chip"], ["ida", "data-plan-ida-fab"], ["ida", "idaReading"]] },
  30: { say: "Ask IDA panel", at: [["review", "PT_WORDS.talk"], ["header", "data-plan-ida"]] },
  31: { say: "Needs you = header button", at: [["strategy", "count: adjN"], ["header", "data-plan-needs-count"], ["strategy", "label: PT_WORDS.changes"]] },
  32: { say: "Track = Monthly review", at: [["stand", 'step="assess"'], ["strategy", 'step="goal"'], ["strategy", 'step="plan"'], ["review", 'step="track"'], ["header", 'panel: "interview"']] },
  33: { say: "quarter picker", at: [["days", "<QuarterPicker"], ["review", "<QuarterPicker"], ["days", "data-quarter-line"], ["days", "quarterLine("]] },
  34: { say: "Line under the title", at: [["header", "sameRunLine"], ["header", "data-open-plan"], ["header", 'data-action="run-again"']] },
  35: { say: "Where you stand area pills", at: [["stand", "data-pt-working"], ["stand", 'data-findings="doing-well"'], ["stand", 'label: "Small accounts"'], ["stand", 'label: "Job earnings"'], ["stand", "pt-stand-subs"]] },
  36: { say: "Growth > Monthly review", at: [["review", "<GrowthResultsTab"]] },
  37: { say: "90 days, by week", at: [["days", "<PlaybookResultsTab"], ["days", "data-pt-weeks"]] },
  38: { say: "Growth > Strategy", at: [["strategy", "<GrowthPlanTab"], ["days", "data-pt-calendar"], ["budget", "budgetRows"]] },
  39: { say: "Strategy tab", at: [["strategy", "<PlaybookPlanTab"], ["strategy", "Open the Playbook"], ["strategy", '"data-action": "change-with-ida"']] },
  40: { say: "Needs you panel", at: [["needs", "<NeedsYouTab"], ["needs", "data-plan-need-week"], ["needs", "data-plan-need="]] },
  41: { say: "inside the tabs", at: [["watch", "data-managers-off"], ["watch", "data-manager-soon"], ["header", "<LockedBox"]] },
  42: { say: "opens this screen with that plan picked", at: [["entry", "<Navigate replace to={planTabsRoute(m.kind"], ["lib", "PLAN_INSIGHTS"]] },
};

/** The approved mockup's own table: the artifact Brandon approved, else the knowledge base copy (either, when on this machine). */
function mockupRows() {
  for (const f of [
    "C:/Users/brand/.claude/projects/C--dev-claude-code/6852f87e-92b4-41a7-8752-403a005085c3/tool-results/artifact-68217df1-1796662686-5fe9.html",
    "C:/Users/brand/OneDrive/Desktop/Claude Code Session Sync/knowledge-base/walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07.html",
  ]) {
    if (existsSync(f)) return JSON.parse(/<script id="parity-data" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(f, "utf8"))[1]);
  }
  return null;
}

test("the table is the approved mockup's 42 rows, word for word", () => {
  assert.equal(PLAN_TABS_PARITY.length, 42);
  const rows = mockupRows();
  if (rows) assert.deepEqual(PLAN_TABS_PARITY.map((r) => [r.was, r.goes]), rows, "lib/planTabsParity.ts is the mockup's own list");
  assert.deepEqual(Object.keys(ROW_HOMES).map(Number), PLAN_TABS_PARITY.map((r) => r.n), "every row has a home in this test");
});

test("each row's home is the part of the screen the mockup names (the map cannot drift from the approved words)", () => {
  for (const r of PLAN_TABS_PARITY) assert.ok(r.goes.includes(ROW_HOMES[r.n].say), `row ${r.n}: "${ROW_HOMES[r.n].say}" is in "${r.goes}"`);
});

test("every part of the screen a row lives in is drawn (each tab on its own key, the Watch card inside the strategy tabs)", () => {
  for (const [k, h] of Object.entries(HOMES)) if (h.drawn) assert.ok((k === "watch" ? A + B : PAGE).includes(h.drawn), `${k} is drawn: ${h.drawn}`);
  assert.ok(PAGE.includes('open={panel === "needs"}') && PAGE.includes('open={panel === "counted"}'), "Needs you and How it's counted open as side panels from any tab");
});

test("GUARD: every one of the 42 rows has a home in the new screen (Gate D: this blocks the switch and the retire)", () => {
  const red = [];
  for (const r of PLAN_TABS_PARITY) {
    const miss = ROW_HOMES[r.n].at.filter(([home, mark]) => !HOMES[home].code.includes(mark)).map(([home, mark]) => `${mark} (in ${home})`);
    if (miss.length) red.push(`row ${r.n} "${r.was}" -> "${r.goes}": ${miss.join(" | ")}`);
  }
  assert.deepEqual(red, [], `rows with no home on the new screen:\n${red.join("\n")}`);
});

test("the switch blocks nothing yet: the old plan page and the old strategy pages are still drawn, whole, and reachable", () => {
  assert.ok(ASK.includes("<StrategicBusinessPlanPage chat={planChat} onAsk={askInPlan} onInterview={openInterview} onWork={openWork} />"), "Ask IDA still draws the old plan page");
  assert.ok(ASK.includes('const oldPlan = !SBP_TABS || params.get("old") === "1";'), "switch off = the old page; switch on = the new screen, the old one one click away (More)");
  assert.ok(MP.includes("export function ManagerPlanPageOld(") && MP.includes("return <ManagerPlanPageOld m={m} />;"), "the old strategy page is still drawn");
  assert.ok(PAGE.includes("data-plan-old") && PAGE.includes("oldStrategyRoute(piece)") && PAGE.includes("OLD_PLAN_ROUTE"), "More > Open the old plan page / Open the old strategy page");
  // Every box the new screen borrows is still exported by the old screens (one component, two homes: nothing re-made).
  for (const name of ["StartBox", "Stands", "JobsEarn", "StepsBox", "FindingsBox", "UpdatesBox", "FocusBox", "CountedTab", "HistoryTab", "SmallAccounts", "ManagerOfferBox", "LockedBox", "FindingCard"]) assert.match(SBP, new RegExp(`export function ${name}\\(`), `StrategicBusinessPlanPage still exports ${name}`);
  for (const name of ["GrowthPlanTab", "PlaybookPlanTab", "StellaEarnings", "GrowthResultsTab", "PlaybookResultsTab", "AdjustmentsTab", "NeedsYouTab"]) assert.match(MP, new RegExp(`export function ${name}\\(`), `ManagerPlanPage still exports ${name}`);
});
