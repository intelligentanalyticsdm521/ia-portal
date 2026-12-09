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

/** Undated jobs say so instead of "inquiry" (Codex phone r10). */
export function jobStatusWord(status: string, hasDate: boolean): string {
  if (status === "inquiry" && !hasDate) return "No date yet";
  return String(status || "").replace(/_/g, " ");
}

/** "10:00 AM is booked. Closest open:" (Codex phone r10, clarity 3). */
export function bookedAskLine(time: string, anyOpen: boolean): string {
  return anyOpen ? `${time} is booked. Closest open:` : `${time} is booked. No other time is open that day.`;
}

/** A phone list shows the first PHONE_FIRST_ROWS, then "Show all N" (Codex phone r10, chase dialog). */
export const PHONE_FIRST_ROWS = 5;
export function firstRows<T>(rows: T[], showAll: boolean, cap: number = PHONE_FIRST_ROWS): T[] {
  return showAll ? rows : rows.slice(0, cap);
}
export function showAllLabel(total: number, cap: number = PHONE_FIRST_ROWS): string | null {
  return total > cap ? `Show all ${total}` : null;
}

/** Who to chase: name · amount · days. */
export function chaseOneLine(name: string, owed: string, lateCount: number, oldestDaysLate: number): string {
  const days = lateCount ? `${oldestDaysLate} day${oldestDaysLate === 1 ? "" : "s"} late` : "not late";
  return `${name} · ${owed} · ${days}`;
}
