import type { HelpTopic } from "./types";
import { customReportsPathText } from "../../lib/customReportsHome";

export const TOPIC: HelpTopic = {
  id: "reports-close-month",
  group: "stella",
  title: "Run your financial reports and close the month",
  short: "Reports and closing the month",
  answer:
    "Your financial reports, from profit and loss to the balance sheet, sales tax and 1099s, are built live from your books. They live in {path}: one screen with your key numbers and what your statements say, and every report as a full table with Export and Print. Closing a month, which locks it once it's right, is on the gear under STELLA, Period Close.",
  learn: "To learn how to read them and close a month:",
  path: ["Ledger & Reporting", "Insights", "Overview"],
  open: { label: "Open STELLA Insights", route: "/app/services/stella_ia_insights_trends" },
  tour: ["stella.stella_ia_insights_trends", "settings.stella_settings_period_close"],
  selfGuided: ["stella.stella_ia_insights_trends"],
  asks: [
    "how do I run a profit and loss report",
    "how do I close the month",
    "where are my financial reports",
    "period close",
    "balance sheet",
    "p&l",
    "export a report for my accountant",
    "lock last month",
    "reopen a closed month",
    "cash or accrual",
    "sales tax report",
    "accountant pack",
    "ask IDA to close the month",
  ],
  minutes: 5,
  updated: "2026-11-18",
  sections: [
    {
      heading: "What they are",
      text: [
        "STELLA Insights fits on one screen: your income, expenses, net profit and cash (click one for its trend over the year), Doing well and Focus from your statements, and six charts. Its areas are Profitability, Cash Flow, Revenue Quality and The books; each report opens as a full table, and the address keeps your place. One month and one basis (cash or accrual) apply to every number and report.",
        "Closing a month locks everything dated in it, so a stray edit can't change a month you've already reported on. It only closes when the ledger balances.",
      ],
    },
    {
      heading: "Run a profit and loss report",
      steps: [
        "Open Ledger & Reporting → Insights → Overview (Insights is the last group of the menu).",
        "In Open an area at the top, pick Profitability.",
        "Under Reports in this area, click Profit & Loss. The report opens as a full table, with every report of the area on the left; click the one you want.",
        "Set Month (the reports end there) and pick Cash basis or Accrual basis. Every report follows.",
        "Use Export (CSV, Excel or PDF) or Print at the top of the report to hand it to your accountant or lender.",
        "For every statement in one list (the category chips above it, such as Tax reports or Money owed, narrow it; pick one or more), open Ledger & Reporting → Insights → Reports (or click All reports on Insights): profit and loss, balance sheet, cash flow, what you're owed and owe, sales tax, 1099, the trial balance and the general ledger, each as a full table with Export and Print. Under More reports are the Accountant pack, Budget vs actual, and the link to your own custom reports.",
      ],
    },
    {
      heading: "Close the month",
      steps: [
        "First clear the month's lines on Ledger & Reporting → Ledger → Inbox, and check the reports above.",
        "Open Settings (the gear) → STELLA → Period Close.",
        "Read the line at the top: it says whether your ledger balances. If it is out, STELLA refuses to close; check the trial balance first.",
        "Click Close a period.",
        "Set From and To to the first and last day of the month, and add Notes on what you reviewed.",
        "Click Close the period. It shows as closed under Closed periods, with when it was closed.",
        "To fix something in a closed month, post an adjusting entry on Ledger & Reporting → Ledger → Accounting → Journal Entries, or click Reopen on the month under Closed periods.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Close months in order, oldest first. The STELLA Dashboard's Month-end close tile names the next month to close.",
        "You can also ask IDA, for example Close October's books. IDA checks the month is ready first, then shows a card: it closes the month only when you press Allow once, it asks every time (there is no Always for closing a month), and Undo reopens it.",
        "Period Close, Journal Entries and Insights Overview and Trends are STELLA Standard and up. On STELLA Free every report above is included: open Ledger & Reporting → Insights → Reports, where each statement opens as a full table with its Export and Print. Period Close shows the Not in your plan card, and the Month-end close tile says Comes with STELLA Standard.",
        `Custom reports of your own moved out of STELLA on 16 Nov 2026: they are under ${customReportsPathText("Report Builder")}, coming soon (a business that had saved one keeps using it there).`,
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: 1099s for your contractors",
      steps: [
        "Open Ledger & Reporting → Ledger → Vendors & Customers. Open each contractor you pay, tick 1099 contractor, put in their TIN (EIN or SSN for 1099 filing) and tick W-9 on file once you have their W-9, fill in Street, City, State and ZIP (the address the 1099 prints), then press Save changes. The strip under it says 1099 ready when both are on file, and a vendor brought over from QuickBooks shows Paid in QuickBooks this year as its own line: the year's 1099 counts it with what you paid in IDA.",
        "Open Ledger & Reporting → Insights → Reports and open the 1099 report (Who needs a 1099?). It totals what you paid each vendor this year against the IRS 1099 threshold, and lists who still needs a W-9.",
        "On that report, pick a vendor in the box at the top and press 1099-NEC to download their form. The button is grayed out until their taxpayer id is on file.",
        "Press Download all 1099s (CSV), with the year, for every vendor in the shape a filing service imports. Both downloads hold the full taxpayer id, so each one is recorded with who took it and when.",
      ],
    },
    {
      heading: "Troubleshooting: reports",
      steps: [
        "A report shows nothing or looks too low: check the Month at the top and Cash basis or Accrual basis. Then clear Ledger & Reporting → Ledger → Inbox: lines still waiting there are not in any report yet.",
        "Numbers don't match your bank: make sure every bank and card is connected and its In your books switch is on (Settings (the gear) → STELLA → Bank and card accounts).",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    // 17 Nov 2026 (the bank written from the code): each statement, Export and Print, the basis, reopening a
    // month. Words read from pages/insights/ProductInsightsPages.tsx (StellaIAInsights, STELLA_EXTRA_REPORTS),
    // analytics/stellaDashboards.ts, pages/stella/StatementExportBar.tsx, StellaBasisSwitch.tsx,
    // accounting/PeriodClosePage.tsx and accounting/AccountantPack.tsx.
    {
      heading: "Steps: reopen a closed month",
      asks: ["how do I reopen a closed period", "unlock last month so I can fix something", "undo closing the month"],
      steps: [
        "Open Settings (the gear) → STELLA → Period Close (STELLA Standard and up).",
        "Under Closed periods, find the month and click Reopen. Confirm: everything dated in it can be edited again, and the reopening is recorded in the audit log.",
        "Fix what you came for, then close it again with Close a period.",
        "For a small correction you do not have to reopen: post an adjusting entry on Ledger & Reporting → Ledger → Accounting → Journal Entries, so the change stays visible.",
        "Closing a month only locks your books for those dates. Closing your whole account is different: that is done by removing your paid products on Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Steps: open the balance sheet, cash flow and every other statement",
      asks: ["where is my balance sheet", "who owes me money report", "where is the general ledger"],
      steps: [
        "Open Ledger & Reporting → Insights → Reports. Every statement is in the list on the left; click one and it opens as a full table.",
        "The statements: Profit & Loss, income by account and expenses by account, cash flow, the balance sheet, what you're owed (who owes you, by how late), what you owe (the same for your suppliers), sales tax, the 1099 report, the trial balance and the general ledger.",
        "Type in Find a report to search the list, or click a category chip above it (Tax reports or Money owed, for example) to narrow it. All brings everything back.",
        "Under More reports are the Accountant pack, Budget vs actual and the link to your own custom reports.",
        "Set Month and Cash basis or Accrual basis at the top. Every statement follows.",
        "On a statement, Search this table finds a row, a click on a column sorts it, and a click on a row opens its detail.",
      ],
    },
    {
      heading: "Steps: export or print a statement",
      asks: ["download my profit and loss as a pdf", "export the balance sheet to excel", "print a report for my bank"],
      steps: [
        "Open Ledger & Reporting → Insights → Reports and click the statement you want.",
        "Set the Month it ends on and Cash basis or Accrual basis first: the file holds what is on screen.",
        "Beside Export at the top of the statement, click CSV, Excel or PDF. The file downloads with the statement's name and today's date.",
        "Click Print to print the statement itself, without the menu.",
        "For a whole year in one workbook for your accountant, use the Accountant pack under More reports. To send a report by email on a schedule, that is a custom report: Custom Software → IDA Visual Analytics & Custom Reports → Scheduled Reports.",
      ],
    },
    {
      heading: "Steps: switch your reports between cash and accrual",
      asks: ["change my books to accrual basis", "what is cash basis vs accrual", "why is my profit different on accrual"],
      steps: [
        "Open Ledger & Reporting → Insights → Overview (or Reports). At the top, beside Month, are two buttons: Cash basis and Accrual basis.",
        "Click Cash basis to count income when the money arrives and costs when you pay them.",
        "Click Accrual basis to count income when you invoice and costs when you are billed. A bill you recorded but have not paid shows as an expense here and not on cash basis.",
        "The choice applies to every number and statement on the page and stays in the address as you move between reports. It changes how the reports are read, not what is in your books.",
      ],
    },
    {
      heading: "Steps: see how much sales tax you owe (the Sales Tax report)",
      asks: ["how much sales tax do I owe", "sales tax report for filing", "what sales tax did I collect"],
      steps: [
        "Open Ledger & Reporting → Insights → Reports and click the sales tax statement (How much sales tax do I file?).",
        "Set the Month it ends on. It shows what you collected for each place you file to.",
        "Export it as CSV, Excel or PDF, or Print it, to file from.",
        "The rates themselves, and which services are taxable, are on Settings (the gear) → STELLA → Sales tax. STELLA gives you the figure; you file the return yourself or with your accountant.",
      ],
    },
  ],
};
