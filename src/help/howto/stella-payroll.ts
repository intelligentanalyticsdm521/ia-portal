import type { HelpTopic } from "./types";

// STELLA Payroll (approved by Brandon 7 Dec 2026: "payroll mockup approved. Proceed with your
// recommendations"; walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html, scopes-and-research/
// SCOPE_WHITE_LABEL_PAYROLL_Q1_2027_2026-11-17.md sections 9-11). Words read 7 Dec 2026 from
// src/lib/stellaPayroll.ts (PAYROLL_WORDS), src/pages/stella/payroll/*, src/components/stella/StellaPayrollAddon.tsx
// and src/pages/oliver/StellaPayrollStart.tsx. Tour: STELLA's Run payroll, People and Taxes & forms stops
// (journeys/content/stellaPages.ts) and OLIVER's Pay estimate stop. Self Guided: Run payroll (opens the pay
// schedule and leaves with Cancel) and People (opens one person's Payroll details and leaves with Close).
// No step adds the add-on, saves, approves or pays anyone.
// Check is dropped (decision D7, 7 Dec 2026): IDA AI provides payroll and works the taxes out; each person sets up
// their own pay in the crew app's Pay tab (D5, How To crew-pay); the Pay estimate is Start a payroll run (D6).
export const TOPIC: HelpTopic = {
  id: "stella-payroll",
  group: "stella",
  title: "Run payroll with STELLA Payroll",
  short: "STELLA Payroll",
  answer:
    "STELLA Payroll pays your team and contractors from the hours on Start a payroll run: IDA AI works out the taxes held back and your employer taxes, pays and files them, W-2s and 1099-NECs, and every payroll posts to your books. It lives in {path}, with People and Taxes & forms beside it. It is a STELLA add-on on any paid STELLA plan, priced on Plan & Pricing; nothing is charged while you set up, and nothing is paid until you approve each payroll.",
  learn: "To learn how to add it, set it up and run a payroll:",
  path: ["Ledger & Reporting", "Payroll", "Run payroll"],
  open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
  tour: ["stella.stella_pay_estimate", "stella.stella_run_payroll", "stella.stella_payroll_people", "stella.stella_payroll_taxes"],
  selfGuided: ["stella.stella_run_payroll", "stella.stella_payroll_people"],
  asks: [
    "stella payroll",
    "run payroll with stella payroll",
    "pay my employees through ida",
    "pay my team",
    "set up payroll",
    "how much is payroll",
    "add payroll",
    "approve payroll",
    "payroll taxes filed for me",
    "w-2 and 1099",
    "who answers payroll questions",
    "payroll services provided by ida ai",
    "iowa unemployment rate",
    "payday on a holiday",
  ],
  minutes: 8,
  updated: "2026-12-07",
  sections: [
    {
      heading: "What it is, and what it costs",
      asks: ["what is stella payroll", "how much does stella payroll cost", "when am i charged for payroll", "is payroll on stella free", "who provides stella payroll"],
      text: [
        "STELLA Payroll pays employees (hourly, salary or per job) and contractors from Start a payroll run. IDA AI works out the taxes from each person's W-4, Iowa W-4 and pay so far this year (federal and Iowa), holds them back, pays and files them, and files W-2s and 1099-NECs; every payroll page says Payroll services provided by IDA AI.",
        "It is a STELLA add-on on any paid STELLA plan (STELLA Free shows Not on Free). A monthly price starting the month of your first payday, plus a price for each person paid in a month; both are on its row on Plan & Pricing. Nothing is charged while you set up. Your bill is worked out after the 1st of each month for the month before. A fee a bank or tax agency charges for something like a returned bank debit is passed on at cost, and you are told before it happens.",
        "Today IDA works the amounts out and shows them; moving the money (your bank, your team's banks, the IRS and Iowa) and filing are being connected, and every page says so. Nothing is paid until that is on and you approve.",
      ],
    },
    {
      heading: "Add STELLA Payroll",
      open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
      asks: ["add stella payroll", "where do i buy payroll", "stella card add-ons", "coming soon on stella payroll"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing, Your products, STELLA card. Under Add-ons, STELLA Payroll is the row with New.",
        "Press What's included to read what it does, or Add STELLA Payroll. Before launch the button reads Coming soon.",
        "The confirm window shows what you pay today (nothing), the monthly price from your first payday, the price for each person paid, and your STELLA bill after that. Press Add and set up payroll.",
        "Run payroll opens on Set up payroll, and three rows appear under Ledger & Reporting → Payroll: Run payroll, People and Taxes & forms.",
      ],
    },
    {
      heading: "Set up payroll (five steps)",
      asks: ["set up payroll", "payroll setup steps", "bank account and payroll taxes", "pay schedule", "pay earlier this year", "how long does payroll setup take"],
      steps: [
        "Open Ledger & Reporting → Payroll → Run payroll. Until setup is done it shows Set up payroll: you can leave and come back.",
        "1 Your business: your name and EIN from your Business Profile (Change opens it).",
        "2 Bank account and payroll taxes: Start opens it. Enter your Iowa unemployment rate from your Iowa Workforce Development notice and press Save rate (blank uses Iowa's new-employer rate). The payroll bank account, your Iowa withholding and unemployment account numbers and Form 8655 open once IDA moves payroll money.",
        "3 Pay schedule: how often you pay comes from the pay period settings on Start a payroll run; Confirm sets the payday (the Friday after a period ends, unless you pick another). A payday on a weekend or bank holiday moves to the banking day before, and you approve 4 banking days before payday.",
        "4 People: Open People and fill in what anyone is missing (see People).",
        "5 Pay earlier this year: Answer whether you paid anyone this year before switching. If yes, enter each person's totals: Ledger & Reporting → Payroll → People, click the person, Payroll details, Pay earlier this year.",
        "When all five have a tick, Run payroll opens.",
      ],
    },
    {
      heading: "People and their payroll details",
      open: { label: "Open People", route: "/app/services/stella_payroll_runs?view=people" },
      asks: ["can't be paid yet", "can be paid not finished", "date of birth for payroll", "start date for payroll", "home address for payroll", "send reminders", "invite to set up pay", "office staff pay only", "pay earlier this year", "does ida store social security numbers"],
      steps: [
        "Open Ledger & Reporting → Payroll → People. Everyone on Invoicing & Administration → Team → Workers is here, employees and contractors apart, each with Ready, Can be paid, not finished, or Can't be paid yet.",
        "Click a person. On Payroll details enter date of birth and start date (employees) and the home or mailing address. Press Save.",
        "Press Invite to set up pay (or Send reminders on People for everyone not ready). No text or email is sent yet: tell them to open Pay in their crew app, accept, and fill in their details, Social Security number, W-4 and Iowa W-4 (contractors: W-9) and their bank or paper check. The window then shows what they did; the SSN only as its last 4 digits.",
        "Office staff who are not field crew: tick Office staff: the crew app shows Pay only, then Save. Their crew app sign-in shows the Pay tab and nothing else.",
        "Someone paid earlier this year before STELLA Payroll: enter their totals under Pay earlier this year and press Save earlier pay. IDA counts them in the year's wage bases and on the W-2.",
        "Until a person finishes they can still be paid, by paper check with default withholding. Pay stubs and Tax forms show on their window once they are paid.",
      ],
    },
    {
      heading: "Run a payroll: review and approve",
      open: { label: "Open Start a payroll run", route: "/app/services/stella_pay_estimate" },
      asks: ["review and approve", "approve payroll", "delete draft", "change hours or pay", "will my bank cover payroll", "what does payroll post to my books"],
      steps: [
        "Open Ledger & Reporting → Payroll → Start a payroll run, look over the hours, and press Start payroll from these hours. Read What goes to payroll and press Create the draft.",
        "Review and approve shows the total cost, what leaves your bank and on which day, and what your team gets; then the taxes IDA pays and files for you (Form 941, FUTA, Iowa withholding, Iowa unemployment), the money (gross, taxes held back, net, contractors, your employer taxes), your bank's balance from STELLA bank sync with whether it covers it, the entry it posts to your books, and each person's gross and take-home.",
        "Change hours or pay lists the draft's lines; to change one, delete the draft, change it on Start a payroll run and start again. Delete draft throws the draft away (nothing is paid).",
        "Press Approve payroll by the approve-by day. Until IDA moves payroll money it says so and nothing is approved or paid. Once it does, the page shows where it is: Approved (you can reopen it until the approve-by day), Money moving, Paid. If your bank returns the debit or someone's bank rejects their pay, the page says so in words.",
      ],
    },
    {
      heading: "Taxes & forms, and getting help",
      open: { label: "Open Taxes & forms", route: "/app/services/stella_payroll_runs?view=taxes" },
      asks: ["payroll taxes", "941", "when are w-2s filed", "eftps", "a letter from the irs", "get payroll help", "payroll support"],
      steps: [
        "Open Ledger & Reporting → Payroll → Taxes & forms: what IDA paid for your last payday, what it files next and when, and the forms it filed.",
        "The IRS holds every employer responsible for its payroll taxes, even when a service pays them: Open EFTPS to see each federal deposit yourself.",
        "Press Get payroll help on any payroll page: payroll questions (someone wasn't paid, a wrong amount, a tax letter, a payday change) go to the STELLA Payroll specialists; signing in, menus and your books go to IDA support or Ask IDA.",
      ],
    },
  ],
};
