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
      asks: ["connect my bank", "link my credit card account", "where do I find my bank accounts"],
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
      asks: ["remove a bank account", "unlink my bank"],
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
    // 17 Nov 2026 (the bank written from the code): every control on Bank and card accounts and the Inbox.
    // Words read from pages/stella/StellaBankPage.tsx, StripeMoneyCard.tsx, StellaLedgerInboxPage.tsx,
    // InboxBulkBar.tsx, MatchPanel.tsx, matchWords.ts and TransactionDetailModal.tsx.
    {
      heading: "Steps: reconnect a bank or card that stopped syncing",
      asks: ["how do I reconnect my bank", "my bank connection expired", "relink my bank account"],
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts.",
        "Under Connected accounts, press Sync now on the bank first. If new lines come in, the link is fine.",
        "There is no Reconnect button for a bank. To link it again, press Disconnect on that bank and confirm (Keep it connected backs out). Everything already in your books stays.",
        "Press Connect a bank or card and sign in at your bank again. The accounts behind the login show after the first sync.",
        "If the page says The bank sent you back, but the connection had expired, press Connect a bank or card and start again.",
      ],
    },
    {
      heading: "Steps: pull the latest bank lines now (Sync now)",
      asks: ["how do I refresh my bank transactions", "re-sync my bank", "force a bank sync"],
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts.",
        "Under Connected accounts, find the bank and press Sync now. The line under the bank's name says Last synced and when, or Not synced yet: balances land after first sync.",
        "New lines land in Ledger & Reporting → Ledger → Inbox, waiting for a category.",
        "A connected bank syncs by itself; Sync now is for when you want today's lines right away.",
      ],
    },
    {
      heading: "Steps: choose which accounts come into your books (In your books)",
      asks: ["how do I leave one bank account out of my books", "stop a personal account coming in", "pick which accounts to bring in"],
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts.",
        "Under Connected accounts, each bank lists the accounts behind that login. Each account has its own In your books switch.",
        "Switch In your books off to leave that account out. Its uncategorized lines leave the Inbox, lines you already categorized stay, and nothing new comes in from it. The account then reads out of your books.",
        "Switch it back on to bring the account in again. Its new lines come in from the next sync.",
        "The bank stays connected either way. To stop the whole bank, press Disconnect instead.",
      ],
    },
    {
      heading: "Steps: mark a personal card you also use for business",
      asks: ["I use my own credit card for business", "turn on personal card business use", "how do I get paid back for charges on my personal card"],
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts.",
        "Under Connected accounts, find the card and switch on Personal card: business use. The switch saves at once.",
        "From then on its new charges arrive marked needs reimbursement and add up in Owed to you on Ledger & Reporting → Ledger → Overview. Lines already imported are not changed.",
        "A charge on that card that was purely personal: open Ledger & Reporting → Ledger → Inbox and press Personal on the line, so it leaves your books.",
        "When you pay yourself back, open the line on Ledger & Reporting → Ledger → Transactions and press Mark reimbursed.",
      ],
    },
    {
      heading: "Steps: mark a bank line personal, or put it back in your books",
      asks: ["how do I mark a transaction as personal", "take a personal charge out of my books", "I marked something personal by mistake"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox.",
        "Press Personal on the line. It comes out of your business books and every report, and the note at the top has Undo to put it straight back in the Inbox.",
        "For many lines, press Bulk assign, tick them, and press Mark personal. Money-in lines are left as they are.",
        "For a line that is already categorized, open Ledger & Reporting → Ledger → Transactions, click the line and press This is a personal expense.",
        "To bring one back later, open Ledger & Reporting → Ledger → Transactions, click the Personal chip above the list to show the lines you took out, click the line and press Add back to business books.",
      ],
    },
    {
      heading: "Steps: categorize many bank lines at once (Bulk assign and Approve all suggestions)",
      asks: ["how do I categorize a lot of transactions at once", "bulk categorize my bank lines", "approve all the suggested categories"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox.",
        "To accept every guess in the What we think column in one press, click Approve all suggestions.",
        "To give many lines one category, click Bulk assign. Tick the lines, or click a line and shift-click another to pick everything between. The bar says how many are selected.",
        "Pick the category in the bar and press Assign to this category (it names how many). Clear unticks everything and Done leaves bulk mode.",
        "If some lines did not go through, the bar says how many and why, with Try again.",
      ],
    },
    {
      heading: "Steps: match a bank deposit to an invoice payment already in your books",
      asks: ["how do I match a deposit to an invoice", "my deposit is counted twice as income", "match a bank line to a customer payment"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox and click the deposit to open it.",
        "Under Already in your books? press Find the payments. It lists the customer payments booked in the 45 days before the deposit that are not matched yet. Payments taken through Invoicing & Administration land in your books by themselves, so the deposit is only the bank's side of them.",
        "Tick the payments this deposit banked. The line under the list says when the ticked total matches the deposit; a small shortfall is booked as card processing fees.",
        "Press Match. The income is counted once. Undo match puts the line back.",
        "Nothing listed? The invoice has no payment recorded yet. Mark the invoice paid in Invoicing & Administration → Billing → Invoices first, then come back and match.",
        "Stripe payouts are matched to their payments by themselves: see Stripe: fees and payouts on Settings (the gear) → STELLA → Bank and card accounts.",
      ],
    },
    {
      heading: "Steps: match a bank line to a bill you paid (what exists today)",
      asks: ["how do I match a bank line to a bill", "link a payment to a vendor bill", "my bill payment shows twice"],
      steps: [
        "Open Ledger & Reporting → Bills, Assets & Budgets → Bills, open the bill and use Pay this bill: the Amount, Paid on, the account under From and a Check / reference. That is how a bill is cleared. The Inbox has no Match to a bill button today.",
        "The Inbox only matches three things: a deposit to customer payments (Already in your books?), a transfer that paid you back (A reimbursement to you?) and a payroll service's debit (Match to payroll).",
        "To check that the bank's lines and your books agree, open Ledger & Reporting → Ledger → Accounting → Bank Reconciliation, import the statement and press Match automatically. It pairs each statement line with a transaction of the same amount within three days, and leaves anything it is unsure of for you.",
      ],
    },
    {
      heading: "Steps: rules and suggestions for bank lines (what exists today)",
      asks: ["how do I make a rule for bank transactions", "auto categorize a vendor every time", "where are my bank rules"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox. There is no page of bank rules to write or edit today. STELLA learns from what you do instead.",
        "Each time you categorize a line or mark it Personal, STELLA remembers it. The next line like it arrives with a guess in the What we think column, and the reason under it.",
        "Press Categorize to accept a guess on one line, or Approve all suggestions to accept every guess at once. To teach it something different, pick another category on the line and press Categorize.",
        "For money that moves on a schedule (rent, software, insurance), use a recurring template: Ledger & Reporting → Ledger → Transactions, the Recurring tab.",
      ],
    },
    {
      heading: "Steps: search and filter the Inbox",
      asks: ["how do I find a line in the inbox", "show only uncategorized lines", "what does flagged mean in the inbox"],
      steps: [
        "Open Ledger & Reporting → Ledger → Inbox.",
        "Type in Search by counterparty or description to find a line by who it was or what the bank called it.",
        "The tabs above the list are All, Uncategorized and Flagged. Click one to see only those lines; All shows everything again.",
        "No inbox rows match your search means nothing fits what you typed: clear the search box. Inbox zero means there is nothing left to review.",
      ],
    },
    {
      heading: "Steps: bring Stripe fees and payouts into your books",
      asks: ["where are my stripe fees in my books", "match a stripe payout to my bank", "pull fees and payouts from stripe"],
      steps: [
        "Open Settings (the gear) → STELLA → Bank and card accounts and scroll to the Stripe: fees and payouts card. It is for the card payments your customers make through Invoicing & Administration; it is not a bank connection and it is not where you connect Stripe.",
        "Press Pull fees and payouts from Stripe once. It brings in the year so far; after that new payments and payouts arrive on their own (the card says Syncs by itself).",
        "Each payment stays in your books at the full amount, Stripe's fee is booked to Bank & Merchant Fees, and when the payout reaches your bank the deposit line is matched to those payments by itself.",
        "Payouts waiting for their bank line lists payouts Stripe has sent that your bank feed has not shown yet.",
        "To connect Stripe itself, open Settings (the gear) → OLIVER → Business Setup and use Connect Stripe under Payments: Stripe Connect. How often Stripe pays out to your bank is on Account menu (top right) → Business settings → Plan & Pricing, under Payments & payouts.",
      ],
    },
  ],
};
