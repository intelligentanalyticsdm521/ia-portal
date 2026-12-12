// supplierPickerWords — the rules of the supplier search box on Record a bill (RR-s7.1, RR-s7.2; 28 Nov 2026).
//
// The same search picker New invoice uses for a customer (components/customers/CustomerLocationPicker.tsx):
// type to search, results with a second line, and "+ New ..." that opens the full add window on top and
// comes back with it picked. Decided by the existing structure (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES
// rows RR-s7.1 and RR-s7.2): your suppliers first, names that only came from the bank feed second under
// "Seen on your bank feed"; "+ New supplier" opens the standard Add vendor window (the mockup's name-only
// inline add lost to the existing "+ New customer" pattern).
//
// Before: one drop-down mixing real suppliers with every merchant name the bank feed ever saw, and no way
// to add a supplier without leaving the bill. Pure, so test/supplier-picker.test.mjs drives it.

export interface SupplierRow {
  counterparty_id: string;
  display_name: string;
  type: string | null;
  /** Where the name came from: manual, import, quickbooks, oliver_expense, or the bank feed (plaid). */
  source?: string | null;
}
export interface BillLite { counterparty_id: string; bill_date?: string | null; status?: string | null }

/** Sources that mean "the bank feed made this name up from a statement line", never the owner. */
export const BANK_FEED_SOURCES = ["plaid", "bank_import", "bank_feed"];

export interface SupplierOption {
  id: string;
  name: string;
  /** The second line: "2 bills · last 10/28/2026", "never billed". */
  detail: string;
  group: "yours" | "bank";
  bills: number;
}

export const SUPPLIER_WORDS = {
  label: "Supplier",
  placeholder: "Type a supplier's name…",
  yours: "Your suppliers",
  bank: "Seen on your bank feed",
  none: "No supplier matches that.",
  noneYet: "You have no suppliers yet. Add your first one here.",
  change: "Change",
  neverBilled: "never billed",
} as const;

/** "+ New supplier" with what was typed, as "+ New customer" does. */
export function newSupplierLabel(typed: string): string {
  const t = String(typed || "").trim();
  return t ? `+ New supplier "${t}"` : "+ New supplier";
}

const usDate = (iso?: string | null) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? `${Number(m[2])}/${Number(m[3])}/${m[1]}` : "";
};

/**
 * A bank-feed name is one the feed created AND the owner has never billed. The moment a bill is recorded
 * for it, it is one of "your suppliers" (the owner has said so by using it).
 */
export function supplierGroup(row: SupplierRow, billCount: number): "yours" | "bank" {
  return BANK_FEED_SOURCES.includes(String(row.source || "").toLowerCase()) && billCount === 0 ? "bank" : "yours";
}

/** Every supplier as an option, with its second line. Voided bills do not count as billing them. */
export function supplierOptions(rows: SupplierRow[], bills: BillLite[] = []): SupplierOption[] {
  const by = new Map<string, { n: number; last: string }>();
  for (const b of bills) {
    if (!b?.counterparty_id || b.status === "void") continue;
    const k = String(b.counterparty_id).toUpperCase();
    const cur = by.get(k) || { n: 0, last: "" };
    const day = String(b.bill_date || "").slice(0, 10);
    by.set(k, { n: cur.n + 1, last: day > cur.last ? day : cur.last });
  }
  return rows.map((r) => {
    const s = by.get(String(r.counterparty_id).toUpperCase()) || { n: 0, last: "" };
    const detail = s.n
      ? `${s.n} bill${s.n === 1 ? "" : "s"}${s.last ? ` · last ${usDate(s.last)}` : ""}`
      : SUPPLIER_WORDS.neverBilled;
    return { id: r.counterparty_id, name: r.display_name, detail, group: supplierGroup(r, s.n), bills: s.n };
  });
}

/**
 * The results for what was typed: your suppliers first (most billed first, then by name), bank-feed names
 * second, always shown (the decision was "shown second", not "hidden until you type"). A name that starts
 * with what was typed comes before one that only contains it.
 */
export function searchSuppliers(options: SupplierOption[], typed: string, limit = 8): { yours: SupplierOption[]; bank: SupplierOption[] } {
  const q = String(typed || "").trim().toLowerCase();
  const hit = (o: SupplierOption) => !q || o.name.toLowerCase().includes(q);
  const order = (a: SupplierOption, b: SupplierOption) => {
    const sa = q && a.name.toLowerCase().startsWith(q) ? 0 : 1;
    const sb = q && b.name.toLowerCase().startsWith(q) ? 0 : 1;
    return sa - sb || b.bills - a.bills || a.name.localeCompare(b.name);
  };
  const yours = options.filter((o) => o.group === "yours" && hit(o)).sort(order).slice(0, limit);
  const bank = options.filter((o) => o.group === "bank" && hit(o)).sort(order).slice(0, limit);
  return { yours, bank };
}
