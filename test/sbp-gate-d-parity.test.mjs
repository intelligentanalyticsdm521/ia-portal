// test/sbp-gate-d-parity.test.mjs - Gate D for the Strategic Business Plan (WORK_PROCESS section 9; scope
// SCOPE_STRATEGIC_BUSINESS_PLAN_2026-11-17 section 6, rows 1 to 22, every row "Port"): the screens being renamed and
// extended keep every feature. Each row is pinned by a selector, a word or a field on the built screen; the GUARD fails
// while any row is missing, which blocks the switch and the retire of pages/stella/ProfitPlanPage (kept in the code until
// Brandon has walked both, old on review/1125 and new on feat/sbp-1125, and passed it).
// Plus the names pin (scope section 9, "Names"): one table, src/lib/managerNames.ts, and no old name on a screen.
//
// MUTATIONS (18 Nov 2026, each made once, the GUARD red, restored):
//   M1 the Mark it done button taken off the actionable plan     -> row 19 RED
//   M2 "From:" taken off the Adjustments cards                    -> row 12 RED
//   M3 the Business Manager's Home line taken out                 -> row 15 RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { MANAGERS, MANAGER_WORDS, PLAN_QUESTION, PLAN_TABS } from "../src/lib/managers.ts";
import { MANAGER_NAMES, SERIES_NAMES, BUSINESS_PLAN_NAMES } from "../src/lib/managerNames.ts";
import { BP_WORDS, BUSINESS_PLAN_ROUTE } from "../src/lib/businessPlan.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { ASK_IDA_STEPS } from "../src/journeys/askIdaJourney.ts";
import { STELLA_DASHBOARDS } from "../src/analytics/stellaDashboards.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

// The Growth Strategy's Strategy tab, drawn (rows 6, 7 and 8).
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { GrowthPlanTab } from "./src/pages/insights/ManagerPlanPage.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const growthPlan = {
  quarter: { label: "Q1 2027", when: "next" }, jobWords: {}, versions: [{ version: 1, status: "approved" }, { version: 2, status: "draft" }],
  approved: { id: "a", version: 1, when: "this", runs: "Mon 5 Oct to Sun 3 Jan", goal: { newRevenueCents: 100000, inputs: { goalCents: { source: "your_data" } } }, budget: { monthlyCents: { value: 40000, source: "you_said" } },
    channels: [{ channel: "paid_search", home: "spark", monthlyCents: 40000, kpi: "customers" }], refusedChannels: ["tv"], lines: [{ id: "l1", weeks: "1-4", title: "Win-back", home: "spark", budgetCents: 0, target: { target: 5 }, job: "spark.bulk" }],
    bestCustomers: [{ customerName: "A. Smith" }], positioning: "Local and quick.", offer: "Free aeration check.", notRead: [{ source: "Ads", reason: "not connected" }], callScripts: "Three questions, then the photo walk.", closing: null },
  draft: { id: "d", version: 2, when: "next", runs: "Mon 4 Jan to Sun 4 Apr", lines: [] },
};
const GROWTH = ui.render(ui.GrowthPlanTab, { data: { plan: growthPlan }, busy: false, act: () => {}, talk: () => {} });

const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const PP = read("src/pages/stella/ProfitPlanPage.tsx");
const AGENT = read("src/pages/argus/ArgusAgentPage.tsx");
const IDASET = read("src/pages/ida/IdaSettingsPage.tsx");
const HOME = read("src/components/argus/do/ManagerMorningLines.tsx");
const ASK = read("src/pages/argus/AskArgusPage.tsx");
const has = (s, ...xs) => xs.every((x) => s.includes(x));
const GATE = "comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade";

// [row, feature today, where it goes, check]
const ROWS = [
  [1, "Breadcrumb <PRODUCT> Insights > <strategy>, title with its question", "same, the strategy's name; Is the strategy working, and what comes next?",
    () => has(MP, "<span>{crumbs}</span>", "{m.plan}<em") && PLAN_QUESTION === "Is the strategy working, and what comes next?"],
  [2, "Four tabs with counts (Adjustments waiting, Needs you waiting)", "Report, Strategy, Adjustments, Needs you",
    () => PLAN_TABS.map((t) => t.label).join("|") === "Report|Strategy|Adjustments|Needs you" && has(MP, 't.key === "adjustments" || t.key === "track" ? adjWaiting : t.key === "needs-you" ? waiting : 0')],
  [3, "Talk it through with IDA (the product's starter)", "same",
    () => has(MP, 'data="talk">{MANAGER_WORDS.talk}', "openAskArgus({ newChat: true, message: m.starter })")],
  [4, "Year and Quarter; later quarters Not planned yet; the quarter line", "same, every tab but Needs you",
    () => has(MP, 'data-tour="manager-plan-slicers"', '"Not planned yet"', "data-quarter-line", 'tab !== "needs-you"')],
  [5, "Notice and error lines; not switched on; coming soon", "same",
    () => has(MP, "data-notice", 'role="alert"', "data-managers-off", "data-manager-soon")],
  [6, "SPARK plan blocks: goal tiles with source tags, budget gap, channels, refused, 90-day lines, best customers, positioning, Not read", "Growth Strategy > Strategy, plus Call scripts and Closing",
    () => has(GROWTH, 'data-tour="growth-plan-goal"', 'data-tour="growth-plan-channels"', 'data-tour="growth-plan-calendar"', "Left out because you said no", "Best customers", "Positioning and offer", "Not read", 'data-source="your_data"', 'data-plan-heading="call-scripts"', 'data-plan-heading="closing"', "Three questions, then the photo walk.")],
  [7, "Draft: Approve the plan, Change something, Not now (note + Decide now), starts on its first Monday", "same",
    () => has(GROWTH, 'data-action="approve-plan"', 'data-action="change-plan"', 'data-action="not-now"', "starts on its first Monday") && has(MP, 'data="decide-now"')],
  [8, "Version history", "Strategy tab", () => has(GROWTH, "data-version-history") && has(MP, "Version history: {p.versions")],
  [9, "Playbook plan sections, Change it with IDA, next-quarter note", "the strategy's what; the how linked to the Playbook",
    () => has(MP, "data-plan-section={s.heading}", 'data="change-with-ida"', "{p.nextNote", "data-playbook-link", 'roleRoute(m.role, "playbook")')],
  [10, "SPARK Results: scorecard + note, Not read, each line against its target, monthly reviews linked to Adjustments", "Report tab, below the findings",
    () => has(MP, 'tour="growth-results-scorecard"', 'tour="growth-results-lines"', 'tour="growth-results-reviews"', "Nothing is guessed.", 'go({ tab: "adjustments" })', 'm.kind === "spark" ? <GrowthResultsTab')],
  [11, "Playbook Results: weeks of the quarter with status", "Report tab, Weeks of this quarter",
    () => has(MP, 'tour="manager-results-weeks"', "<PlaybookResultsTab data={data} />") && MANAGER_WORDS.weeksOf("Q4 2026") === "Weeks of Q4 2026"],
  [12, "Adjustments: was / now / why; Approve; Change something; note; Decline; history; ended note", "same, plus From: this page / your Strategic Business Plan",
    () => has(MP, 'data="approve-change"', 'data="change-change"', 'aria-label="Your note"', 'data="decline-change"', 'tour="manager-adjustments-history"', "a.endedNote", "<span data-change-from>{fromWords(c)}</span>", "data-change-from>· {fromWords(h)}")],
  [13, "Needs you: week card, Approve the week, usage, ARGUS line, each line Approve / Change / Skip, notes, IDA suggests, plan asks, filter note, Home note", "same",
    () => has(MP, 'data="approve-week"', "data-usage-line", "data-argus-line", 'data="approve-line"', 'data="change-line"', 'data="skip-line"', 'tour="manager-needs-you-suggests"', "data-plan-ask", "data-filter-note", "data-also-on-home")],
  [14, "Manager card on Agents: The <plan> ... are on <path>, Open the <plan>", "same words, new names; plus the IDA Business Manager's own card",
    () => has(AGENT, "data-manager-card={manager.kind}", "MANAGER_WORDS.agentsCard(manager)", "MANAGER_WORDS.agentsOpen(manager)") && has(IDASET, 'data-ida-agent="ida"', "{BP_WORDS.agentsOpen}", "BUSINESS_PLAN_ROUTE") && BP_WORDS.agentsOpen === "Open the Strategic Business Plan"],
  [15, "Home IDA, this morning: one line per manager", "same, plus the Business Manager's line",
    () => has(HOME, "data-manager-line={l.kind}", 'data-manager-line="ida"', "homeLine(plan)", "getBusinessPlan({ get })")],
  [16, "Locked words: comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade", "same, new names",
    () => MANAGER_WORDS.proLine(MANAGERS[0]).includes(GATE) && BP_WORDS.lockedLine.includes(GATE) && has(SBP, "<LockedBox")],
  [17, "Profit plan: What your jobs earn (ranking, headline, too few in gray, how sure)", "Financial Strategy > Report",
    () => has(MP, 'm.kind === "stella" && <div id="report-earn" className="scroll-mt-4"><StellaEarnings', "<Earn d={d}") && has(PP, "data-pp-ranking", "data-pp-headline", "data-pp-too-few", "data-pp-sure")],
  [18, "Profit plan: One job type (revenue to profit, hours by kind, touches, quotes won, days to paid, what is missing)", "opened from a job type on either page",
    () => has(MP, "<OneType d={d} typeKey={typeKey}") && has(SBP, "<OneType d={profit} typeKey={typeKey}") && has(PP, "data-pp-waterfall", "data-pp-hours", "data-pp-made-of", "data-pp-type-select")],
  [19, "Profit plan: Your plan (ranked steps, who, Approve / Skip with a reason / Undo / done with a second yes, last month's steps)", "Strategic Business Plan > Actionable plan",
    () => has(SBP, "data-sbp-step-approve", "data-sbp-step-skip", "data-sbp-skip-reason", "data-sbp-step-change", "data-sbp-step-undo", "data-sbp-step-done", 'action: "done", secondYes: true', "data-sbp-last-month", "<WhoPill who={s.who} />") && BP_WORDS.stepsTitle === "Your actionable plan"],
  [20, "Profit plan: How it's counted (minutes, overhead, drive, too few, period, privacy); jobs with no service, one pick each", "Strategic Business Plan > How it's counted",
    () => has(SBP, "<Counted s={settings}", "<JobsWithoutService", "data-sbp-counted-summary", "hc.period", "hc.privacy") && has(PP, "data-pp-minutes", "data-pp-overhead", "data-pp-drive", "data-pp-min-jobs", "data-pp-whose", "data-pp-service-pick")],
  [21, "One line on Margins and Service profitability linking to the full picture; Trends Unit Economics section", "the link opens the Strategic Business Plan",
    () => has(read("src/components/insights/ProfitPlanLine.tsx"), "<Link to={BUSINESS_PLAN_ROUTE}") && has(read("src/pages/stella/StellaUnitEconomicsPages.tsx"), "<ProfitPlanLine") && has(read("src/pages/oliver/OliverInsightsPage.tsx"), "<ProfitPlanLine")
      && STELLA_DASHBOARDS.find((d) => d.key === "unit_economics")?.sections.some((s) => s.key === "job_types")],
  [22, "Tours, Self Guided, How To (Let IDA manage your <area>, Profit plan help)", "rewritten per piece (Gate B)",
    () => {
      const sbp = HELP_TOPICS.find((t) => t.id === "strategic-business-plan");
      const step = ASK_IDA_STEPS.find((s) => s.id === "askida.plan");
      const managers = HELP_TOPICS.filter((t) => /^manage-/.test(t.id));
      return !!sbp && sbp.tour.includes("askida.plan") && !!step && (step.doIt || []).length >= 5 && managers.length === 3
        && managers.every((t) => t.answer.includes("Report, Strategy, Adjustments and Needs you")) && !!HELP_TOPICS.find((t) => t.id === "profit-plan");
    }],
];

test("22 rows, the scope's section 6 table, every one Port (nothing dropped)", () => {
  assert.deepEqual(ROWS.map((r) => r[0]), Array.from({ length: 22 }, (_, i) => i + 1));
});

test("GUARD every feature of today's plan pages is on the new screens (Gate D: blocks the switch and the retire while a row is missing)", () => {
  const missing = ROWS.filter((r) => !r[3]()).map((r) => `row ${r[0]}: ${r[1]} -> ${r[2]}`);
  assert.deepEqual(missing, []);
});

test("the old Profit plan page is not retired without Brandon's Pass (Gate D, rule 4): it stays in the code", () => {
  assert.match(PP, /export function ProfitPlanPage\(\)/);
  assert.match(read("src/pages/ServiceRouter.tsx"), /pages\/stella\/ProfitPlanPage stays in the code until Brandon's Pass on both/);
});

// -- Names (scope section 9): one table; every screen reads it; no old name on a screen ------------------------
test("names: one table of five, read by the managers, the plan page, Ask IDA, Agents and the help", () => {
  assert.deepEqual(SERIES_NAMES, {
    arion: { name: "Digital Brand Manager", plan: "Digital Brand Strategy" },
    spark: { name: "Growth Manager", plan: "Growth Strategy" },
    oliver: { name: "Operations Manager", plan: "Operations Strategy" },
    stella: { name: "Finance Manager", plan: "Financial Strategy" },
    ida: { name: "IDA Business Manager", plan: "Strategic Business Plan" },
  });
  for (const m of MANAGERS) assert.deepEqual([m.name, m.plan], [MANAGER_NAMES[m.kind].name, MANAGER_NAMES[m.kind].plan]);
  assert.equal(BP_WORDS.listLabel, BUSINESS_PLAN_NAMES.plan);
  assert.equal(BP_WORDS.chatTitle, `Your ${BUSINESS_PLAN_NAMES.name}`);
  assert.equal(BUSINESS_PLAN_ROUTE, "/app/services/argus_chat?view=plan");
  assert.match(ASK, /\{BP_WORDS\.listLabel\}/);
  // Every file that draws a name reads the table: no name typed into these screens.
  for (const f of ["src/lib/businessPlan.ts", "src/pages/ida/StrategicBusinessPlanPage.tsx", "src/pages/insights/ManagerPlanPage.tsx", "src/help/howto/strategic-business-plan.ts"]) {
    const code = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.doesNotMatch(code, /"(Digital Brand Manager|Growth Manager|Operations Manager|Finance Manager|IDA Business Manager)"/, `${f}: a typed manager name`);
  }
});

test("names: no old name on any screen (comments, the DEV-only business list and job titles aside)", () => {
  const files = ["src/lib/managers.ts", "src/lib/businessPlan.ts", "src/lib/profitPlan.ts", "src/lib/team.ts", "src/lib/agentNav.ts", "src/pages/insights/ManagerPlanPage.tsx", "src/pages/ida/StrategicBusinessPlanPage.tsx",
    "src/pages/argus/ArgusAgentPage.tsx", "src/pages/ida/IdaSettingsPage.tsx", "src/components/argus/do/ManagerMorningLines.tsx", "src/help/howto/manager-howto.ts", "src/help/howto/profit-plan.ts",
    "src/help/howto/strategic-business-plan.ts", "src/journeys/askIdaJourney.ts", "src/journeys/content/stellaPages.ts", "src/components/SubNav.tsx", "src/config/serviceCatalog.ts"];
  for (const f of files) {
    const code = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join("\n");
    assert.doesNotMatch(code, /Digital [Pp]resence [Mm]anager|Growth Analyst|Office Manager|Office plan|Profit Analyst|Books manager|Profit plan"|IDA as your manager"/, f);
  }
});
