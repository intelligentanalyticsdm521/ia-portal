import { localDayIso } from "../localDay";

// The open invoices Payments > + Record payment lets the owner pick.
//
// D-RECORD-PAYMENT-NO-OPEN-INVOICES (found clicking the money loop on review/1117,
// Summit Lawn & Landscape, 20 Nov 2026; the same on production): the drawer read
// GET /invoices?status=sent as { invoice_id, invoice_number, total, balance_due,
// customer_name }, but the list answers { id, invoiceNumber, amount, balanceDue,
// customerName } (lib/invoiceList.js), so every row's balance read as nothing and
// the drawer always said "No invoices with an outstanding balance". A check
// could not be recorded against any invoice from Payments.
// It also read one page; the pages are read until one comes back short.

export interface OpenInvoiceOption {
  id: string;
  invoice_number: string;
  total: number;
  balance_due: number;
  customer_name?: string | null;
}

type ListRow = Record<string, unknown>;

const num = (v: unknown) => (v === null || v === undefined || v === "" ? NaN : Number(v));
const first = (...vals: unknown[]) => vals.find((v) => v !== undefined && v !== null);

/** One list row, in either the list's shape or the old one. PURE. */
export function openInvoiceOption(r: ListRow): OpenInvoiceOption | null {
  const id = String(first(r.id, r.invoice_id, r.invoiceId) ?? "");
  if (!id) return null;
  const total = num(first(r.amount, r.total));
  const balance = num(first(r.balanceDue, r.balance_due));
  return {
    id,
    invoice_number: String(first(r.invoiceNumber, r.invoice_number) ?? ""),
    total: Number.isFinite(total) ? total : 0,
    balance_due: Number.isFinite(balance) ? balance : (Number.isFinite(total) ? total : 0),
    customer_name: (first(r.customerName, r.customer_name) as string | undefined)?.toString().trim() || null,
  };
}

/** The invoices that still owe money. PURE. */
export function openInvoiceOptions(rows: ListRow[] | null | undefined): OpenInvoiceOption[] {
  return (rows || []).map(openInvoiceOption).filter((o): o is OpenInvoiceOption => !!o && o.balance_due > 0.005);
}

export const INVOICE_PAGE = 100;

/**
 * The invoice statuses that still owe money (oliver lib/customerViews.js
 * OWED_INVOICE_STATUSES). D-RECORD-PAYMENT-SKIPS-PAST-DUE (22 Nov 2026): the
 * drawer read only status=sent, so an invoice the late-invoice job had moved to
 * past_due, or a part-paid one, could not be picked for a check or cash.
 */
export const OWED_STATUSES = ["sent", "past_due", "partially_paid"] as const;

/** Is this invoice still owed (sent, past due or part paid)? PURE. */
export function isOwedStatus(status: string | null | undefined): boolean {
  return (OWED_STATUSES as readonly string[]).includes(String(status || ""));
}

/** Every invoice with money still owed, each owed status page by page, each invoice once. */
export async function loadOpenInvoices(get: (path: string) => Promise<ListRow[] | null | undefined>): Promise<OpenInvoiceOption[]> {
  const rows: ListRow[] = [];
  for (const status of OWED_STATUSES) {
    for (let page = 1; page <= 50; page++) {
      const got = (await get(`/invoices?status=${status}&per_page=${INVOICE_PAGE}&page=${page}`)) || [];
      rows.push(...got);
      if (got.length < INVOICE_PAGE) break;
    }
  }
  const seen = new Set<string>();
  return openInvoiceOptions(rows).filter((o) => (seen.has(o.id) ? false : (seen.add(o.id), true)));
}

/**
 * Today on the owner's own calendar, for a date box (YYYY-MM-DD). PURE.
 * D-RECORD-PAYMENT-DATE-UTC (20 Nov 2026): the drawer's "Date received" was
 * new Date().toISOString().slice(0, 10), the UTC day, so a check recorded at
 * 6 PM in Illinois on 19 Nov was dated 20 Nov.
 */
export function todayForDateBox(at: Date = new Date()): string {
  return localDayIso(at);
}
