/**
 * OLIVER > Invoices: what the list asks the server for, and the numbers above it.
 *
 * 13 Nov 2026 (video series, batch 2): a business with 2,240 invoices saw 25
 * rows and "Overdue $0" while Reminders said 15 late ($4,080). The page fetched
 * `/invoices` once (the API's first page of 25) and totalled THAT page in the
 * browser, and called an invoice late only when its status was 'sent', so a
 * 'past_due' or 'partially_paid' invoice never was.
 *
 * Now: the list pages on the server (status pill, search, page of 100), the
 * cards and pill counts come from `/invoices/summary` (the whole business,
 * oliver-api lib/invoiceList.js), and "late" is the server's `isLate` /
 * `is_late`, the one rule Reminders and Ask IDA "Who owes me money?" use
 * (oliver-api lib/lateInvoices.js). Nothing here decides lateness itself.
 */

export const INVOICE_PAGE_SIZE = 100;

export interface InvoiceListSummary {
  total: number;
  counts: Record<string, number>;
  paid: number;
  paid_count: number;
  outstanding: number;
  outstanding_count: number;
  overdue: number;
  overdue_count: number;
  /** How many invoices match the list's current status / search. */
  matching: number;
}

export const EMPTY_INVOICE_SUMMARY: InvoiceListSummary = {
  total: 0, counts: {}, paid: 0, paid_count: 0, outstanding: 0, outstanding_count: 0,
  overdue: 0, overdue_count: 0, matching: 0,
};

/**
 * The Unpaid pill's status (it was the Sent pill's until Codex round 2, 7 Dec 2026, so nobody has to infer that Sent includes overdue): every invoice sent and still owed (oliver-api lib/invoiceList.js OWED_FILTER).
 * 7 Dec 2026 (D-CODEX-SENT-PILL-MISSES-PAST-DUE): the pill asked status=sent, so an invoice stored
 * past_due with no due date (the All list labels it "sent") and every part-paid invoice were in no pill.
 */
export const UNPAID_PILL_STATUS = "owed";
/** Kept for the old name. */
export const SENT_PILL_STATUS = UNPAID_PILL_STATUS;

/**
 * The column sort the server applies to the WHOLE list before it cuts a page (D-CODEX-INVOICE-SORT-ONE-PAGE,
 * 7 Dec 2026: Amount high to low sorted only the 100 rows on screen). null = newest first.
 */
/** "Biggest unpaid" (Codex base-structure r2): what customers still owe, the largest amount first, so the top rows are the biggest. */
export const BIGGEST_UNPAID = { status: UNPAID_PILL_STATUS, sort: { key: "amount", direction: "desc" } as const };
export function isBiggestUnpaid(status: string, sort: { key: string; direction: string } | null): boolean {
  return status === BIGGEST_UNPAID.status && sort?.key === BIGGEST_UNPAID.sort.key && sort.direction === BIGGEST_UNPAID.sort.direction;
}

export type InvoiceSort = { key: string; direction: "asc" | "desc" } | null;

/** The list's query string: status pill, search box, sort, page. */
export function invoiceListQuery(opts: { status?: string; search?: string; page?: number; perPage?: number; sort?: InvoiceSort }): string {
  const q = new URLSearchParams();
  if (opts.status) q.set("status", opts.status);
  const s = (opts.search ?? "").trim();
  if (s) q.set("search", s);
  if (opts.sort) { q.set("sort", opts.sort.key); q.set("dir", opts.sort.direction); }
  q.set("page", String(Math.max(1, Math.floor(opts.page ?? 1))));
  q.set("per_page", String(opts.perPage ?? INVOICE_PAGE_SIZE));
  return q.toString();
}

/** The summary's query string: the same filter, so `matching` is the list's total. */
export function invoiceSummaryQuery(opts: { status?: string; search?: string }): string {
  const q = new URLSearchParams();
  if (opts.status) q.set("status", opts.status);
  const s = (opts.search ?? "").trim();
  if (s) q.set("search", s);
  return q.toString();
}

/** A summary as the API sent it, with every number present. */
export function normalizeInvoiceSummary(raw: unknown): InvoiceListSummary {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const counts: Record<string, number> = {};
  if (o.counts && typeof o.counts === "object") {
    for (const [k, v] of Object.entries(o.counts as Record<string, unknown>)) counts[k] = num(v);
  }
  return {
    total: num(o.total), counts,
    paid: num(o.paid), paid_count: num(o.paid_count),
    outstanding: num(o.outstanding), outstanding_count: num(o.outstanding_count),
    overdue: num(o.overdue), overdue_count: num(o.overdue_count),
    matching: num(o.matching ?? o.total),
  };
}

/** Pill counts for the whole business ("" = All). */
export function invoicePillCounts(s: InvoiceListSummary): Record<string, number> {
  return { ...s.counts, "": s.total, [UNPAID_PILL_STATUS]: s.outstanding_count };
}

/** "1-100 of 2,240", or null when everything fits on one page. */
export function invoicePageLabel(page: number, matching: number, perPage = INVOICE_PAGE_SIZE): string | null {
  if (matching <= perPage) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, matching);
  return `${from.toLocaleString()}-${to.toLocaleString()} of ${matching.toLocaleString()}`;
}

/** Whether a row or an invoice is late: the server's answer, never a status guess. */
export function isLateRow(r: { isLate?: boolean | number | null; is_late?: boolean | number | null }): boolean {
  return !!(r.isLate ?? r.is_late);
}

/**
 * The word a screen shows for an invoice's status. "Past due" means late by the ONE rule (owed and
 * due before today, oliver-api lib/lateInvoices.js), nothing else: a stored status of past_due on an
 * invoice with no date to be late against reads as an open sent invoice, so the list's labels add up
 * to the Overdue card, Who to chase and Reminders (D-CODEX-WHO-TO-CHASE-PAST-DUE-GAP, 7 Dec 2026).
 */
export function invoiceStatusWord(status: string, late: boolean): string {
  if (late) return "overdue";
  return status === "past_due" ? "sent" : status;
}
