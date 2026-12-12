// Month end, step 2 (8 Dec 2026, Codex walk: "Cash-Operating last reconciled through 4/30/2001" while the month said closed).
// Two plain-word fixes that read what the page already knows: a reconciled-through date far before the month is called out,
// and a closed month says reconciling is a separate check, not a condition of the lock.
import { accountLine, usDate, type MonthEndAccount } from "./monthEndWords";

/** A reconciled-through date more than a year before the month being closed reads as a mistyped statement date. */
export function isFarBehind(through: string | null | undefined, period: { start: string; end: string }): boolean {
  if (!through) return false;
  const y = Number(String(through).slice(0, 4));
  const py = Number(String(period.start).slice(0, 4));
  return Number.isFinite(y) && Number.isFinite(py) && y < py - 1;
}

/** One account's line on step 2: the usual words, plus a plain warning when its date is far behind the month. */
export function accountLineFor(a: MonthEndAccount, period: { start: string; end: string }): { detail: string; button: string | null } {
  const line = accountLine(a, period);
  if (!isFarBehind(a.reconciled_through, period)) return line;
  return { ...line, detail: `${line.detail} · ${usDate(a.reconciled_through)} is a long time ago, so check the statement dates you typed last time` };
}

/** What a closed month says above the account list, so the list and the lock do not seem to disagree. */
export function closedMonthNote(closed: boolean, month: string, accountsLeft: number): string | null {
  if (!closed) return null;
  const left = accountsLeft > 0
    ? ` ${accountsLeft} account${accountsLeft === 1 ? " is" : "s are"} not matched to ${accountsLeft === 1 ? "its" : "their"} statement yet; closing did not need that.`
    : "";
  return `${month} is already closed and locked. Reconciling is a separate check against your bank statement and can still be done.${left}`;
}

/** The Close anyway question names what is left in the same words the page uses (8 Dec 2026: the page said 3 accounts, the question said 1 thing). */
export function closeAnywayAskFor(month: string, items: Array<{ text: string }>): { title: string; body: string; confirmLabel: string; cancelLabel: string } {
  const left = items.map((i) => i.text).join("; ");
  return {
    title: `Close ${month} anyway?`,
    body: `Still to do: ${left}. Everything dated in ${month} is locked as it is now. You can reopen it later, and that is recorded.`,
    confirmLabel: "Yes, close it",
    cancelLabel: "Not yet",
  };
}
