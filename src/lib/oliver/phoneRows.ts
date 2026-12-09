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
/** The customer window's Paid history on a phone: this many rows, then "Show all N paid". */
export const PHONE_PAID_ROWS = 3;
export function firstRows<T>(rows: T[], showAll: boolean, cap: number = PHONE_FIRST_ROWS): T[] {
  return showAll ? rows : rows.slice(0, cap);
}
export function showAllLabel(total: number, cap: number = PHONE_FIRST_ROWS): string | null {
  return total > cap ? `Show all ${total}` : null;
}

/** The inline prompt on a booked time: who has it, and the question (Codex phone r12, STUCK: tapping Booked did nothing). */
export function bookedPromptLine(time: string, who: string | null | undefined): string {
  const w = (who || "").trim();
  return `${time} is booked${w ? ` (${w})` : ""}. Book anyway at ${time}?`;
}

/** Home: the quotes line, one tap to the quotes waiting for an answer (Codex phone r12). */
export function homeQuotesWaitingLabel(waiting: number | null | undefined): string {
  return waiting == null ? "Quotes waiting for answer" : `Quotes waiting for answer: ${waiting}`;
}

/** Paid history on a phone: every row as a one-liner up to this many, then Show all (Codex phone r12). */
export const PHONE_PAID_ALL_UP_TO = 10;
/** How many paid rows a phone shows before "Show all": every row when there are 10 or fewer (no button), else the first 10. */
export function paidRowCap(_total: number): number { return PHONE_PAID_ALL_UP_TO; }

/** Needs scheduling: customer · job title (Codex phone r11: the rows were generic). */
export function needsSchedulingLine(customer: string | null | undefined, title: string | null | undefined): string {
  return [(customer || "").trim(), (title || "").trim() || "Untitled job"].filter(Boolean).join(" · ");
}

/** Which week the strip shows, in words: "this week" only when it contains today, else its range (Codex phone r11). */
export function weekWord(firstDay: Date, today: Date, rangeLabel: string): string {
  const a = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate()).getTime();
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return t >= a && t < a + 7 * 86400000 ? "this week" : rangeLabel;
}

/** The arrow's name for a week: "This week, " only when it holds today, "Next week, " / "Previous week, " only when it is exactly that. */
export function relWeekPrefix(targetFirst: Date, today: Date): string {
  const a = new Date(targetFirst.getFullYear(), targetFirst.getMonth(), targetFirst.getDate()).getTime();
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const k = Math.floor((a - t) / 86400000);
  if (k <= 0 && k > -7) return "This week, ";
  if (k > 0 && k < 7) return "Next week, ";
  if (k <= -7 && k > -14) return "Previous week, ";
  return "";
}

/** Who to chase: name · amount · days. */
export function chaseOneLine(name: string, owed: string, lateCount: number, oldestDaysLate: number): string {
  const days = lateCount ? `${oldestDaysLate} day${oldestDaysLate === 1 ? "" : "s"} late` : "not late";
  return `${name} · ${owed} · ${days}`;
}
