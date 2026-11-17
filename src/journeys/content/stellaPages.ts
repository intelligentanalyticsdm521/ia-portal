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

export const STELLA_PAGES: PageContentMap = {
  // ── Dashboard (2 Oct 2026) ──────────────────────────────────────────────
  stella_dashboard: {
    title: "Dashboard: STELLA at a glance",
    body:
      "Start here. The Dashboard pulls together what cuts across all of STELLA: what's left to set up, what's waiting on you, and a way into every part. Each feature still has its own page: this is the one that tells you which to open first.",
    onPage: [
      {
        title: "Finish setting up",
        body:
          "Six steps that check themselves off from your own books: Connect your bank and card, Mark your personal card, Confirm your chart of accounts, Set your sales-tax rate, Review your first statement, and Give your accountant access. Each row takes you straight to the page where it's done, and the card folds away once all six are finished. Moving from QuickBooks? The line on top opens Move from QuickBooks, which brings your customers, vendors, products, open invoices, unpaid bills and balances over in one go.",
        targetSelector: '[data-tour="stella-finish-setup"]',
        placement: "bottom",
      },
      {
        title: "On STELLA Free: import first",
        body:
          "STELLA Free (no card, no cost) keeps real books, and your bank data comes in by importing a statement. So on Free the first setup step is Import a statement: download a statement from your bank and use + Record > Import a statement. There is no Mark your personal card step until a bank is connected. The practice in Self Guided starts with exactly that import.",
        targetSelector: '[data-tour="stella-finish-setup"]',
        placement: "bottom",
      },
      {
        title: "Locked pages, explained once",
        body:
          "On STELLA Free, the parts that come with STELLA Standard and up stay in the menu with a small lock (Requires STELLA Standard): automatic bank sync, recurring and journal entries, the Audit Log, Period Close, Assets, Budgets, Unit Economics, Insights Overview and Trends, and Compliance Reminders. Open one and you see the real page grayed out with a Not in your plan card, View plans and Ask a question. Every standard report stays yours: Insights > Reports opens them.",
        targetSelector: '[data-tour="stella-dashboard-shortcuts"]',
        placement: "top",
      },
      {
        title: "What needs you",
        body:
          "Four answers in one row: transactions waiting in the Ledger inbox, bills overdue or due this week, money you're owed for costs you paid yourself, and whether last month is closed. Each tile says plainly whether it needs you, it's clear, or we couldn't check it, and clicking it opens the page that sorts it out.",
        targetSelector: '[data-tour="stella-dashboard-needs"]',
        placement: "top",
      },
      {
        title: "Go to",
        body:
          "One tile for each main part of STELLA, the Ledger, Bills, Assets, Budgets, Unit Economics, Reports and Settings, named exactly as they are in the menu on the left, and Custom reports, which open in FORGE (IDA Visual Analytics & Custom Reports). A plan badge names the plan the part comes with, the same badge the menu shows.",
        targetSelector: '[data-tour="stella-dashboard-shortcuts"]',
        placement: "top",
      },
      {
        title: "Workflows for your books",
        body:
          "Steps that run on their own when an expense is booked, a month is closed or a scheduled report is due, like emailing your accountant the month's reports. They are built in the one Workflow Builder, and this opens it showing STELLA's.",
        targetSelector: '[data-tour="stella-dashboard-workflows"]',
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
        title: "Categorize in one tap",
        body:
          "Every uncategorized line carries its own category picker, expense categories first for money out and income first for money in. Pick one, hit Categorize, and the row leaves the queue. Personal takes a line out of your books at once, with Undo if you slip.",
        targetSelector: '[data-tour="stella-inbox-quick-categorize"]',
        placement: "left",
      },
      {
        title: "Approve the suggestions",
        body:
          "When What we think is right, Approve all suggestions applies every guess in one press: categories and Personal alike. Lines with no guess stay for you.",
        targetSelector: '[data-tour="stella-inbox-approve"]',
        placement: "bottom",
      },
      {
        title: "Clear many at once",
        body:
          "Bulk assign puts a checkbox on every line. Tick them, or click one and shift-click another to pick everything between, then assign them all to one category or mark them all personal in one go.",
        targetSelector: '[data-tour="stella-inbox-bulk-assign"]',
        placement: "bottom",
      },
      {
        title: "Open a row: details and Match",
        body:
          "Click any row for the full detail: fix the date, add a memo, flag it as paid personally so it lands in Owed to you, or mark it purely personal. A bank line that is already in your books gets matched instead of categorized: a deposit shows Already in your books? (Find the payments), and a transfer to you shows A reimbursement to you? (Find the lines). Tick the rows and press Match, so the money is counted once. A payroll service's debit shows This looks like your payroll paid (a date): press Match to payroll so it clears Payroll Liabilities instead of counting the wages twice, or Not this. Undo match puts it back.",
        targetSelector: ".tbl",
        placement: "top",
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
          "This is a real line from your bank, so pick the category that truly fits. Type to search; expense categories come first for money out, income first for money in. Click Next once it's picked.",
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
          "Personal on a row takes a line out of your business books (with Undo). Approve all suggestions applies STELLA's guesses. Bulk assign clears many lines at once. Open a bank line to Match it to payments already in your books. Keep going until the Inbox says Inbox zero, then click Finish.",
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
          "One click shows only personal-card expenses still waiting to be paid back, with the owed total on the pill. Rows carry a Personal card tag, and job-tagged lines show a job chip: click a chip to see everything for that job.",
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
    title: "Categories: the list every report is built from",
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
    // P3 surface — tour explains it exists, no hands-on until capture lands.
    title: "Mileage & Materials: coming in a later phase",
    body:
      "Per-job mileage and material capture lands here in a later build phase. Until then, record material costs as ordinary expenses and tag them to a job: they'll count as direct job cost in Margins already.",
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
      { title: "Pick categories", body: "The chips above the list group the reports: Financial statements, Money owed, Tax reports, Accountant & ledger and Budgets. Click one or more to show only those; All shows everything, and the number on each chip is how many reports it holds.", targetSelector: '[data-tour="insights-report-categories"]', placement: "right", whenMissing: "The category chips are above the list of reports on the left." },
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

  // Insights > Profit plan (17 Nov 2026): IDA Ultra's Profit Analyst (MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, Gate B).
  // The Tour stops point at the four tabs (each tab's contents show only while it is open); the Self Guided sets one
  // minute, opens one job type, approves one step and skips another with a reason (both can be undone with Undo).
  stella_ia_insights_books_plan: {
    title: `${MANAGER_NAMES.stella.plan}: what each kind of job really earns`,
    body:
      `Your ${MANAGER_NAMES.stella.name}, part of IDA Ultra. It ranks each kind of job by the profit it makes for every hour of work it takes: the crew's time, the drive, the calls, emails and quote visits it takes to win it (on quotes won and lost), the office time and the return visits. Then it brings a plan you approve step by step. Four tabs: What your jobs earn, One job type, Your plan and How it's counted. Only your business's numbers, never another business's. Without IDA Ultra the page says Comes with IDA Ultra and See IDA Ultra opens Plan & Pricing.`,
    onPage: [
      { title: "Four tabs", body: "What your jobs earn opens first: the ranking. One job type is one kind of job's money and hours. Your plan is the month's steps with Approve, Skip and Change. How it's counted is your minutes per call, email and visit, how overhead is shared, drive time and the Too few to judge number.", targetSelector: '[data-tour="profit-plan-tabs"]', placement: "bottom", whenMissing: `The tabs show once the ${MANAGER_NAMES.stella.plan} is switched on for your business and it has IDA Ultra.` },
      { title: "What IDA found", body: "One or two sentences: the kinds of job that earn the most and the least for every hour of work. When crew hours are known on fewer than half the finished jobs, it says it cannot say yet, why, and what to do instead. Show the math for opens the one that earns least on One job type; See the plan opens Your plan.", targetSelector: '[data-tour="profit-plan-headline"]', placement: "bottom", whenMissing: "What IDA found is at the top of What your jobs earn." },
      { title: "Which jobs pay best for the work they take", body: "Each kind of job, ranked by Profit per hour of work, with its Jobs, Profit per job, Work per job, Calls and emails per job won and Margin after everything. A gray row says Too few to judge: it has fewer finished jobs than the number on How it's counted. A row marked estimated has crew hours or crew pay that are a guess on most of its jobs. Click a kind of job to open it.", targetSelector: '[data-tour="profit-plan-ranking"]', placement: "top", whenMissing: "The ranking is on What your jobs earn." },
      { title: "How sure IDA is", body: "Where each finished job's crew hours came from (logged in the crew app, entered by the office, the job's start and finish times, the schedule, or nothing), how much drive time the crew recorded (the rest estimated or left out, as you chose), and how many jobs have no service set: pick one for each opens them, one pick each.", targetSelector: '[data-tour="profit-plan-sure"]', placement: "top", whenMissing: "How sure IDA is is at the bottom of What your jobs earn." },
      { title: "One job type", body: "Pick a kind of job: six cards (profit per hour of work, jobs and average price, work per job, quotes won, calls and emails per job won, first contact to paid), Where the money goes from Money collected down to Profit, Where the hours go, and What the numbers are made of, each line naming its source.", targetSelector: '[data-pp-tab="type"]', placement: "bottom", whenMissing: "Open One job type from the tabs." },
      { title: "Your plan: Approve, Skip, Change", body: "Each step says Why, Worth, Your effort, Who does it and How we'll know. Approve sends it to the manager who does it and shows it on Home under Needs you; Skip asks why (IDA keeps your reason for next month); Change opens Ask IDA on that step. Undo brings the buttons back. A price, discount or ad spend step asks you once more at the moment it changes.", targetSelector: '[data-pp-tab="plan"]', placement: "bottom", whenMissing: "Open Your plan from the tabs." },
      { title: "How it's counted", body: "How long things take you (a sales call, a sales email, a quote visit, a payment reminder, scheduling one job), Sharing overhead (by hours of work, recommended, or by money collected), Drive time when the crew did not tap On my way (estimate it, recommended, or leave it out), and Too few to judge. Each change saves and the ranking is worked out again.", targetSelector: '[data-pp-tab="counted"]', placement: "bottom", whenMissing: "Open How it's counted from the tabs." },
    ],
    // Self Guided: one minute set, one job type opened, one step approved and one skipped with a reason (Undo reverses both).
    doIt: [
      { targetSelector: '[data-pp-tab="counted"]', advance: "click", title: "Open How it's counted", body: "Click How it's counted.", placement: "bottom" },
      { targetSelector: '[data-pp-minute="call"]', advance: "next", waitForMs: 8000, title: "Set your minutes", body: "Type how many minutes A sales call takes you, then click outside the box. It saves and the ranking is worked out again. Click Next.", placement: "right", whenMissing: `How long things take you shows once the ${MANAGER_NAMES.stella.plan} is on for your business.` },
      { targetSelector: '[data-pp-tab="earn"]', advance: "click", title: "Back to the ranking", body: "Click What your jobs earn.", placement: "bottom" },
      { targetSelector: "[data-pp-type-link]", advance: "click", waitForMs: 8000, title: "Open one job type", body: "Click a kind of job in Which jobs pay best for the work they take. It opens on One job type: read Where the money goes and Where the hours go.", placement: "right", whenMissing: "A kind of job shows here once it has enough finished jobs to be ranked." },
      { targetSelector: '[data-pp-tab="plan"]', advance: "click", title: "Open Your plan", body: "Click Your plan.", placement: "bottom" },
      { targetSelector: "[data-pp-approve]", advance: "click", waitForMs: 8000, title: "Approve one step", body: "Click Approve on a step you want done. It goes to the manager who does it and shows on Home under Needs you. Undo takes it back.", placement: "top", whenMissing: "The plan's steps show once IDA has made this month's plan." },
      { targetSelector: "[data-pp-skip]", advance: "click", waitForMs: 8000, title: "Skip another", body: "Click Skip on a step you do not want.", placement: "top" },
      { targetSelector: "[data-pp-skip-reason]", advance: "next", waitForMs: 8000, title: "Say why", body: "Pick why: Not for us, Not now, ask me next month, The numbers look wrong or Something else. Click Next.", placement: "top" },
      { targetSelector: "[data-pp-skip-ok]", advance: "click", title: "Skip it", body: "Click Skip it. IDA keeps your reason for next month; Undo brings the step back. Click Finish when you are done.", placement: "top" },
    ],
  },

  // ── Unit Economics ───────────────────────────────────────────────────────
  // Added 2026-09-01: 20 of STELLA's 28 nav pages had no teaching copy, the
  // worst coverage of any product.
  stella_ue_allocations: {
    title: "Allocations: splitting shared costs fairly",
    body:
      "Some costs don't belong to one job: insurance, the truck, your software. Allocation decides how those get spread across the work, so a job's true cost isn't just its materials. Pick a method (by revenue, by hours, evenly, and so on), run it, and the run history shows exactly what moved and when.",
    onPage: [
      {
        title: "The method is a judgment, not a fact",
        body:
          "There is no single correct way to split overhead. Choose the one that matches how the cost is actually driven, spread by hours if it's time-driven, by revenue if it scales with size, and stay consistent, because the comparison between months is what you're really after.",
      },
    ],
  },
  stella_ue_reconciliation: {
    title: "Reconciliation: does the ledger agree with the rest of the platform?",
    body:
      "Checks allocated costs back against the source systems: the jobs in OLIVER, the sends in SPARK, the sites in ARION. It answers one question: does what the books say match what actually happened? A difference here is a signal to look, not a number to edit.",
  },
  // Insights (one row under Dashboard from 23 Oct 2026; on the Insights BI pages, in Raspberry, since 11 Nov 2026;
  // the last group of the menu, Insights > Overview, like ARION, SPARK and OLIVER, since 16 Nov 2026).
  stella_ia_insights_trends: {
    title: "Insights Overview: your books on one screen",
    body:
      "Insights is the last group of the STELLA menu: Insights, then Overview. STELLA Insights fits on one screen, like the other products' Insights. At the top: Open an area, the date range and what to compare it with, and under them the month your reports end on and Cash or Accrual basis. Then your key numbers from the books (Income, Expenses, Net profit, Change in cash and Cash from operations), each with its last 12 months: click one for its trend over the year against the months you compare with. Doing well and Focus are what your statements themselves say (the books balance, what you are owed and how much of it is late); a Focus item says what to do about it. Then six charts: Income and expenses, Net profit, Biggest changes, Expenses by account, Income by account and Cash. Full table opens any report with its Export (CSV, Excel, PDF) and Print. STELLA has no score yet; that needs monthly snapshots of the books.",
    onPage: [
      { title: "Your month and basis", body: "Month sets where the reports end; Cash basis counts money when it moves, Accrual basis when you invoice or are billed. Every number, chart and report follows, and the links keep them.", targetSelector: '[data-tour="stella-report-period"]', placement: "bottom" },
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months, and compare with the months before or the same months last year. Every change on the page uses this one comparison.", targetSelector: '[data-tour="insights-slicers"]', placement: "bottom" },
      { title: "Your key numbers", body: "Income, expenses, net profit and cash, each with its last 12 months. Click one for its trend: the 12 months, the months you compare with in gray, and what the change means in plain words.", targetSelector: '[data-tour="insights-kpis"]', placement: "bottom" },
      { title: "Doing well and Focus", body: "What your statements say: green when the books balance or nothing is overdue, Focus when money is late or the month made a loss. What to do on a Focus item gives a small change to try and a bigger rethink.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
      { title: "The charts", body: "Six charts of your books. The question mark says what each shows; Full table opens the report with its Export and Print.", targetSelector: '[data-tour="insights-visuals"]', placement: "left" },
      { title: "Open an area", body: "Profitability, Cash Flow, Revenue Quality and The books: each opens on one screen with its numbers, its statements' call-outs and its reports.", targetSelector: '[data-tour="insights-area-select"]', placement: "bottom" },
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
    body:
      "The modeled read on your finances: unusual spend, costs drifting from their norm, and early cash-flow signals. Not built yet: its address opens STELLA Insights.",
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
    title: "Period Close: drawing a line under a month",
    body:
      "Closing a period locks it, so a stray edit can't quietly change a month you've already reported on. It checks the ledger balances before it will let you close, and reopening is deliberate and recorded. Close a month once you're confident in it, not before.",
    onPage: [
      {
        title: "Is it safe to close?",
        body:
          "The line at the top says whether your ledger balances (debits equal credits). If it is out, STELLA refuses to close, because closing would freeze the mistake in place.",
      },
      {
        title: "Close a period",
        body:
          "Press Close a period, set From and To (the first and last day of the month), add Notes on what you reviewed, then Close the period. Everything dated inside is locked; a correction afterward is an adjusting entry. Closed periods lists each one, and Reopen unlocks it.",
      },
    ],
  },

  // STELLA's Workflows (process-flow phase 3) is ARGUS > Workflows filtered to
  // STELLA since 23 Oct 2026; the Dashboard's "Workflows for your books" opens it.
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  stella_ledger_receipts: {
    title: "Receipts: the paper trail for every expense",
    body:
      "Snap or upload the receipt first, type the vendor, date, amount and tax, then Book it against the bank line. The file stays attached to the expense, which is what you want when your accountant asks.",
  },
  // Pay estimate (approved 16 Nov 2026, MOCKUP_PAY_ESTIMATE_2026-11-16 screen 4): read only here, the first
  // row of STELLA's Payroll section (Brandon 16 Nov 2026: "I'd add it's own section for this").
  stella_pay_estimate: {
    title: "Pay estimate: does what you paid add up?",
    body:
      "Payroll is its own section of STELLA; STELLA Payroll will live here when it is ready. Pay estimate is your OLIVER team's pay estimate, read only, with a check under it: what you recorded as paid next to the bank lines in Wages & Salaries (employees) and Subcontractor Labor (contractors) dated in the next pay period. Within one dollar counts as adding up. Hours, rates and who was paid are changed in OLIVER.",
    onPage: [
      {
        title: "Do they add up?",
        body: "Each side shows what you recorded and the bank lines, with the totals. When they do not add up, the usual reason is a payroll service's one debit that also holds the taxes it pays and its fee (those belong in Payroll Taxes and a fee category). Open the bank line, change what you recorded in OLIVER, or mark the difference explained with a note. IDA never changes either side by itself.",
        targetSelector: '[data-tour="pay-estimate-bank-check"]',
        placement: "top",
      },
      {
        title: "Open in OLIVER",
        body: "The one place to change hours, rates and who was paid is OLIVER, Team, Pay estimate.",
        targetSelector: '[data-tour="stella-pay-estimate-open-oliver"]',
        placement: "bottom",
      },
    ],
    readOnly: true,
    readOnlyNote: "Read only: pay is changed in OLIVER, and the bank lines are your real money.",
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
      "The bookkeeper's drawer: Move from QuickBooks, Opening Balances, Journal Entries, Bank Reconciliation, Audit Log, Document Library and Compliance Reminders. Journal entries cover what a bank line can't explain, and every change records who made it. On STELLA Free, Move from QuickBooks, Opening Balances and Bank Reconciliation are yours; Journal Entries and the Audit Log come with STELLA Standard (their tabs show Not in your plan), so the page opens on Opening Balances.",
    onPage: [
      {
        title: "Move from QuickBooks",
        body:
          "The first tab. Moving from QuickBooks Online? It brings your accounts, customers, vendors, products, open invoices, unpaid bills and balances over in one pass, in the right order, then checks that your books in IDA match QuickBooks. Every plan, Free included.",
        targetSelector: '[data-tour="stella-accounting-tabs-move"]',
        placement: "bottom",
      },
      {
        title: "Four steps",
        body:
          "1 Start date and files, 2 Check, 3 Bring it in, 4 Do the totals match? Nothing comes over until you press Bring it all in, and you can come back to this tab any time.",
        targetSelector: '[data-tour="move-qbo-steps"]',
        placement: "bottom",
        whenMissing: "Open the Move from QuickBooks tab to see its four steps: Start date and files, Check, Bring it in, Do the totals match? Press Next.",
      },
      {
        title: "One date drives everything",
        body:
          "Books start on: pick the first day of the month after the last month you reconciled in QuickBooks. Everything before it comes over as opening balances or history; everything on or after it is a normal IDA record. Run each QuickBooks report as of the day before.",
        targetSelector: '[data-tour="move-qbo-start"]',
        placement: "bottom",
        whenMissing: "Once a move has come over, the tab shows its totals instead of the start date. Press Next.",
      },
      {
        title: "Get these files from QuickBooks Online",
        body:
          "Nine reports, each with the clicks in QuickBooks to export it to Excel: Account List, Customer Contact List, Vendor Contact List, Product/Service List, Open Invoices, Unpaid Bills, Trial Balance, the 1099 Transactions detail report (only if you pay contractors) and the Invoice List (optional). Copy steps puts the list on your clipboard.",
        targetSelector: '[data-tour="move-qbo-files"]',
        placement: "top",
        whenMissing: "The list of QuickBooks files shows before anything has come over. Press Next.",
      },
      {
        title: "Drop them all at once",
        body:
          "Excel or CSV, in any order: we work out which is which, then check every file at once and show what will happen. A file opens only when it needs you, and the bank card takes your statement's ending balance and any checks or deposits that had not cleared.",
        targetSelector: '[data-tour="move-qbo-drop"]',
        placement: "top",
        whenMissing: "The drop shows before anything has come over. Press Next.",
      },
      {
        title: "Do the totals match?",
        body:
          "After Bring it all in: what customers owe, what you owe suppliers, every account, the bank and the lists, each checked against your QuickBooks files to the cent. A difference you can explain gets a note. The carried-over invoices have their reminders off until you press Start reminders, and Undo the move takes back what nothing uses yet.",
        targetSelector: '[data-tour="move-qbo-totals"]',
        placement: "top",
        whenMissing: "The totals show once your files have come over. Press Next.",
      },
      {
        title: "Bank Reconciliation",
        body:
          "Open the Bank Reconciliation tab. Import a bank statement (CSV) takes the statement file your bank lets you download: choose the file, check the preview (Rows, Money in, Money out, Would import), then press Import. Nothing is written until you do, and the same file twice adds nothing. What the bank says then lists every bank line not yet explained in your books.",
        targetSelector: '[data-tour="stella-accounting-tabs"]',
        placement: "bottom",
      },
      {
        title: "Document Library",
        body:
          "Receipts, signed contracts, W-9s and insurance papers, kept with the books they belong to. Give a document an expiry date and it shows when renewal is near. Comes with STELLA Pro and up.",
      },
      {
        title: "Compliance Reminders",
        body:
          "The dates a business can't afford to miss: filings, renewals, licenses. This tab keeps the list and counts the days; it does not email you, so check it rather than wait for a message.",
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
      "Record a bill when it arrives, pay it when it's due, and see what is overdue at a glance. Paying a bill books the money out, so your books and your bank agree.",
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
