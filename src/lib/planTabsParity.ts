// lib/planTabsParity.ts - GATE D FOR THE PLAN SCREEN (WORK_PROCESS section 9): the 42 rows of the approved mockup's
// "Nothing dropped" pane (walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07.html, <script id="parity-data">; read from the code
// of pages/ida/StrategicBusinessPlanPage and pages/insights/ManagerPlanPage on 7 Dec 2026), word for word, each with the
// marks that prove the feature is on the new screen. test/plan-tabs-parity.test.mjs fails while any mark is missing;
// that test blocks switching the old screens off. GENERATED from the mockup's own list: never retyped.
//
//   was     what the old screens did (the mockup's left column)
//   goes    where it goes in the tabs (the mockup's right column)
//   marks   words that must be in the new screen's source (pages/ida/PlanTabsPage.tsx, components/ida/planTabs/*,
//           lib/planTabs.ts, lib/planDocument.ts); "ENTRY:" marks are read in pages/insights/ManagerPlanPage.tsx
export interface ParityRow { n: number; was: string; goes: string; marks: ReadonlyArray<string> }
export const PLAN_TABS_PARITY: ReadonlyArray<ParityRow> = Object.freeze([
  { n: 1, was: "Plan page: locked state without IDA Ultra (pill, See IDA Ultra)", goes: "Same, shown before the tabs", marks: ["<LockedBox"] },
  { n: 2, was: "Plan page: breadcrumb, title, status (Approved / Draft, waits for you / Not written)", goes: "Header: title with a status pill", marks: ["data-sbp-crumb","data-sbp-title","data-sbp-status","PLAN_PAGE_WORDS.status"] },
  { n: 3, was: "Plan page summary: Where we stand, headline cards, period line", goes: "Whole business > Summary", marks: ["data-pt-stand-line","PLAN_HEADLINES","PLAN_PERIOD_WORDS"] },
  { n: 4, was: "Plan page summary: Going well / Needs improving, top 5 each, a row opens its finding", goes: "Summary shows the top 5; Where you stand > Working / not shows every finding", marks: ["<TopFive","sub: \"wl\", f: key","<FindingCard"] },
  { n: 5, was: "Plan page: Open the full report button", goes: "Not needed: every part of the full report is a tab", marks: ["SEVEN_TABS.map","data-seven-tab"] },
  { n: 6, was: "Plan binder (Summary, Where you stand, each strategy, Month by month, Check-ins)", goes: "The seven tabs: Summary, Where you stand, Strategy (each strategy by plan pill), 90 days, Monthly review", marks: ["{ key: \"summary\", label: \"Summary\" }","{ key: \"stand\", label: \"Where you stand\" }","{ key: \"strategy\", label: \"Strategy\" }","{ key: \"days\", label: \"90 days\" }","{ key: \"review\", label: \"Monthly review\" }"] },
  { n: 7, was: "Binder: your year's goals (3 cards), Three priorities with links", goes: "Summary tiles and Top 3 moves, each linking to its initiative", marks: ["data-pt-goals","data-pt-priorities","data-pt-move-open"] },
  { n: 8, was: "Approve the plan, Change something, Not now, Decide now, approve note", goes: "Header button Approve the plan while a draft waits (also in Needs you); Change something goes to the Ask IDA panel", marks: ["data-sbp-approve-plan","data-sbp-change-plan","data-sbp-not-now","data-sbp-decide-now","BP_WORDS.approveNote","kind: \"plan\""] },
  { n: 9, was: "Download PDF", goes: "PDF button in the header: the client document, same seven tabs", marks: ["data-plan-pdf","printPlanDocument","DOC_SECTIONS"] },
  { n: 10, was: "Strategy sections: goal, How, IDA in your products, You, Gaps it closes, What's working, What you told IDA, Consultant work asked for, On Watch note", goes: "That plan's Strategy tab, one initiative card each; the On Watch note is the Watch plan card", marks: ["The goal","<b>How:</b>","`IDA, in ${c.product}`","Gaps it closes:","What's working:","What you told IDA","Consultant work asked for:","On Watch:","data-plan-watch"] },
  { n: 11, was: "Start / Continue / Open the interview, Work on it with IDA, Write it from my data only", goes: "Strategy tab when a plan is not written yet; the interview runs in the Ask IDA panel", marks: ["data-sbp-start-interview","Work on it with IDA","onDataOnly={c.runFromData}","panel: \"interview\""] },
  { n: 12, was: "Month by month", goes: "90 days, with a month picker for the rest of the year", marks: ["planMonths","data-pt-month-picker","monthNotes"] },
  { n: 13, was: "Check-ins: day N each month, changes waiting, your decisions", goes: "Monthly review", marks: ["data-pt-checkins","day ${track.day} of each month","changes wait","decisionLine"] },
  { n: 14, was: "Year buttons; Your focus line with Change", goes: "Year in the header; Focus / Watch on the plan pills and the focus table", marks: ["data-sbp-year","data-sbp-focus-summary","data-pt-focus-change","data-plan-pill"] },
  { n: 15, was: "Where the business stands cards: Revenue 12 months, Profit after everything, Earned per hour, Hours of work", goes: "Whole business > Where you stand", marks: ["<Stands page={c.page} profit={c.profit}"] },
  { n: 16, was: "Per strategy box 'from your interview' with Open the strategy", goes: "Whole business > Summary strategy cards; Open picks that plan pill", marks: ["From your interview:","data-pt-open-plan"] },
  { n: 17, was: "What each kind of job really earns table and One job type drill-in", goes: "Financial > Where you stand; linked from Whole business > Where you stand", marks: ["<JobsEarn","<StellaEarnings","data-pt-open-fin-jobs"] },
  { n: 18, was: "Your actionable plan: Approve, Skip with a reason (4 reasons), Change, Mark it done with a second yes, Undo, Last month's steps", goes: "Whole business > Strategy, ranked; steps waiting on you also in Needs you", marks: ["<StepsBox","stepChangeStarter","BP_WORDS.lastMonth","kind: \"step\""] },
  { n: 19, was: "The four strategies box", goes: "Whole business > Summary", marks: ["data-pt-strategies"] },
  { n: 20, was: "What IDA found, one verdict each, with the downstream note", goes: "Where you stand > Working / not, same cards", marks: ["<FindingsBox","<FindingCard"] },
  { n: 21, was: "Small accounts", goes: "Financial > Where you stand", marks: ["<SmallAccounts small={c.page.smallAccounts}"] },
  { n: 22, was: "Updates to the platforms waiting for your yes: Was / Now / Why, Approve, Change something, note, Decline", goes: "Needs you panel, and that plan's Strategy > Changes", marks: ["<UpdatesBox","decideUpdate","<AdjustmentsTab","kind: \"update\""] },
  { n: 23, was: "Your focus table (Focus / Watch / Off, Off rule), offer to switch a manager on", goes: "Whole business > Strategy, top; Set to Focus on a Watch plan", marks: ["<FocusBox","<ManagerOfferBox","data-plan-set-focus"] },
  { n: 24, was: "Not read this run", goes: "Foot of Where you stand", marks: ["data-pt-not-read"] },
  { n: 25, was: "Run again (writes all five reports)", goes: "Header menu: Run again", marks: ["data-sbp-run-again","runBusinessPlan"] },
  { n: 26, was: "How it's counted tab: minutes per touch, overhead, too few to judge, settings editor, jobs with no service", goes: "Header menu: How it's counted, opens a side panel from any tab", marks: ["data-plan-counted","<CountedTab"] },
  { n: 27, was: "History tab: your decisions, version line, every version", goes: "Strategy > Changes > History; the version pill in the header opens it", marks: ["<HistoryTab","data-plan-version","sub: \"history\""] },
  { n: 28, was: "Notice bar after each action", goes: "Same, under the tabs", marks: ["data-sbp-notice"] },
  { n: 29, was: "Chat beside the report (wide screens) with the starter chip", goes: "Ask IDA panel on every tab and every width (button on phone)", marks: ["data-plan-ida-panel","data-plan-ida-chip","data-plan-ida-fab","idaReading"] },
  { n: 30, was: "Product strategy pages: Talk it through with IDA", goes: "Ask IDA panel", marks: ["PT_WORDS.talk","data-plan-ida"] },
  { n: 31, was: "Product strategy pages: Report / Strategy / Adjustments / Needs you with counts", goes: "Report = Summary + Where you stand + Monthly review; Strategy = Strategy; Adjustments = Strategy > Changes (count); Needs you = header button (count)", marks: ["count: adjN","data-plan-needs-count","label: PT_WORDS.changes"] },
  { n: 32, was: "Five-step flow tabs (Discover, Where you are, Your goal, Who does what, Track) and their cards", goes: "Discover = interview in Ask IDA; Where you are = Where you stand; Your goal + Who does what = Strategy; Track = Monthly review and Changes; each card keeps its buttons", marks: ["step=\"assess\"","step=\"goal\"","step=\"plan\"","step=\"track\"","panel: \"interview\""] },
  { n: 33, was: "Year and Quarter buttons, quarter line (week of quarter, version)", goes: "Year in the header; quarter picker in 90 days and Monthly review", marks: ["QuarterPicker","data-quarter-line","quarterLine("] },
  { n: 34, was: "Report stamp: Same run as your plan, Open the plan, Run again", goes: "Line under the title", marks: ["sameRunLine","data-open-plan","data-action=\"run-again\""] },
  { n: 35, was: "Full report: jump links, findings in two columns, small accounts, job earnings", goes: "Where you stand area pills", marks: ["data-pt-working","data-findings=\"doing-well\"","label: \"Small accounts\"","label: \"Job earnings\"","pt-stand-subs"] },
  { n: 36, was: "Growth scorecard, each line against its target, monthly review counts", goes: "Growth > Monthly review", marks: ["<GrowthResultsTab"] },
  { n: 37, was: "Weeks of the quarter (ARION, OLIVER, STELLA)", goes: "That plan's 90 days, by week", marks: ["<PlaybookResultsTab","data-pt-weeks"] },
  { n: 38, was: "Growth Strategy: draft card, four goal cards, channels, left out, calendar, best customers, positioning, call scripts, closing, not read, sources, version history", goes: "Growth > Strategy (goal cards on top, channels as initiatives); calendar in 90 days; budget a month in Budget", marks: ["<GrowthPlanTab","data-pt-calendar","budgetRows"] },
  { n: 39, was: "ARION / OLIVER / STELLA strategy: sections, Change it with IDA, Open the Playbook, version history", goes: "That plan's Strategy tab", marks: ["<PlaybookPlanTab","Open the Playbook","\"data-action\": \"change-with-ida\""] },
  { n: 40, was: "Needs you tab: Approve the week, usage line, ARGUS warning, each line Approve / Change / Skip, IDA suggests, plan asks", goes: "Needs you panel, grouped by plan, Approve the week at the top", marks: ["<NeedsYouTab","data-plan-need-week","data-plan-need="] },
  { n: 41, was: "Soon, managers off and locked messages", goes: "Same, inside the tabs", marks: ["data-managers-off","data-manager-soon","<LockedBox"] },
  { n: 42, was: "Entry from each product's Insights > Strategy tab", goes: "Kept: opens this screen with that plan picked", marks: ["ENTRY:<Navigate replace to={planTabsRoute(m.kind","PLAN_INSIGHTS"] },
]);
