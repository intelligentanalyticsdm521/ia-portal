import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "stella-basics",
  group: "stella",
  title: "STELLA basics: your books, start to finish",
  short: "STELLA basics overview",
  answer:
    "STELLA is Ledger & Reporting: your bookkeeping, from the bank lines coming in to the reports your accountant asks for. It starts at {path}, which shows what is left to set up, what needs you, and a way into every part. Most weeks you only need the Inbox.",
  learn: "To learn your way around:",
  path: ["Ledger & Reporting", "Dashboard"],
  open: { label: "Open the STELLA Dashboard", route: "/app/services/stella_dashboard" },
  tour: [
    "stella.stella_dashboard",
    "stella.stella_ia_insights_trends",
    "stella.stella_ledger_overview",
    "stella.stella_ledger_inbox",
    "stella.stella_ledger_transactions",
    "stella.stella_settings_bank",
  ],
  selfGuided: ["stella.stella_ledger_transactions"],
  asks: [
    "what is stella",
    "what is ledger and reporting",
    "what is the inbox in stella",
    "how do I take a tour of stella",
    "how does stella work",
    "show me stella",
    "how do I do my bookkeeping",
    "stella overview",
    "where do I start with my books",
    "how do I record an expense",
  ],
  minutes: 6,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What STELLA is",
      text: [
        "STELLA keeps your books. Money comes in from your bank and cards (or from statements you import), waits in the Inbox until you say what each line is, and from then on every report reads it: profit and loss, balance sheet, cash flow, sales tax and 1099s.",
        "The Inbox is the one habit: new bank and card lines queue there until you give each a category or mark it Personal. Clear it once a week and your books stay current.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Open Ledger & Reporting → Dashboard. Finish setting up lists six steps: Connect your bank and card, Mark your personal card, Confirm your chart of accounts, Set your sales-tax rate, Review your first statement and Give your accountant access. Each row opens the page where it's done.",
        "What needs you shows the Ledger inbox, Bills, Owed to you and Month-end close. Click a tile to open the page that sorts it out.",
        "Connect your bank: open Settings (the gear) → STELLA → Bank and card accounts and click Connect a bank or card. Your bank's own sign-in opens; your sign-in details go to your bank, never to STELLA.",
        "No connection? Open Ledger & Reporting → Ledger → Inbox, click + Record and pick Import a statement to bring in the PDF statement or a CSV file.",
        "Clear the Inbox: on Ledger & Reporting → Ledger → Inbox, pick a category on each line and click Categorize, or click Personal for a line that isn't business.",
        "Record a cash or card expense by hand: on Ledger & Reporting → Ledger → Transactions, click + Record, then Record expense. Fill in the Vendor, Account, Amount and Date, tick Paid personally — needs reimbursement if you used your own card or cash, and click Record expense.",
        "See how you're doing: Ledger & Reporting → Ledger → Overview shows the month's Money in, Money out, Net and Owed to you.",
        "Read the reports: open Ledger & Reporting → Insights. It fits on one screen: your income, expenses, net profit and cash, what your statements say, and Open an area (Profitability, for example) for its reports as full tables.",
        "At month end, close the month: Settings (the gear) → STELLA → Period Close.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "For a tour, open Help and choose Tour on this topic: it walks the Dashboard, Insights, Overview, Inbox, Transactions and Bank and card accounts in order.",
        "Connecting a bank is done on your bank's own pages. The Tour and Self Guided explain that button and never press it. The Self Guided practice here records a small test expense, marks it reimbursed and deletes it.",
      ],
    },
  ],
};
