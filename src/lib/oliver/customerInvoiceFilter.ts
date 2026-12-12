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

/* Codex phone round 2 (9 Dec 2026, chase-in-one-place): "paid and unpaid history together: one list with status, not
   a filter switch". The window now opens on All invoices (the filters stay), and the list reads owed first (late
   first, the longest late at the top), then drafts, then paid and the rest, newest first. */
export function orderOwedFirst<T extends CustomerInvoiceRow>(rows: T[]): T[] {
  const rank = (i: CustomerInvoiceRow) => (isLateRow(i) ? 0 : isOwedRow(i) ? 1 : i.status === "draft" ? 2 : 3);
  return rows
    .map((r, idx) => ({ r, idx }))
    .sort((a, b) => {
      const d = rank(a.r) - rank(b.r);
      if (d) return d;
      if (rank(a.r) === 0) return Number(b.r.days_late || 0) - Number(a.r.days_late || 0) || a.idx - b.idx;
      return String(b.r.created_at || "").localeCompare(String(a.r.created_at || "")) || a.idx - b.idx;
    })
    .map((x) => x.r);
}

/** Owed invoices with no due date: they count as owed, and cannot be late. */
export function owedWithoutDueDate(rows: CustomerInvoiceRow[]): number {
  return rows.filter((i) => isOwedRow(i) && !i.due_date).length;
}

/** The line above the list: what is owed and why, the paid count beside it, and the no-due-date explanation. */
export function customerOwedLine(rows: CustomerInvoiceRow[], shown: number, filter: InvoiceFilter, money: (n: number) => string): string {
  const s = invoiceFilterSummary(rows);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  let line = `Owes ${money(s.owed)} on ${plural(s.counts.outstanding, "unpaid invoice")}`;
  if (s.late > 0) line += `; ${money(s.late)} of it late (${s.counts.late})`;
  line += `. ${plural(s.counts.paid, "invoice")} paid.`;
  const noDue = owedWithoutDueDate(rows);
  if (noDue > 0) line += ` ${plural(noDue, "unpaid invoice")} ${noDue === 1 ? "has" : "have"} no due date set, so ${noDue === 1 ? "it counts" : "they count"} as owed but never as late.`;
  if (filter !== "all") line += ` Showing ${shown} of ${rows.length}.`;
  return line;
}

/** The window's title: "Company (Person)" for a person at a company, as every money screen says it. */
export function customerWindowTitle(name: string, company?: string | null): string {
  const n = String(name || "").trim();
  const c = String(company || "").trim();
  if (c && n && c !== n) return `${c} (${n})`;
  return c || n;
}

/** Codex r3 (9 Dec 2026, chase-in-one-place): paid and unpaid in one long list was 11 rows of scrolling. The All view is
 *  three groups: Unpaid (what is owed, with its balance total) first, Paid (with its total) and Drafts and other
 *  (draft, void, refunded) below, the last two folded until opened. Each invoice is in exactly one group. */
export interface InvoiceGroups<T extends CustomerInvoiceRow> {
  unpaid: T[]; paid: T[]; other: T[];
  unpaidTotal: number; paidTotal: number;
}
export function splitInvoiceGroups<T extends CustomerInvoiceRow>(rows: T[]): InvoiceGroups<T> {
  const ordered = orderOwedFirst(rows);
  const unpaid = ordered.filter(isOwedRow);
  const paid = ordered.filter((r) => !isOwedRow(r) && r.status === "paid");
  const other = ordered.filter((r) => !isOwedRow(r) && r.status !== "paid");
  const sum = (xs: T[], f: (r: T) => number) => Math.round(xs.reduce((s, r) => s + f(r), 0) * 100) / 100;
  return { unpaid, paid, other, unpaidTotal: sum(unpaid, (r) => Number(r.balance_due || 0)), paidTotal: sum(paid, (r) => Number(r.total || 0)) };
}
