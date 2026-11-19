/**
 * lib/proposalFlow/amountWords.ts — what an amount column says for a proposal
 * that has no single total (17 Nov 2026).
 *
 * A proposal whose lines are charged on several billing bases stores no total
 * (D-164), and the lists printed "Per event". The server now sends the totals
 * by basis in words (`basis_totals_words`, oliver-api lib/proposalWire.js:
 * "$2,918 per storm · $840 once a season"), read off the document's own stamp,
 * and every list prints them through this one function. Never one sum.
 *
 * Pure.
 */

/** What the column said before, and still says when the API sends no words. */
export const PER_EVENT_WORDS = "Per event";

/**
 * The words for the amount cell, or null when the proposal has one total (the
 * cell prints the money as it always did).
 */
export function amountWords(
  row: { pricing_basis?: string | null; basis_totals_words?: string | null } | null | undefined,
): string | null {
  if (!row || row.pricing_basis !== "per_event") return null;
  const words = String(row.basis_totals_words ?? "").trim();
  return words || PER_EVENT_WORDS;
}

export default { amountWords, PER_EVENT_WORDS };
