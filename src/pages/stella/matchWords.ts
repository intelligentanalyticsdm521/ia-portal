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

/** The running line under the list; Match is allowed only when `exact`. */
export function selectionWords(selected: number, amount: number): { text: string; exact: boolean } {
  const exact = Math.abs(selected - amount) < 0.005;
  if (exact) return { text: `Selected ${money(selected)} — matches this line.`, exact };
  const diff = selected - amount;
  return {
    text: diff < 0
      ? `Selected ${money(selected)} of ${money(amount)} — ${money(-diff)} to go.`
      : `Selected ${money(selected)} — ${money(diff)} more than this line. Untick something.`,
    exact,
  };
}
