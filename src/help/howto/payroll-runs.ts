import type { HelpTopic } from "./types";

// Payroll runs and the payroll connection (ARGUS payroll connections, approved by Brandon 16 Nov 2026
// with all 14 Recommended answers; walks/MOCKUP_ARGUS_PAYROLL_CONNECTIONS_2026-11-16.html,
// scopes-and-research/SCOPE_ARGUS_PAYROLL_INTEGRATIONS_2026-11-16.md). Brandon's later change: the runs
// live in STELLA's own Payroll section, beside Pay estimate.
// Words read 16 Nov 2026 from src/pages/stella/StellaPayrollRunsPage.tsx, PayrollImportModal.tsx,
// src/pages/argus/ArgusPayrollPage.tsx, MatchPanel.tsx and lib/payrollRuns.ts. Tour: STELLA's Payroll
// runs stop (journeys/content/stellaPages.ts stella_payroll_runs), the Inbox stop's Match step, and the
// Integrations stop's Payroll card (argusPages.ts forge_integrations). Self Guided: the Payroll runs
// stop, which opens Import a report and leaves with Cancel (nothing imported). No step pays anyone.
export const TOPIC: HelpTopic = {
  id: "payroll-runs",
  group: "stella",
  title: "Bring your payroll runs into your books",
  short: "Payroll runs",
  answer:
    "Payroll runs puts each payroll your payroll service ran into your books, once. It lives in {path}. Import your payroll service's report (Gusto, ADP RUN or any other) on any STELLA plan, or connect Gusto once Gusto approves IDA (STELLA Standard and up). Each run posts as one entry dated the pay date, and the payroll service's bank debits are matched to it so the wages are never counted twice. IDA never pays anyone or changes anything in your payroll service.",
  learn: "To learn how to import a report, post a run and match its bank lines:",
  path: ["Ledger & Reporting", "Payroll", "Payroll runs"],
  open: { label: "Open Payroll runs", route: "/app/services/stella_payroll_runs" },
  tour: ["argus.forge_integrations", "stella.stella_payroll_runs", "stella.stella_ledger_inbox"],
  selfGuided: ["stella.stella_payroll_runs"],
  asks: [
    "payroll runs",
    "import my payroll",
    "import a gusto report",
    "import adp payroll summary",
    "connect gusto",
    "connect my payroll service",
    "payroll in my books",
    "why are my wages counted twice",
    "payroll liabilities",
    "match the payroll debit",
    "link payroll people to my workers",
  ],
  minutes: 7,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is, and what it is not",
      text: [
        "Your payroll service (Gusto, ADP, Paychex or another) runs payroll and pays your people. IDA only reads what it did: each payroll run, posted to STELLA so your books match your bank. IDA never runs payroll, pays anyone, files taxes or changes anything in your payroll service.",
        "A consultant working in your business sees payroll runs read only, and sees the amounts only when you switch on Let my consultant see pay (Settings (the gear) → OLIVER → Team Access, the same switch as the Pay estimate). With it off every amount reads Hidden.",
        "Each run is one entry dated the pay date: gross pay to Wages & Salaries (7100), employer taxes to Payroll Taxes (8000), employer benefits to Wages & Salaries, reimbursements to Other Expense (9900), and the whole run owed on Payroll Liabilities (2300). The payroll service's bank debits then clear 2300. What it did not pay for you (a 401(k) deduction you send yourself) stays owed until you record paying it.",
      ],
    },
    {
      heading: "Choose your payroll service",
      steps: [
        "Open Automations → Connections → Integrations and click the Payroll card.",
        "Gusto: Connect Gusto signs you in to Gusto and new runs post on their own. Until Gusto approves IDA the row reads that IDA is waiting on Gusto's approval and the button is greyed; import a report meanwhile. The Gusto connection is on STELLA Standard and up.",
        "Any other service: click Import a report (any STELLA plan, Free included).",
        "On ADP RUN, Paychex Flex, QuickBooks Payroll, OnPay, Rippling or Square Payroll: pick it in the list and click Tell us I use this. We let you know when it connects automatically.",
      ],
    },
    {
      heading: "Import a report",
      steps: [
        "In your payroll service, download the payroll report as CSV or Excel. Gusto: Reports, the payroll report (or a custom report broken down by employee), Download, CSV. ADP RUN: Reports, Payroll, Payroll Summary for the pay periods, Export to Excel.",
        "Open Ledger & Reporting → Payroll → Payroll runs and click Import a report (or use the button on the Payroll page).",
        "Choose the file. Social Security numbers, bank account and routing numbers, birth dates and home addresses are never read; the window names any column it left out.",
        "A file from another service: say which column holds each amount once (check date, gross pay, employee taxes, employer taxes, net pay, and the rest if the file has them). The next file with the same columns is read the same way.",
        "Check the runs and what happens to each: Will post, Ready to post (bank lines from that pay date are already booked by hand), or Already imported. Then click Import.",
        "A file missing a column a run needs is refused, naming the column. Add it to the report in your payroll service and download it again.",
      ],
    },
    {
      heading: "Runs whose bank lines you already booked",
      steps: [
        "If you booked a payroll service's debits to Wages & Salaries or Payroll Taxes yourself, the run waits as Ready to post. The blue note on Payroll runs says how many.",
        "Click Review (or the run). It lists those bank lines and the account each is booked to today.",
        "Click Post and match: the run brings the wages and taxes (with each person's amounts), and those bank lines clear Payroll Liabilities instead of adding the wages twice.",
        "Post without matching posts the run and leaves the lines where they are. Leave it out of my books keeps the run out.",
      ],
    },
    {
      heading: "Match the payroll service's bank debits",
      steps: [
        "When the payroll service takes the money, its bank lines arrive in Ledger & Reporting → Ledger → Inbox.",
        "Click the line. When it equals a run's net pay or taxes debit, it reads This looks like your payroll paid (the pay date), with the amounts.",
        "Click Match to payroll. The line clears Payroll Liabilities and is not counted as wages a second time. Not this hides the suggestion; Undo match puts a matched line back.",
        "On the run (click it on Payroll runs), Paid from the bank shows each matched line and what is still owed. For a deduction you pay yourself, click Record the payment, enter the date and amount, and Save.",
      ],
    },
    {
      heading: "Accounts and people",
      steps: [
        "On the Payroll page, Where each run posts lists the five accounts. Pick another account from your chart of accounts; the runs post again with it (a closed month stays as it was).",
        "People are linked to your OLIVER workers by matching email. For anyone else, pick Link to a worker, or click Add to OLIVER Team to add them as an employee (it asks first; nobody is ever added on their own). Office staff can stay unlinked.",
      ],
    },
    // 17 Nov 2026 (the bank written from the code). Words read from lib/payrollRuns.ts (RUNS_PAGE, RUN_PAGE,
    // PAYROLL_PAGE), pages/stella/StellaPayrollRunsPage.tsx and StellaPayEstimatePage.tsx.
    {
      heading: "Steps: run payroll or pay your team (what exists today)",
      asks: ["how do I run payroll", "can I pay my employees from here", "does ida do payroll taxes"],
      steps: [
        "Open Ledger & Reporting → Payroll → Payroll runs. This page reads the payrolls your payroll service already ran and puts them in your books. IDA does not run payroll: it never pays anyone, holds back taxes, files anything or changes anything in your payroll service.",
        "Keep paying your team the way you do today (Gusto, ADP, Paychex, a check). Then bring each run in with Import a report, or connect Gusto once it is available.",
        "To see roughly what each person is owed before you pay them, open Ledger & Reporting → Payroll → Pay estimate. It is an estimate from the hours on your jobs, not payroll.",
      ],
    },
    {
      heading: "Steps: read the Payroll runs page and open a run",
      asks: ["what does bank not matched mean on payroll runs", "what does still owed 2300 mean", "open a payroll run"],
      steps: [
        "Open Ledger & Reporting → Payroll → Payroll runs.",
        "The tiles at the top include Still owed (2300), which is what Payroll Liabilities still holds, and Waiting for you, with Review for the first run that needs you.",
        "The tabs are All, Posted, Ready to post and Bank not matched. Each row shows the Pay date, Pay period, People, Gross pay, Employer taxes and Total cost, and where it stands under Books and Bank.",
        "Click a run to open it. In your books shows the entry it posted, Paid from the bank shows each bank line matched to it and what is still owed or not matched yet, and People on this run lists each person's Hours, Gross, Taxes withheld, Deductions and Net pay.",
        "Bank not matched means the payroll service's debit has not been matched to the run yet: match it from Ledger & Reporting → Ledger → Inbox with Match to payroll.",
        "Payroll connection at the top opens the Payroll card on Automations → Connections → Integrations.",
      ],
    },
    {
      heading: "Steps: check, reconnect or disconnect the Gusto connection",
      asks: ["how do I disconnect gusto", "gusto says needs reconnect", "payroll runs stopped coming in from gusto"],
      steps: [
        "Open Automations → Connections → Integrations and click the Payroll card.",
        "A working connection shows Connected, with Runs read and Last checked. Click Check now to look for new runs right away.",
        "If it says Needs reconnect, click Reconnect Gusto and sign in to Gusto again. Nothing already in your books changes.",
        "Click Disconnect to stop reading new runs. The runs already posted stay in your books, and you can still bring runs in with Import a report.",
        "While the page says IDA is waiting on Gusto's approval, nobody can connect yet: import the report instead. The Gusto connection is on STELLA Standard and up; importing a report works on every plan.",
      ],
    },
  ],
};
