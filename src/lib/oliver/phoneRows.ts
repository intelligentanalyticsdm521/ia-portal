// Phone lists (Codex phone r9, layout 3 + void-by-mistake effort): one compact line per row, so a long list does not need
// a long scroll and no row needs opening to read its state. Pure, so a test can ask it.
import { isOwedStatus } from "./openInvoices";
import { invoiceStatusWord } from "../invoiceList";

/** "Sent · unpaid": the state of an invoice in two words a row can carry. */
export function invoiceStateLine(status: string, late: boolean): string {
  const word = invoiceStatusWord(status, late);
  const cap = word.charAt(0).toUpperCase() + word.slice(1).replace(/_/g, " ");
  if (word === "paid" || word === "void" || word === "draft" || word === "cancelled" || word === "refunded") return cap;
  if (late) return "Overdue · unpaid";
  return isOwedStatus(status) || status === "past_due" ? `${cap} · unpaid` : cap;
}

/** Who to chase: name · amount · days. */
export function chaseOneLine(name: string, owed: string, lateCount: number, oldestDaysLate: number): string {
  const days = lateCount ? `${oldestDaysLate} day${oldestDaysLate === 1 ? "" : "s"} late` : "not late";
  return `${name} · ${owed} · ${days}`;
}
