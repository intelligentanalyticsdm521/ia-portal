// liveReceivables.ts — Receivables aging and Who to chase read LIVE invoices.
//
// 7 Dec 2026 (Codex money-loop run, Claude confirmed on DEV):
//   D-CODEX-AR-COLLECTIONS-STALE: Invoices > Receivables aging said $14.9k-$15.0k
//     from the Insights metrics read (computed before a $45 check was recorded)
//     while the Invoices card, AR aging and the database said $14,679.39.
//   D-CODEX-WHO-TO-CHASE-UNDER250: Who to chase still listed the paid INV-00135.
//
// The two reports now take this month's numbers from oliver-api GET
// /invoices/owed, the SAME owed rule the Outstanding card, AR aging, Reminders
// and Ask IDA use (oliver-api lib/lateInvoices.js), with the same customer
// names (lib/invoiceCustomer.js: "Company (Person)", never blank). The aging
// report keeps its earlier months for the trend; only "now" is replaced.
import type { DetailPayload, DetailItem, DetailReport } from "./detail";

/** One owed invoice, as GET /invoices/owed answers it. */
export interface OwedInvoice {
  invoice_id: string;
  invoice_number: string;
  contact_id?: string | null;
  status: string;
  total: number;
  balance_due: number;
  due_date: string | null;
  is_late: boolean;
  days_late: number;
  customer_label: string;
  customer_company?: string | null;
  customer_person?: string | null;
}

/** One customer, the same money added up (GET /invoices/owed `customers`). */
export interface OwedCustomer {
  key: string;
  label: string;
  company: string | null;
  people: string[];
  account_id: number | null;
  lumen_contact_id: number | null;
  contact_ids: string[];
  owed: number;
  overdue: number;
  invoice_count: number;
  late_count: number;
  oldest_days_late: number;
  invoice_number: string | null;
  invoice_id: string | null;
  /** The owed invoices behind the row (number, balance, how late). */
  invoices?: Array<{ invoice_id: string; invoice_number: string; balance_due: number; days_late: number; is_late: boolean }>;
}

export interface OwedPayload {
  as_of: string;
  owed: number;
  overdue: number;
  invoice_count: number;
  invoices: OwedInvoice[];
  customers?: OwedCustomer[];
}

/** The aging buckets, by days late (the same edges the Insights read uses). */
export const AGING_BUCKETS = ["Current", "1-30 days", "31-60 days", "61-90 days", "90+ days"] as const;

export function agingBucketOf(daysLate: number): number {
  const d = Number(daysLate || 0);
  return d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** The five bucket totals for now, from the owed invoices. */
export function liveAgingTotals(invoices: OwedInvoice[]): number[] {
  const out = AGING_BUCKETS.map(() => 0);
  for (const inv of invoices) out[agingBucketOf(inv.is_late ? inv.days_late : 0)] += Number(inv.balance_due || 0);
  return out.map(cents);
}

/** Who to chase: every LATE invoice, most overdue first, named the one way. */
export function liveOverdueReport(invoices: OwedInvoice[], base?: DetailReport): DetailReport | null {
  const late = invoices.filter((i) => i.is_late).sort((a, b) => b.days_late - a.days_late);
  if (!late.length) return null;
  return {
    id: "oliver_overdue_invoices",
    section: base?.section || "revenue_cash.collections",
    label: base?.label || "Overdue Invoices - Who To Chase",
    itemLabel: base?.itemLabel || "Invoice",
    primaryLabel: base?.primaryLabel || "Owed",
    format: base?.format || "currency",
    higherIsBetter: false,
    columns: base?.columns || [
      { key: "who", label: "Customer", format: "text" },
      { key: "days", label: "Days overdue", format: "number" },
      { key: "due", label: "Was due", format: "text" },
      { key: "status", label: "Status", format: "text" },
    ],
    items: late.map((i) => ({
      name: i.invoice_number || `Invoice ${i.due_date ?? ""}`.trim(),
      series: [cents(Number(i.balance_due || 0))],
      extra: { who: i.customer_label, days: Number(i.days_late || 0), due: i.due_date ?? "-", status: i.status || "-" },
    })),
  };
}

/** Receivables aging: earlier months kept, this month = the live buckets. */
export function liveAgingReport(invoices: OwedInvoice[], base?: DetailReport): DetailReport {
  const now = liveAgingTotals(invoices);
  const baseItems = base?.items || [];
  const items: DetailItem[] = AGING_BUCKETS.map((name, bi) => {
    const prior = baseItems.find((it) => it.name === name) || baseItems[bi];
    const series = prior?.series?.length ? [...prior.series.slice(0, -1), now[bi]] : [now[bi]];
    return { name, series };
  });
  return {
    id: "oliver_invoice_aging",
    section: base?.section || "revenue_cash.collections",
    label: base?.label || "Receivables Aging",
    itemLabel: base?.itemLabel || "Bucket",
    primaryLabel: base?.primaryLabel || "Outstanding",
    format: base?.format || "currency",
    higherIsBetter: false,
    ...(base?.monthLabels ? { monthLabels: base.monthLabels } : {}),
    items,
  };
}

/**
 * The OLIVER detail payload with the two receivables reports made live.
 * `owed` null (the read failed) drops both: a report that cannot be right is
 * not shown, rather than an old number beside today's Outstanding card.
 */
export function withLiveReceivables(detail: DetailPayload | undefined, owed: OwedPayload | null): DetailPayload | undefined {
  if (!detail && !owed) return detail;
  const out: DetailPayload = { ...(detail || {}) };
  delete out.oliver_overdue_invoices;
  delete out.oliver_invoice_aging;
  if (!owed) return out;
  const overdue = liveOverdueReport(owed.invoices || [], detail?.oliver_overdue_invoices);
  if (overdue) out.oliver_overdue_invoices = overdue;
  if ((owed.invoices || []).length || detail?.oliver_invoice_aging) {
    out.oliver_invoice_aging = liveAgingReport(owed.invoices || [], detail?.oliver_invoice_aging);
  }
  return out;
}
