// matchWords — the words of the match box (MatchPanel.tsx), kept pure so the
// test can read them without the Portal's sign-in machinery.
export type MatchKind = "deposit" | "reimbursement";

const money = (n: number) => `$${Math.abs(n).toFixed(2)}`;

/** The words above the list, by kind. */
export function matchIntro(kind: MatchKind): { title: string; help: string; button: string } {
  return kind === "deposit"
    ? {
        title: "Already in your books?",
        help: "If this deposit is the bank's side of customer payments STELLA already holds (OLIVER payments land by themselves), match it so the income isn't counted twice.",
        button: "Find the payments",
      }
    : {
        title: "A reimbursement to you?",
        help: "If this transfer paid you back for business costs on your personal card, match it to those lines. They stop counting toward Owed to you, and the money leaves your books once.",
        button: "Find the lines",
      };
}

/** Processing fees are a few percent of the payments; a bigger gap is a wrong pick. */
export const FEE_SHARE_MAX = 0.1;

/**
 * The running line under the list. `exact` means Match may go: equal to the
 * cent, or a gap the books can explain - a processing fee kept out of a
 * deposit (19 Oct 2026, Brandon: "only $100.91 gets actually sent"), or the
 * rest of a transfer being a draw to the owner ("I transfer the money and
 * reimburse myself").
 */
export function selectionWords(kind: MatchKind, selected: number, amount: number): { text: string; exact: boolean } {
  const gap = Number((selected - amount).toFixed(2));
  if (Math.abs(gap) < 0.005) return { text: `Selected ${money(selected)} — matches this line.`, exact: true };
  if (kind === "deposit") {
    if (gap > 0 && gap <= selected * FEE_SHARE_MAX) return { text: `Selected ${money(selected)} — ${money(gap)} more than this deposit; the difference is booked as card processing fees.`, exact: true };
    if (gap > 0) return { text: `Selected ${money(selected)} — ${money(gap)} more than this deposit, too much for a processing fee. Untick a payment.`, exact: false };
    return { text: `Selected ${money(selected)} of ${money(amount)} — ${money(-gap)} to go. Pick the rest of the payments this deposit banked.`, exact: false };
  }
  if (gap < 0) return { text: `Selected ${money(selected)} of ${money(amount)} — the rest (${money(-gap)}) is booked as a draw to you.`, exact: true };
  return { text: `Selected ${money(selected)} — ${money(gap)} more than this transfer. Untick something; a transfer pays back whole lines.`, exact: false };
}
