// test/plan-tabs-parity.test.mjs - Gate D for the Strategic Business Plan as plan pills + seven tabs (approved by
// Brandon 7 Dec 2026; scope SCOPE_STRATEGY_PLAN_TABS_2026-12-07; WORK_PROCESS section 9). The 42 rows of the approved
// mockup's "Nothing dropped" pane (src/lib/planTabsParity.ts, generated from the mockup's own list) are each pinned to
// the new screen's source. The GUARD fails while any row's feature is missing: that blocks switching the old plan page
// and the old strategy pages off. They stay reachable (?old=1) until Brandon has walked both.
//
// MUTATIONS (7 Dec 2026, each made once, the GUARD red, restored):
//   M1 <CountedTab taken out of the How it's counted panel            -> row 26 RED
//   M2 the Growth scorecard taken off Monthly review                   -> row 36 RED
//   M3 the redirect taken off pages/insights/ManagerPlanPage           -> row 42 RED
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/plan-tabs-parity.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

import { PLAN_TABS_PARITY } from "../src/lib/planTabsParity.ts";
import { SEVEN_TABS, PLAN_SHORT, planPills, planPlaceFrom, planTabsRoute } from "../src/lib/planTabs.ts";
import { MANAGERS } from "../src/lib/managers.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const NEW_FILES = [
  "src/pages/ida/PlanTabsPage.tsx", "src/components/ida/planTabs/TabsA.tsx", "src/components/ida/planTabs/TabsB.tsx",
  "src/components/ida/planTabs/PlanCharts.tsx", "src/components/ida/planTabs/parts.tsx", "src/lib/planTabs.ts", "src/lib/planDocument.ts",
];
const NEW = NEW_FILES.map(read).join("\n");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const ASK = read("src/pages/argus/AskArgusPage.tsx");
const ROUTER = read("src/pages/ServiceRouter.tsx");

/** The marks of a row that are NOT on the new screen. */
function missing(row) {
  return row.marks.filter((m) => (m.startsWith("ENTRY:") ? !MP.includes(m.slice(6)) : !NEW.includes(m)));
}

test("the list is the approved mockup's 42 rows, word for word", () => {
  assert.equal(PLAN_TABS_PARITY.length, 42);
  assert.deepEqual(PLAN_TABS_PARITY.map((r) => r.n), Array.from({ length: 42 }, (_, i) => i + 1));
  for (const r of PLAN_TABS_PARITY) { assert.ok(r.was && r.goes, `row ${r.n} has both columns`); assert.ok(r.marks.length > 0, `row ${r.n} is pinned by at least one mark`); }
  // On a machine that has the knowledge base, the rows are compared with the mockup itself.
  const mock = "C:/Users/brand/OneDrive/Desktop/Claude Code Session Sync/knowledge-base/walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07.html";
  if (existsSync(mock)) {
    const rows = JSON.parse(/<script id="parity-data" type="application\/json">([\s\S]*?)<\/script>/.exec(readFileSync(mock, "utf8"))[1]);
    assert.deepEqual(PLAN_TABS_PARITY.map((r) => [r.was, r.goes]), rows);
  }
});

test("GUARD: every one of the 42 rows is on the new screen (Gate D: this blocks the switch and the retire)", () => {
  const red = PLAN_TABS_PARITY.map((r) => ({ n: r.n, was: r.was, missing: missing(r) })).filter((r) => r.missing.length);
  assert.deepEqual(red, [], `rows missing from the new screen:\n${red.map((r) => `  row ${r.n} (${r.was}): ${r.missing.join(" | ")}`).join("\n")}`);
});

test("the boxes the new screen reuses still hold every button they had", () => {
  for (const m of ["data-sbp-step-approve", "data-sbp-step-skip", "data-sbp-skip-reason", "data-sbp-step-change", "data-sbp-step-undo", "data-sbp-step-done", 'action: "done", secondYes: true', "data-sbp-last-month",
    "data-sbp-update-approve", "data-sbp-update-change", "data-sbp-update-note", "data-sbp-update-decline", "data-sbp-focus-pick", "data-offer-yes", "data-offer-no", "data-downstream-note", "data-small-accounts",
    "data-sbp-counted-summary", "<Counted s={settings}", "<JobsWithoutService", "data-sbp-decision", "data-sbp-version", "data-sbp-plan-version", "data-sbp-earn-row", "data-sbp-type-link", "data-sbp-cards"]) {
    assert.ok(SBP.includes(m), `StrategicBusinessPlanPage still has ${m}`);
  }
  for (const m of ['data="approve-change"', 'data="change-change"', 'data="decline-change"', "data-fit-check", "data-change-from", 'data="approve-week"', "data-usage-line", "data-argus-line", 'data="approve-line"', 'data="change-line"', 'data="skip-line"',
    "IDA suggests, this week", "data-plan-ask", "growth-results-scorecard", "growth-results-lines", "growth-results-reviews", "manager-results-weeks", "growth-plan-goal", "growth-plan-channels", "Left out because you said no", "Best customers",
    "Positioning and offer", "Call scripts", "Closing", "data-version-history", "data-playbook-link", "data-stella-earnings"]) {
    assert.ok(MP.includes(m), `ManagerPlanPage still has ${m}`);
  }
  for (const name of ["StartBox", "PartsBox", "Stands", "JobsEarn", "StepsBox", "StrategiesBox", "FindingsBox", "UpdatesBox", "FocusBox", "CountedTab", "HistoryTab", "SmallAccounts", "ManagerOfferBox", "LockedBox"]) assert.match(SBP, new RegExp(`export function ${name}\\(`));
  for (const name of ["GrowthPlanTab", "PlaybookPlanTab", "ReportTab", "StellaEarnings", "GrowthResultsTab", "PlaybookResultsTab", "AdjustmentsTab", "NeedsYouTab"]) assert.match(MP, new RegExp(`export function ${name}\\(`));
});

test("the old screens stay reachable until Brandon has walked both (?old=1)", () => {
  assert.ok(ASK.includes('params.get("old") === "1"'), "Ask IDA reads ?old=1");
  assert.ok(ASK.includes("<StrategicBusinessPlanPage chat={planChat} onAsk={askInPlan} onInterview={openInterview} onWork={openWork} />"), "the old plan page is still drawn");
  assert.ok(ASK.includes("<PlanTabsPage chat={interviewPanel ? planInterview : planChat} onAsk={askInPlan} />"), "the new screen is what Ask IDA > Strategic Business Plan opens");
  assert.ok(MP.includes('params.get("old") !== "1"') && MP.includes("export function ManagerPlanPageOld("), "the old strategy page is still drawn with ?old=1");
  assert.ok(NEW.includes("OLD_PLAN_ROUTE") && NEW.includes("oldStrategyRoute(piece)") && NEW.includes("data-plan-old"), "the new screen's More menu opens the old screen");
});

test("row 42: each product's Insights > Strategy row opens this screen with that plan picked", () => {
  for (const m of MANAGERS) {
    assert.match(ROUTER, new RegExp(`case '${m.page}': \\w+Page = <ManagerPlanPage m=\\{managerOfPage\\(serviceKey\\)!\\} />`), `${m.page} still draws ManagerPlanPage`);
    assert.equal(planTabsRoute(m.kind), `/app/services/argus_chat?view=plan&plan=${m.kind}`);
  }
  const q = (s) => new URLSearchParams(s);
  assert.deepEqual(planPlaceFrom(q("plan=oliver&tab=adjustments")), { plan: "oliver", tab: "strategy", sub: "changes", panel: null });
  assert.deepEqual(planPlaceFrom(q("plan=spark&tab=needs-you")), { plan: "spark", tab: "summary", sub: null, panel: "needs" });
  assert.deepEqual(planPlaceFrom(q("plan=arion&tab=report")), { plan: "arion", tab: "stand", sub: null, panel: null });
  assert.deepEqual(planPlaceFrom(q("tab=counted")), { plan: "whole", tab: "summary", sub: null, panel: "counted" });
  assert.deepEqual(planPlaceFrom(q("tab=history")), { plan: "whole", tab: "strategy", sub: "history", panel: null });
});

test("two levels only: five plan pills (Focus first, Watch after) and the same seven tabs in the document's order", () => {
  assert.deepEqual(SEVEN_TABS.map((t) => t.label), ["Summary", "Where you stand", "Strategy", "90 days", "Forecast", "Budget", "Monthly review"]);
  const pills = planPills([{ piece: "arion", focus: "watch" }, { piece: "spark", focus: "focus" }, { piece: "oliver", focus: "off" }, { piece: "stella", focus: "focus" }]);
  assert.deepEqual(pills.map((p) => p.key), ["whole", "spark", "stella", "arion", "oliver"]);
  assert.deepEqual(pills.map((p) => p.label), [PLAN_SHORT.whole, "Growth", "Financial", "Digital Brand", "Operations"]);
});
