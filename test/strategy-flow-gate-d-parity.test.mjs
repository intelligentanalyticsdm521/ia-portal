// test/strategy-flow-gate-d-parity.test.mjs - GATE D for the strategy consultant flow (WORK_PROCESS section 9; scope
// SCOPE_STRATEGY_CONSULTANT_FLOW_2026-11-20 section 9, rows 1 to 20): the Strategic Business Plan and the strategy
// pages change shape (four strategies to start; Discover | Where you are | Your goal | Who does what | Track | Needs you
// on the Digital Brand Strategy) and NOTHING on today's pages is dropped. Each row is pinned by a selector, a word or a
// field on the built screens; the GUARD fails while any row is missing, which blocks the switch. The old four tabs stay
// in the code for the three strategies whose interview is not open yet; retiring them needs Brandon's Pass after he has
// walked both.
// MUTATIONS (20 Nov 2026, each made once, the GUARD red, restored): M1 the Report content taken off Where you are
// (ReportTab gated to !flow) -> row 13 RED; M2 the Weeks of the quarter not drawn on Track -> row 13 RED; M3 the
// version history / Playbook link dropped by the heading filter -> row 14 RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PLAN_TABS } from "../src/lib/managers.ts";
import { BP_TABS } from "../src/lib/businessPlan.ts";
import { FLOW_TABS, flowTabFrom } from "../src/lib/strategyFlow.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { ASK_IDA_STEPS } from "../src/journeys/askIdaJourney.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), rel), "utf8");
const MP = read("src/pages/insights/ManagerPlanPage.tsx");
const SBP = read("src/pages/ida/StrategicBusinessPlanPage.tsx");
const FLOW = read("src/components/ida/StrategyFlow.tsx");
const HOME = read("src/components/argus/do/ManagerMorningLines.tsx");
const has = (src, ...needles) => needles.every((n) => src.includes(n));

/** [row, today's feature, its new home, the pin] */
const ROWS = [
  [1, "SBP status line, Approve the plan / Change something / Not now", "roll-up page, unchanged",
    () => has(SBP, "data-sbp-stamp", '"data-sbp-approve-plan"', '"data-sbp-change-plan"', '"data-sbp-not-now"')],
  [2, "SBP Where the business stands (summary words, privacy line)", "roll-up page",
    () => has(SBP, "<Stands page={page} profit={profit} />", "data-sbp-stands")],
  [3, "SBP Your actionable plan (Approve / Skip with a reason / Change / Undo / Mark it done / second yes)", "roll-up, every button kept",
    () => has(SBP, "<StepsBox steps={page.steps} decisions={page.decisions}", "data-sbp-step-approve", "data-sbp-step-skip", "data-sbp-skip-reason")],
  [4, "SBP The four strategies (status pill, one line, manager, focus, quarter, Open the strategy)", "same cards, plus each interview's progress",
    () => has(SBP, "<StrategiesBox strategies={page.strategies", "findings={page.findings} />", "data-sbp-start-row={r.piece}", "{r.words}")], // 8 Dec: the old page passes each strategy path through withOld() while the tabs are being walked
  [5, "SBP What IDA found, one verdict each", "kept on the plan and on each strategy's Where you are",
    () => has(SBP, "<FindingsBox findings={page.findings} />") && has(MP, 'tab === "report" && (!flow || flowTab === "assess") && <ReportTab')],
  [6, "SBP Your focus (Focus / Watch / Off, set by you)", "same; a Watch strategy stops at the goal",
    () => has(SBP, "<FocusBox strategies={page.strategies}") && has(FLOW, "data-flow-watch", 'data-action="make-focus"', 'data-action="keep-watch"')],
  [7, "SBP Not read this run; Run again", "each strategy's report keeps its own lines; Run again on the roll-up",
    () => has(SBP, "data-sbp-not-read", '"data-sbp-run-again"') && has(MP, "data-report-not-read", 'data-action="run-again"')],
  [8, "SBP How it's counted, History, Year", "same tabs",
    () => BP_TABS.map((t) => t.key).join("|") === "plan|counted|history" && has(SBP, "data-sbp-year={y}", "<HistoryTab page={page} />", "<CountedTab page={page}")],
  [9, "SBP chat beside (Talk through my Strategic Business Plan)", "same, and the interview runs in it",
    () => has(SBP, "{chat}", "onStart={(r) => (onInterview ? onInterview(r, year) : onWork ? onWork(r.piece) : ask(FLOW_STARTER(year, r)))}")],
  [10, "SBP Updates to the platforms (Was / Now / Why)", "roll-up list; each strategy's Track",
    () => has(SBP, "<UpdatesBox updates={page.updates}") && has(MP, 'tab === "adjustments" && <AdjustmentsTab')],
  [11, "Strategy page tabs Report / Strategy / Adjustments / Needs you", "Discover / Where you are / Your goal / Who does what / Track / Needs you",
    () => FLOW_TABS.map((t) => t.label).join("|") === "Discover|Where you are|Your goal|Who does what|Track|Needs you"
      && flowTabFrom("report") === "assess" && flowTabFrom("strategy") === "plan" && flowTabFrom("adjustments") === "track" && flowTabFrom("needs-you") === "needs-you"
      && has(MP, "(flow ? FLOW_TABS : PLAN_TABS).map", 'tab === "needs-you" && <NeedsYouTab')],
  [12, "Year / Quarter slicer, the quarter line, Same run as your Strategic Business Plan", "every step",
    () => has(MP, 'data-tour="manager-plan-slicers"', "data-quarter-line", "data-same-run", 'tab !== "needs-you"')],
  [13, "Report tiles, two verdict columns, IDA's note, movement, Weeks of the quarter", "Where you are (top five + the run's findings); Weeks on Track",
    () => has(MP, "<HeadlineRow cards={headlineCards(HEADLINES[m.kind], findings)} />", "<TopFive findings={findings}", 'data-findings="doing-well"', 'data-findings="focus-here"', "weeksElsewhere={flow}", 'flowTab === "track" && data.results && <PlaybookResultsTab data={data} />')
      && has(FLOW, 'data-flow-column="working"', 'data-flow-column="gaps"', "data-flow-full-report")],
  [14, "Strategy tab headings, Change it with IDA, version history, Playbook link", "Your goal (Goal, How we judge it); Who does what (the rest)",
    () => has(MP, 'flowTab === "goal" && <PlaybookPlanTab data={data} m={m} talk={talk} only={GOAL_HEADINGS} />', 'flowTab === "plan" && <PlaybookPlanTab data={data} m={m} talk={talk} except={GOAL_HEADINGS} />',
      'Object.freeze(["Goal", "How we judge it"])', 'data="change-with-ida"', "data-version-history", "data-playbook-link")],
  [15, "Growth: goal tiles with sources, budget gap, channels, 90-day lines, best customers, scripts, closing, scorecard, reviews", "unchanged until the Growth interview opens",
    () => PLAN_TABS.map((t) => t.label).join("|") === "Report|Strategy|Adjustments|Needs you" && has(MP, "export function GrowthPlanTab", 'data-tour="growth-plan-goal"', 'tour="growth-results-scorecard"', 'tour="growth-results-reviews"', 'data-plan-heading="call-scripts"', 'data-plan-heading="closing"')],
  [16, "Financial: What your jobs earn, One job type, small accounts (5% rule)", "the Financial Strategy's Report, unchanged",
    () => has(MP, '<StellaEarnings typeKey={typeKey} go={go} />', '<SmallAccounts small={report?.smallAccounts ?? null} />', 'id="report-earn"', 'id="report-small"')],
  [17, "Plan chats (Talk it through with IDA, the manager's questions, Skip)", "the questions are Discover cards; the chat stays and runs the interview",
    () => has(MP, 'data="talk">{MANAGER_WORDS.talk}', "openAskArgus({ newChat: true, message: m.starter })", 'data-action="interview-in-chat"') && has(FLOW, 'data-action="skip-card"')],
  [18, "Home: IDA, this morning lines", "same",
    () => /export (default )?function ManagerMorningLines|export const ManagerMorningLines/.test(HOME)],
  [19, "Locked words (IDA Ultra)", "same, on the plan and on the flow",
    () => has(SBP, "<LockedBox words={page.gate?.lockedWords || null}") && has(FLOW, "data-flow-locked")],
  [20, "Tour, Self Guided, How To", "rewritten for the five steps (Gate B)",
    () => {
      const sbp = HELP_TOPICS.find((t) => t.id === "strategic-business-plan");
      const chat = ASK_IDA_STEPS.find((s) => s.id === "askida.strategy");
      return !!sbp && /Digital Brand/.test(JSON.stringify(sbp)) && /Write it from my data only/.test(JSON.stringify(sbp)) && !!chat && (chat.doIt || []).length >= 5;
    }],
];

test("20 rows, the scope's section 9 table (nothing dropped)", () => {
  assert.deepEqual(ROWS.map((r) => r[0]), Array.from({ length: 20 }, (_, i) => i + 1));
});

test("GUARD every feature of today's Strategic Business Plan and strategy pages is on the new screens (Gate D)", () => {
  const missing = ROWS.filter((r) => !r[3]()).map((r) => `row ${r[0]}: ${r[1]} -> ${r[2]}`);
  assert.deepEqual(missing, []);
});

test("the four old tabs are not retired without Brandon's Pass: they stay for the strategies whose interview is not open", () => {
  assert.equal(PLAN_TABS.length, 4);
  assert.match(MP, /planTabFrom\(params\.get\("tab"\)\)/);
  assert.match(MP, /tab === "strategy" && !flow && \(m\.kind === "spark" \? <GrowthPlanTab/);
});
