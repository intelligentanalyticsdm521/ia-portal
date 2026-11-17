import type { HelpTopic } from "./types";

// Pay estimate (approved by Brandon 16 Nov 2026 with all 12 Recommended answers;
// walks/MOCKUP_PAY_ESTIMATE_2026-11-16.html, scopes-and-research/SCOPE_PAY_ESTIMATE_2026-11-16.md).
// Words read 16 Nov 2026 from src/pages/oliver/OliverPayEstimatePage.tsx, PayEstimateParts.tsx and
// lib/payEstimate.ts (PAY_WORDS). Tour: the Invoicing & Administration walkthrough's Pay estimate
// stop (journeys/content/oliverPages.ts oliver_pay_estimate) and STELLA's (stellaPages.ts
// stella_pay_estimate). Self Guided: OLIVER's stop, which opens one person's Adjust and leaves with
// Cancel (nothing saved). No step records a payment or moves money.
export const TOPIC: HelpTopic = {
  id: "pay-estimate",
  group: "oliver",
  title: "Estimate what you owe your team this pay period",
  short: "Pay estimate",
  answer:
    "The Pay estimate shows what each person earned in a pay period, from their hours on your jobs and their rate. It lives in {path}. It is an estimate: IDA does not pay anyone, hold back taxes or file anything. You can fix hours and rates, add a bonus or reimbursement, record who was paid, and export a CSV for your accountant. STELLA shows the same page read only, with a check that what you recorded adds up with your bank lines.",
  learn: "To learn how to check it and record who was paid:",
  path: ["Invoicing & Administration", "Team", "Pay estimate"],
  open: { label: "Open Pay estimate", route: "/app/services/oliver_pay_estimate" },
  tour: ["oliver.oliver_pay_estimate", "stella.stella_pay_estimate"],
  selfGuided: ["oliver.oliver_pay_estimate"],
  asks: [
    "pay estimate",
    "how much do I owe my crew",
    "how much do I pay my team this week",
    "estimate payroll",
    "mini payroll",
    "hours times rate",
    "record who I paid",
    "overtime for my employees",
    "does my payroll add up",
    "export hours for my accountant",
    "when is STELLA Payroll coming",
  ],
  minutes: 6,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is, and what it is not",
      text: [
        "Pay estimate adds up each person's hours on your jobs in a pay period and multiplies them by their rate, then adds overtime and any extras. Employees and contractors are two separate tables, never mixed.",
        "It is an estimate. IDA does not pay anyone, hold back taxes or file anything, and employee amounts are before taxes. Pay your team the way you do today. We're building STELLA Payroll; press Let me know when it's ready on the banner and your business goes on the list (nothing is emailed now; Take me off the list undoes it).",
        "The owner and admins see it. Your crew never sees pay: in the crew app they keep seeing only their own hours.",
      ],
    },
    {
      heading: "How each person is paid (pay type)",
      text: [
        "You set each person's pay type on their row in Workers: Hourly (hours on your jobs x the rate, the default), Per job (a flat amount for each finished job, or a percent of the job's invoice total) or Salary (a fixed amount each pay period, no overtime). Contractors can be Hourly or Per job, not Salary.",
        "Pay estimate pays each person by their type and shows it under their name. A per-job person's jobs each show what they pay; a job pays once it is finished, and a percent needs the job's invoice. A pay period keeps the pay type and amount it started with; in Adjust you change the amount for this pay period only, or from now on.",
      ],
      steps: [
        "Open Invoicing & Administration → Team → Workers and click a person.",
        "Pick their Pay type. For Per job choose a flat amount or a percent and enter it; for Salary enter the amount for a pay period. Press Save.",
      ],
    },
    {
      heading: "Which hours count",
      text: [
        "1. Hours logged on the job count first: logged by the worker in the crew app, or entered by the office on the job. 2. Else the job's start and finish times, unless that is over 12 hours, or a one-day job that crosses midnight: those show Check and are not counted until you fix them. 3. Else the scheduled time, which is never counted until you click Use. A worker taken off the job is not counted.",
        "A job counts on the day it started, else the day it finished, else the day it was scheduled. These are the same rules your crew sees on their timesheet in the crew app.",
      ],
    },
    {
      heading: "Check the estimate",
      steps: [
        "Open Invoicing & Administration → Team → Pay estimate. It opens on the last finished pay period; the arrows step back and forward.",
        "Read the totals: estimated for everyone, employees (before taxes), contractors, the hours counted, and how many lines need a look before you pay.",
        "Click a name to open Where the hours came from: each job with its day, the hours counted and where they came from.",
        "For a line marked Check, press Fix hours and type the real hours. For Not logged: scheduled, press Use to count the scheduled time.",
        "A person with no rate shows Add a rate: press Adjust and enter one.",
      ],
    },
    {
      heading: "Adjust hours, rates and extras",
      steps: [
        "Press Adjust on a person's row.",
        "Under Hours on each job, change any job's hours. These are the same hours the Job Board uses for job profit, so the two always agree. Write why in the box below if you like; it is kept in the history.",
        "Under Rate, change the hourly rate and choose This pay period only, or From now on (which also changes the rate on the Workers page). Each pay period keeps the rate it started with.",
        "Under Add a line, pick Bonus, Reimbursement or Other, enter the amount and a note.",
        "For an employee on a salary, turn on Salaried: no overtime.",
        "Press Save. The History for this pay period on the right shows who changed what and when.",
      ],
    },
    {
      heading: "Overtime",
      text: [
        "For employees only: hours over 40 in a Sunday-to-Saturday week add an Overtime line at half the rate again (the regular hours are already in Pay from hours). Remove takes a week's line off; Put back returns it. Contractors never get overtime here.",
        "This is the federal rule only. Your state may differ (California also counts over 8 hours in a day). Turn it off under Pay period settings.",
      ],
    },
    {
      heading: "Record who was paid",
      steps: [
        "After you pay your team, press Record who was paid.",
        "Each person's amount starts at the estimate. Change it to what you really paid, pick the day and how (Bank transfer, Zelle, Check, Cash, Payroll service or Other). Leave a person blank if you did not pay them this period.",
        "Press Save who was paid. Their row says Paid with the amount and day, and their numbers for the period are locked.",
        "To change a locked person, press Open on their row, then Reopen. Reopening is recorded in the history.",
      ],
      text: [
        "Recording who was paid adds nothing to your books. The expense is the bank line that paid them, which you categorize in STELLA as Wages & Salaries or Subcontractor Labor. Contractors' 1099s count those bank lines, never this record.",
      ],
    },
    {
      heading: "Do they add up? (with STELLA)",
      steps: [
        "Open Ledger & Reporting → Payroll → Pay estimate (or scroll to the bottom of the OLIVER page). It is read only; Open in OLIVER takes you to the one place to change anything.",
        "Each side shows what you recorded as paid next to the bank lines in Wages & Salaries (employees) or Subcontractor Labor (contractors) dated in the next pay period.",
        "Adds up means within one dollar. When it does not add up, read the likely reasons: a payroll service's one debit usually also holds the taxes it pays for you and its fee, which belong in Payroll Taxes and a fee category.",
        "Use Open the bank line in STELLA, Change what you recorded, or Mark the difference explained (it asks for a note and keeps it with the period). IDA never changes either side by itself.",
        "On the OLIVER page, a bank line paid for another period has Not this period next to it: press it and the line is no longer counted here (it shows under Not counted in this pay period, with Undo).",
        "For a payment made early or late, press Count a line from another date, then Count it here next to the line. It shows as moved here by hand, with Undo.",
      ],
    },
    {
      heading: "Your consultant and pay",
      text: [
        "A consultant working in your business sees Pay estimate read only: the hours, where they came from and who was paid, but no rates or amounts. To let them compare pay with the work, turn it on yourself. They still can never change anything, and every change of the switch is recorded.",
      ],
      steps: [
        "Open Settings (the gear) → OLIVER → Team Access.",
        "Under Your consultant and pay, tick Let my consultant see pay on Pay estimate (rates and amounts, read only). Untick it to hide pay again.",
      ],
    },
    {
      heading: "Pay period settings and the CSV",
      steps: [
        "Press Pay period settings next to the period. Pick Weekly, Every two weeks, Twice a month (1st to 15th, 16th to end of month) or Monthly, and for weekly or every two weeks the first day of a pay period.",
        "Turn the federal overtime line on or off, then press Save.",
        "Press Export CSV for one row per job and per extra line, for your accountant or payroll service. It has no taxpayer ids and no addresses.",
      ],
    },
    // 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER): the neighbors owners mix this page up with.
    {
      heading: "Which is which: Pay estimate, payroll runs, Performance and a customer's estimate",
      asks: ["is pay estimate the same as payroll", "where do I run payroll", "where do I pay my employees"],
      steps: [
        "Pay estimate is what each person earned in a pay period, from their hours and rate. Open Invoicing & Administration → Team → Pay estimate. It does not pay anyone.",
        "Paying your people is done the way you do it today: your bank, a check, or your payroll service. Afterwards, press Record who was paid on Pay estimate so the period is marked Paid.",
        "Payroll runs are what your payroll service (for example Gusto or ADP) already ran, read into your books. Open Ledger & Reporting → Payroll → Payroll runs and click Import a report.",
        "Performance is how much work each person did, not what they are owed: Invoicing & Administration → Team → Performance.",
        "A price for a customer is a quote, not a pay estimate: Invoicing & Administration → Billing → Quotes & Proposals.",
        "A person's rate and pay type are set on Invoicing & Administration → Team → Workers.",
      ],
    },
  ],
};
