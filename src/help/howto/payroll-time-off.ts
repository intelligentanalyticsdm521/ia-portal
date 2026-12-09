import type { HelpTopic } from "./types";

// STELLA Payroll paid time off (decision D13; the mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html, approved by
// Brandon 7 Dec 2026 with the recommended answer on all 5 cards, D17). Words read 7 Dec 2026 from
// src/pages/stella/payroll/StellaPayrollTimeOffPage.tsx, src/lib/stellaPayrollTimeOff.ts (TIME_OFF_WORDS), the final pay
// window (src/components/stella/PayrollFinalPay.tsx), the guided switch (src/pages/stella/payroll/PayrollSwitchPage.tsx)
// and oliver-api lib/payrollTimeOff.js, lib/payrollFinalPay.js and routes/employeePay.js (the crew app's card).
// Requests are answered on Invoicing & Administration > Team > Time off requests (decision 2): How To time-off-requests.
// Tour and Self Guided: STELLA's Time off stop (journeys/content/stellaPages.ts). Self Guided opens Add a rule, a person's
// history and Adjust a balance, and leaves each with Cancel or Close: nothing is saved.
export const TOPIC: HelpTopic = {
  id: "payroll-time-off",
  group: "stella",
  title: "Set up paid time off and paid holidays",
  short: "Time off",
  answer:
    "Time off is where STELLA Payroll keeps your paid time off: your rules (vacation, sick time), your paid holidays and everyone's balances. It lives in {path}, with four tabs: Rules, Paid holidays, Balances and Requests. Approved time off and paid holidays go on the payroll by themselves, and hours earned are added when each payroll is approved. Your crew asks for time off in the crew app; you answer on Team, Time off requests.",
  learn: "To learn how to set your rules, holidays and balances:",
  path: ["Ledger & Reporting", "Payroll", "Time off"],
  open: { label: "Open Time off", route: "/app/services/stella_payroll_runs?view=time_off" },
  tour: ["stella.stella_payroll_time_off"],
  selfGuided: ["stella.stella_payroll_time_off"],
  asks: [
    "paid time off",
    "pto",
    "set up paid time off",
    "vacation policy",
    "sick time",
    "paid holidays",
    "holiday pay",
    "time off balances",
    "how is vacation earned",
    "time off rules",
    "unused vacation at final pay",
  ],
  minutes: 8,
  updated: "2026-12-07",
  sections: [
    {
      heading: "What Time off is, and who answers requests",
      asks: ["what is time off in payroll", "where do i set up pto", "set up paid time off for my employees", "where are time off rules", "where do i answer time off requests", "is time off on every payroll plan", "does iowa require paid sick leave"],
      text: [
        "Time off is a row under Ledger & Reporting, Payroll, after Taxes & forms. It comes with STELLA Payroll on every plan and shows once STELLA Payroll is added. It has four tabs: Rules (how time off is earned), Paid holidays (the days everyone is paid for), Balances (what each person has left) and Requests (to read).",
        "Your crew sees what is left and asks for time off in the crew app (Crew app > Pay > Time off; How To Your team sets up their pay in the crew app). Requests are answered on Invoicing & Administration, Team, Time off requests, next to your schedule, because saying yes means someone covers the jobs. The Requests tab here shows the same list without buttons, with Open Time off requests. Home shows a Needs you card while a request waits.",
        "Iowa has no paid sick leave law, so every rule here is your choice. The line under the rules says so. If you add workers in a state that requires sick time, IDA adds that state's rule for them.",
      ],
    },
    {
      heading: "Steps: start with the suggested rules, or start blank",
      open: { label: "Open Time off", route: "/app/services/stella_payroll_runs?view=time_off" },
      asks: ["suggested time off rules", "save these rules", "start blank", "a common pto policy to start from", "do the suggested rules count", "default vacation policy", "start my time off rules from scratch"],
      steps: [
        "Open Ledger & Reporting → Payroll → Time off. While no rule is saved, Rules shows A suggested set to start from: vacation of 1 hr for every 30 hours worked (most 80 hr, 40 hr carry over, after 90 days, paid out at final pay) and sick time of 40 hr a year (after 30 days, not paid out). A business with salaried people also gets Vacation (salaried), 80 hr on 1 Jan.",
        "Nothing counts until you save it. Press Save these rules to use them as they are: the green line says they count from the next payroll. You can change each one afterwards with Change.",
        "Or press Start blank, then Add a rule (top right) to write your own from nothing.",
      ],
    },
    {
      heading: "Steps: add or change a time-off rule",
      open: { label: "Open Time off", route: "/app/services/stella_payroll_runs?view=time_off" },
      asks: ["add a time off rule", "change a vacation rule", "add sick time", "vacation per hour worked", "pto per payroll", "hours each year on 1 jan", "unlimited pto", "cap on vacation", "carry over vacation to next year", "new hires wait before earning", "pay unused hours at final pay switch", "who it's for hourly or salaried"],
      steps: [
        "Open Ledger & Reporting → Payroll → Time off, Rules. Press Add a rule (top right), or Change on a rule's row.",
        "Name: what your team sees, like Vacation or Sick time. Who it's for: Everyone, Hourly crew or Salaried. Paid as: their regular rate.",
        "How it's earned, one of four: Per hour worked (for example 1 hr for every 30 hours worked; overtime hours count), Per payroll (a set number of hours each payday), All at once each year (on 1 Jan or on each person's start date), or Unlimited (never runs out; IDA still counts what is used).",
        "Most anyone can have: earning stops at the cap. Carries over to next year: the rest resets on 1 Jan. Leave a box empty for no cap, or for everything to carry over.",
        "New hires start earning after: the number of days after their start date (0 for day one).",
        "Pay unused hours at final pay: turn this on only if your written policy says so. IDA then adds that rule's unused hours to final pay by itself.",
        "Press Save rule. Cancel leaves it as it was. A change takes effect on the next payroll and never takes away hours someone already earned.",
      ],
    },
    {
      heading: "How time off works",
      asks: ["when are vacation hours added", "when do vacation hours get added to the balance", "when does pto accrue", "what if someone asks for more time than they have", "can a balance go negative", "unpaid time off", "does unpaid time off block the schedule", "does a rule change take away hours"],
      text: [
        "Hours are earned when a payroll is approved: each rule adds what that payroll earned to each person's balance. All at once each year adds the hours on its day.",
        "Asking for more than is left makes the rest unpaid: the crew app asks, for example, 8.00 hr paid and 8.00 hr unpaid. Balances never go below zero, so nothing is ever taken back from a last paycheck.",
        "Unpaid is a kind of request of its own. It blocks the schedule like any day off, with no pay and no change to any balance.",
        "Approved paid time off and your paid holidays go on the payroll for that week by themselves: nobody types them. Someone who works a paid holiday gets their hours plus the holiday pay.",
      ],
    },
    {
      heading: "Steps: pick your paid holidays",
      open: { label: "Open Paid holidays", route: "/app/services/stella_payroll_runs?view=time_off&tab=holidays" },
      asks: ["paid holidays", "which holidays are paid", "add a day after thanksgiving", "holiday observed on friday", "who gets holiday pay", "holiday pay for new hires", "how long before new crew get holiday pay", "next year's paid holidays"],
      steps: [
        "Open Ledger & Reporting → Payroll → Time off and press Paid holidays. The list starts from the US federal holidays, with the date each is observed (a holiday on a weekend moves to the Friday or Monday); the usual ones are ticked.",
        "Tick the days you pay and untick the rest (an unticked day says not paid). Press the year buttons at the top of the list for this year or next.",
        "Press Add a day (top right) for one of your own: type its Name, pick the Date, and press Add.",
        "Who gets holiday pay: hourly crew after a number of days, salaried after a number of days (0 for day one). Type the days.",
        "Press Save paid holidays. Until you save, the line under the year says nothing counts yet. Each ticked day adds holiday pay to that week's payroll (8 hr, or the person's usual day) and shows on the OLIVER schedule.",
      ],
    },
    {
      heading: "Steps: see everyone's balances and a person's history",
      open: { label: "Open Balances", route: "/app/services/stella_payroll_runs?view=time_off&tab=balances" },
      asks: ["time off balances", "how much vacation does an employee have", "sick time left", "pto history for an employee", "when does a new hire start earning", "carried over from last year", "how much vacation is left", "how much pto does my crew have left", "how many sick hours does he have", "vacation balance for one person", "who has the most time off left"],
      steps: [
        "Open Ledger & Reporting → Payroll → Time off and press Balances. The heading says which payroll the balances are after.",
        "Each person shows what is left for each rule. The line under the name says what they earned this year, used, and carried over, or when a new hire starts earning.",
        "Click a person for their History: each line earned, used, given back, adjusted or a starting balance, with the date, the rule, the reason and who made it. Close leaves it.",
      ],
    },
    {
      heading: "Steps: adjust a balance or enter a starting balance",
      open: { label: "Open Balances", route: "/app/services/stella_payroll_runs?view=time_off&tab=balances" },
      asks: ["adjust a pto balance", "change someone's vacation balance", "starting balance from my old payroll", "enter existing vacation hours", "correct a sick time balance"],
      steps: [
        "Open Ledger & Reporting → Payroll → Time off, Balances, and press Adjust a balance (or open a person and press Adjust a balance there).",
        "Pick the Person and the Rule (it shows what they have now). An unlimited rule has no balance to change.",
        "Type the New balance (hours, 0 or more) and Why: it is kept in the person's history.",
        "For someone who already had time off before STELLA Payroll, tick This is a starting balance from the old payroll.",
        "Press Save. Cancel leaves it as it was.",
      ],
    },
    {
      heading: "Steps: see the requests on Payroll",
      open: { label: "Open Requests", route: "/app/services/stella_payroll_runs?view=time_off&tab=requests" },
      asks: ["time off requests on payroll", "why can't i approve time off on payroll", "no approve buttons on the payroll requests tab", "list of time off requests"],
      steps: [
        "Open Ledger & Reporting → Payroll → Time off and press Requests. The tab shows how many wait.",
        "Each request: who, the days, the hours, their note, and Waiting, Approved or Not approved. There are no buttons here.",
        "Press Open Time off requests to answer them on Invoicing & Administration → Team → Time off requests.",
      ],
    },
    {
      heading: "Steps: check time off on a payroll",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["vacation on the payroll", "holiday pay on payroll", "includes vacation line", "salaried time off recorded pay unchanged", "not eligible for holiday pay until", "where does pto show on payroll"],
      steps: [
        "On Ledger & Reporting → Payroll → Start a payroll run, each person's line in the draft shows their time off under it.",
        "On Run payroll, Review and approve, the People card shows the same line under the name, for example Includes vacation 8.00 hr and its amount (approved 4 Dec), or the holiday's name and hours for a paid holiday.",
        "A salaried person's line says the hours were recorded and the pay is unchanged. A new hire not eligible yet says Not eligible for holiday pay until the day they are.",
        "When you press Approve payroll, each rule adds the hours that payroll earned to each balance.",
      ],
    },
    {
      heading: "Steps: pay unused time off at final pay",
      open: { label: "Open Workers", route: "/app/services/oliver_workers" },
      asks: ["pay out unused vacation", "pay out unused vacation when someone leaves", "unused pto final pay", "change the hours paid out", "change the vacation hours paid at final pay", "final pay from the time off balance", "sick time not paid at final pay"],
      steps: [
        "Open Invoicing & Administration → Team → Workers, click the person, and set Last day worked near the end of their window.",
        "With time-off rules, the final pay window lists each rule's unused hours from the person's balance: Unused vacation (your rule pays it out) with its hours and amount, and a rule that does not pay out at no amount. Only rules set to pay out are paid.",
        "To pay a different number, type it in Change the hours paid out (optional) and say Why (required when you change it).",
        "Pick how it is paid and press Prepare final pay for review (nothing is paid yet). Without time-off rules the window works as before: it asks whether your policy pays it out, and you type the unused hours.",
      ],
    },
    {
      heading: "Steps: start balances from your old payroll's reports (Authority)",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["time off balances from gusto", "import pto balances", "use as starting balances", "bring vacation balances from my old payroll"],
      steps: [
        "Save your rules on Ledger & Reporting → Payroll → Time off first.",
        "On Authority, open Ledger & Reporting → Payroll → Run payroll, step 5 Pay earlier this year, and add your old payroll's reports in Bring in your old payroll.",
        "Press See what IDA found. When a report carries time-off balances, Time-off balances in your reports lists each person's hours, matched to your rules; a row not matched says so.",
        "Press Use as starting balances. Each one is set once, in the person's history, and the row says Started.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with time off",
      open: { label: "Open Time off", route: "/app/services/stella_payroll_runs?view=time_off" },
      asks: ["i'm having problems with time off", "i'm having problems saving a time off rule", "time off is not under payroll", "suggested rules are not counting", "vacation hours did not go up", "balance is wrong", "holiday pay missing from payroll", "unpaid is already a kind of time off", "save your time-off rules first", "the new balance is hours, 0 or more"],
      steps: [
        "Time off is not under Payroll: it shows once your business adds STELLA Payroll on Plan & Pricing. If the page says Time off comes with STELLA Payroll, add it there first.",
        "Hours did not go up: hours are earned when a payroll is approved, and a new hire earns only after the rule's wait. Earning stops at the cap, and the suggested set counts only once you press Save these rules.",
        "Save rule says to give the rule a name, or that Unpaid is already a kind of time off: type a name, and pick a name other than Unpaid.",
        "A holiday is missing from a payroll: check it is ticked and that you pressed Save paid holidays, and that the person has passed the wait under Who gets holiday pay.",
        "A balance is wrong: open the person on Balances to read their History, then Adjust a balance with the reason. Adjust says the new balance is hours, 0 or more: balances never go below zero.",
        "Use as starting balances says save your time-off rules first: save them on Time off, then come back to the guided switch.",
        "Still stuck? Press Get payroll help on the page and Send it to IDA support, or open a support ticket from Ask IDA: say which person or rule and what the page said.",
      ],
    },
  ],
};
