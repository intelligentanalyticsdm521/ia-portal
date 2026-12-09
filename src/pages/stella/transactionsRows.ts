// transactionsRows.ts - every row of the range, 200 a request (19 Oct 2026).
// Brandon, 19 Oct 2026: "I have the date range set to all time ... nothing
// before August shows up." The server answers 50 rows unless asked (200 at
// most), and the search box only looks through what is on the page. The page
// now reads the whole range, 200 a request, until a request comes back short.
export const TXN_PAGE = 200;

/** Accounts that mean "not sorted yet": the Uncategorized placeholder, a suspense account, Ask my accountant. */
const PLACEHOLDER_ACCOUNT = /^\s*(uncategori[sz]ed.*|.*suspense.*|ask\s+(my|your)\s+accountant.*)$/i;
/**
 * The status word a line shows (Codex 8 Dec 2026, Shell Oil: the register said "categorized" beside an account of
 * "Uncategorized"). A line is only "categorized" when it has a real account: no account, or a placeholder account,
 * reads "needs categorization", whatever the stored status says. Every other status is shown as it is. PURE.
 */
export function shownStatus(status: string | null | undefined, coaAccountId: string | null | undefined, accountName: string | null | undefined): string {
  const s = status || "needs_categorization";
  if (s !== "categorized") return s;
  if (!coaAccountId) return "needs_categorization";
  if (accountName && PLACEHOLDER_ACCOUNT.test(accountName)) return "needs_categorization";
  return s;
}
/**
 * One meaning of "needs review" for Transactions and the Inbox (Codex 8 Dec 2026: Inbox said nothing needed review
 * while two lines read "needs categorization" under Transactions > All): a line the register shows as needing a
 * category, or one that is flagged. Void and personal lines never count. PURE.
 */
export function needsReviewLines<T extends { status: string | null; coa_account_id: string | null }>(rows: readonly T[], nameOf: (id: string) => string | undefined): T[] {
  return rows.filter((r) => {
    if (r.status === "void" || r.status === "personal") return false;
    if (r.status === "flagged") return true;
    return shownStatus(r.status, r.coa_account_id, r.coa_account_id ? nameOf(r.coa_account_id) : undefined) === "needs_categorization";
  });
}
/** Where the Inbox sends the owner for those lines: all time, the "Needs a category" pill on. */
export const NEEDS_REVIEW_ROUTE = "/app/services/stella_ledger_transactions?needs=1&range=all_time";
/**
 * The Inbox's empty state (Codex base-structure r2, fuel-line-category): what it says and whether it offers the way on.
 * `n` is how many lines Transactions shows as needing a category.
 */
export function inboxEmptyWords(n: number): { title: string; description: string; button: string | null } {
  if (n > 0) return {
    title: `Nothing new here. ${n} ${n === 1 ? "line still needs" : "lines still need"} a category`,
    description: "The queue is empty, but Transactions still shows these lines as needing a category.",
    button: "Open lines that need a category",
  };
  return { title: "Nothing new here, and no lines need a category", description: "Every line has a category. New transactions from bank feeds, receipts and recurring templates queue up here for a quick categorize.", button: null };
}
export const TXN_MAX_ROWS = 10000;
export async function readAllRows<T>(page: (offset: number) => Promise<T[] | null | undefined>): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; offset < TXN_MAX_ROWS; offset += TXN_PAGE) {
    const got = (await page(offset)) || [];
    all.push(...got);
    if (got.length < TXN_PAGE) break;
  }
  return all;
}
