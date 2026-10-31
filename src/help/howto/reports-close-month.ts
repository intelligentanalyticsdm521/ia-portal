import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "reports-close-month",
  group: "stella",
  title: "Run your financial reports and close the month",
  short: "Reports and closing the month",
  answer:
    "Your financial reports, from profit and loss to the balance sheet, sales tax and 1099s, are built live from your books. They live in {path}, grouped by the question they answer, each report its own tab with Export and Print. Closing a month, which locks it once it's right, is on the gear under STELLA, Period Close.",
  learn: "To learn how to read them and close a month:",
  path: ["Ledger & Reporting", "Insights"],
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
  ],
  minutes: 5,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What they are",
      text: [
        "STELLA Insights holds your reports by area: Profitability, Cash Flow, Unit Economics, Expenses, Revenue Quality and The books. Open an area, then a section and a report: each is a tab, and the address keeps your place. One month and one basis (cash or accrual) apply to every report in the area.",
        "Closing a month locks everything dated in it, so a stray edit can't change a month you've already reported on. It only closes when the ledger balances.",
      ],
    },
    {
      heading: "Run a profit and loss report",
      steps: [
        "Open Ledger & Reporting → Insights.",
        "Click the Profitability card.",
        "Click the Profit & Loss tab. A second row of tabs shows one tab per report; click the one you want.",
        "Set Month (the reports end there) and pick Cash basis or Accrual basis. Every report follows.",
        "Use Export (CSV, Excel or PDF) or Print in the report's header to hand it to your accountant or lender.",
        "For every statement in one list, click All reports on Insights: profit and loss, balance sheet, cash flow, what you're owed and owe, sales tax, 1099 and the trial balance. The Accountant pack is at the bottom of that list.",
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
        "Custom reports of your own are under Ledger & Reporting → Custom Reporting → Report Builder, and can be sent on a schedule from Scheduled Reports.",
      ],
    },
  ],
};
