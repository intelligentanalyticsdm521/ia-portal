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

/**
 * The matched box's title. A deposit Stripe paid out carries the fee rows beside
 * the payments (dev click 19 Oct 2026: "the deposit of 6 payments" for 3 payments
 * and 3 fees), so the rows are counted by what they are.
 */
export function matchedTitle(kind: "deposit" | "reimbursement", rows: Array<{ direction?: string | null }>, settled?: { fee?: number; draw?: number } | null): string {
  const n = rows.length;
  if (kind === "reimbursement") return `Matched: a reimbursement for ${n} line${n === 1 ? "" : "s"}${settled?.draw ? ` (${money(settled.draw)} as a draw to you)` : ""}`;
  const fees = rows.filter((r) => r.direction === "outflow").length;
  const payments = n - fees;
  const paymentsWords = `${payments} payment${payments === 1 ? "" : "s"}`;
  if (fees) return `Matched: the deposit of ${paymentsWords} less ${fees} fee${fees === 1 ? "" : "s"}`;
  return `Matched: the deposit of ${paymentsWords}${settled?.fee ? ` (${money(settled.fee)} processing fees)` : ""}`;
}

/** A candidate as the panel sees it: money in positive, a fee riding with its payment negative. */
export type UnitRow = { transaction_id: string; amount: number; direction?: string | null; rides_with?: string | null };

/**
 * Candidates grouped into units: a payment with the Stripe fee rows that ride
 * with it (`rides_with` = the payment's id, lib/stripeMoney.js). The panel
 * ticks a unit, and its value is the net the bank shows.
 */
export function unitsOf<T extends UnitRow>(rows: T[]): Array<{ id: string; head: T; fees: T[]; net: number }> {
  const byId = new Map(rows.map((r) => [r.transaction_id, r]));
  const units = new Map<string, { id: string; head: T; fees: T[]; net: number }>();
  for (const r of rows) {
    const headId = r.rides_with && byId.has(r.rides_with) ? r.rides_with : r.transaction_id;
    if (!units.has(headId)) units.set(headId, { id: headId, head: byId.get(headId) as T, fees: [], net: 0 });
    const u = units.get(headId)!;
    if (headId !== r.transaction_id) u.fees.push(r);
    u.net = Number((u.net + (r.direction === "outflow" ? -Math.abs(r.amount) : Math.abs(r.amount))).toFixed(2));
  }
  return [...units.values()];
}

/** The net of the ticked rows: payments less the fees riding with them. */
export function selectedNet(rows: UnitRow[], picked: Set<string>): number {
  let s = 0;
  for (const r of rows) if (picked.has(r.transaction_id)) s += r.direction === "outflow" ? -Math.abs(r.amount) : Math.abs(r.amount);
  return Number(s.toFixed(2));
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
