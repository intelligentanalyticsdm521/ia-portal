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
