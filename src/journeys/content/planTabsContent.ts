// journeys/content/planTabsContent.ts - the Tour and Self Guided of each product's Insights > <X> Strategy row, now
// that the row opens the ONE plan screen with that plan picked (approved by Brandon 7 Dec 2026, decision 3 A; mockup
// walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07; pages/ida/PlanTabsPage.tsx). One text for all four: the names come from
// the one table (lib/managerNames.ts). The whole screen's Tour is Ask IDA's askida.plan (journeys/askIdaJourney.ts).
// PURE: no React.
import type { PageContent } from "../pageGuide";
import { MANAGER_NAMES, type ManagerNameKind } from "../../lib/managerNames";
import { SBP_TABS } from "../../config/featureFlags";
import { SBP_PAGE_STRATEGY_ROWS } from "./sbpPageTutorials";

const SHORT: Readonly<Record<ManagerNameKind, string>> = Object.freeze({ arion: "Digital Brand", spark: "Growth", oliver: "Operations", stella: "Financial" });
const OFF = "This shows once IDA as your manager is switched on for your business and it has IDA Ultra. Press Next.";

export function planTabsPageContent(kind: ManagerNameKind): PageContent {
  const plan = MANAGER_NAMES[kind].plan;
  const at = (tab: string) => `/app/services/argus_chat?view=plan&plan=${kind}${tab === "summary" ? "" : `&tab=${tab}`}`;
  const fin: NonNullable<PageContent["onPage"]> = kind !== "stella" ? [] : [
    { title: "Job earnings", route: `${at("stand")}&sub=jobs`, body: "What your jobs earn: each kind of job ranked by what it earns for every hour of all the work. Click a kind of job to open its money and hours; Back to the report returns. A kind with too few finished jobs is left out of the ranking, and jobs with no service are named so you can pick one for each.", targetSelector: '[data-tour="stella-report-earn"], [data-tour="pt-stand-subs"]', placement: "top", whenMissing: OFF },
    { title: "Small accounts", route: `${at("stand")}&sub=small`, body: "IDA comments on an expense account only when it is 5% or more of your spending for the quarter. Smaller accounts are listed here with their numbers and nothing else.", targetSelector: '[data-tour="pt-stand-subs"]', placement: "bottom", whenMissing: OFF },
  ];
  return {
    // No stop of its own in the product's Tour (a group's Tour stays in its group): the screen's Tour is Ask IDA's.
    foldInTour: true,
    route: at("summary"),
    target: '[data-tour="pt-pills"]',
    whenMissing: OFF,
    title: `${plan}: is the strategy working, and what comes next?`,
    body: `This row opens your Strategic Business Plan with ${SHORT[kind]} picked. It is one screen for every plan: the pills across the top pick the plan, and each plan has the same seven tabs: Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review. Needs you, Ask IDA and PDF sit at the top right.`,
    more: `What the old page called Report is now Summary, Where you stand and Monthly review. Strategy is the Strategy tab. Adjustments is Strategy, then Changes, with its count. Needs you is the button at the top right, and it covers every plan. Talk it through with IDA is the Ask IDA panel beside the plan. The run is the same run as your Strategic Business Plan: the line under the title says the day, with Open the plan and Run again runs all five.`,
    onPage: [
      { title: "The plan is picked for you", route: at("summary"), body: `${SHORT[kind]} is lit in the row of plan pills. Whole business is the plan for the year; the others are the strategies it is built from. Focus plans come first and Watch plans are dimmed.`, targetSelector: '[data-tour="pt-pills"]', placement: "bottom", whenMissing: OFF },
      { title: "Seven tabs", route: at("summary"), body: "Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review. Each fits one screen; the small pills inside a tab switch its parts.", targetSelector: '[data-tour="pt-tabs"]', placement: "bottom", whenMissing: OFF },
      { title: "Summary", route: at("summary"), body: "The manager's verdict in one sentence, your goal, the headline numbers and the top three moves. Going well / needs improving shows the top five each.", targetSelector: '[data-tour="pt-verdict"]', placement: "bottom", whenMissing: OFF },
      { title: "Where you stand", route: at("stand"), body: "One area at a time. Each chart is borrowed from Insights and says where it is from. Working / not lists every finding with one verdict: On track, Keep an eye on or Needs attention, the same one your Strategic Business Plan shows.", more: "This is what the old page called the Report. IDA's note sits under a finding when looking downstream changed its verdict. Where you are opens the interview's checks, and Not read this run, at the foot, names any source IDA could not read.", targetSelector: '[data-tour="pt-stand-subs"]', placement: "bottom", whenMissing: OFF },
      ...fin,
      { title: "Strategy", route: at("strategy"), body: "The plan with each initiative, Your goal, Who does what and Changes. A change is Was, Now and Why, with Approve, Change something and Decline; it says where it came from. Change it with IDA opens the Ask IDA panel.", targetSelector: '[data-tour="pt-strategy-seg"]', placement: "bottom", whenMissing: OFF },
      { title: "90 days", route: at("days"), body: "The tasks for the month, each with its status from your plan's own records (Waiting on you, Scheduled, Live, Done) and a Do it link to the exact screen.", targetSelector: '[data-tour="pt-tasks"]', placement: "top", whenMissing: OFF },
      { title: "Forecast, Budget and Monthly review", route: at("review"), body: "Forecast draws the measured line, No change and, with a goal, With the plan. Budget lists only what is stored. Monthly review puts the month's forecast beside the actual, with your check-ins.", targetSelector: '[data-tour="pt-review"]', placement: "bottom", whenMissing: OFF },
      { title: "Needs you", route: at("summary"), body: "Everything waiting on you from every plan: this week's lines with Approve the week, changes and steps. Each item says where it came from.", targetSelector: '[data-tour="pt-needs"]', placement: "bottom", whenMissing: OFF },
    ],
    // Self Guided: walk the tabs of this plan. Nothing changes when you look; every Approve is the owner's own press.
    doIt: [
      { targetSelector: `[data-plan-pill="${kind}"]`, advance: "next", waitForMs: 12000, title: `${SHORT[kind]} is picked`, body: `This row opened your plan with ${SHORT[kind]} picked. Click Next.`, placement: "bottom", whenMissing: OFF },
      { targetSelector: '[data-seven-tab="stand"]', advance: "click", waitForMs: 8000, title: "Open Where you stand", body: "Click Where you stand: the charts from Insights, and Working / not.", placement: "bottom" },
      ...(kind === "stella" ? [
        { targetSelector: '[data-sub="jobs"]', advance: "click" as const, waitForMs: 8000, title: "Open Job earnings", body: "Click Job earnings: what each kind of job earns for every hour of all the work.", placement: "bottom" as const },
        { targetSelector: "[data-pp-type-link]", advance: "click" as const, waitForMs: 8000, title: "Open one kind of job", body: "Click a kind of job to open its money, from revenue to profit, and its hours by kind.", placement: "top" as const, whenMissing: "The ranking shows once your jobs and your books are read. Press Next." },
        { targetSelector: "[data-back-to-report]", advance: "click" as const, waitForMs: 8000, title: "Back to the report", body: "Click Back to the report.", placement: "bottom" as const, whenMissing: "Press Next." },
      ] : []),
      { targetSelector: '[data-seven-tab="strategy"]', advance: "click", waitForMs: 8000, title: "Open Strategy", body: "Click Strategy: the goal, each initiative, and Changes. Approve, Change something and Decline are your own steps; this walk does not press them.", placement: "bottom" },
      { targetSelector: '[data-seven-tab="days"]', advance: "click", waitForMs: 8000, title: "Open 90 days", body: "Click 90 days: the tasks, their status and Do it.", placement: "bottom" },
      { targetSelector: '[data-seven-tab="review"]', advance: "click", waitForMs: 8000, title: "Open Monthly review", body: "Click Monthly review: forecast beside actual, and your check-ins.", placement: "bottom" },
      { targetSelector: "[data-plan-needs]", advance: "click", title: "Open Needs you", body: "Click Needs you: what waits for you on every plan. Approve the week, or each line's Approve, Change something or Skip, is your own step; this walk does not press them. Close it and click Finish.", placement: "bottom" },
    ],
  };
}

/**
 * The Tour and Self Guided of a product's Insights > <X> Strategy row: the plan screen's (above) while the Portal build
 * setting VITE_SBP_TABS is on, the strategy page's as it was while it is off (journeys/content/sbpPageTutorials.ts), so
 * a Tour never teaches a screen the switch has not shown (8 Dec 2026).
 */
export function strategyRowContent(kind: ManagerNameKind, tabs: boolean = SBP_TABS): PageContent {
  return tabs ? planTabsPageContent(kind) : SBP_PAGE_STRATEGY_ROWS[kind];
}
