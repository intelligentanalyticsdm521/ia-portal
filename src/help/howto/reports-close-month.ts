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
  ],
};
