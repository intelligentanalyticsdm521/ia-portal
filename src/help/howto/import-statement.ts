import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "import-statement",
  group: "stella",
  title: "Import a bank statement",
  short: "Import a statement",
  answer:
    "Importing a statement brings a month of bank or card lines in from a file, for an account that isn't connected or for months before the connection. The import is under + Record on {path}, and takes the PDF statement itself or a CSV or OFX/QFX export. The lines land in the Inbox, ready to categorize.",
  learn: "To learn how to import one:",
  path: ["Ledger & Reporting", "Ledger", "Inbox"],
  open: { label: "Open the Inbox", route: "/app/services/stella_ledger_inbox" },
  tour: ["stella.stella_ledger_inbox", "stella.stella_ledger_accounting"],
  selfGuided: ["stella.stella_dashboard"],
  asks: [
    "how do I import a bank statement",
    "upload a statement pdf",
    "how do I upload a statement",
    "import a csv from my bank",
    "import an ofx file",
    "bring in last year's bank lines",
    "my bank won't connect",
    "add old transactions",
    "bank reconciliation",
    "import a credit card statement",
    "how do I get bank data into stella free",
    "stella free bank",
  ],
  minutes: 4,
  updated: "2026-11-13",
  sections: [
    {
      heading: "What it is",
      text: [
        "Your bank lets you download each month's statement: the PDF itself, or a CSV or OFX/QFX file. Importing one reads every line into STELLA. You see a preview first, nothing is written until you press Import, and importing the same file twice adds nothing.",
        "On STELLA Free this is how your bank data comes in, as often as you like, at no cost. Settings (the gear) → STELLA → Bank and card accounts has an Import a statement button too. Automatic bank sync comes with STELLA Standard and up, or as a monthly add-on on Free.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Download the statement from your bank's website: the PDF, or a CSV or OFX/QFX export.",
        "Open Ledger & Reporting → Ledger → Inbox and click + Record.",
        "Click Import a statement.",
        "Under Which account is this file from?, click My business bank account, or A personal card I use for business.",
        "For a bank account, pick the ledger account that stands for it (your main checking is Cash: Operating).",
        "Leave Layout on Auto unless the preview reads the file wrong.",
        "Click Choose the file and pick the statement.",
        "Check the preview: Lines, Money in, Money out and Would import, plus any lines Already there or In a closed month. Pick another file starts over.",
        "Click Import (it names how many lines). The lines go into the Inbox.",
        "Click Import another month for the next statement, or close the window and clear the new lines in the Inbox.",
      ],
    },
    {
      heading: "Reconcile against a statement",
      steps: [
        "Open Ledger & Reporting → Ledger → Accounting → Bank Reconciliation.",
        "Under Import a bank statement (CSV), leave Layout on Detect automatically and click Choose a CSV (it reads Choose a CSV or OFX/QFX/QBO file when those layouts are offered) and pick the file.",
        "Check the preview (Rows, Money in, Money out, Would import). If money in and money out are the wrong way round, pick a different Layout.",
        "Click Import (it names how many lines). What the bank says then lists each bank line, and marks the ones not in your books yet.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A connected bank only sends about three months of history, so import older statements to catch up a year, oldest month first.",
        "The PDF statement can only be read by Import a statement on the Inbox; the Bank Reconciliation card takes a CSV.",
        "Lines in a month you already closed are skipped; reopen the month under Settings (the gear) → STELLA → Period Close first if you need them.",
      ],
    },
    // 17 Nov 2026 (the bank written from the code). Words read from pages/stella/ImportStatementModal.tsx,
    // importStatementWords.ts and accounting/BankStatementImport.tsx.
    {
      heading: "Steps: when a statement will not import or reads wrong",
      asks: ["my statement says nothing to import", "the import has money in and money out backwards", "the statement file could not be read"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox, click + Record, then Import a statement, and choose the file again to see the preview.",
        "Every line in this file is already in your books: the file was imported before, so there is nothing to add. Importing the same file twice never doubles anything.",
        "Every line falls in a closed month: reopen the month on Settings (the gear) → STELLA → Period Close, then import again.",
        "No line could be read, or Money in and Money out are the wrong way round: change Layout from Auto to the one that fits your bank and look at the preview again. Pick another file starts over.",
        "The preview counts Lines, Would import, Already there, In a closed month and Could not read. Nothing is written until you press Import.",
        "A scanned PDF that will not read: download the statement from your bank as CSV or OFX/QFX instead and import that.",
      ],
    },
    {
      heading: "Steps: import a statement for a personal card you use for business",
      asks: ["import my personal credit card statement", "upload a statement for my own card", "bring in business charges from my personal card"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox, click + Record, then Import a statement.",
        "Under Which account is this file from?, click A personal card I use for business.",
        "Click Choose the file, pick the statement and check the preview. Lines marked pay back will arrive as needs reimbursement.",
        "Click Import. In the Inbox, give each business charge a category, and press Personal on the charges that were your own so they leave your books.",
        "The business charges add up under Owed to you until you mark them reimbursed on Ledger & Reporting → Ledger → Transactions.",
      ],
    },
    {
      heading: "Steps: which import do you need (bank statement, QuickBooks, chart of accounts, payroll, contacts)",
      asks: ["how do I import my data", "where do I import a file", "import a spreadsheet into my books"],
      steps: [
        "A bank or card statement (PDF, CSV, OFX or QFX): open Ledger & Reporting → Ledger → Inbox, click + Record, then Import a statement.",
        "Everything from QuickBooks Online at once (accounts, customers, vendors, products, open invoices, unpaid bills and balances): open Ledger & Reporting → Ledger → Accounting and click the Move from QuickBooks tab.",
        "Only a list of accounts from QuickBooks, Xero or a spreadsheet: open Ledger & Reporting → Ledger → Chart of Accounts and click Import.",
        "Starting balances from a trial balance file: on Ledger & Reporting → Ledger → Accounting, the Opening Balances tab has Import a trial balance.",
        "A payroll report from Gusto, ADP or another service: open Ledger & Reporting → Payroll → Payroll runs and click Import a report.",
        "A list of people to market to is not a books import: that is CRM & Marketing → CRM → Contacts. Customers, jobs or invoices from Wave, Jobber or Housecall Pro come in on Invoicing & Administration → Customers → Contacts, with Import.",
      ],
    },
  ],
};
