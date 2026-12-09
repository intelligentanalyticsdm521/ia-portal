// Codex money-loop r3 (9 Dec 2026, quote-to-job): a quote still marked Sent after its valid-until date is Expired
// on screen. valid_until is a calendar day stored as an instant, so the quote stays valid through that whole day.
export const EXTEND_QUOTE_DAYS = 30;

export function isPastValid(status: string | null | undefined, validUntil: string | null | undefined, now: number = Date.now()): boolean {
  if (!validUntil || (status !== "sent" && status !== "viewed")) return false;
  const t = Date.parse(validUntil);
  return Number.isFinite(t) && t + 86400000 <= now;
}

/** The status word a list or pill shows: Expired for a sent quote past its date, else the stored status. */
export function shownStatus(status: string, validUntil: string | null | undefined, now: number = Date.now()): string {
  return isPastValid(status, validUntil, now) ? "expired" : status;
}
