// lib/paging.ts — the one paging pattern (BASE-6, design decisions 28 Nov 2026):
// Previous / "1-25 of 40" / Next, right-aligned. The words match OLIVER
// Invoices' pager (lib/invoiceList.ts invoicePageLabel), the reference.

/** "26-50 of 112"; null when everything fits on one page (no pager then). */
export function pageRangeLabel(page: number, total: number, perPage: number): string | null {
  if (total <= perPage) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  return `${from.toLocaleString()}-${to.toLocaleString()} of ${total.toLocaleString()}`;
}

/** The last page there is (1 when the list is empty). */
export function lastPage(total: number, perPage: number): number {
  return Math.max(1, Math.ceil(total / perPage));
}

/** The rows one page shows, for a list that is all in memory. A page past the end shows the last one. */
export function pageSlice<T>(rows: T[], page: number, perPage: number): T[] {
  const p = Math.min(Math.max(1, page), lastPage(rows.length, perPage));
  return rows.slice((p - 1) * perPage, p * perPage);
}
