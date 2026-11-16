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
  updated: "2026-11-16",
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
  ],
};
