import type { HelpTopic } from "./types";

// Payroll review and Forecasts (STELLA Payroll plans, approved by Brandon 7 Dec 2026:
// walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 5, decision 7: a row under Payroll, Authority only).
// Words read 7 Dec 2026 from src/pages/stella/payroll/StellaPayrollReviewPage.tsx, src/lib/stellaPayrollPlans.ts and
// the API contract's screen words. Tour and Self Guided: STELLA's Payroll review stop
// (journeys/content/stellaPages.ts): it opens Forecasts and changes nothing.
export const TOPIC: HelpTopic = {
  id: "payroll-review",
  group: "stella",
  title: "Read your payroll review and forecasts",
  short: "Payroll review",
  answer:
    "Payroll review is the quarterly look at your payroll from your Finance Manager, with forecasts of payroll cash and overtime. It lives in {path}, on the Authority plan of STELLA Payroll. Review has the quarter's numbers, what changed and recommendations you can talk through in Ask IDA; Forecasts has the next 30, 60 and 90 days.",
  learn: "To learn how to read it and talk it through:",
  path: ["Ledger & Reporting", "Payroll", "Payroll review"],
  open: { label: "Open Payroll review", route: "/app/services/stella_payroll_runs?view=review" },
  tour: ["stella.stella_payroll_review"],
  selfGuided: ["stella.stella_payroll_review"],
  asks: [
    "quarterly payroll review",
    "payroll review and forecasts",
    "payroll forecasts",
    "payroll cash forecast",
    "overtime trend",
    "labor cost per job",
    "talk it through in ask ida",
    "what did the payroll checker catch this quarter",
    "write this quarter's review",
  ],
  minutes: 4,
  updated: "2026-12-07",
  sections: [
    {
      heading: "What Payroll review is, and who has it",
      asks: ["what is payroll review", "who gets the payroll review", "payroll review is locked", "see authority", "where is payroll review"],
      text: [
        "Payroll review is part of STELLA Payroll's Authority plan. It is a row under Ledger & Reporting, Payroll, after Taxes & forms, and it shows only when your plan is Authority.",
        "Review is written by your Finance Manager (IDA) in the first week after each quarter: the numbers are worked out from your own payrolls, invoices and schedule, and IDA writes the words. Forecasts is kept current after every payroll, not only each quarter.",
        "On Essentials or Growth the page shows a locked card with See Authority, which opens the plan cards. Moving up a plan starts right away.",
      ],
    },
    {
      heading: "Steps: read the quarterly review",
      asks: ["read the payroll review", "labor cost this quarter", "overtime this quarter", "tax rates that changed", "payroll recommendations", "pick another quarter"],
      steps: [
        "Open Ledger & Reporting → Payroll → Payroll review. The title names the quarter, and the line under it says who wrote it, when, and how many payrolls it covers.",
        "Four numbers come first: labor cost and how it moved on the quarter before, its share of what you invoiced, overtime hours and cost, and labor per job.",
        "Under them: Tax rates that changed (for example a new Iowa unemployment rate, and what it saves) and What the Checker caught (the findings fixed before you approved).",
        "Recommendations lists what your Finance Manager would do next, with the numbers behind each one.",
        "With more than one quarter, pick another in the list at the top right. If the quarter has no words yet, press Write this quarter's review; the line beside it says how much of your IDA usage it takes.",
      ],
    },
    {
      heading: "Steps: talk a recommendation through in Ask IDA",
      asks: ["talk it through", "ask ida about my payroll review", "should i hire a helper instead of overtime", "discuss payroll recommendations"],
      steps: [
        "On Payroll review press Talk it through in Ask IDA for the whole review, or Talk it through beside one recommendation.",
        "Ask IDA opens on a new chat about it. Ask in your own words; IDA answers from your payroll and schedule and offers the next step as a button.",
      ],
    },
    {
      heading: "Steps: read the forecasts",
      asks: ["payroll forecast 30 60 90 days", "will i have enough for payroll next month", "lowest point in my bank after payroll", "overtime hours each payroll", "what do the striped bars mean", "where does the payroll forecast come from", "why does my forecast use the average"],
      steps: [
        "Open Ledger & Reporting → Payroll → Payroll review and press Forecasts.",
        "Three numbers: what payroll will cost in the next 30, 60 and 90 days. Each payday is priced from the jobs on your OLIVER schedule in its pay period: the scheduled hours times each person's rate (hours over 40 in a week at time and a half), salaries, per-job pay, contractors and your employer taxes.",
        "A payday with no jobs on your schedule yet uses the average of your last payrolls instead, and a line under the numbers says which paydays. Schedule jobs in OLIVER and the forecast follows them.",
        "The line under them says your payroll bank account's lowest point in the next 30 days with the invoices you expect, and whether that is enough.",
        "Overtime hours each payroll is a bar for each payday. Solid bars are payrolls already paid; striped bars are the forecast from your schedule.",
      ],
    },
  ],
};
