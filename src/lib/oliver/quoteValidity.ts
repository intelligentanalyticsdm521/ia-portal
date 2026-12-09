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

// Codex r4 (9 Dec 2026, quote-customer-details): the status filters are named for what the owner is asking:
// Waiting for answer (sent or viewed, still inside its date) / Expired (stored Expired, or Sent past its date) /
// Accepted / Declined. "Sent" mixed the expired ones in with the ones still waiting.
export type QuoteStatusGroup = "draft" | "sent" | "waiting" | "expired" | "accepted" | "declined" | "other";
export const QUOTE_STATUS_PILLS: Array<{ key: Exclude<QuoteStatusGroup, "other">; label: string }> = [
  { key: "draft", label: "Drafts" },
  // Codex phone r8 (9 Dec 2026, quote-customer-details): "Sent" = every quote that went out and has no answer yet, expired ones included,
  // so the filter is never empty while sent quotes exist.
  { key: "sent", label: "Sent" },
  { key: "waiting", label: "Waiting for answer" },
  { key: "expired", label: "Expired" },
  { key: "accepted", label: "Accepted" },
  { key: "declined", label: "Declined" },
];

export function statusGroupOf(status: string, validUntil: string | null | undefined, now: number = Date.now()): QuoteStatusGroup {
  const s = shownStatus(status, validUntil, now);
  if (s === "draft") return "draft";
  if (s === "sent" || s === "viewed") return "waiting";
  if (s === "expired") return "expired";
  if (s === "accepted" || s === "invoiced") return "accepted";
  if (s === "declined" || s === "rejected") return "declined";
  return "other";
}

/** The Sent filter: sent or viewed with no answer, still in date or expired. */
export function isSentUnanswered(status: string, validUntil: string | null | undefined, now: number = Date.now()): boolean {
  const g = statusGroupOf(status, validUntil, now);
  return g === "waiting" || g === "expired";
}

/** Inside Sent, the two kinds are told apart (Codex phone r9, trust 2: Expired rows had no explanation). */
export const SENT_GROUPS: Array<{ key: "waiting" | "expired"; label: string }> = [
  { key: "waiting", label: "Waiting for an answer" },
  { key: "expired", label: "Expired, never answered" },
];

export function splitSent<T extends { status: string; validUntil?: string | null }>(rows: T[], now: number = Date.now()): Array<{ key: "waiting" | "expired"; header: string; rows: T[] }> {
  return SENT_GROUPS.map((g) => {
    const mine = rows.filter((r) => statusGroupOf(r.status, r.validUntil ?? null, now) === g.key);
    return { key: g.key, header: `${g.label} (${mine.length})`, rows: mine };
  }).filter((g) => g.rows.length > 0);
}

/** The line under an empty "Waiting for answer" filter (Codex money-loop r4, quote-to-job). */
export function noneWaitingLine(expired: number): string {
  return expired > 0 ? `None waiting. ${expired} expired. Extend one to send it again.` : "None waiting.";
}
