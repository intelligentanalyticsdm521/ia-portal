// whoToChase.ts — Invoicing & Administration > Billing > Invoices > Who to chase,
// one row per CUSTOMER (pure, so a test can ask it).
//
// Brandon, 7 Dec 2026 (money-loop walk): "Wouldn't it be smarter to show the
// total owed and customer instead of the individual invoice then open the owed
// to show the customer modal ... we want to see the total owed by customer and
// then we can have an invoice number and it can show the one invoice or if it's
// multiple then we show 5 total invoices and then we click into it."
//
// The rows come from oliver-api GET /invoices/owed `customers` (the one owed and
// late rule, the one "Company (Person)" name). This file decides what each cell
// says, how the list sorts (most owed first), what the search matches and what
// the "How late" filter keeps. The old per-invoice analysis stays one click
// away ("Full analysis"), so nothing it showed is dropped (Gate D).
import type { OwedCustomer } from "../../analytics/liveReceivables";

export type ChaseFilter = "all" | "late" | "over30" | "over60" | "over90";

/** The "How late" filter (the old report's "How late" segments + "Chase these today"). */
export const CHASE_FILTERS: Array<{ key: ChaseFilter; label: string; title: string }> = [
  { key: "all", label: "Everyone who owes", title: "Every customer with money still owed, late or not" },
  { key: "late", label: "Late", title: "Customers with at least one invoice past its due date" },
  { key: "over30", label: "Over 30 days late", title: "Chase these today: collection rates fall sharply after 30 days" },
  { key: "over60", label: "Over 60 days late", title: "Customers whose oldest late invoice is more than 60 days late" },
  { key: "over90", label: "Over 90 days late", title: "Customers whose oldest late invoice is more than 90 days late" },
];

/** Does this customer pass the "How late" filter? */
export function passesChaseFilter(c: OwedCustomer, f: ChaseFilter): boolean {
  switch (f) {
    case "late": return c.late_count > 0;
    case "over30": return c.oldest_days_late > 30;
    case "over60": return c.oldest_days_late > 60;
    case "over90": return c.oldest_days_late > 90;
    default: return true;
  }
}

/** Search: the name (company and people), an invoice number, or the email. */
export function matchesChaseSearch(c: OwedCustomer, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const hay = [c.label, c.company ?? "", ...(c.people || []), ...(c.invoices || []).map((i) => i.invoice_number)]
    .join(" ").toLowerCase();
  return hay.includes(s);
}

/** "INV-00122" for one invoice, "5 invoices" for several. */
export function invoicesCell(c: Pick<OwedCustomer, "invoice_count" | "invoice_number">): string {
  return c.invoice_count === 1 && c.invoice_number ? c.invoice_number : `${c.invoice_count} invoices`;
}

/** "190 days" / "Not late yet". */
export function oldestLateCell(c: Pick<OwedCustomer, "oldest_days_late" | "late_count">): string {
  if (!c.late_count) return "Not late yet";
  return `${c.oldest_days_late} day${c.oldest_days_late === 1 ? "" : "s"}`;
}

/** The old report's ⚠ (over 60 days late), kept on the row. */
export function chaseFlag(c: Pick<OwedCustomer, "oldest_days_late">): string | null {
  return c.oldest_days_late > 60 ? `${c.oldest_days_late} days late` : null;
}

/** Most owed first (Brandon's default), then the most overdue. */
export function defaultChaseOrder<T extends Pick<OwedCustomer, "owed" | "overdue" | "label">>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.owed - a.owed || b.overdue - a.overdue || a.label.localeCompare(b.label));
}

/**
 * How a row opens: a company's customer window by its LUMEN id, a person's by
 * the OLIVER contact. An invoice whose customer is on file nowhere ("No
 * customer on file") opens the invoice itself, since there is no record to show.
 */
export function chaseRowTarget(c: Pick<OwedCustomer, "key" | "account_id" | "contact_ids" | "lumen_contact_id" | "invoice_id" | "invoices">):
  | { customerKind: "company"; customerLumenId: string }
  | { customerId: string }
  | { invoiceId: string }
  | null {
  if (c.key.startsWith("a:") && c.account_id != null) return { customerKind: "company", customerLumenId: String(c.account_id) };
  if (c.contact_ids?.[0] && c.lumen_contact_id != null) return { customerId: c.contact_ids[0] };
  const inv = c.invoice_id || c.invoices?.[0]?.invoice_id;
  return inv ? { invoiceId: inv } : null;
}
