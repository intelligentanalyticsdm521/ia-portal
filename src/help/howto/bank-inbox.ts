import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "bank-inbox",
  group: "stella",
  title: "Connect your bank and clear the Inbox",
  short: "Connect bank and clear the Inbox",
  answer:
    "Your bank and card lines come into STELLA by themselves once an account is connected, and wait in the Inbox until you say what each one is. The Inbox lives in {path}. That page lists every line waiting for a category, with STELLA's guess beside it.",
  learn: "To learn how to connect and clear it:",
  path: ["Ledger & Reporting", "Ledger", "Inbox"],
  open: { label: "Open the Inbox", route: "/app/services/stella_ledger_inbox" },
  tour: ["stella.stella_settings_bank", "stella.stella_ledger_inbox"],
  selfGuided: ["stella.stella_ledger_inbox"],
  asks: [
    "how do I connect my bank",
    "how do I categorize transactions",
    "how do I clear the inbox",
    "link my credit card",
    "bank feed",
    "mark a charge personal",
    "approve suggestions",
    "match a deposit to payments",
    "categorize many transactions at once",
    "where are my bank transactions",
    "my personal card for business",
  ],
  minutes: 6,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "Connecting an account lets STELLA pull its balances and transactions by itself. Every new line lands in the Inbox, where you give it a category (where it shows on your profit and loss) or mark it Personal (out of your business books). An empty Inbox says Inbox zero.",
        "Connecting happens on your bank's own sign-in page, which only you can do. This How To explains the button; the Tour and Self Guided never press it.",
      ],
    },
    {
      heading: "Connect a bank or card",
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts.",
        "Click Connect a bank or card. Your bank's own secure sign-in opens; sign in there. Your sign-in details go to your bank, never to STELLA.",
        "Back on the page, Connected accounts shows the bank and the accounts behind it. In your books switches each account on or off.",
        "A personal card you also use for business? Switch on Personal card: business use on it. Its new charges arrive marked needs reimbursement and add up in Owed to you.",
        "Sync now pulls the latest lines; Disconnect stops new lines coming in.",
        "If Connect a bank or card is grayed out, connecting isn't switched on for your account yet. Bring lines in from a statement instead: Ledger & Reporting → Ledger → Inbox → + Record → Import a statement.",
        "On STELLA Free there is no Connect a bank or card: the page shows Free plan, Import a statement and Add automatic bank sync (a monthly add-on: one bank login, every account behind it; it reads Coming soon until it can be bought). Automatic bank sync is included with STELLA Standard and up; Compare plans opens Plan & Pricing.",
      ],
    },
    {
      heading: "Clear the Inbox",
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox.",
        "On a line, type in the category box under Quick categorize and pick the category that fits. What we think shows STELLA's guess.",
        "Click Categorize. The line is booked and leaves the Inbox.",
        "Not a business cost? Click Personal on the line. It comes out of your business books, with Undo if you slip.",
        "If What we think is right on many lines, click Approve all suggestions to apply every guess at once.",
        "Many lines of the same kind: click Bulk assign, tick the lines (shift-click picks everything between two), then assign one category or mark them all personal.",
        "Click a line to open it: fix the date, add a memo, or flag it as paid personally.",
        "A deposit that is customer payments already in your books (OLIVER payments land by themselves): open it, under Already in your books? click Find the payments, tick them and click Match, so the income is counted once.",
        "A transfer that paid you back for business costs on your personal card: open it, under A reimbursement to you? click Find the lines, tick them and click Match. Undo match puts it back.",
        "A payroll service's debit (its net pay or taxes): open it; when it reads This looks like your payroll paid (a date), click Match to payroll so it clears Payroll Liabilities and the wages count once (Not this hides it).",
        "Keep going until the Inbox says Inbox zero.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Edit categories, at the top of the Inbox, opens your Chart of Accounts to rename or add a category.",
        "A category picked by mistake can be changed: open the line on Ledger & Reporting → Ledger → Transactions.",
        "Clearing the Inbox once a week keeps every report current.",
        "The Inbox works the same on every plan, STELLA Free included: lines from an imported statement land there just like lines from a connected bank.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: disconnect a bank or card",
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts.",
        "Under Connected accounts, find the bank and press Disconnect. New lines stop coming in from it.",
        "Lines already in your books stay. To leave one account out of your books but keep the bank connected, switch its In your books off instead.",
        "To connect it again later, press Connect a bank or card and sign in at your bank.",
      ],
    },
    {
      heading: "Troubleshooting: bank lines not coming in",
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts and press Sync now on the bank. New lines land in Ledger & Reporting → Ledger → Inbox.",
        "If the bank asks you to sign in again, or no lines come for days, press Disconnect on that bank, then Connect a bank or card and sign in at your bank again. Banks end the link every so often, and a fresh sign-in fixes it.",
        "Check that the account's In your books switch is on: an account switched off brings nothing in.",
        "Missing a stretch of lines? Bring them in from a statement: Ledger & Reporting → Ledger → Inbox → + Record → Import a statement.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
