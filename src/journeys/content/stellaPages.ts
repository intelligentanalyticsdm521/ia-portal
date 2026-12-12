// stellaPages.ts — teaching copy for the LIVE STELLA Ledger + Unit Economics
// pages (August build: Ledger L1 + Unit Economics L2).
//
// Only live pages get authored copy — gated IA Insights surfaces and the P3 Mileage & Materials page are
// deliberately unauthored, so buildPageSteps skips them instead of walking a
// user into a locked screen (missingPageContent reports them honestly).
//
// Money caution (the OLIVER rule): the ONE hands-on exercise records a small
// test expense and marks it reimbursed — reversible via Void, never touching
// bank connections or real payment rails. Nothing here deletes financial data.
import type { PageContentMap } from "../pageGuide";
import { MANAGER_NAMES } from "../../lib/managerNames";
import { strategyRowContent } from "./planTabsContent";

/** Accounting's Move from QuickBooks tab (pages/stella/accounting/AccountingPage.tsx, ?tab=move). */
const MOVE_TAB = "/app/services/stella_ledger_accounting?tab=move";

export const STELLA_PAGES: PageContentMap = {
  // ── Dashboard (2 Oct 2026) ──────────────────────────────────────────────
  stella_dashboard: {
    title: "Dashboard: STELLA at a glance",
    body:
      "Start here. The Dashboard pulls together what cuts across all of STELLA: what's left to set up, what's waiting on you, and a way into every part. Each feature still has its own page: this is the one that tells you which to open first.",
    onPage: [
      {
        title: "Profit & Loss and Bills, first",
        body:
          "Two links sit at the very top: Profit & Loss opens your Net profit report for the month, and Bills opens what you owe your suppliers.",
        targetSelector: '[data-tour="stella-dashboard-quick-links"]',
        placement: "bottom",
      },
      {
        title: "Three numbers on top",
        body:
          "Profit & Loss for the month, Cash in the bank, and Customers owe you: the same total Billing > Invoices shows, with what is late. The third card shows once you have sent an invoice.",
        targetSelector: '[data-tour="stella-dashboard-glance"]',
        placement: "bottom",
      },
      {
        title: "Payroll, one click away",
        body:
          "With STELLA Payroll added, a Payroll card lists its pages: Start a payroll run, Run payroll, Extra check, Payroll runs, People, Taxes & forms and Time off (and Bring in your old payroll and Payroll review on Authority). Extra check and Bring in your old payroll each open in one click, with no payroll run started. Press one to open it.",
        targetSelector: '[data-tour="stella-dashboard-payroll"]',
        placement: "bottom",
        whenMissing: "The Payroll card shows once STELLA Payroll is added. Press Next.",
      },
      {
        title: "Three tabs, one pane at a time",
        body:
          "Needs you opens first, with a count when something is waiting. Set up holds the Finish setting up checklist. Go to holds a tile for each part of STELLA. Press a tab to switch the pane.",
        targetSelector: '[data-tour="stella-dashboard-tabs"]',
        placement: "bottom",
      },
      // 29 Nov 2026 (D-TOUR-LEDGER-TABLET-TAB-STOPS): the Dashboard's panes are tabs (RR-s1.3), so each stop opens the tab it
      // is about (?tab=) and lights the pane's own content, Needs you first as the page opens on it. The stops lit the Set up
      // and Go to tab buttons while the page still showed Needs you.
      {
        title: "What needs you",
        body:
          "Four answers in one row: transactions waiting in the Ledger inbox, bills overdue or due this week, what the business owes you for costs you paid out of pocket, and whether last month is closed. Each tile says plainly whether it needs you, it's clear, or we couldn't check it, and clicking it opens the page that sorts it out.",
        route: "/app/services/stella_dashboard?tab=needs",
        targetSelector: '[data-tour="stella-dashboard-needs"]',
        placement: "top",
      },
      {
        title: "Finish setting up",
        body:
          "Six steps that check themselves off from your own books: Connect your bank and card, Mark your personal card, Confirm your chart of accounts, Set your sales-tax rate, Review your first statement, and Give your accountant access. Each row takes you straight to the page where it's done, and the card folds away once all six are finished. Moving from QuickBooks? The line on top opens Move from QuickBooks, which brings your customers, vendors, products, open invoices, unpaid bills and balances over in one go.",
        route: "/app/services/stella_dashboard?tab=setup",
        targetSelector: '[data-tour="stella-dashboard-setup"]',
        placement: "bottom",
      },
      {
        title: "On STELLA Free: import first",
        body:
          "STELLA Free (no card, no cost) keeps real books, and your bank data comes in by importing a statement. So on Free the first setup step is Import a statement: download a statement from your bank and use + Record > Import a statement. There is no Mark your personal card step until a bank is connected. The practice in Self Guided starts with exactly that import.",
        route: "/app/services/stella_dashboard?tab=setup",
        targetSelector: '[data-tour="stella-dashboard-setup"]',
        placement: "bottom",
      },
      {
        title: "Go to",
        body:
          "One tile for each main part of STELLA: Ledger, Bills, Assets, Budgets, Unit Economics, Reports and Settings, named as they are in the menu on the left. Your own reports are on Insights > Reports. A plan badge names the plan the part comes with, the same badge the menu shows.",
        route: "/app/services/stella_dashboard?tab=goto",
        targetSelector: '[data-tour="stella-dashboard-shortcuts"]',
        placement: "top",
      },
      {
        title: "Locked pages, explained once",
        body:
          "On STELLA Free, a part that comes with a higher plan carries that plan's badge on its Go to tile, and a small lock in the menu. Open one and you see the real page grayed out with a Not in your plan card. Every standard report stays yours under Insights > Reports.",
        more:
          "The parts with the lock (Requires STELLA Standard): automatic bank sync, recurring and journal entries, the Audit Log, Period Close, Assets, Budgets, Unit Economics, Insights Overview and Trends, and Compliance Reminders. Open one and you see the real page grayed out with a Not in your plan card, View plans and Ask a question. Every standard report stays yours: Insights > Reports opens them.",
        route: "/app/services/stella_dashboard?tab=goto",
        targetSelector: '[data-tour="stella-dashboard-shortcuts"]',
        placement: "top",
      },
      {
        title: "Workflows for your books",
        body:
          "Steps that run on their own when an expense is booked, a month is closed or a scheduled report is due, like emailing your accountant the month's reports. They are built in the one Workflow Builder, and this opens it showing STELLA's.",
        route: "/app/services/stella_dashboard?tab=goto",
        targetSelector: '[data-tour="stella-dashboard-workflows"], [data-tour="stella-dashboard-shortcuts"]',
        placement: "top",
      },
    ],
    // 31 Oct 2026: Import a statement, practiced up to the file and stopped
    // before Import (nothing is written until that button). + Record rides on
    // this page's header, so this is the closest door to it.
    doIt: [
      {
        targetSelector: '[data-tour="stella-record"]',
        advance: "click",
        title: "Bring a statement in",
        body: "Click + Record. We'll go as far as choosing the file and stop before anything is imported.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="stella-import-statement"]',
        advance: "click",
        waitForMs: 1500,
        title: "Choose Import a statement",
        body: "Click Import a statement.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="stella-import-kind-bank"]',
        advance: "click",
        waitForMs: 2000,
        title: "Which account is this file from?",
        body: "Click My business bank account (a statement for a personal card you use for business goes under the other card).",
        placement: "bottom",
      },
      {
        targetSelector: 'label:has([data-tour="stella-import-file"])',
        advance: "next",
        waitForMs: 1500,
        title: "Choose the file, then check the preview",
        body: "Pick the ledger account above (your main checking is Cash: Operating). Choose the file takes the PDF statement from your bank, or a CSV or OFX/QFX export. The preview shows Lines, Money in, Money out and Would import, and nothing is written until you press Import. To stop here, close this window. Click Finish.",
        placement: "top",
      },
    ],
  },

  // ── Ledger ──────────────────────────────────────────────────────────────
  stella_ledger_overview: {
    title: "Overview: how the business is doing",
    body:
      "The Ledger's own overview: every dollar in and out, categorized so reports write themselves. It answers one question at a glance, how is the business doing this month, and points you at the single most useful next step. What's left to set up lives on STELLA's Dashboard.",
    onPage: [
      {
        title: "The headline picks itself",
        body:
          "This banner always shows the one thing that matters most right now: transactions waiting for review, money you're owed back, or the month's profit verdict. The button on the right takes you straight to it.",
        targetSelector: '[data-tour="stella-overview-hero"]',
        placement: "bottom",
      },
      {
        title: "The four money numbers",
        body:
          "Money in, money out, net, and owed to you: for the month in the picker above. Net green means in the black. These are the same totals your P&L is built from, so this row and Reports never disagree.",
        targetSelector: '[data-tour="stella-overview-kpis"]',
        placement: "bottom",
      },
      {
        title: "Owed to you: paying yourself back",
        body:
          "Expenses you covered with a personal card or cash sit here until you reimburse yourself. It's the number most owners quietly lose track of: STELLA holds it in view until it's settled.",
        targetSelector: '[data-tour="stella-owed-tile"]',
        placement: "bottom",
      },
      {
        title: "Your accounts",
        body:
          "Connected bank and card balances live here, with a Personal badge on any card you've marked as personal-but-business-use. Nothing linked yet? The link below jumps to Bank and card accounts to set it up.",
        targetSelector: '[data-tour="stella-accounts-card"]',
        placement: "top",
      },
    ],
  },
  stella_ledger_inbox: {
    title: "Inbox: the five-minute bookkeeping habit",
    body:
      "New bank and card lines queue here until you've told STELLA what they are. Clear it with coffee once a week and your books stay accurate without ever feeling like bookkeeping. What we think shows STELLA's guess for each line.",
    onPage: [
      {
        title: "What this page is for",
        body:
          "Your bank sends every dollar in and out. Tell IDA what each one was for (fuel, payroll, a customer paying you, moving money between your accounts) so your profit and tax numbers are right. The box says it, and each row's buttons say what they do.",
        targetSelector: '[data-tour="stella-inbox-purpose"]',
        placement: "bottom",
      },
      {
        title: "Categorize in one tap",
        body:
          "Every uncategorized line carries its own category picker, expense categories first for money out and income first for money in. Pick one, hit Categorize, and the row leaves the queue. Personal takes a line out of your books at once, with Undo if you slip.",
        targetSelector: '[data-tour="stella-inbox-quick-categorize"]',
        placement: "left",
      },
      {
        title: "Approve the suggestions",
        body:
          "When What we think is right, Approve all suggestions applies every guess in one press: categories and Personal alike. Lines with no guess stay for you. A line that is already in your books, or a transfer, is never approved into a category.",
        targetSelector: '[data-tour="stella-inbox-approve"]',
        placement: "bottom",
      },
      {
        title: "Clear many at once",
        body:
          "Bulk assign puts a checkbox on every line and opens the blue bar above the list, the same bar as on Invoices. Tick them, or click one and shift-click another to pick everything between, then assign them all to one category or mark them all personal in one go. The Inbox shows 100 lines a page: Previous and Next at the foot turn the pages.",
        targetSelector: '[data-tour="stella-inbox-bulk-assign"]',
        placement: "bottom",
      },
      {
        title: "A line that is already in your books",
        body:
          "When a bank line is a bill you already paid here, or a receipt you already booked, What we think says so and the row's button reads Match, not Categorize. A payment to your card, or a move between your own accounts, offers Mark as a transfer. Neither is a cost, so neither is offered a category, and Approve leaves both alone. These show once such a line is in your Inbox. A line dated in a month you have closed offers neither: its row says the month is closed and links to Month end, where you reopen it first.",
        // D-TOUR768-LEDGER-STOP19 (29 Nov 2026): a row's Match (or Mark as a transfer), else a row's Categorize, never the whole table.
        targetSelector: '[data-tour="stella-inbox-match"], [data-tour="stella-inbox-transfer"], [data-tour="stella-inbox-categorize"]',
        placement: "bottom",
        whenMissing: "No line in your Inbox is already in your books right now, so no row shows Match yet. A row's Categorize is lit instead when there is one.",
      },
      {
        title: "What STELLA learned",
        body:
          "Every category you pick teaches a rule. This link lists them, one row each, with Forget. Forget a rule and STELLA stops suggesting it until you choose it again.",
        targetSelector: '[data-tour="stella-inbox-learned"]',
        placement: "bottom",
      },
      {
        title: "Open a row: details and Match",
        body:
          "Click any row for the full detail: fix the date, add a memo, flag it as paid personally so it lands in Owed to you, or mark it purely personal. A bank line that is already in your books gets matched instead of categorized: a deposit shows Already in your books? (Find the payments), and a transfer to you shows A reimbursement to you? (Find the lines). Tick the rows and press Match, so the money is counted once. A payroll service's debit shows This looks like your payroll paid (a date): press Match to payroll so it clears Payroll Liabilities instead of counting the wages twice, or Not this. Undo match puts it back.",
        // D-TOUR768-LEDGER-STOP21 (29 Nov 2026): one row (its first cell, so a table scrolled sideways comes back to it), not the whole table.
        targetSelector: ".tbl tbody tr > td:first-child, [data-card-row]",
        placement: "bottom",
        whenMissing: "Your Inbox has no lines right now, so there is no row to open.",
      },
      {
        title: "Bring a statement in",
        body:
          "+ Record, then Import a statement, takes the PDF statement from your bank, or a CSV or OFX/QFX export, straight into this Inbox. Use it for an account that isn't connected, or for months before your bank connection.",
        targetSelector: '[data-tour="stella-record"]',
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="stella-inbox-quick-categorize"] input[role="combobox"]',
        advance: "next",
        waitForMs: 3000,
        title: "Pick a category for one line",
        body:
          "This is a real line from your bank, so pick the category that truly fits. Type what it was for (try fuel, rent or payroll: typing fuel finds Vehicle & Fuel); expense categories come first for money out, income first for money in. Click Next once it's picked.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="stella-inbox-categorize"]',
        advance: "click",
        title: "Press Categorize",
        body:
          "The line is booked to that category and leaves the queue. Picked the wrong one? Open the line in Transactions and change it.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="stella-inbox-bulk-assign"]',
        advance: "next",
        waitForMs: 1500,
        title: "The rest of the Inbox",
        body:
          "Personal on a row takes a line out of your business books (with Undo). Approve all suggestions applies STELLA's guesses. Bulk assign clears many lines at once. Open a bank line to Match it to payments already in your books. More than 100 lines? Next at the foot of the list shows the next page. Keep going until the Inbox says Inbox zero, then click Finish.",
        placement: "bottom",
      },
    ],
  },
  stella_ledger_transactions: {
    title: "Transactions: the canonical ledger",
    body:
      "Every money-in and money-out line your business has, in one table. Bank feeds, manual entries, and recurring templates all land here: this page is the source of truth every report reads from.",
    onPage: [
      {
        title: "The money bar doubles as a filter",
        body:
          "This month's totals, live. Click Money in to see just income, Money out for expenses, Net to reset: same numbers as the Overview, one click closer to the lines behind them.",
        targetSelector: '[data-tour="stella-money-bar"]',
        placement: "bottom",
      },
      {
        title: "All, Income, Expenses, Recurring, Tags",
        body:
          "The tabs slice the same ledger. Recurring holds the rent, software and insurance that repeat. Tags holds your labels, like a property, a crew or a grant: make one there, then open a transaction and add it under Tags.",
        targetSelector: '[data-tour="stella-txn-tabs"]',
        placement: "bottom",
      },
      {
        title: "Reimbursable: what the business owes you",
        body:
          "The pills above the list read All, Reimbursable and Personal, one at a time. Reimbursable shows only personal-card expenses still waiting to be paid back, with the owed total on the pill; Personal shows the lines you took out of your books. Rows carry a Personal card tag, and job-tagged lines show a job chip: click a chip to see everything for that job.",
        targetSelector: '[data-tour="stella-reimbursable-pill"]',
        placement: "bottom",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="stella-record"]',
        advance: "click",
        title: "Let's record your first expense",
        body:
          "We'll enter a small test expense together, mark it paid personally, then reimburse it: the full loop. Click + Record to open the menu.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="stella-record-expense"]',
        advance: "click",
        waitForMs: 1500,
        title: "Choose Record expense",
        body:
          "Income and expenses use the same quick form: only the account list changes. Pick Record expense.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="stella-record-counterparty"]',
        advance: "input",
        waitForMs: 2000,
        title: "Vendor, type: Test vendor",
        body:
          "Who you paid. Type Test vendor: we're practicing, so anything works. Press Enter when you're done, or click Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="stella-record-account"]',
        advance: "input",
        waitForMs: 1500,
        title: "Pick an expense account",
        body:
          "This is the categorization: it decides where the line shows on your P&L. Any expense account is fine for the test; Next lights up once you've picked one.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="stella-record-amount"]',
        advance: "input",
        title: "Amount, type: 12.50",
        body:
          "Enter the amount as a positive number; STELLA knows it's money out because you chose expense. Press Enter or click Next when it's in.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="stella-record-personal"]',
        advance: "click",
        title: "Say you paid personally",
        body:
          "Tick this box: it's the scenario where you covered a business cost with your own card or cash. STELLA will hold it under Owed to you until the business pays you back.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="stella-record-save"]',
        advance: "click",
        title: "Record it",
        body:
          "Click Record expense. The line is saved to your ledger immediately and shows up in the table behind this window.",
        placement: "top",
      },
      {
        // The page marks ONLY the transaction this session just recorded
        // (rowClassName → .stella-txn-new keyed on the POST's transaction_id),
        // so this can never spotlight a same-day stranger. If the save failed
        // there's no marked row and the runner stops honestly.
        targetSelector: ".tbl tbody tr.stella-txn-new",
        advance: "click",
        waitForMs: 3000,
        title: "There it is: open it",
        body:
          "Your new line is highlighted in the ledger, with a Personal card tag on the amount. Click the row to open the full detail.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="stella-mark-reimbursed"]',
        advance: "click",
        waitForMs: 2500,
        title: "Pay yourself back",
        body:
          "When the business actually reimburses you, this is the button. Click Mark reimbursed: it saves instantly, no separate Save needed.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="stella-reimburse-box"]',
        advance: "next",
        waitForMs: 1500,
        title: "Settled: that's the whole loop",
        body:
          "The expense no longer counts toward Owed to you, and the ledger keeps the reimbursement date. Since this was just practice, click Delete in the footer to remove it entirely: manual entries can be deleted; real imported transactions can only be voided, which is proper bookkeeping. Click Finish: you now know the full expense cycle.",
        placement: "top",
      },
    ],
  },
  stella_ledger_vendors: {
    title: "Vendors & Customers: everyone money moves with",
    body:
      "One list of everyone you pay and everyone who pays you, built from your transactions. This is also where 1099 season stops being a scramble: W-9 status, tax IDs and the address the 1099 prints live on each vendor.",
    onPage: [
      {
        title: "Click a name for the 360 view",
        body:
          "Each row opens the full picture: every transaction with that counterparty, totals over time, the W-9, 1099 and TIN details, and the Street, City, State and ZIP the 1099 prints. A vendor brought over from QuickBooks shows what you paid them there this year on its own line, Paid in QuickBooks this year.",
        targetSelector: ".tbl",
        placement: "top",
      },
    ],
  },
  stella_ledger_coa: {
    title: "Chart of Accounts: the categories every report is built from",
    body:
      "The buckets your money is sorted into, pre-seeded for a service business so you're not designing an accounting system from scratch. Every categorize action and every report line traces back to one of these accounts.",
    onPage: [
      {
        title: "Click an account to open its register",
        body:
          "Any row drills straight into Transactions filtered to just that account: the classic register view. It's the fastest way to answer questions like where did the fuel spend go this quarter.",
        targetSelector: ".tbl",
        placement: "top",
      },
      {
        title: "Import your chart from QuickBooks or Xero",
        body:
          "Import takes a QuickBooks or Xero chart of accounts export, or any CSV or Excel sheet with names and types. The preview maps each type to ours and skips anything already here, saying why; Recent imports has Undo.",
        targetSelector: '[data-tour="stella-coa-import"]',
        placement: "bottom",
      },
    ],
  },
  stella_ledger_mileage_materials: {
    // PBP-48 (28 Nov 2026): the page works (accounting/MileageMaterialsPage.tsx); the stop said "coming in a later phase".
    title: "Mileage & Materials: business miles and what a job used",
    body:
      "Two tabs, Mileage and Materials. Log business miles at the IRS rate and the materials a job used; both post to your books, so the deduction and the job cost show in your reports and in each job's margin.",
    more:
      "Mileage lists your business trips: click Log a trip and enter the Date, Miles and Purpose. Materials lists what you bought for jobs: click Add materials and enter what you bought, the Quantity and the Unit cost.",
  },

  // ── Unit Economics ──────────────────────────────────────────────────────
  stella_ue_margins: {
    title: "Margins: what each job actually made",
    body:
      "Revenue minus direct cost minus a fair share of overhead, per job and per customer. This is the page that turns 'we were busy' into 'we made money', and shows which work is quietly unprofitable.",
    onPage: [
      {
        title: "Pick the period",
        body:
          "Margins are computed for the window you set here: it defaults to the last full month. If no allocation run covers the exact period, overhead shows as zero and the page says so rather than guessing.",
        targetSelector: '[data-tour="stella-margins-period"]',
        placement: "bottom",
      },
      {
        title: "Per-job, then per-customer",
        body:
          "The jobs table breaks each job into revenue, direct (job-tagged) cost, allocated overhead, and margin in dollars and percent. Below it, the same picture rolls up by customer: your best and worst clients by actual profit.",
        targetSelector: ".tbl",
        placement: "top",
      },
    ],
  },

  // ── IA Insights group (Reports lives here per the 2026-07-30 decision) ──
  // Insights > Reports (16 Nov 2026, Brandon: "the reports that your accountant would do like the
  // QuickBooks reports should be folded into STELLA Insights"): a menu row again, on the BI full table.
  stella_ledger_reports: {
    title: "Reports: the statements your accountant asks for",
    body:
      "Every statement an accountant or lender asks for, generated live from your ledger, each as a full table: profit and loss, balance sheet, cash flow, what you're owed and owe, sales tax, 1099, the trial balance and the general ledger. Pick a report on the left, or pick one or more category chips (Financial statements, Money owed, Tax reports and the rest) to narrow the list; one month and one basis apply to all of them, and Export (CSV, Excel, PDF) and Print are at the top of each. On STELLA Free every one of them is yours.",
    onPage: [
      { title: "Every report, one click each", body: "The list on the left holds every statement, grouped by the question it answers. Search and sort the table; click a row for its detail.", targetSelector: '[data-tour="insights-report-list"]', placement: "right", whenMissing: "Pick a report from the list on the left." },
      { title: "Pick categories", body: "The chips above the list group the reports: Financial statements, Money owed, Tax reports, Accountant & ledger, Job profit, Budgets and Your own reports. Click one or more to show only those; All shows everything, and the number on each chip is how many reports it holds.", targetSelector: '[data-tour="insights-report-categories"]', placement: "right", whenMissing: "The category chips are above the list of reports on the left." },
      { title: "More reports", body: "At the bottom of the list: the Accountant pack (one workbook for your accountant), Budget vs actual, and your own custom reports, which live in FORGE as IDA Visual Analytics & Custom Reports.", targetSelector: '[data-tour="insights-more-reports"]', placement: "right", whenMissing: "More reports are at the bottom of the list on the left." },
    ],
    // Self Guided: look and download only; nothing in the books changes.
    doIt: [
      { targetSelector: '[data-tour="stella-report-period"]', advance: "next", waitForMs: 8000, title: "Pick the month and the basis", body: "Every report ends on Month and follows Cash basis or Accrual basis. Change them and click Next.", placement: "bottom" },
      { targetSelector: '[data-tour="insights-report-list"]', advance: "next", waitForMs: 8000, title: "Open a statement", body: "Click Balance sheet (or any report) in the list on the left. It opens as a full table. Click Next.", placement: "right" },
      { targetSelector: '[data-tour="insights-report-categories"]', advance: "next", waitForMs: 8000, title: "Pick a category", body: "Click Tax reports (then Money owed as well) in the chips above the list. The list shows only those reports. Click All to bring everything back, then click Next.", placement: "right" },
      { targetSelector: '[data-tour="insights-more-reports"]', advance: "next", waitForMs: 8000, title: "The Accountant pack", body: "Under More reports, Accountant pack opens the workbook your accountant asks for. Click Finish.", placement: "right" },
    ],
  },
  // Insights > Trends (16 Nov 2026): every area of the books on one page, the same page as the Overview
  // with ?g=trends (its row's own id, so it has its own Tour stop).
  stella_insights_trends_view: {
    title: "Trends: every area of your books over time",
    body:
      "Trends puts each area of your books on one page with a small chart of its months: Profitability, Cash Flow, Unit Economics, Expenses, Revenue Quality and The books, from the same statements as the Overview. Pick the date range and what to compare with; click an area for its numbers and its reports. Nothing here is scored or invented: every line is your statements' own monthly numbers.",
  },

  // Insights > Financial Strategy (18 Nov 2026; until then the Profit plan, 17 Nov 2026): the Strategic Business Plan
  // (approved 17 Nov 2026, questions 5 A and 6 A). The managers' page, Report | Strategy | Adjustments | Needs you, Report
  // first; the Report holds the run's findings and the Profit Analyst's What your jobs earn with the One job type
  // drill-in. Your plan and How it's counted moved to Ask IDA > Strategic Business Plan (journeys/askIdaJourney.ts
  // askida.plan). The Self Guided opens one job type and comes back; nothing is changed.
  // 7 Dec 2026: this row opens the one plan screen with its plan picked (journeys/content/planTabsContent.ts).
  stella_ia_insights_books_plan: strategyRowContent("stella"),

  // ── Unit Economics ───────────────────────────────────────────────────────
  // Added 2026-09-01: 20 of STELLA's 28 nav pages had no teaching copy, the
  // worst coverage of any product.
  stella_ue_allocations: {
    title: "Allocations: splitting shared costs fairly",
    body:
      "Some costs don't belong to one job: insurance, the truck, your software. Allocation decides how those get spread across the work, so a job's true cost isn't just its materials. Pick a method (Direct or Percentage of revenue work today; the others say Coming later), run it, and the run history shows exactly what moved and when.",
    onPage: [
      {
        title: "The method is a judgment, not a fact",
        body:
          "There is no single correct way to split overhead. Choose the one that matches how the cost is actually driven, spread by hours if it's time-driven, by revenue if it scales with size, and stay consistent, because the comparison between months is what you're really after.",
        // D-TOUR768-LEDGER-STOP68 (29 Nov 2026): New rule, where the method is picked.
        targetSelector: '[data-tour="stella-alloc-new-rule"]',
        placement: "bottom",
      },
    ],
  },
  stella_ue_reconciliation: {
    title: "Reconciliation: does the ledger agree with the rest of the platform?",
    body:
      "Each month, the invoice income in your books beside what was collected on invoices in OLIVER, with the difference and OK or Drift. It answers one question: does what the books say match what actually happened? A difference here is a signal to look, not a number to edit.",
  },
  // Insights (one row under Dashboard from 23 Oct 2026; on the Insights BI pages, in Raspberry, since 11 Nov 2026;
  // the last group of the menu, Insights > Overview, like ARION, SPARK and OLIVER, since 16 Nov 2026).
  stella_ia_insights_trends: {
    title: "Insights Overview: your books on one screen",
    body:
      "Insights is the last group of the STELLA menu: Insights, then Overview. STELLA Insights works exactly like the other products' Insights: Overview, Trends and Intelligence at the top right, with All reports. At the top: the date range and what to compare it with, and under them the month your reports end on and Cash or Accrual basis.",
    more:
      "Then your STELLA score (out of 100, from how those numbers are moving, the same way every product is scored) and your key numbers from the books (Income, Expenses, Net profit, Change in cash and Cash from operations), each with its last 12 months: click one for its trend over the year against the months you compare with. Doing well and Focus are what your statements themselves say (the books balance, what you are owed and how much of it is late); a Focus item says what to do about it. Then six charts: Income and expenses, Net profit, Biggest changes, Expenses by account, Income by account and Cash. Full table opens any report with its Export (CSV, Excel, PDF) and Print. STELLA has no score yet; that needs monthly snapshots of the books.",
    onPage: [
      { title: "Your month and basis", body: "Month sets where the reports end; Cash basis counts money when it moves, Accrual basis when you invoice or are billed. Every number, chart and report follows, and the links keep them.", targetSelector: '[data-tour="stella-report-period"]', placement: "bottom" },
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months, and compare with the months before or the same months last year. Every change on the page uses this one comparison.", targetSelector: '[data-tour="insights-slicers"]', placement: "bottom" },
      { title: "Your key numbers", body: "Income, expenses, net profit and cash, each with its last 12 months. Over 3, 6 or 12 months a card says a month (Income a month) and, under it, Average per month: the monthly average, not the month itself; 1 mo shows the month you picked: each card is that month's own figure, labelled with the month, Net profit included. The month you pick stays picked on Overview, Trends and Reports. Click one for its trend: the 12 months, the months you compare with in gray, and what the change means in plain words.", targetSelector: '[data-tour="insights-kpis"]', placement: "bottom" },
      { title: "Doing well and Focus", body: "What your statements say: green when the books balance or nothing is overdue, Focus when money is late or the month made a loss. What to do on a Focus item gives a small change to try and a bigger rethink.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
      { title: "The charts", body: "Six charts of your books. The question mark says what each shows; Full table opens the report with its Export and Print.", targetSelector: '[data-tour="insights-visuals"]', placement: "left" },
      { title: "Open an area", body: "Open an area lists every area: Profitability and Cash Flow, which are scored and also open from Score by area, and Unit Economics, Revenue Quality and The books, which hold statements and no score. Each opens on one screen with its numbers, its statements' call-outs and its reports.", targetSelector: '[data-tour="insights-area-select"]', placement: "bottom" },
    ],
    // Self Guided (Help, "STELLA basics" and "Close the month"): look and open only, nothing in the books changes.
    doIt: [
      {
        targetSelector: '[data-tour="stella-report-period"]',
        advance: "next",
        waitForMs: 8000,
        title: "Pick the month and the basis",
        body: "Change Month or switch between Cash basis and Accrual basis and every number follows. Reading your reports changes nothing in your books.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-kpis"]',
        advance: "next",
        waitForMs: 8000,
        title: "Click a number for its trend",
        body: "Click Net profit, for example: its 12 months open in a window, against the months you compare with. Close it with the X, then click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-ida-says"]',
        advance: "next",
        waitForMs: 8000,
        title: "What your statements say",
        body: "Doing well and Focus come from the statements themselves. Click What to do on a Focus item for what to do about it.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="insights-visuals"]',
        advance: "next",
        waitForMs: 8000,
        title: "Open a full report",
        body: "Full table on a chart opens that report with Export (CSV, Excel, PDF) and Print. All reports at the top lists every statement, with the Accountant pack. Click Finish.",
        placement: "left",
      },
    ],
  },
  stella_ia_insights_intelligence: {
    title: "Intelligence: where your profit and cash are heading",
    body:
      "The modeled view, in the same one-screen shape as Trends and as every other product's Intelligence: the Intelligence score, the Doing well and Focus section from what the models read, and a small chart per area with its history and the next three months projected. A projection is a reading of your last 12 months, not a promise.",
    more:
      "The areas are Profit Outlook (profit forecast, the months that were unusual, where the room is) and Cash Outlook (cash forecast and unusual months); the likely range is shaded. It reads the same five numbers your statements carry: Income, Expenses, Net profit, Change in cash and Cash from operations, for the month and basis you picked.",
    onPage: [
      { title: "Each area", body: "Its score, its main number and the next three months projected. Click one to open the area.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "What the models read", body: "What is heading the right way, and what is heading the wrong way, with what to do about it.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
    ],
  },

  // The Database Manager is retired (22 Oct 2026): the View Registry is the
  // Report Builder's data picker, Document Library and Compliance Reminders are
  // Accounting tabs (their copy is on stella_ledger_accounting below), and
  // Manual Entry, Uploads, Custom Fields, Data Engineer Warnings and the SQL
  // Editor are gone. Tags (23 Oct 2026) are a Transactions tab; their copy is
  // on stella_ledger_transactions above.

  // Custom Reporting left STELLA on 16 Nov 2026: its five screens are FORGE > IDA Visual Analytics &
  // Custom Reports, and their copy is forgePages.ts (customReportsPages.ts).

  // ── STELLA settings ──────────────────────────────────────────────────────
  stella_settings_bank: {
    title: "Bank and card accounts: where transactions come from",
    body:
      "Connect an account and transactions flow in automatically instead of being typed. Everything then lands in the Inbox for you to categorize, which is the difference between books that stay current and books you rebuild in a panic each quarter. On STELLA Free this page shows Import a statement and the automatic bank sync add-on (a monthly add-on for one bank login), which is included with STELLA Standard and up.",
  },
  stella_settings_period_close: {
    title: "Period Close: it lives under Month end now",
    body:
      "Closing a month moved next to reconciling it: Ledger & Reporting > Month end > Close the month. This page is the old door, kept so nobody loses their way.",
    onPage: [
      {
        title: "Open Month end",
        body:
          "Press the button to open Month end on its third step, Close the month. Everything this page had is there: the balance line, Close a period, the list of periods and Reopen.",
        targetSelector: '[data-tour="stella-period-close-moved"]',
        placement: "bottom",
      },
    ],
  },

  // Month end (28 Nov 2026, RR-s2.1): the two rows of STELLA's Month end group are one page opened on its
  // step, a view of the Accounting page's own address. Keyed by each row's own id, so each has its Tour.
  stella_month_end_reconcile: {
    title: "Month end: Reconcile",
    body:
      "Month end is three steps in order: Review, Reconcile, Close. Reconciling ticks off what cleared your bank statement, account by account, and will not finish while there is a difference.",
    onPage: [
      {
        title: "What closing is for",
        body:
          "Closing a month locks it, so nobody changes that month's numbers by accident. This card says it, and lists what is still left for the month (bank lines with no category, accounts not yet matched to their statement), each with a button. It says Safe to close only when nothing is left.",
        targetSelector: '[data-tour="stella-month-end-purpose"]',
        placement: "bottom",
      },
      {
        title: "The three steps",
        body:
          "1 Review says how many bank lines from the month still need a category. 2 Reconcile lists your bank and card accounts. 3 Close locks the month. Each tab says what is left on it.",
        targetSelector: '[data-tour="stella-month-end-steps"]',
        placement: "bottom",
      },
      {
        title: "Your bank and card accounts",
        body:
          "Each account says the day it is reconciled through. Reconcile, with the month's name, starts one for that account with the statement dates already set to the day after the last one. Done means it is reconciled through the month's last day. The list shows once your chart has a bank or card account.",
        targetSelector: '[data-tour="stella-month-end-accounts"]',
        placement: "bottom",
      },
      {
        title: "Start one, and the worksheet",
        body:
          "Start one opens Start a reconciliation: bank and card accounts first, Show other accounts for the rest, the statement dates, and the closing balance from your statement. In the worksheet tick each line that is on the statement; Finish unlocks when the difference is zero.",
        targetSelector: '[data-tour="stella-reconcile-start"]',
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="stella-month-end-steps-reconcile"]',
        advance: "click",
        title: "Open step 2, Reconcile",
        body: "Press 2 Reconcile. The pane under the tabs switches to your accounts and your reconciliations.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="stella-month-end-accounts"]',
        advance: "next",
        waitForMs: 2500,
        title: "Find the account your statement is for",
        body: "Read the line under its name: Last reconciled through, with a date. Press its Reconcile button when your statement is in hand, or Next to carry on looking.",
        placement: "bottom",
      },
    ],
  },
  stella_month_end_close: {
    title: "Month end: Close the month",
    body:
      "Closing a period locks it, so a stray edit cannot quietly change a month you have already reported on. STELLA checks that the ledger balances before it will close, and reopening is deliberate and recorded.",
    onPage: [
      {
        title: "What closing is for",
        body:
          "Closing a month locks it, so nobody changes that month's numbers by accident. Do it once everything for the month is reviewed. The top card lists anything still left, with a button for each, and says Safe to close only when nothing is.",
        targetSelector: '[data-tour="stella-month-end-purpose"]',
        placement: "bottom",
      },
      {
        title: "Close a period",
        body:
          "Press Close a period, set From and To (the first and last day of the month), add Notes on what you reviewed, then Close the period. The box lists anything still left for the dates in From and To (change the dates and the list changes with them) and says what closing anyway does; the button then reads Close anyway. A range that is already closed says so and tells you to pick another range or reopen it first. Everything dated inside is locked; a correction afterward is an adjusting entry.",
        targetSelector: '[data-tour="stella-close-period"]',
        placement: "bottom",
      },
      {
        title: "Periods you closed",
        body:
          "Closed lists the months that are locked, each with Reopen. Reopened lists the ones you unlocked again. Reopen asks first, and it is recorded. The two pills show once you have closed a period.",
        targetSelector: '[data-tour="stella-periods-filter"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="stella-month-end-steps-close"]',
        advance: "click",
        title: "Open step 3, Close",
        body: "Press 3 Close. The card at the top says what is left for the month; if your ledger does not balance, STELLA refuses to close.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="stella-close-period"]',
        advance: "next",
        waitForMs: 2500,
        title: "Close a period, when you are ready",
        body: "Close a period opens the From, To and Notes boxes. Nothing is locked until you press Close the period in that box. Press Next to finish here without closing anything.",
        placement: "bottom",
      },
    ],
  },

  // STELLA's Workflows (process-flow phase 3) is ARGUS > Workflows filtered to
  // STELLA since 23 Oct 2026; the Dashboard's "Workflows for your books" opens it.
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  stella_ledger_receipts: {
    title: "Receipts: the paper trail for every expense",
    body:
      "Type the vendor, date, amount and tax, then snap or upload the receipt (it saves as soon as the file is picked), then Book it against the bank line. The file stays attached to the expense, which is what you want when your accountant asks.",
  },
  // Pay estimate (approved 16 Nov 2026, MOCKUP_PAY_ESTIMATE_2026-11-16 screen 4): read only here, the first
  // row of STELLA's Payroll section (Brandon 16 Nov 2026: "I'd add it's own section for this").
  // Decision D6 (7 Dec 2026): the Pay estimate folded into STELLA Payroll as "Start a payroll run": the whole editable
  // page (the same stops as OLIVER's old Pay estimate), plus the bank check that was this row's own stop.
  stella_pay_estimate: {
    title: "Start a payroll run",
    body:
      "Where every payroll starts: what each person earned this pay period, from their hours on your jobs and their rate. Look it over, fix anything that needs a look, then press Start payroll from these hours once STELLA Payroll is set up. This was OLIVER > Team > Pay estimate; that row still opens it here. Someone who may read payroll but not change hours sees it read only.",
    onPage: [
      {
        title: "Do they add up?",
        body: "Under the tables: what you recorded as paid next to the bank lines in Wages & Salaries (employees) and Subcontractor Labor (contractors) dated in the next pay period. Within one dollar counts as adding up. Open the bank line, change what you recorded, or mark the difference explained with a note. IDA never changes either side by itself.",
        targetSelector: '[data-tour="pay-estimate-bank-check"]',
        placement: "top",
        whenMissing: "The bank check shows when your business also has STELLA bank sync. Press Next.",
      },
      {
        title: "The pay period",
        body: "Opens on the pay period that includes today, labelled This pay period. The arrows step to earlier and later ones. Pay period settings sets how often you pay (weekly, every two weeks, twice a month or monthly), the first day of a period and the federal overtime line.",
        targetSelector: '[data-tour="pay-estimate-period"]',
        placement: "bottom",
      },
      {
        title: "The totals",
        body: "Estimated for everyone, employees (before taxes), contractors, the hours counted, and how many lines need a look before you pay.",
        targetSelector: '[data-tour="pay-estimate-totals"]',
        placement: "bottom",
      },
      {
        title: "Employees and contractors, never mixed",
        body: "Each person's pay type (Hourly, Per job or Salary, set on Workers), hours, rate, pay, extras (overtime for hourly employees, bonus, reimbursement, other) and estimated pay. Click a name to see where the hours came from: logged in the crew app, entered by the office, or the job's start and finish times. A line marked Needs a look (over 12 hours, crossing midnight, or taken off the job) and a scheduled time are not counted until you fix them or click Use.",
        targetSelector: '[data-tour="pay-estimate-employees"]',
        placement: "top",
      },
      {
        title: "Adjust",
        body: "Change the hours on any job (the same hours the Job Board uses for job profit), the rate for this period only or from now on, and add a Bonus, Reimbursement or Other line. Every change is kept in the history with who made it.",
        targetSelector: '[data-tour="pay-estimate-adjust"]',
        placement: "left",
        whenMissing: "Adjust shows on each person's row once someone has hours in the period.",
      },
      {
        title: "Record who was paid",
        body: "After you pay, record what each person really got, the day and how. It locks their numbers for the period (Reopen unlocks them, and that is recorded). It adds nothing to your books: the expense is the bank line that paid them.",
        targetSelector: '[data-tour="pay-estimate-record"]',
        placement: "bottom",
      },
      {
        title: "Export CSV",
        body: "One row per job and per extra line, for your accountant or payroll service. No taxpayer ids, no addresses.",
        targetSelector: '[data-tour="pay-estimate-export"]',
        placement: "bottom",
      },
      {
        title: "Not this period, and lines from another date",
        body: "With STELLA, the bank check sits under the tables. Next to a bank line paid for another period, Not this period stops counting it here (Undo puts it back). Count a line from another date lists this account's lines from around this period: Count it here for a payment made early or late.",
        targetSelector: '[data-tour="pay-estimate-count-another"]',
        placement: "top",
        whenMissing: "The bank check shows when your business also has STELLA.",
      },
      {
        title: "Totals first, lists folded",
        body: "With STELLA, the total tiles come first. Employees and Contractors stay folded: press Show the list to open one. Do they add up? names both periods, what you recorded for this pay period and the dates of the bank lines it is compared with.",
        targetSelector: '[data-tour="stella-pay-estimate-employee-table"]',
        placement: "top",
        whenMissing: "The lists and the bank check show on STELLA's Start a payroll run page.",
      },
      {
        title: "STELLA Payroll",
        body: "Before STELLA Payroll is on sale: Let me know when it's ready puts your business on the list (one request for the business, nothing emailed now); Take me off the list undoes it. Once it is on sale the banner offers Add STELLA Payroll; while you set it up it says Open setup.",
        targetSelector: '[data-tour="pay-estimate-let-me-know"], [data-tour="pay-estimate-leave-list"], [data-tour="pay-estimate-add-payroll"], [data-tour="pay-estimate-open-setup"]',
        placement: "bottom",
        whenMissing: "STELLA Payroll is on for your business: the next stop is its banner. Press Next.",
      },
      {
        // STELLA Payroll (approved 7 Dec 2026, MOCKUP_STELLA_PAYROLL_CHECK screens 7 and 8).
        title: "Start payroll from these hours",
        body: "With STELLA Payroll on, the banner shows this pay period's payday and the day to approve by. Start payroll from these hours shows exactly what goes to payroll for each person (regular and overtime hours, salary, per-job pay, bonus, contractor payments) before anything is made; Create the draft opens Run payroll to review and approve. While lines need a look the button says Fix N lines first. Nothing is paid until you approve.",
        targetSelector: '[data-tour="pay-estimate-start-payroll"], [data-tour="pay-estimate-open-payroll"]',
        placement: "bottom",
        whenMissing: "This button shows once STELLA Payroll is added and set up (Plan & Pricing, STELLA card). Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="pay-estimate-adjust"]',
        advance: "click",
        title: "Open one person's Adjust",
        body: "Click Adjust on any row. We'll look at it and leave without saving anything.",
        placement: "left",
        whenMissing: "No one has hours in this pay period. Step back a period with the arrow, then come back to this step.",
      },
      {
        // D-PAY-ESTIMATE-SG-STEP2-CARD-COVERS-BOXES (29 Nov 2026): the step is about EVERY job's box, so it lights the
        // whole row of boxes (it used to light the first box and the card sat on the rest) and the card keeps clear of it.
        targetSelector: '[data-tour="pay-estimate-hours"]',
        keepClear: '[data-tour="pay-estimate-hours"]',
        advance: "next",
        waitForMs: 2000,
        title: "Hours on each job",
        body: "Each box is one job's hours for this person. A red box Needs a look: type the real hours to count it. Changing them here changes the Job Board's hours too, so job profit and the estimate agree. Click Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="pay-estimate-history"]',
        advance: "next",
        title: "The history",
        body: "Who changed what and when, for this pay period: hours, rates, lines, the rate kept when the period started, and who was paid. Click Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="pay-estimate-cancel"]',
        advance: "next",
        title: "Leave without saving",
        body: "Press Cancel at the bottom. Nothing was saved. When you do change something, Save keeps it and adds it to the history. Click Finish.",
        placement: "top",
      },
    ],
  },
  // STELLA Payroll (approved by Brandon 7 Dec 2026, walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html). Check is dropped
  // (decision D7): IDA AI provides payroll; each person sets up their own pay in the crew app's Pay tab (D5).
  // Three rows shown only once the business added STELLA Payroll (Plan & Pricing > STELLA card).
  // STELLA Payroll plans (approved by Brandon 7 Dec 2026, walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, D15 + D16):
  // three plans, IDA's own bank and payroll tax setup, the Payroll Checker, faster deposits, extra checks, final pay,
  // and Payroll review on Authority. Self Guided opens step 2's six items and the pay schedule and leaves both as they were.
  stella_run_payroll: {
    title: "Run payroll: set up, then review and approve",
    body:
      "Until setup is done this page is Set up payroll: five steps (your business, bank and payroll taxes, pay schedule, people, pay earlier this year). After that it shows your next payroll with Start a payroll run, and it is where each payroll is reviewed and approved. Your plan (Essentials, Growth or Authority) shows beside the title. Nothing is paid until you approve.",
    more:
      "Step 2, Bank and payroll taxes, has six items, each marked Done, Waiting, Needs you or Done by IDA: link the business bank (the account STELLA already syncs is offered first, in Plaid's own window), sign Form 8655 and the payroll agreement with a checkbox signature, give IDA access to Iowa withholding in GovConnectIowa, assign IDA as your agent in myIowaUI, your Iowa numbers and unemployment rate, and federal deposits, which IDA makes for you. Run payroll opens when the bank is linked and Form 8655 and the agreement are signed. Review and approve shows three numbers first (the total cost, what leaves your bank and when, what your team gets), then on Growth and Authority the IDA Payroll Checker: each thing that looks unusual, with Looks right and Fix it, and every one needs an answer before Approve payroll. Then the money, your bank's balance, the entry it posts to your books and each person's gross and take-home; a person leaving is marked Final pay, and approved paid time off or a paid holiday shows as a line under the name (Includes vacation 8.00 hr and its amount); nobody types it. After setup, Growth and Authority see a faster-deposits card: next-day or same-day pay turns on with a payroll reserve or after 3 clean payrolls. Extra check pays someone outside the regular payroll. On Authority, answering Yes to Pay earlier this year opens Bring in your old payroll, where IDA reads your old payroll's reports (CSV, or a PDF with text; a scanned PDF asks for the CSV export); when they carry time-off balances, Use as starting balances starts each person's balance on Payroll > Time off. Every payroll page ends with Payroll services provided by IDA AI, and Get payroll help opens two doors: payroll questions to Ask IDA first, then IDA support; sign-in and app questions to IDA support or Ask IDA.",
    whenMissing: "Run payroll shows once your business adds STELLA Payroll on Plan & Pricing (STELLA card, Add-ons, Compare plans). Press Next.",
    onPage: [
      {
        title: "Five setup steps",
        body: "Each step says what it needs and has its button: Change (your business, from Business Profile), Continue (bank and payroll taxes: its line counts what is done, waiting and needs you), Confirm (the pay schedule from Start a payroll run's pay period settings), Open People, and Answer (anyone paid earlier this year). A tick shows when a step is done. The line under the list says what opens Run payroll and the day to approve your first payroll by.",
        targetSelector: '[data-tour="payroll-setup-steps"]',
        placement: "bottom",
      },
      {
        title: "Your next payroll",
        body: "After setup: the next payday and the day to approve by, with Start a payroll run. A payroll that is waiting for you shows here with Open it.",
        targetSelector: '[data-tour="payroll-run-start"]',
        placement: "bottom",
        whenMissing: "This card shows once the bank is linked and Form 8655 and the agreement are signed. Press Next.",
      },
      {
        title: "Faster deposits",
        body: "On Growth (next-day) and Authority (same-day): whether it is on, and the two ways to turn it on. A: keep a payroll reserve with IDA, about one payroll, returned when you stop; Set up a reserve shows the amount, where it is kept, when it is used and how you get it back. B: 3 clean payrolls, counted here, then enough in your bank each time you approve.",
        targetSelector: '[data-tour="payroll-faster-deposits"]',
        placement: "top",
        whenMissing: "The faster-deposits card shows after setup on the Growth and Authority plans. Press Next.",
      },
      {
        title: "Extra check",
        body: "Pay that was missed or short, outside the regular payroll: who, why, which payroll it belongs to, the hours and rate or an amount. IDA works the taxes out the same way and shows what the person gets. Pay it by direct deposit, or hand over a paper check now and enter its number; IDA records it, prints the stub and posts it to your books like a payroll. It shows on Payroll runs as Extra check. Under the pay choice a line says Nothing is paid yet, and the button reads Prepare check for review: you look it over before anything is recorded.",
        targetSelector: '[data-tour="payroll-extra-check"]',
        placement: "left",
        whenMissing: "Extra check shows in the header once setup is done. Press Next.",
      },
      {
        title: "Bring in your old payroll",
        body: "On Authority, the header's Bring in your old payroll opens at once, with no payroll run started: drop your old payroll's reports and IDA fills in your year so far. The checklist says which reports are Needed before you can save and which only Help us check (optional). A scanned PDF IDA cannot read shows Replace with a CSV, with an Upload CSV button on its row and a line saying whether saving is blocked. On the results, every person's row has Enter totals, which opens their totals right there. The same page is in the Payroll menu as Bring in your old payroll.",
        targetSelector: '[data-tour="payroll-bring-in-old"]',
        placement: "left",
        whenMissing: "Bring in your old payroll shows in the header on Authority. Press Next.",
      },
      {
        title: "Get payroll help",
        body: "Payroll questions (pay, taxes, a tax letter, someone not paid): Ask IDA answers first, from your own payroll. Still stuck? Send it to IDA support; the window says how soon support replies on your plan. Signing in, menus and your books go to IDA support or Ask IDA.",
        targetSelector: '[data-tour="payroll-get-help"]',
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="payroll-setup-bank_and_taxes"]',
        advance: "click",
        title: "Open Bank and payroll taxes",
        body: "Press the button on step 2 (Start, Continue or Change). It opens the six items; nothing changes by looking.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="payroll-bank-items"]',
        advance: "next",
        waitForMs: 2500,
        title: "The six items",
        body: "Business bank, Sign Form 8655 and the payroll agreement, Iowa withholding, Iowa unemployment, Iowa numbers and rate, and Federal deposits. Each row says Done, Waiting, Needs you or Done by IDA and has its own button: Link, Sign, Show me how. A Waiting row says who IDA is waiting on; IDA checks each morning. Press Next.",
        placement: "bottom",
        whenMissing: "The six items show once STELLA Payroll is added. Press Next.",
      },
      {
        targetSelector: '[data-tour="payroll-back-to-setup"]',
        advance: "click",
        title: "Back to setup",
        body: "Press Back to setup. Nothing was linked or signed.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="payroll-setup-pay_schedule"]',
        advance: "click",
        waitForMs: 2500,
        title: "Open the pay schedule",
        body: "Press Confirm (or Change) on Pay schedule. It shows how often you pay and your first payday; nothing is saved until you press its button.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="payroll-schedule-form"]',
        advance: "next",
        waitForMs: 1500,
        title: "Payday",
        body: "Pick how many days after a pay period ends is payday. How often you pay is the setting on Start a payroll run, so there is one setting, not two. Press Next, then Cancel to leave it as it was.",
        placement: "bottom",
      },
    ],
  },
  stella_payroll_people: {
    title: "People: who can be paid",
    body:
      "Everyone on OLIVER > Team > Workers, employees and contractors apart, with where each stands: Ready, Can be paid, not finished (a paper check and default withholding until they finish their own setup in the crew app's Pay tab), or Can't be paid yet (a date of birth, start date or address you add is missing).",
    more:
      "Click a person for their window: Pay stubs and Tax forms (once they are paid) and Payroll details, where you see their Deductions for each payday (pause one, Turn back on, or add one), enter what OLIVER does not keep (date of birth, start date, the home or mailing address), see their own setup (legal name, SSN as the last 4 digits only, W-4s or W-9, how they are paid), press Invite to set up pay, tick Office staff so their crew app shows Pay only, and enter Pay earlier this year for someone paid before STELLA Payroll. When the Payroll Checker's Fix it brings you here, its note is at the top and Save and back to review returns you to the payroll. Send reminders invites everyone not ready. No text or email is sent yet: tell each person to open Pay in the crew app.",
    whenMissing: "People shows once your business adds STELLA Payroll. Press Next.",
    onPage: [
      {
        title: "Employees and contractors",
        body: "Each row: name, pay type and rate, and the status word. A Can't be paid yet row says what is missing.",
        targetSelector: '[data-tour="payroll-people-employees"]',
        placement: "bottom",
        whenMissing: "No employees on your team yet. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-person]',
        advance: "click",
        title: "Open a person",
        body: "Click anyone on the list. Their window opens on Pay stubs, or on Payroll details when something is missing.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="payroll-person-tab-payroll-details"]',
        advance: "click",
        title: "Payroll details",
        body: "Press Payroll details: Deductions first, then date of birth, start date and home address, then the person's own setup with Invite to set up pay and Office staff.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="payroll-person-deductions"]',
        advance: "next",
        waitForMs: 2000,
        title: "Deductions",
        body: "What comes out of this person's pay each payday, with how it is taxed. Pause stops one, Turn back on brings it back, and Add a deduction starts a new one; each is saved when you press it. Press Next, then Close to leave the rest as it was.",
        placement: "bottom",
        whenMissing: "Deductions show here once this person's payroll details have loaded. Press Next, then Close.",
      },
    ],
  },
  stella_payroll_taxes: {
    title: "Taxes & forms",
    body:
      "What IDA paid for your last payday, what it files next and when (the quarterly 941, W-2s and 1099-NECs by 31 January), and the forms it filed. IDA makes your federal deposits for you; the IRS still holds every employer responsible for its payroll taxes, so Enroll at EFTPS to view lets you see each federal deposit yourself.",
    more:
      "Contractors paid outside payroll (Zelle, a check) stay on Insights > Reports > 1099-NEC forms; a payment is never on both. A letter from the IRS or your state goes to Get payroll help: Ask IDA first, then IDA support.",
    whenMissing: "Taxes & forms shows once your business adds STELLA Payroll. Press Next.",
    onPage: [
      {
        title: "Coming up",
        body: "Each filing IDA makes for you, with its due date.",
        targetSelector: '[data-tour="payroll-taxes-coming"]',
        placement: "bottom",
      },
      {
        title: "Your own view of the IRS",
        body: "EFTPS is the IRS's free payment site. IDA makes every federal deposit for you; enrolling yourself is optional, to see them there.",
        targetSelector: '[data-tour="payroll-taxes-irs"]',
        placement: "top",
      },
    ],
    readOnly: true,
    readOnlyNote: "Read only: IDA pays and files these.",
  },
  // Paid time off (D13; mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html part 1, approved by Brandon 7 Dec 2026 with
  // the recommended answer on all 5 cards, D17). A row under Payroll with STELLA Payroll, every plan. Each tab has its stop
  // (the tab's own address). Self Guided opens Add a rule, a person's history and Adjust a balance, and leaves each with
  // Cancel or Close: Start blank only changes the screen, and nothing is saved. Requests are answered on OLIVER's
  // Team > Time off requests (decision 2), so the Requests tab is read-only.
  stella_payroll_time_off: {
    title: "Time off: rules, paid holidays and balances",
    body:
      "Your paid time off in one place, with four tabs: Rules (how vacation and sick time are earned), Paid holidays, Balances (what each person has left) and Requests (to read). Approved time off and paid holidays go on the payroll by themselves, and hours earned are added when each payroll is approved.",
    more:
      "While no rule is saved, Rules offers a suggested set (vacation 1 hr for every 30 worked, sick time 40 hr a year) with Save these rules or Start blank; nothing counts until it is saved. Add a rule and Change open the rule window: Name, Who it's for, Paid as, How it's earned (Per hour worked, Per payroll, All at once each year, Unlimited), Most anyone can have, Carries over to next year, New hires start earning after, and Pay unused hours at final pay. A change takes effect on the next payroll and never takes away hours already earned. Asking for more than is left makes the rest unpaid; balances never go below zero. Iowa has no paid sick leave law, so every rule is your choice. Requests are answered on Invoicing & Administration > Team > Time off requests.",
    whenMissing: "Time off shows under Payroll once your business adds STELLA Payroll. Press Next.",
    onPage: [
      {
        title: "Four tabs",
        body: "Rules, Paid holidays, Balances and Requests. Requests counts what is waiting.",
        targetSelector: '[data-tour="time-off-tabs"]',
        placement: "bottom",
        whenMissing: "The tabs show once the page has loaded your time off. Press Next.",
      },
      {
        title: "A suggested set to start from",
        body: "Until you save rules, a common set is offered: vacation 1 hr for every 30 hours worked (most 80 hr) and sick time 40 hr a year. Nothing counts until you press Save these rules. Start blank lets you write your own with Add a rule.",
        targetSelector: '[data-tour="time-off-suggested"]',
        placement: "bottom",
        whenMissing: "Your rules are saved, so the suggested set is not offered any more. Press Next.",
      },
      {
        title: "Your rules",
        body: "Each rule: who it is for, how it is earned, the cap, carry-over, the new-hire wait and whether it pays out at final pay. Change opens it; a change counts from the next payroll and never takes away hours already earned.",
        targetSelector: '[data-tour="time-off-rules"]',
        placement: "bottom",
        whenMissing: "No rules are saved yet: the suggested set shows instead. Press Next.",
      },
      {
        title: "Paid holidays",
        body: "The US federal holidays with their observed dates, the usual ones ticked. Tick the days you pay, Add a day for your own, set who gets holiday pay, and press Save paid holidays.",
        route: "/app/services/stella_payroll_runs?view=time_off&tab=holidays",
        targetSelector: '[data-tour="time-off-holidays"]',
        placement: "bottom",
        whenMissing: "The holiday list shows once the page has loaded. Press Next.",
      },
      {
        title: "Balances",
        body: "What each person has left for each rule, after the last approved payroll. The line under a name says what they earned, used and carried over. Click a person for their history.",
        route: "/app/services/stella_payroll_runs?view=time_off&tab=balances",
        targetSelector: '[data-tour="time-off-balances"]',
        placement: "bottom",
        whenMissing: "Balances show once your team is on People. Press Next.",
      },
      {
        title: "Adjust a balance",
        body: "Change a balance or enter a starting balance from your old payroll, with the reason. Every change is kept in the person's history.",
        route: "/app/services/stella_payroll_runs?view=time_off&tab=balances",
        targetSelector: '[data-tour="time-off-adjust"]',
        placement: "top",
        whenMissing: "Adjust a balance is for the owner and admins. Press Next.",
      },
      {
        title: "Requests, to read",
        body: "The same requests as Team > Time off requests, where you answer them and decide who covers the jobs. Open Time off requests takes you there.",
        route: "/app/services/stella_payroll_runs?view=time_off&tab=requests",
        targetSelector: '[data-tour="time-off-requests"]',
        placement: "bottom",
        whenMissing: "Requests show once the page has loaded. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-time-off-tab="rules"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Rules",
        body: "Press Rules.",
        placement: "bottom",
        whenMissing: "Rules shows once STELLA Payroll is added. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-start-blank"]',
        advance: "click",
        waitForMs: 2500,
        title: "Start blank, for practice",
        body: "The suggested set is showing. Press Start blank: it only changes the screen, so Add a rule shows. Nothing is saved, and the suggested set comes back when you open the page again.",
        placement: "top",
        whenMissing: "Your rules are saved, so Start blank is not here. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-add-rule"]',
        advance: "click",
        waitForMs: 2500,
        title: "Add a rule",
        body: "Press Add a rule (top right). The rule window opens; nothing is saved until Save rule.",
        placement: "left",
        whenMissing: "Add a rule is for the owner and admins. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-rule-method"]',
        advance: "next",
        waitForMs: 2500,
        title: "How it's earned",
        body: "Per hour worked (1 hr for every 30 hours worked; overtime counts), Per payroll (a set number each payday), All at once each year (1 Jan or each start date), or Unlimited (IDA still counts what is used). Above it: Name, Who it's for, and Paid as their regular rate. Press Next.",
        placement: "right",
        whenMissing: "The rule window opens with Add a rule. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-rule-cap"]',
        advance: "next",
        waitForMs: 1500,
        title: "The cap and carry-over",
        body: "Most anyone can have: earning stops at the cap. Carries over to next year: the rest resets on 1 Jan. Empty means no cap, or everything carries over. Press Next.",
        placement: "top",
        whenMissing: "An Unlimited rule has no cap or carry-over. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-rule-payout"]',
        advance: "next",
        waitForMs: 1500,
        title: "New hires, and final pay",
        body: "New hires start earning after a number of days. Pay unused hours at final pay: on only if your written policy says so; IDA then adds them to final pay by itself. Press Next.",
        placement: "top",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-rule-cancel"]',
        advance: "click",
        title: "Leave without saving",
        body: "Press Cancel. No rule was saved.",
        placement: "top",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-time-off-tab="holidays"]',
        advance: "click",
        waitForMs: 2500,
        title: "Open Paid holidays",
        body: "Press Paid holidays.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="time-off-holidays"]',
        advance: "next",
        waitForMs: 4000,
        title: "Tick the days you pay",
        body: "Each holiday with the day it is observed; an unticked one says not paid. The year buttons switch to next year. Ticking changes nothing until Save paid holidays, which is your own step. Press Next.",
        placement: "bottom",
        whenMissing: "The holiday list shows once the page has loaded. Press Next.",
      },
      {
        targetSelector: '[data-time-off-tab="balances"]',
        advance: "click",
        waitForMs: 2500,
        title: "Open Balances",
        body: "Press Balances.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-balance-person]',
        advance: "click",
        waitForMs: 4000,
        title: "Open a person",
        body: "Click anyone on the list. Their history opens: each line earned, used, adjusted or a starting balance, with the date and the reason.",
        placement: "bottom",
        whenMissing: "Nobody is on your team yet. Press Next.",
      },
      {
        targetSelector: '[data-tour="modal-close"]',
        advance: "click",
        waitForMs: 4000,
        title: "Close the history",
        body: "Read it, then press the X to close. Nothing changed.",
        placement: "left",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-adjust"]',
        advance: "click",
        waitForMs: 2500,
        title: "Adjust a balance",
        body: "Press Adjust a balance. The window opens; nothing is saved until Save.",
        placement: "top",
        whenMissing: "Adjust a balance is for the owner and admins. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-adjust-window"]',
        advance: "next",
        waitForMs: 2500,
        title: "Person, rule, new balance and why",
        body: "Pick the person and the rule (it shows what they have now), type the new balance in hours and why: it is kept in their history. Tick the box for a starting balance from the old payroll. Balances never go below zero. Press Next.",
        placement: "right",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-tour="modal-close"]',
        advance: "click",
        title: "Leave without saving",
        body: "Press the X to close. No balance changed.",
        placement: "left",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-time-off-tab="requests"]',
        advance: "click",
        waitForMs: 2500,
        title: "Open Requests",
        body: "Press Requests.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="time-off-open-requests"]',
        advance: "next",
        waitForMs: 3000,
        title: "Answered on Team",
        body: "The requests are listed here to read. Open Time off requests takes you to Team > Time off requests, where Approve moves the jobs in the same step. Press Next.",
        placement: "left",
        whenMissing: "Press Next.",
      },
    ],
  },
  // Payroll review (plans mockup part 5, decision 7): a row under Payroll on the Authority plan only.
  stella_payroll_review: {
    title: "Payroll review: the quarter, and what is coming",
    body:
      "On the Authority plan. Review is the quarterly payroll review from your Finance Manager: four numbers (labor cost, its share of what you invoiced, overtime, labor per job), what changed, what the Payroll Checker caught, and recommendations, each with Talk it through. Forecasts shows payroll cash for the next 30, 60 and 90 days, priced from the jobs on your OLIVER schedule, your bank's lowest point, and overtime hours each payroll.",
    more:
      "The numbers are worked out from your own payrolls, invoices and schedule; IDA writes the words. Talk it through in Ask IDA opens a new chat about the review, where you ask in your own words. On Forecasts the striped bars are the forecast from your schedule. Essentials and Growth see a locked card here with See Authority, which opens the plan cards.",
    whenMissing: "Payroll review shows under Payroll once your STELLA Payroll plan is Authority. Press Next.",
    onPage: [
      {
        title: "Review and Forecasts",
        body: "Two tabs. Review is written in the first week after each quarter; Forecasts is kept current after every payroll.",
        targetSelector: '[data-tour="payroll-review-tabs"]',
        placement: "bottom",
        whenMissing: "On Essentials and Growth this page shows a locked card with See Authority. Press Next.",
      },
      {
        title: "Recommendations",
        body: "What your Finance Manager would do next, with the numbers behind each. Talk it through opens Ask IDA on that recommendation.",
        targetSelector: '[data-tour="payroll-review-recommendations"]',
        placement: "top",
        whenMissing: "Recommendations show once a quarter with payroll has ended. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-review-tab-button="forecasts"]',
        advance: "click",
        title: "Open Forecasts",
        body: "Press Forecasts. It only shows numbers; nothing changes.",
        placement: "bottom",
        whenMissing: "Forecasts is on the Authority plan. Press Next.",
      },
      {
        targetSelector: '[data-tour="payroll-forecast-tiles"]',
        advance: "next",
        waitForMs: 2500,
        title: "Payroll cash ahead",
        body: "What payroll will cost in the next 30, 60 and 90 days: each payday priced from the jobs on your OLIVER schedule (hours times each person's rate, salaries, employer taxes). A payday with nothing scheduled yet uses the average of your last payrolls, and the line under the numbers says so. Then your bank's lowest point with the invoices you expect, and overtime hours each payroll (striped bars are the forecast). Press Next.",
        placement: "bottom",
        whenMissing: "The forecast shows after your first payroll. Press Next.",
      },
    ],
  },
  // 16 Nov 2026 (ARGUS payroll connections, approved; STELLA > Payroll > Payroll runs).
  stella_payroll_runs: {
    title: "Payroll runs: each payroll in your books once",
    body:
      "Each payroll run from your payroll service lands here: imported from its report today, or read from Gusto once IDA is approved. A run posts as one entry dated the pay date: gross pay to Wages & Salaries, employer taxes to Payroll Taxes, and the whole run owed on Payroll Liabilities until the bank debits clear it. IDA never pays anyone or changes anything in your payroll service.",
    onPage: [
      {
        title: "Import a report",
        body: "Download the payroll report from your payroll service (Gusto, ADP RUN, or any other, as CSV or Excel) and import it here. Social Security and bank account columns are never read. A file missing a column the run needs is refused, naming the column.",
        targetSelector: '[data-tour="stella-payroll-import"]',
        placement: "left",
      },
      {
        title: "Your open payroll, first",
        body: "With STELLA Payroll set up, the top row is the open payroll for its payday (Open it) or your next payday (Start a payroll run). No need to go through Run payroll.",
        targetSelector: '[data-tour="stella-payroll-next-run"]',
        placement: "bottom",
        whenMissing: "The row shows once STELLA Payroll setup is finished. Press Next.",
      },
      {
        title: "What payroll cost this year",
        body: "Gross pay and employer taxes for the year, what is still owed on Payroll Liabilities (2300), and how many runs are waiting for you.",
        targetSelector: '[data-tour="stella-payroll-totals"]',
        placement: "bottom",
      },
      {
        title: "Runs waiting for you",
        body: "A run whose bank lines you already booked to Wages & Salaries by hand waits here. Press Review, then Post and match: the run brings the wages, and your hand-booked lines clear Payroll Liabilities instead of adding the wages twice.",
        targetSelector: '[data-tour="stella-payroll-waiting"]',
        placement: "bottom",
        whenMissing: "Nothing is waiting: every run is posted. Press Next.",
      },
      {
        title: "Books and Bank",
        body: "Books says whether the run is posted. Bank says how many of the payroll service's debits (net pay and taxes) are matched from the Inbox. Click a run to see its entry, its bank lines and the people on it.",
        targetSelector: '[data-tour="stella-payroll-table"]',
        placement: "top",
        whenMissing: "No runs yet. Import a report to see them here. Press Next.",
      },
      {
        // STELLA Payroll plans (7 Dec 2026, part 7): extra checks and final pay are listed with the runs.
        title: "Extra checks and final pay",
        body: "With STELLA Payroll, each extra check and each final pay is listed here too, marked Extra check or Final pay, with who, why, the amount and Print the stub. A paper check is in your books at once: its row says so, and Books and bank opens its run.",
        targetSelector: '[data-tour="payroll-extra-checks"]',
        placement: "top",
        whenMissing: "No extra checks or final pay yet. They show here once one is recorded on Run payroll. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="stella-payroll-import"]',
        advance: "click",
        title: "Open Import a report",
        body: "Click Import a report. We'll look at it and leave without importing anything.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="payroll-import-file"]',
        advance: "next",
        waitForMs: 1500,
        title: "Choose the file",
        body: "This is where your payroll service's report goes. Nothing is added until you press Import, and the same file twice adds nothing. Click Next, then close the window with Cancel.",
        placement: "bottom",
      },
    ],
  },
  // Move from QuickBooks (approved 18 Nov 2026, MOCKUP_QUICKBOOKS_SWITCH_2026-11-17): the new first tab.
  // Tour: the stops below. Self Guided: opens the tab, reads the steps and leaves before Bring it all in.
  stella_ledger_accounting: {
    title: "Accounting: moving from QuickBooks, journal entries and reconciling",
    body:
      "Tools your bookkeeper uses, one tab each, from Move from QuickBooks to Compliance Reminders. The page opens on Journal Entries. On STELLA Free, Move from QuickBooks, Opening Balances and Bank Reconciliation are yours; Journal Entries and the Audit Log come with STELLA Standard (their tabs show Not in your plan), so there the page opens on Opening Balances.",
    more:
      "The tabs: Move from QuickBooks, Opening Balances, Journal Entries, Audit Log, Document Library and Compliance Reminders. Bank Reconciliation is still a tab here; it opens Month end, where reconciling and closing the month now live. Journal entries cover what a bank line can't explain, and every change records who made it.",
    // PBP-41 (28 Nov 2026): these eight stops open the Move from QuickBooks tab (route: MOVE_TAB). They used
    // to describe it while the page showed Journal Entries, each with a "Press Next" note.
    onPage: [
      {
        title: "Move from QuickBooks",
        body:
          "The first tab. Moving from QuickBooks Online? It brings your accounts, customers, vendors, products, open invoices, unpaid bills and balances over in one pass, in the right order, then checks that your books in IDA match QuickBooks. Every plan, Free included.",
        targetSelector: '[data-tour="stella-accounting-tabs-move"]',
        route: MOVE_TAB,
        placement: "bottom",
      },
      {
        title: "Four steps",
        body:
          "1 Start date and files, 2 Check, 3 Bring it in, 4 Do the totals match? Nothing comes over until you press Bring it all in, and you can come back to this tab any time.",
        targetSelector: '[data-tour="move-qbo-steps"]',
        route: MOVE_TAB,
        placement: "bottom",
        whenMissing: "Open the Move from QuickBooks tab to see its four steps: Start date and files, Check, Bring it in, Do the totals match? Press Next.",
      },
      {
        title: "One date drives everything",
        body:
          "Books start on: pick the first day of the month after the last month you reconciled in QuickBooks. Everything before it comes over as opening balances or history; everything on or after it is a normal IDA record. Run each QuickBooks report as of the day before.",
        targetSelector: '[data-tour="move-qbo-start"]',
        route: MOVE_TAB,
        placement: "bottom",
        whenMissing: "Once a move has come over, the tab shows its totals instead of the start date. Press Next.",
      },
      {
        // The automatic way (approved 19 Nov 2026): shown once Connect QuickBooks is switched on.
        title: "Two ways in: connect, or upload files",
        body:
          // D-PBP-S3-ACCOUNTING-HOWTO (29 Nov 2026): the tab offers Upload files only until Connect QuickBooks is switched on; lead with today's way.
          "Upload files is today's way: nine reports, dropped here. Connect QuickBooks shows beside it once it is switched on for your business: you sign in on Intuit's page and pick your company, and IDA reads it for you, no exports. It reads only, changes nothing in QuickBooks, and nothing comes over until you press Bring it all in.",
        targetSelector: '[data-tour="move-qbo-ways"]',
        route: MOVE_TAB,
        placement: "bottom",
        whenMissing: "Connect QuickBooks shows here once it is switched on for your business. Until then, upload the files below. Press Next.",
      },
      {
        title: "Get these files from QuickBooks Online",
        body:
          "Upload files: nine reports, each with the clicks in QuickBooks to export it to Excel: Account List, Customer Contact List, Vendor Contact List, Product/Service List, Open Invoices, Unpaid Bills, Trial Balance, the 1099 Transactions detail report (only if you pay contractors) and the Invoice List (optional). Copy steps puts the list on your clipboard.",
        targetSelector: '[data-tour="move-qbo-files"]',
        route: MOVE_TAB,
        placement: "top",
        whenMissing: "The list of QuickBooks files shows before anything has come over. Press Next.",
      },
      {
        title: "Drop them all at once",
        body:
          "Excel or CSV, in any order: we work out which is which, then check every file at once and show what will happen. A file opens only when it needs you, and the bank card takes your statement's ending balance and any checks or deposits that had not cleared.",
        targetSelector: '[data-tour="move-qbo-drop"]',
        route: MOVE_TAB,
        placement: "top",
        whenMissing: "The drop shows before anything has come over. Press Next.",
      },
      {
        title: "Do the totals match?",
        body:
          "After Bring it all in: what customers owe, what you owe suppliers, every account, the bank and the lists, each checked against your QuickBooks files to the cent. A difference you can explain gets a note. The carried-over invoices have their reminders off until you press Start reminders, and Undo the move takes back what nothing uses yet.",
        targetSelector: '[data-tour="move-qbo-totals"]',
        route: MOVE_TAB,
        placement: "top",
        whenMissing: "The totals show once your files have come over. Press Next.",
      },
      {
        title: "QuickBooks is still connected (read only)",
        body:
          "When the move was read from QuickBooks, this line says so under the checks. Disconnect QuickBooks ends the connection at Intuit; if you leave it, IDA disconnects by itself once Undo the move is no longer available (the start date's month is closed).",
        targetSelector: '[data-tour="move-qbo-connection"]',
        route: MOVE_TAB,
        placement: "top",
        whenMissing: "A move read from QuickBooks shows its read-only connection here, with Disconnect QuickBooks. Press Next.",
      },
      {
        title: "Bank Reconciliation",
        body:
          "Open the Bank Reconciliation tab and click Start one (or open a reconciliation in the list). Inside it, Import a bank statement (CSV) takes the statement file your bank lets you download: choose the file, check the preview (Rows, Money in, Money out, Would import), then press Import. Nothing is written until you do, and the same file twice adds nothing. What the bank says then lists every bank line not yet explained in your books.",
        targetSelector: '[data-tour="stella-accounting-tabs"]',
        placement: "bottom",
      },
      {
        title: "Document Library",
        body:
          "Receipts, signed contracts, W-9s and insurance papers, kept with the books they belong to. Give a document an expiry date and it shows when renewal is near. Comes with STELLA Pro and up.",
        // D-TOUR768-LEDGER-STOP44 (29 Nov 2026): its own tab (a Tour stop on a closed tab presses it).
        targetSelector: '[data-tour="stella-accounting-tabs-documents"]',
        placement: "bottom",
      },
      {
        title: "Compliance Reminders",
        body:
          "The dates a business can't afford to miss: filings, renewals, licenses. This tab keeps the list and counts the days; it does not email you, so check it rather than wait for a message.",
        // D-TOUR768-LEDGER-STOP45 (29 Nov 2026): its own tab.
        targetSelector: '[data-tour="stella-accounting-tabs-compliance"]',
        placement: "bottom",
      },
    ],
    doIt: [
      {
        route: "/app/services/stella_ledger_accounting",
        targetSelector: '[data-tour="stella-accounting-tabs-move"]',
        advance: "click",
        title: "Open Move from QuickBooks",
        body: "Click the Move from QuickBooks tab. We'll look at it and leave before anything comes over.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="move-qbo-steps"]',
        advance: "next",
        waitForMs: 2000,
        title: "The four steps",
        body: "Start date and files, Check, Bring it in, Do the totals match? Checking your files writes nothing; only Bring it all in does. Click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="move-qbo-start"]',
        advance: "next",
        waitForMs: 2000,
        title: "When do your books start in IDA?",
        body: "Change Books start on if you like: the list below changes its as-of dates to the day before. Nothing is saved by changing it. Click Next.",
        placement: "bottom",
        whenMissing: "This business has already moved from QuickBooks, so the tab shows the totals. Click Next.",
      },
      {
        targetSelector: '[data-tour="move-qbo-ways"]',
        advance: "next",
        waitForMs: 2000,
        title: "How do you want to bring it over?",
        body: "Connect QuickBooks reads your QuickBooks Online company for you; Upload files takes the nine reports. For practice, do not connect now: click Upload files to see the list, then Next.",
        placement: "bottom",
        whenMissing: "Connect QuickBooks is not switched on for this business yet, so the page takes files. Click Next.",
      },
      {
        targetSelector: '[data-tour="move-qbo-copy"]',
        advance: "click",
        waitForMs: 2000,
        title: "Copy the steps",
        body: "Click Copy steps: the QuickBooks clicks for every file go on your clipboard, to follow in QuickBooks. That is all for practice: drop the real files when you are ready.",
        placement: "left",
        whenMissing: "This business has already moved from QuickBooks. That is the whole tour of this tab.",
      },
    ],
  },
  stella_bills: {
    title: "Bills: what you owe your suppliers",
    body:
      "Record a bill when it arrives, pay it when it's due, and see what is overdue at a glance. Paying a bill books the money out, so your books and your bank agree. On Record a bill, What it is for is a search box: type fuel and Vehicle & Fuel comes up, so there is no list to scroll.",
  },
  stella_assets: {
    title: "Assets: the truck, the mower, the laptop",
    body:
      "Vehicles, machines and tools the business owns. Adding one asks how it was paid for, and each month gets its share of the cost, so a big purchase doesn't make one month look terrible.",
  },
  stella_budgets: {
    title: "Budgets: the plan beside what happened",
    body:
      "Set what you plan to earn and spend for a period, and see it beside what your books say actually happened. The gap is where the conversation with your accountant starts.",
  },
  stella_settings_sales_tax: {
    title: "Sales tax: your rate and what is taxable",
    body:
      "The sales-tax rate you charge and which of your services are taxable. You keep the rate current; the reports total what you collected for your filing.",
  },
};
