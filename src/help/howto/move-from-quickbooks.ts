import type { HelpTopic } from "./types";

// Move from QuickBooks (approved by Brandon 18 Nov 2026 with every question on its Recommended answer;
// walks/MOCKUP_QUICKBOOKS_SWITCH_2026-11-17.html, scopes-and-research/SCOPE_QUICKBOOKS_SWITCH_2026-11-17.md).
// Words read 18 Nov 2026 from src/pages/stella/accounting/MoveFromQuickBooks.tsx and moveQboWords.ts,
// and oliver-api lib/qboMove.js. Tour: Accounting's Move from QuickBooks stops (journeys/content/
// stellaPages.ts stella_ledger_accounting) and Contacts' Import (oliverPages.ts oliver_contacts).
// Self Guided: Accounting's, which opens the tab, reads the steps and Copy steps, and leaves before
// Bring it all in (nothing comes over in practice).
export const TOPIC: HelpTopic = {
  id: "move-from-quickbooks",
  group: "stella",
  title: "Move your books from QuickBooks Online",
  short: "Move from QuickBooks",
  answer:
    "Move from QuickBooks brings your accounts, customers, vendors, products, open invoices, unpaid bills and balances over from QuickBooks Online in one pass, then checks that your books in IDA match QuickBooks. It lives in {path}, the first tab. You pick the day your books start in IDA, drop the reports QuickBooks gives you, check what will happen, press Bring it all in, and see whether the totals match. Every plan, Free included. A business with Invoicing & Administration and no Ledger & Reporting moves its customers, products and open invoices from Contacts, Import.",
  learn: "To learn how to move over:",
  path: ["Ledger & Reporting", "Ledger", "Accounting"],
  open: { label: "Open Move from QuickBooks", route: "/app/services/stella_ledger_accounting?tab=move" },
  tour: ["stella.stella_ledger_accounting", "oliver.oliver_contacts"],
  selfGuided: ["stella.stella_ledger_accounting"],
  asks: [
    "move from quickbooks",
    "switch from quickbooks",
    "import from quickbooks",
    "bring my quickbooks data over",
    "can I bring my data from quickbooks",
    "leave quickbooks",
    "quickbooks online export",
    "import my chart of accounts from quickbooks",
    "import my customers from quickbooks",
    "import open invoices",
    "import unpaid bills",
    "do my books match quickbooks",
    "undo the quickbooks import",
    "start reminders on carried over invoices",
  ],
  minutes: 15,
  updated: "2026-11-18",
  sections: [
    {
      heading: "What it is",
      text: [
        "One page that brings a QuickBooks Online business over in the right order: the chart of accounts, customers, vendors, products and services, the invoices customers still owed, the bills you still owed, every balance, what you paid contractors this year, and (if you like) your past invoices. Then it checks that IDA equals QuickBooks.",
        "One date drives everything: the day your books start in IDA. Everything dated before it comes over as an opening balance or as history; everything on or after it is a normal IDA record. Each QuickBooks report is run as of the day before.",
        "It is on every plan, Free included. Nothing comes over until you press Bring it all in, and Undo the move takes back what nothing uses yet.",
      ],
      asks: ["what does move from quickbooks bring over", "is moving from quickbooks free"],
    },
    {
      heading: "Pick the day your books start in IDA",
      text: [
        "Under When do your books start in IDA?, set Books start on. Pick the first day of the month after the last month you reconciled in QuickBooks; the page suggests the first day of this month.",
        "The line beside it names the day before, which every QuickBooks report is run as of. Starting on 1 January keeps a whole year in QuickBooks; any other day brings this year's income and expense so far over too.",
      ],
      asks: ["what date should my books start in ida", "which start date should I pick", "what is the cutover date"],
    },
    {
      heading: "Steps: move from QuickBooks: export the reports and bring them in",
      steps: [
        "Open Ledger & Reporting → Ledger → Accounting and click the Move from QuickBooks tab (or press Move from QuickBooks on the line at the top of Finish setting up on the Dashboard).",
        "Set Books start on (above).",
        "Under Get these files from QuickBooks Online, follow each row's clicks in QuickBooks: Account List, Customer Contact List, Vendor Contact List (tick the address and 1099 columns), Product/Service List, Open Invoices, Unpaid Bills, Trial Balance, the 1099 Transactions detail report (only if you pay contractors) and the Invoice List (optional). Export each to Excel. Copy steps puts the whole list on your clipboard.",
        "Drop all the files on Drop all your files here, or click Choose files. Excel or CSV, in any order: IDA works out which is which.",
        "Click Bring it all in once you have read the check. It runs once, however many times it is clicked.",
      ],
      asks: ["how do I move my books from quickbooks", "switch from quickbooks to ida", "how do I switch from quickbooks", "leave quickbooks for ida", "which reports do I export from quickbooks online", "bring my quickbooks data into ida"],
    },
    {
      heading: "A file you dropped says Look: check the files",
      steps: [
        "Every file is read and checked at once and nothing is written. Each row says Your file, We read it as, What will happen, and Ready or Look.",
        "A row marked Look opens by itself. For a column IDA could not place, pick where it goes: Tags, Notes or Not used. Rows that cannot come over are listed with the reason.",
        "To see a file the way IDA read it, click See the first 20 rows as we read them. A file dropped by mistake: Remove this file. A file read as the wrong report: click We read it as and pick what it is.",
        "To change the start date, click Change date.",
      ],
      asks: ["a file I dropped says look", "a column we could not place", "it read my file as the wrong report", "remove a file from the move"],
    },
    {
      heading: "Your bank on the switch day: checks and deposits that had not cleared",
      steps: [
        "On the check, under Your bank on (the day before your start date), type your bank statement's ending balance for that day.",
        "Add each check or deposit that had not cleared the bank by then, with + Add a line, or Paste from the report (QuickBooks: Reports, Reconciliation Reports; it cannot export). A check is a negative amount, a deposit a positive one.",
        "The line under it says whether your books plus those items equal your statement. When they do, your first bank reconciliation in IDA will tie.",
      ],
      asks: ["where do I put checks that had not cleared the bank when I switched", "uncleared checks from quickbooks", "my statement balance does not match my quickbooks balance"],
    },
    {
      heading: "What Bring it all in does",
      text: [
        "Your QuickBooks accounts come in with the names you and your accountant know; IDA's own built-in accounts (cash, receivables, payables and the like) take QuickBooks' name for the same account, and starter accounts nothing uses are switched off, not deleted.",
        "Open invoices and unpaid bills come over as carried over: each keeps its QuickBooks number and date, counts once in what customers owe and what you owe, and a payment on one clears it instead of counting as new income.",
        "In the middle of a year, this year's income and expense so far come over as one entry dated the day before the start date, so this year's Profit and Loss is whole. Past invoices dated before the start date stay history on each customer, never income.",
      ],
      asks: ["will my open invoices from quickbooks be counted twice", "mid year switch from quickbooks", "what happens to my quickbooks chart of accounts"],
    },
    {
      heading: "Do the totals match QuickBooks?",
      steps: [
        "Read the checks: What customers owe you, What you owe suppliers, Every account, Bank and Lists. Each says Matches, or lists both figures.",
        "If a difference has a reason, click Mark the difference explained, write why, and click Save. Your accountant reads the note.",
        "For your accountant: an Opening Balance Equity amount comes over as it was; accountants usually put it into Retained Earnings. Give your accountant access opens Team Access.",
        "What came over lists accounts, customers, vendors, products, the carried-over invoices and bills, the opening balances and the invoice history, each with a link to where it lives.",
      ],
      asks: ["do my books match quickbooks after the move", "the totals do not match quickbooks", "mark a difference explained"],
    },
    {
      heading: "Carried-over invoices: start chasing them",
      steps: [
        "Reminders are off for the invoices carried over from QuickBooks, so no reminder email goes until you say so. Your customers can pay them through IDA's pay link from day one.",
        "On the Move from QuickBooks tab, under the carried-over invoices, click Start reminders for these. From then on they are chased like any other late invoice.",
      ],
      asks: ["how do I start reminders on the invoices I carried over", "why is IDA not chasing my carried over invoices", "start chasing the invoices I carried over from quickbooks"],
    },
    {
      heading: "Undo it: take back what came over",
      steps: [
        "On the Move from QuickBooks tab, click Undo the move and confirm.",
        "It removes what came over that nothing else uses yet, and lists what it kept and why (for example an invoice a customer has already paid in IDA). It is there until the start date's month is closed.",
      ],
      asks: ["how do I undo the move from quickbooks", "take back the quickbooks import", "start the move over"],
    },
    {
      heading: "Invoicing only: bring your QuickBooks customers over",
      text: [
        "A business with Invoicing & Administration and no Ledger & Reporting moves its customers, products and services, and open invoices. The other QuickBooks files are named and left out with the reason.",
      ],
      steps: [
        "Open Invoicing & Administration → Customers → Contacts and click Import (top right, beside + New customer).",
        "Under Which system are you coming from?, pick QuickBooks Online, then press Move from QuickBooks on the line that appears. (The Dashboard's Moving from QuickBooks? line opens the same page.)",
        "Follow the steps above. There is no bank card; the totals are What customers owe you and Lists.",
      ],
      asks: ["I only have invoicing, can I bring my quickbooks customers over", "move from quickbooks without ledger and reporting", "import quickbooks customers into invoicing"],
    },
    {
      heading: "Import from Wave, Jobber or Housecall Pro, one list at a time",
      steps: [
        "Open Invoicing & Administration → Customers → Contacts and click Import.",
        "Pick Customers, Jobs or Invoices, pick the system you are coming from (Wave, Jobber, Housecall Pro, or Something else to match the columns yourself), choose the CSV file, check the preview, click Check without importing, then Import.",
        "Under Past imports, the Books column says what an invoice file did to your books. With a start date set, Bring N dated after your start date into your books brings only invoices dated on or after it; older ones are history, not income.",
      ],
      asks: ["how do I import invoices from jobber", "import from wave", "import from housecall pro", "bring past invoices into my books"],
    },
    // 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER, the bank written from the code): "how do I disconnect
    // quickbooks" was answered with "Do the totals match QuickBooks?". Read from MoveFromQuickBooks.tsx (files only,
    // Undo the move) and pages/oliver/QuickBooksCard.tsx + lib/quickbooksConnection.ts (the one live connection:
    // Settings > OLIVER > Business Setup, one direction, Connect / Reconnect QuickBooks, Sync now, Disconnect).
    {
      heading: "Steps: is QuickBooks connected to your books? (what exists today)",
      asks: ["is quickbooks connected to my books", "does ida sync with quickbooks", "do I need to disconnect quickbooks after the move"],
      steps: [
        "Open Ledger & Reporting → Ledger → Accounting and click the Move from QuickBooks tab. That tab is the only QuickBooks thing in your books, and it is not a connection: you export reports from QuickBooks Online as files and bring them in one time. Ledger & Reporting never signs in to QuickBooks, so in your books there is nothing to connect, disconnect, reconnect or sync.",
        "To take the move back, click Undo the move on that tab and confirm. It removes what came over that nothing else uses yet (the opening balances, the carried-over invoices and bills nobody has paid in IDA, and the customers, vendors, products and accounts nothing uses) and lists what it kept and why. It is there until the start date's month is closed.",
        "To stop using it, there is nothing to switch off: once the files are in, nothing runs again, and the move never changes or closes anything in QuickBooks.",
        "The one live QuickBooks connection is on the invoicing side, for a business that keeps its accountant on QuickBooks. Open Settings (the gear) → OLIVER → Business Setup and find the Accounting: QuickBooks Online card. It sends your customers, invoices, payments and refunds to QuickBooks, one direction only: nothing in QuickBooks comes back, and estimates, your chart of accounts and your bank feed are never sent.",
        "On that card, Connect QuickBooks signs you in to QuickBooks to choose the company. While the card says Not available yet, the button is grayed out and nobody can connect yet. Once it says Connected: Sync now sends what is waiting, Reconnect QuickBooks shows when the card says Needs reconnect, and Disconnect stops new customers, invoices, payments and refunds going to QuickBooks. Nothing already in QuickBooks is removed.",
      ],
    },
    {
      heading: "Steps: see what came over from QuickBooks, and where it lives now",
      asks: ["where did my quickbooks customers go", "what came over from quickbooks", "where are the invoices I moved from quickbooks"],
      steps: [
        "Open Ledger & Reporting → Ledger → Accounting and click the Move from QuickBooks tab. After Bring it all in, the page opens on 4 Do the totals match?",
        "Read What came over: one row per file, with how many were Added, Matched and Left out, and a link under Where to see it.",
        "The links go to where each thing lives now: Chart of Accounts for accounts, Contacts for customers, Vendors & Customers for vendors, Products & Services for products, Invoices for the open invoices that were carried over, Bills for the unpaid bills, and Opening Balances for the balances.",
        "Click The (number) left out on a row to see which rows did not come over, each with its reason.",
      ],
    },
  ],
};
