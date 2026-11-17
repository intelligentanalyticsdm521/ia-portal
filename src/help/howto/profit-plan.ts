import type { HelpTopic } from "./types";
import { MANAGER_NAMES } from "../../lib/managerNames";

// Profit plan: IDA Ultra's Profit Analyst (approved by Brandon 17 Nov 2026: walks/MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17,
// every question on its Recommended answer; scope SCOPE_IDA_ULTRA_PROFIT_ANALYST_2026-11-17 section 9, Gate B). The How
// To for Ledger & Reporting > Insights > Profit plan (pages/stella/ProfitPlanPage.tsx; words in lib/profitPlan.ts, read
// 17 Nov 2026 from the page: the tabs What your jobs earn, One job type, Your plan and How it's counted; Approve, Skip,
// Change, Undo; Skip it and Cancel; the four reasons; pick one for each). Its Tour and Self Guided are the Profit plan stop
// of the Ledger & Reporting walkthrough (journeys/content/stellaPages.ts stella_ia_insights_books_plan). Behind
// oliver-api's managers switch: until it is on, the page says it is not switched on yet.
export const TOPIC: HelpTopic = {
  id: "profit-plan",
  group: "stella",
  title: "See what each kind of job really earns",
  short: `${MANAGER_NAMES.stella.plan} (IDA Ultra)`,
  answer:
    `The ${MANAGER_NAMES.stella.plan} is your ${MANAGER_NAMES.stella.name}, part of IDA Ultra. It lives in {path}. It ranks each kind of job by the profit it makes for every hour of work it takes (the crew's time, the drive, the calls, emails and quote visits it takes to win it, the office time and the return visits), shows one job type's money and hours, and brings a plan you approve step by step. It uses only your business's numbers.`,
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
  updated: "2026-11-17",
  sections: [
    {
      heading: "See what each kind of job really earns",
      asks: ["what's my most profitable kind of job", "which jobs lose money after all the work", "which jobs pay best", "show me profit per hour by service", "which job type earns the least"],
      steps: [
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan}. It opens on What your jobs earn.`,
        "Read What IDA found: the kinds of job that earn the most and the least for every hour of work. Show the math for opens the one that earns least; See the plan opens Your plan.",
        "Read the four cards: Money collected, Profit after everything, Hours of work, all in, and Profit per hour of work.",
        "Read Which jobs pay best for the work they take. Each row is a kind of job, ranked by Profit per hour of work, with its Jobs, Profit per job, Work per job, Calls and emails per job won and Margin after everything. A gray row says Too few to judge.",
        "Click a kind of job to open it on One job type. Pick another from Kind of job at the top.",
        "On One job type read the six cards, then Where the money goes (from Money collected down to Profit), Where the hours go (crew, driving, selling, office, return visits) and What the numbers are made of. The line under Where the money goes says what the Service profitability card (Invoicing & Administration, OLIVER's Insights) says today for the same service, and that it counts crew pay at the hourly rate only, so you can see why the two differ.",
        "Read How sure IDA is at the bottom of What your jobs earn: where each finished job's crew hours came from, how much drive time was recorded, and how many jobs have no service set.",
      ],
    },
    {
      heading: "Set how long things take you",
      asks: ["set how long a sales call takes", "change my minutes per call", "how long things take you", "change how overhead is shared", "change the too few to judge number"],
      steps: [
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan} → How it's counted.`,
        "Under How long things take you, type the minutes for A sales call, A sales email, A quote visit, A payment reminder and Scheduling one job. Each number saves when you click out of its box, and the ranking is worked out again.",
        "Under Sharing overhead (truck, insurance, phone, software, your time), pick By hours of work (recommended) or By money collected.",
        "Under Drive time when the crew did not tap On my way, pick Estimate it (recommended) or Leave it out.",
        "Under Too few to judge, set how many finished jobs a kind of job needs before it is ranked.",
        "Open What your jobs earn again to see the ranking with your numbers.",
      ],
    },
    {
      heading: "Approve, skip or change a plan step",
      asks: ["approve a plan step", "skip a plan step", "change a step of my profit plan", "undo a plan step", "what is in my profit plan"],
      steps: [
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan} → Your plan.`,
        "Read Your plan for the month: how many steps are approved, and each step's Why, Worth, Your effort, Who does it and How we'll know. Show the math opens the kind of job the step is about.",
        "Press Approve to send a step to the manager who does it. The step says Approved: on the plan it went to, and a price, discount or ad spend step also says The price change itself asks you once more before it changes.",
        "Press Skip, pick why (Not for us, Not now, ask me next month, The numbers look wrong or Something else), then press Skip it. Cancel keeps the step open. IDA keeps your reason for next month.",
        "Press Change to open Ask IDA on that step and say what to change. IDA redoes the numbers for your OK; this uses some IDA usage.",
        "Press Undo on an approved or skipped step to bring its Approve, Skip and Change back.",
        "Last month's plan shows each step, whether it was done, and what the number did. The line under it says how much of this month's IDA usage the plan used.",
      ],
    },
    {
      heading: "Where an approved step goes",
      asks: ["where does an approved step go", "where do approved steps show", "who does an approved step"],
      text: [
        `An approved step goes to the manager who does it: a price to the ${MANAGER_NAMES.oliver.name}, a campaign to the ${MANAGER_NAMES.spark.name}, website work and posts to the ${MANAGER_NAMES.arion.name}. It shows on that manager's plan and on Home under Needs you, as the manager's name and the step.`,
        "When that manager is not on for your business, the step says Approved: on your checklist and stays on Your plan as your own checklist line.",
        "Nothing changes a price, a discount or ad spend without asking you once more, at the moment it changes.",
      ],
    },
    {
      heading: "Troubleshooting: A job type says Too few to judge",
      asks: ["a job type says too few to judge", "why is my service not ranked", "too few to judge"],
      steps: [
        "A kind of job needs a number of finished jobs in the last 12 months before it is ranked; the gray row says how many it has and how many it needs.",
        `To change the number, open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan} → How it's counted and set Too few to judge. A smaller number ranks it sooner, on fewer jobs.`,
        "Its row comes back into the ranking as more of its jobs are finished in Invoicing & Administration.",
      ],
    },
    {
      heading: "Troubleshooting: Hours are missing on some jobs",
      asks: ["hours are missing on some jobs", "the profit plan shows no hours", "only some jobs have hours", "the profit plan says it cannot say yet", "why does the ranking say estimated", "nobody was on the job"],
      steps: [
        "How sure IDA is says where each finished job's crew hours came from, the same way Pay estimate does: logged in the crew app, entered by the office on the job, the job's start and finish times, the schedule (an estimate), or nothing (counted as 0).",
        "When crew hours are known on fewer than half the finished jobs, What IDA found says it cannot say yet what each kind of job earns for an hour of work, and the ranking is marked estimated.",
        "Have the crew log their hours on each job in the crew app, or enter them on the job on the Job Board, so every finished job has its hours. A job with nobody on it is priced at your crew's middle hourly rate until you put who did the work on the job.",
        `The ${MANAGER_NAMES.stella.plan} is checked again at the next check named under its title; open What your jobs earn then to see the numbers again.`,
      ],
    },
    {
      heading: "Troubleshooting: A job type shows Not set",
      asks: ["a job type shows not set", "jobs have no service set", "pick a service for each job"],
      steps: [
        "Not set holds the finished jobs that have no service picked, so IDA cannot say what kind of job they are.",
        `Open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan}. In How sure IDA is, press pick one for each.`,
        "Pick a service for each job in the list, one pick each. Nothing else on the job changes. Press Done when you are finished.",
      ],
    },
    {
      heading: "Troubleshooting: Drive time says estimated",
      asks: ["drive time says estimated", "why is drive time estimated", "drive time is wrong"],
      steps: [
        "Drive time is recorded when the crew taps On my way in the crew app. When they did not, IDA estimates it from the distance between that day's jobs and says so in What the numbers are made of.",
        "Ask the crew to tap On my way before each job; the tap replaces the estimate whenever it is there.",
        `To leave estimates out instead, open Ledger & Reporting → Insights → ${MANAGER_NAMES.stella.plan} → How it's counted and pick Leave it out under Drive time when the crew did not tap On my way.`,
      ],
    },
    {
      heading: `Troubleshooting: I'm having problems with my ${MANAGER_NAMES.stella.plan}`,
      asks: ["I'm having problems with my profit plan", "my profit plan is not working", "the profit plan shows no hours", "the profit plan numbers look wrong"],
      steps: [
        `The ${MANAGER_NAMES.stella.plan} says Comes with IDA Ultra: the ${MANAGER_NAMES.stella.name} is part of IDA Ultra. See IDA Ultra opens Account menu (top right) → Business settings → Plan & Pricing at its add-ons.`,
        `The ${MANAGER_NAMES.stella.plan} says it needs finished jobs: finish and invoice jobs in Invoicing & Administration; the ${MANAGER_NAMES.stella.plan} reads finished jobs only.`,
        "A number looks wrong: read How sure IDA is (the jobs with hours, the drive time recorded, the jobs with no service set) and fix what it names, then check your minutes on How it's counted.",
        "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Only your business's numbers. IDA never uses another business's prices, promotions or results to tell you anything, and never uses yours to tell anyone else.",
      ],
    },
  ],
};
