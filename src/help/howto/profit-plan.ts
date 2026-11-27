import type { HelpTopic } from "./types";
import { MANAGER_NAMES } from "../../lib/managerNames";

// Profit plan: IDA Ultra's Profit Analyst (approved by Brandon 17 Nov 2026: walks/MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17,
// every question on its Recommended answer; scope SCOPE_IDA_ULTRA_PROFIT_ANALYST_2026-11-17 section 9, Gate B). The How
// To for Ledger & Reporting > Insights > Profit plan (pages/stella/ProfitPlanPage.tsx; words in lib/profitPlan.ts, read
// 17 Nov 2026 from the page: the tabs What your jobs earn, One job type, Your plan and How it's counted; Approve, Skip,
// Change, Undo; Skip it and Cancel; the four reasons; pick one for each). Its Tour and Self Guided are the Profit plan stop
// of the Ledger & Reporting walkthrough (journeys/content/stellaPages.ts stella_ia_insights_books_plan). Behind
// oliver-api's managers switch: until it is on, the page says it is not switched on yet.
// 18 Nov 2026 (the Strategic Business Plan, approved 17 Nov 2026, question 5 A): What your jobs earn and One job type are in
// the Financial Strategy's Report (pages/insights/ManagerPlanPage.tsx, Report first); Your plan and How it's counted moved
// to Ask IDA > Strategic Business Plan (help/howto/strategic-business-plan.ts has their full steps).
export const TOPIC: HelpTopic = {
  id: "profit-plan",
  group: "stella",
  title: "See what each kind of job really earns",
  short: `${MANAGER_NAMES.stella.plan} (IDA Ultra)`,
  answer:
    `The ${MANAGER_NAMES.stella.plan} is your ${MANAGER_NAMES.stella.name}, part of IDA Ultra. It lives in {path}. It ranks each kind of job by the profit it makes for every hour of work it takes (the crew's time, the drive, the calls, emails and quote visits it takes to win it, the office time and the return visits), shows one job type's money and hours, and feeds your Strategic Business Plan on Ask IDA, where the plan you approve step by step lives. It uses only your business's numbers.`,
  learn: `To learn how the ${MANAGER_NAMES.stella.plan} works:`,
  path: ["Ledger & Reporting", "Insights", MANAGER_NAMES.stella.plan],
  open: { label: `Open the ${MANAGER_NAMES.stella.plan}`, route: "/app/services/stella_ia_insights_books_plan" },
  tour: ["stella.stella_ia_insights_books_plan"],
  selfGuided: ["stella.stella_ia_insights_books_plan"],
  asks: [
    "what's my most profitable kind of job",
    "which jobs lose money after all the work",
    "profit plan",
    "profit analyst",
    "financial strategy",
    "finance manager",
    "what does each kind of job really earn",
    "profit per hour of work",
    "which jobs pay best for the work they take",
    "which kind of job makes the most money per hour",
    "which services lose money",
    "is a quick job worth it",
  ],
  minutes: 5,
  updated: "2026-11-18",
  sections: [
    {
      heading: "See what each kind of job really earns",
      asks: [
        "what's my most profitable kind of job",
        "which jobs lose money after all the work",
        "which jobs pay best",
        "show me profit per hour by service",
        "which job type earns the least",
        "where is my financial strategy",
        "what ida found on the report",
        "show the math for",
        "money collected and profit after everything cards",
        "hours of work all in",
        "calls and emails per job won",
        "margin after everything",
        "one job type page",
        "where the money goes and where the hours go",
        "what the numbers are made of",
        "how sure ida is",
        "why does this differ from the service profitability card",
        "is a small quick job worth taking",
      ],
      steps: [
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan}. It opens on Report, on a short summary. Press Open the full report; What your jobs earn is under the findings there.`,
        "Read What IDA found: the kinds of job that earn the most and the least for every hour of work. Show the math for opens the one that earns least; See the plan opens your Strategic Business Plan on Ask IDA.",
        "Read the four cards: Money collected, Profit after everything, Hours of work, all in, and Profit per hour of work.",
        "Read Which jobs pay best for the work they take. Each row is a kind of job, ranked by Profit per hour of work, with its Jobs, Profit per job, Work per job, Calls and emails per job won and Margin after everything. A gray row says Too few to judge. Jobs with no service are left out of the ranking; How sure IDA is says how many there are.",
        "Click a kind of job to open One job type. Pick another from Kind of job at the top; Back to the report returns.",
        "On One job type read the six cards, then Where the money goes (from Money collected down to Profit), Where the hours go (crew, driving, selling, office, return visits) and What the numbers are made of. The line under Where the money goes says what the Service profitability card (Invoicing & Administration, OLIVER's Insights) says today for the same service, and that it counts crew pay at the hourly rate only, so you can see why the two differ.",
        "Read How sure IDA is at the bottom of What your jobs earn: where each finished job's crew hours came from, how much drive time was recorded, and how many jobs have no service set.",
      ],
    },
    {
      heading: "Set how long things take you",
      asks: [
        "set how long a sales call takes",
        "change my minutes per call",
        "how long things take you",
        "change how overhead is shared",
        "change the too few to judge number",
        "minutes for a quote visit or a sales email",
        "minutes for a payment reminder or scheduling one job",
        "share overhead by hours of work or by money collected",
        "where did how it's counted go",
        "do my minutes save by themselves",
        "see the ranking again with my own numbers",
      ],
      open: { label: "Open Strategic Business Plan", route: "/app/services/argus_chat?view=plan" },
      steps: [
        "How it's counted is on your Strategic Business Plan now, one place read by every report. Open Ask IDA at the top of the left rail, click Strategic Business Plan, then How it's counted.",
        "Under How long things take you, type the minutes for A sales call, A sales email, A quote visit, A payment reminder and Scheduling one job. Each number saves when you click out of its box, and the ranking is worked out again.",
        "Under Sharing overhead (truck, insurance, phone, software, your time), pick By hours of work (recommended) or By money collected.",
        "Under Drive time when the crew did not tap On my way, pick Estimate it (recommended) or Leave it out.",
        "Under Too few to judge, set how many finished jobs a kind of job needs before it is ranked.",
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan} again to see the ranking with your numbers.`,
      ],
    },
    {
      heading: "Where an approved step goes",
      asks: [
        "where does an approved step go",
        "where do approved steps show",
        "who does an approved step",
        "which manager gets a price step",
        "a manager's step shows under needs you on home",
        "does approving a step change my prices right away",
        "does anything change my ad spend without asking",
        "how long does an approved step stay on my plan",
      ],
      text: [
        `An approved step goes to the manager who does it: a price to the ${MANAGER_NAMES.oliver.name}, a campaign to the ${MANAGER_NAMES.spark.name}, website work and posts to the ${MANAGER_NAMES.arion.name}. It shows on that manager's plan and on Home under Needs you, as the manager's name and the step.`,
        "It stays on your Strategic Business Plan's Your actionable plan until you press Mark it done.",
        "Nothing changes a price, a discount or ad spend without asking you once more, at the moment it changes.",
      ],
    },
    {
      heading: "Troubleshooting: A job type says Too few to judge",
      asks: ["a job type says too few to judge", "why is my service not ranked", "too few to judge", "a gray row in the job ranking", "how many finished jobs before a kind of job is ranked", "rank a new service sooner"],
      steps: [
        "A kind of job needs a number of finished jobs in the last 12 months before it is ranked; the gray row says how many it has and how many it needs.",
        "To change the number, open Ask IDA, click Strategic Business Plan, then How it's counted, and set Too few to judge. A smaller number ranks it sooner, on fewer jobs.",
        "Its row comes back into the ranking as more of its jobs are finished in Invoicing & Administration.",
      ],
    },
    {
      heading: "Troubleshooting: Hours are missing on some jobs",
      asks: ["hours are missing on some jobs", "the profit plan shows no hours", "only some jobs have hours", "the profit plan says it cannot say yet", "why does the ranking say estimated", "nobody was on the job", "where did a job's crew hours come from", "my crew did not log their hours", "a job's hours counted as 0", "when is the financial strategy checked again"],
      steps: [
        "How sure IDA is says where each finished job's crew hours came from, the same way Pay estimate does: logged in the crew app, entered by the office on the job, the job's start and finish times, the schedule (an estimate), or nothing (counted as 0).",
        "When crew hours are known on fewer than half the finished jobs, What IDA found says it cannot say yet what each kind of job earns for an hour of work, and the ranking is marked estimated.",
        "Have the crew log their hours on each job in the crew app, or enter them on the job on the Job Board, so every finished job has its hours. A job with nobody on it is priced at your crew's middle hourly rate until you put who did the work on the job.",
        `The ${MANAGER_NAMES.stella.plan} is checked again at the next check named under its title; open What your jobs earn then to see the numbers again.`,
      ],
    },
    {
      heading: "Troubleshooting: Some jobs have no service set",
      asks: ["a job type shows not set", "jobs have no service set", "pick a service for each job", "jobs are missing from the ranking", "pick one for each button", "why are some finished jobs left out", "does picking a service change anything else on the job"],
      steps: [
        "Finished jobs with no service picked are left out of the ranking, because IDA cannot say what kind of job they are. How sure IDA is says how many there are.",
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan}. In How sure IDA is, press pick one for each.`,
        "Pick a service for each job in the list, one pick each. Nothing else on the job changes. Press Done when you are finished.",
      ],
    },
    {
      heading: "Troubleshooting: Drive time says estimated",
      asks: ["drive time says estimated", "why is drive time estimated", "drive time is wrong", "the crew did not tap on my way", "how does ida guess the driving", "leave drive time estimates out"],
      steps: [
        "Drive time is recorded when the crew taps On my way in the crew app. When they did not, IDA estimates it from the distance between that day's jobs and says so in What the numbers are made of.",
        "Ask the crew to tap On my way before each job; the tap replaces the estimate whenever it is there.",
        "To leave estimates out instead, open Ask IDA, click Strategic Business Plan, then How it's counted, and pick Leave it out under Drive time when the crew did not tap On my way.",
      ],
    },
    {
      heading: `Troubleshooting: I'm having problems with my ${MANAGER_NAMES.stella.plan}`,
      asks: ["I'm having problems with my profit plan", "my profit plan is not working", "the profit plan numbers look wrong"],
      steps: [
        `The ${MANAGER_NAMES.stella.plan} says Comes with IDA Ultra: the ${MANAGER_NAMES.stella.name} is part of IDA Ultra. See IDA Ultra opens Account menu (top right) → Business settings → Plan & Pricing at its add-ons.`,
        `The ${MANAGER_NAMES.stella.plan} says it needs finished jobs: finish and invoice jobs in Invoicing & Administration; the ${MANAGER_NAMES.stella.plan} reads finished jobs only.`,
        "A number looks wrong: read How sure IDA is (the jobs with hours, the drive time recorded, the jobs with no service set) and fix what it names, then check your minutes on How it's counted (Ask IDA, Strategic Business Plan).",
        "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["does ida use other businesses' prices to advise me", "are my numbers shared with anyone else", "whose numbers is the financial strategy built from"],
      text: [
        "Only your business's numbers. IDA never uses another business's prices, promotions or results to tell you anything, and never uses yours to tell anyone else.",
      ],
    },
    // 17 Nov 2026 (the bank written from the code). Words read from pages/insights/ManagerPlanPage.tsx and
    // lib/managers.ts (PLAN_TABS Report / Strategy / Adjustments / Needs you; MANAGER_WORDS).
    {
      heading: `Steps: the four tabs of the ${MANAGER_NAMES.stella.plan} page`,
      asks: [
        "what are the tabs on financial strategy",
        "where do I approve a change to my financial strategy",
        "see last quarter's financial strategy",
        "report strategy adjustments and needs you tabs",
        "run again on the financial strategy",
        "approve the plan change something or not now on a draft",
        "was now and why on a finance adjustment",
        "decline a finance adjustment with a note",
        "approve the week on the finance card",
        "year and quarter pickers on financial strategy",
        "talk it through with ida about my finances",
      ],
      steps: [
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan}. The tabs are Report, Strategy, Adjustments and Needs you.`,
        "Report opens first as a short summary. Press Open the full report for the findings from the last run, What your jobs earn under them, and how the quarter is going. Run again writes the reports again from one set of numbers.",
        "Strategy shows the strategy for the quarter and its version. Use Year and Quarter to look at last quarter, this quarter or next quarter. A draft has Approve the plan, Change something and Not now.",
        "Adjustments lists each change IDA proposes, with Was, Now and Why. Press Approve, Change something or Decline (with a note if you like). History under it shows what was decided this quarter.",
        "Needs you shows this week's card: Approve the week, or Approve, Change something or Skip on each line. It is always this week, so Year and Quarter do not apply there.",
        "Talk it through with IDA opens the chat to write or change the strategy.",
      ],
    },
    {
      heading: `Steps: ${MANAGER_NAMES.stella.plan}, Strategic Business Plan, budget or subscription plan: which is which`,
      asks: [
        "where is my plan",
        "is the profit plan the same as my business plan",
        "which plan page do I want",
        "where did the profit plan go",
        "what is the profit plan called now",
        "where did the profit plan's steps go",
        "change a step of my profit plan",
        "what is in my profit plan",
        "financial strategy versus a budget",
        "where are the other products' strategy pages",
      ],
      steps: [
        `What each kind of job earns, and the finance side of IDA's plan: open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan}. It used to be called the Profit plan.`,
        "The one plan across your whole business, with the steps you approve: Open Ask IDA at the top of the left rail, then click Strategic Business Plan. The plan steps that used to be on this page are its Your actionable plan now (one plan, one set of steps): Approve, Skip, Change, Undo and Mark it done are there.",
        "What you plan to earn and spend per account per month, beside what happened: open Ledger & Reporting → Bills, Assets & Budgets → Budgets.",
        "The plan you pay us for (Free, Standard, Pro, Business) and your add-ons: open Account menu (top right) → Business settings → Plan & Pricing.",
        "The other products' strategy pages are under their own Insights groups: Growth Strategy in CRM & Marketing, Operations Strategy in Invoicing & Administration and Digital Brand Strategy in Digital Presence.",
      ],
    },
  ],
};
