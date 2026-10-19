// transactionsRows.ts - every row of the range, 200 a request (19 Oct 2026).
// Brandon, 19 Oct 2026: "I have the date range set to all time ... nothing
// before August shows up." The server answers 50 rows unless asked (200 at
// most), and the search box only looks through what is on the page. The page
// now reads the whole range, 200 a request, until a request comes back short.
export const TXN_PAGE = 200;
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
