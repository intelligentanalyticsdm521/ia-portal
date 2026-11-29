// lib/oliver/contactsTotals.ts — the Outstanding and Overdue cards on Customers (PBP-1, 28 Nov 2026).
//
// One number, one rule (the same decision as RR-s1.1): with no filter on, the two cards show the BUSINESS
// total, read from the same place Billing > Invoices and the STELLA Dashboard read it (OLIVER
// GET /invoices/summary: outstanding, overdue). The page-by-page pre-walk found the Customers cards
// disagreeing with the Dashboard: they summed the customer list's own rows, which is a different set
// (people only, no company rows). With a filter on, the cards are about the customers listed and say so.
// Pure, so test/money-loop-dashboard-1128.test.mjs drives it.

export interface ContactsSummaryInput { outstanding?: number | null; overdue?: number | null; with_overdue?: number | null }
export interface InvoiceTotalsInput { outstanding?: number | string | null; overdue?: number | string | null; overdue_count?: number | string | null; total?: number | string | null }

export interface OwedCards {
  outstanding: { value: number; label: string; note: string };
  overdue: { value: number; label: string; note: string };
  /** Which read the numbers came from: the business total, or the customers listed. */
  from: "business" | "listed";
}

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function contactsOwedCards(filterOn: boolean, list: ContactsSummaryInput | null, business: InvoiceTotalsInput | null): OwedCards {
  const withOverdue = n(list?.with_overdue);
  const customers = `${withOverdue} customer${withOverdue === 1 ? "" : "s"}`;
  if (!filterOn && business) {
    const late = n(business.overdue_count);
    return {
      from: "business",
      outstanding: { value: n(business.outstanding), label: "Outstanding", note: "across the whole business" },
      overdue: { value: n(business.overdue), label: "Overdue", note: `${late} invoice${late === 1 ? "" : "s"} late` },
    };
  }
  return {
    from: "listed",
    outstanding: { value: n(list?.outstanding), label: "Outstanding", note: filterOn ? "Owed by the customers listed" : "across all customers" },
    overdue: { value: n(list?.overdue), label: "Overdue", note: filterOn ? `Late, for the ${customers} listed` : customers },
  };
}
