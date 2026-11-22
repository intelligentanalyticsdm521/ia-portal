/**
 * Payment terms on the owner's screens. PURE.
 *
 * D-INVOICE-NO-DUE-DATE-NEVER-LATE (Brandon, 22 Nov 2026): "invoices should
 * always have a due date, it should be part of onboarding where mine are set
 * like 15 days, or 30 days or something." The same five choices as oliver
 * lib/paymentTerms.js; Net 30 when the business has not chosen.
 */
export const PAYMENT_TERMS: ReadonlyArray<{ days: number; label: string }> = [
  { days: 0, label: "Due on receipt" },
  { days: 15, label: "Net 15" },
  { days: 30, label: "Net 30" },
  { days: 45, label: "Net 45" },
  { days: 60, label: "Net 60" },
];
export const DEFAULT_TERMS_DAYS = 30;

export function termsLabel(days: number | null | undefined): string {
  const hit = PAYMENT_TERMS.find((t) => t.days === Number(days));
  return hit ? hit.label : `Net ${Number(days ?? DEFAULT_TERMS_DAYS)}`;
}

/** One line under a choice: what the customer's due date will be. */
export function termsMeaning(days: number | null | undefined): string {
  const d = Number(days ?? DEFAULT_TERMS_DAYS);
  return d === 0 ? "Due the day you send the invoice." : `Due ${d} days after the day you send the invoice.`;
}

/** A date (YYYY-MM-DD or ISO) as "Dec 22, 2026", on the calendar day it names (no zone shift). */
export function fmtDueDay(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
