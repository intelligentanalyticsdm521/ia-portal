// inboxWords — the plain-language lines of Ledger & Reporting > Ledger Inbox (7 Dec 2026).
//
// Brandon, 7 Dec money-loop walk: "I don't understand what I'm doing here ... If I'm confused clients will
// be confused. What are we trying to do here." The page now says what it is for, in words a person with no
// accounting background can follow, and each row's buttons say what they do.
export const INBOX_WORDS = {
  purposeTitle: "What this page is for",
  purpose: "Your bank sends every dollar in and out. Tell IDA what each one was for (fuel, payroll, a customer paying you, moving money between your accounts) so your profit and tax numbers are right.",
  howTitle: "For each line, pick one:",
  how: [
    "Type what it was for in the box (try fuel, rent or payroll) and press Categorize.",
    "Personal: not a business cost, so it stays out of your books.",
    "A line IDA already guessed says so: press Categorize to agree, or pick something else.",
  ],
  categorizeTitle: "Files this line under the category you picked, so it counts in your profit and tax numbers",
  categorizeFirst: "Pick what it was for first (type fuel, rent, payroll…)",
  personalTitle: "This is personal: take it out of your business books",
  subtitle: "Your bank's new lines wait here until you say what each one was for.",
} as const;

/**
 * A line in a month the owner closed (D-CODEX-INBOX-MATCH-CLOSED-MONTH, 7 Dec 2026): said on the row, up
 * front, in place of buttons that would be refused. `month` is "November 2026".
 */
export const CLOSED_MONTH_WORDS = {
  note: (month: string) => `${month || "This month"} is closed, so this line is locked.`,
  what: "Reopen it in Month end to match or categorize it; closing it again afterwards is one click.",
  button: "Open Month end",
  /** Row hint when the closed line also has a match hint: the match waits too. */
  title: "A closed month cannot be changed. Reopen it in Month end first.",
} as const;
