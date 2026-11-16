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
    "what is stella free",
    "what does stella free include",
    "what do I get on stella standard",
    "why is this stella page locked",
  ],
  minutes: 7,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What STELLA is",
      text: [
        "STELLA keeps your books. Money comes in from your bank and cards (or from statements you import), waits in the Inbox until you say what each line is, and from then on every report reads it: profit and loss, balance sheet, cash flow, sales tax and 1099s.",
        "The Inbox is the one habit: new bank and card lines queue there until you give each a category or mark it Personal. Clear it once a week and your books stay current.",
      ],
    },
    {
      heading: "STELLA Free and the paid plans",
      text: [
        "STELLA Free costs nothing and needs no card. It keeps real books: the Dashboard and Overview, the Inbox with its learned suggestions, Transactions, the Chart of Accounts, Vendors and Customers with W-9, Receipts, Mileage and Materials, Bills, Opening Balances and Bank Reconciliation, the sales-tax rates and reminders, and every standard report: profit and loss, balance sheet, cash flow, what you're owed and owe, sales tax, 1099 and the accountant pack, with Excel and CSV export. On Free your bank data comes in by importing a statement.",
        "STELLA Standard and up add automatic bank and card sync, paid OLIVER invoices and Stripe payouts that land in your books by themselves, recurring entries, Journal Entries, the Audit Log, Period Close, Assets, Budgets, Unit Economics, Insights Overview and Trends, Compliance Reminders and STELLA's workflow steps. STELLA Pro adds the Document Library and Insights Intelligence.",
        "On Free, a page or tab from a paid plan stays in the menu with a small lock (Requires STELLA Standard). Opening it shows the page grayed out with a Not in your plan card and View plans.",
        "Automatic bank sync is also a monthly add-on on Free, for one bank login and every account behind it (its price shows on Plan & Pricing). Until it can be bought it reads Coming soon, and Free works fully with statement imports.",
        "When a paid STELLA plan ends, your business moves to STELLA Free, not off: every transaction, report and file stays. Bank connections disconnect then, unless you have the bank sync add-on.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "On STELLA Free, Finish setting up on the Dashboard starts with Import a statement: download a statement from your bank and use + Record > Import a statement. The other steps are the ones below, without Mark your personal card.",
        "Open Ledger & Reporting → Dashboard. Finish setting up lists six steps: Connect your bank and card, Mark your personal card, Confirm your chart of accounts, Set your sales-tax rate, Review your first statement and Give your accountant access. Each row opens the page where it's done.",
        "What needs you shows the Ledger inbox, Bills, Owed to you and Month-end close. Click a tile to open the page that sorts it out.",
        "Connect your bank: open Settings (the gear) → STELLA → Bank and card accounts and click Connect a bank or card. Your bank's own sign-in opens; your sign-in details go to your bank, never to STELLA.",
        "No connection, or on STELLA Free? Open Ledger & Reporting → Ledger → Inbox, click + Record and pick Import a statement to bring in the PDF statement or a CSV file.",
        "Clear the Inbox: on Ledger & Reporting → Ledger → Inbox, pick a category on each line and click Categorize, or click Personal for a line that isn't business.",
        "Record a cash or card expense by hand: on Ledger & Reporting → Ledger → Transactions, click + Record, then Record expense. Fill in the Vendor, Account, Amount and Date, tick Paid personally: needs reimbursement if you used your own card or cash, and click Record expense.",
        "See how you're doing: Ledger & Reporting → Ledger → Overview shows the month's Money in, Money out, Net and Owed to you.",
        "Read the reports: open Ledger & Reporting → Insights → Overview (the last group of the menu). It fits on one screen: your income, expenses, net profit and cash, what your statements say, and Open an area (Profitability, for example) for its reports as full tables.",
        "On STELLA Free, Insights Overview and Trends are locked (Standard and up), and every report is still yours: open Ledger & Reporting → Insights → Reports, and click any statement for its full table with Export and Print.",
        "At month end, close the month: Settings (the gear) → STELLA → Period Close (STELLA Standard and up).",
        "See or change your STELLA plan: click your name at the top right, then Plan & Pricing. The STELLA card shows Free or your plan, See paid plans, and on a paid plan Move to STELLA Free.",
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
