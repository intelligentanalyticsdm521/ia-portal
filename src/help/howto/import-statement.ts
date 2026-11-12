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
        "For a bank account, pick the ledger account that stands for it (your main checking is Cash — Operating).",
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
  ],
};
