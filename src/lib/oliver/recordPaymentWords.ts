// lib/oliver/recordPaymentWords.ts — the words of the Record payment window and of Mark as paid.
//
// G1 decisions 8, 9 and 10 (scope SCOPE_MONEY_OUT_MATCHING_2026-11-20, cleared 28 Nov 2026) and BASE-10
// (the browser prompt boxes are gone): an invoice's "Mark as paid" opens the Record payment window with
// the invoice fixed; marking several paid asks in an in-page box; a draft says it was never sent; an
// invoice with nothing owed is one press. Pure, so test/mark-paid-opens-window.test.mjs reads every line.

export const PAYMENT_METHODS: Array<{ value: string; label: string }> = [
  { value: "check", label: "Check" },
  { value: "cash", label: "Cash" },
  { value: "wire", label: "Wire transfer" },
  { value: "ach_manual", label: "ACH (manual)" },
  { value: "other", label: "Other" },
];

const money = (n: number) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** How a method reads inside a sentence ("via check"). */
export function methodWord(method: string): string {
  switch (method) {
    case "check": return "check";
    case "cash": return "cash";
    case "wire": return "wire transfer";
    case "ach_manual": return "ACH";
    default: return "another method";
  }
}

/** The box beside Method: a check number for a check, a reference for anything else (decision 8). */
export function referenceLabel(method: string): { label: string; placeholder: string } {
  return method === "check"
    ? { label: "Check number (optional)", placeholder: "3104" }
    : { label: "Reference (optional)", placeholder: "Confirmation or receipt number" };
}

/** The sentence after a payment is recorded. */
export function recordedWords(res: { amount: number; invoice_status?: string; invoice_balance?: number; fully_paid?: boolean; balance_due?: number }, method: string, reference?: string | null): string {
  const ref = String(reference || "").trim();
  const how = `via ${methodWord(method)}${ref ? ` (#${ref.replace(/^#/, "")})` : ""}`;
  const paid = res.invoice_status === "paid" || res.fully_paid === true;
  const left = res.invoice_balance ?? res.balance_due ?? 0;
  return paid
    ? `Recorded ${money(res.amount)} ${how}. Invoice marked paid.`
    : `Recorded ${money(res.amount)} ${how}. Balance remaining: ${money(left)}.`;
}

export const RECORD_PAYMENT_WORDS = {
  title: "Record payment",
  intro: "Records a payment that was not taken by card through the system (cash, a check, a wire). The invoice's balance and status are updated for you.",
  /** Decision 10: Mark as paid stays on drafts, with this line. */
  draftWarning: "This invoice was never sent. Recording a payment marks it paid without emailing it to your customer.",
  pickInvoice: "Pick an open invoice…",
  noneOpen: "No invoices with an outstanding balance.",
  payInFull: "Pay in full",
  cancel: "Cancel",
  save: "Record payment",
  saving: "Recording…",
  /** 7 Dec 2026 (Brandon): the invoice window's button opens the payment form, so it says so. */
  recordButton: "Record payment",
  nothingOwedButton: "Mark as paid (nothing owed)",
  nothingOwedTitle: "Nothing is owed on this invoice, so there is no payment to record. One press marks it paid.",
} as const;

/** The in-page box that replaced the browser prompt for several invoices (decision 9). */
export function bulkPaidTitle(count: number, total: number): string {
  return `Mark ${count} invoice${count === 1 ? "" : "s"} paid in full (${money(total)})`;
}
export const BULK_PAID_WORDS = {
  eyebrow: "Mark as paid",
  body: "Each invoice is marked paid for everything it still owes. Pick how the money came in and the day you received it.",
  confirm: "Mark paid",
  cancel: "Not now",
} as const;
export function bulkPaidResult(ok: number, failed: number): string {
  return `${ok} invoice${ok === 1 ? "" : "s"} marked paid${failed ? `. ${failed} could not be marked: open ${failed === 1 ? "it" : "them"} to see why.` : "."}`;
}

/** Is nothing owed on this invoice (a 100% off invoice)? The one case with no payment to record. */
export function nothingOwed(inv: { total?: number | null; balance_due?: number | null; amount_paid?: number | null }): boolean {
  const total = Number(inv.total || 0);
  const balance = Number(inv.balance_due ?? (total - Number(inv.amount_paid || 0)));
  return total <= 0.005 && balance <= 0.005;
}
