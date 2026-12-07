// customerInvoiceFilter.ts — the OLIVER customer window's Invoices tab filter (pure).
//
// Brandon, 7 Dec 2026: the customer window "should also contain the outstanding
// invoices, invoices, paid, etc. and a filter option. If those aren't available
// in the OLIVER customer modal we should add them." Who to chase opens the
// window here on Outstanding, so its total is the row's total owed.
//
// Owed and late are the server's (oliver-api lib/lateInvoices.js, the one rule),
// sent on each row as is_owed / is_late; the status words are a fallback for an
// older server that does not send them.

export type InvoiceFilter = "outstanding" | "late" | "all" | "paid" | "draft";

export interface CustomerInvoiceRow {
  invoice_id: string;
  invoice_number: string;
  status: string;
  total: number;
  amount_paid: number;
  balance_due: number;
  due_date?: string | null;
  is_owed?: number | boolean | null;
  is_late?: number | boolean | null;
  days_late?: number | null;
  created_at: string;
}

const NOT_OWED = ["draft", "void", "cancelled"];

export function isOwedRow(i: CustomerInvoiceRow): boolean {
  if (i.is_owed != null) return !!i.is_owed;
  return Number(i.balance_due || 0) > 0 && !NOT_OWED.includes(String(i.status));
}
export function isLateRow(i: CustomerInvoiceRow): boolean {
  if (i.is_late != null) return !!i.is_late;
  return false;
}

export const INVOICE_FILTERS: Array<{ key: InvoiceFilter; label: string; title: string }> = [
  { key: "outstanding", label: "Outstanding", title: "Invoices this customer still owes, late or not" },
  { key: "late", label: "Late", title: "Owed invoices past their due date" },
  { key: "all", label: "All invoices", title: "Every invoice for this customer" },
  { key: "paid", label: "Paid", title: "Invoices paid in full" },
  { key: "draft", label: "Drafts", title: "Invoices not sent yet" },
];

export function passesInvoiceFilter(i: CustomerInvoiceRow, f: InvoiceFilter): boolean {
  switch (f) {
    case "outstanding": return isOwedRow(i);
    case "late": return isLateRow(i);
    case "paid": return i.status === "paid";
    case "draft": return i.status === "draft";
    default: return true;
  }
}

export function matchesInvoiceSearch(i: CustomerInvoiceRow, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return `${i.invoice_number} ${i.status}`.toLowerCase().includes(s);
}

/** Counts per filter and the money on the shown rows. */
export function invoiceFilterSummary(rows: CustomerInvoiceRow[]) {
  const counts = Object.fromEntries(INVOICE_FILTERS.map((f) => [f.key, rows.filter((r) => passesInvoiceFilter(r, f.key)).length])) as Record<InvoiceFilter, number>;
  const owed = rows.filter(isOwedRow).reduce((s, r) => s + Number(r.balance_due || 0), 0);
  const late = rows.filter(isLateRow).reduce((s, r) => s + Number(r.balance_due || 0), 0);
  return { counts, owed: Math.round(owed * 100) / 100, late: Math.round(late * 100) / 100 };
}

/** The window's title: "Company (Person)" for a person at a company, as every money screen says it. */
export function customerWindowTitle(name: string, company?: string | null): string {
  const n = String(name || "").trim();
  const c = String(company || "").trim();
  if (c && n && c !== n) return `${c} (${n})`;
  return c || n;
}
