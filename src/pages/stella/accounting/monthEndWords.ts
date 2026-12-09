// monthEndWords — the words and small rules of STELLA > Month end (RR-s2, RR-s3.2, RR-s3.3, RR-s4.2; 28 Nov 2026).
//
// Decided by the structures we already have (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28):
//   s2.1  a "Month end" group in the STELLA menu with Reconcile and Close the month (Ledger is at its
//         row limit); tabs switch the pane: 1 Review, 2 Reconcile, 3 Close
//   s2.2  both old doors (Ledger > Accounting > Bank Reconciliation, Settings > STELLA > Period Close)
//         stay, as links that open the new page
//   s2.3  Accounting says "Tools your bookkeeper uses: ..."
//   s3.2  Start a reconciliation lists bank and card accounts first, with "Show other accounts"
//   s3.3  its dates start the day after the last reconciliation and end on that month's last day
//   s4.2  "Periods you closed" with a Closed / Reopened pill filter; Reopen asks in the app's own box
// NOT built, they wait on Brandon: the opening balance filled from the last reconciliation (s3.1) and
// the warning or refusal when a month is closed with open items (s4.1).
// Pure, so test/money-loop-month-end-1128.test.mjs drives it.

// Month end is a view of the Accounting page's own address: the same catalog page, so no new page key.
export const MONTH_END_KEY = "stella_ledger_accounting";
export const MONTH_END_VIEW = "month_end";
export const MONTH_END_ROUTE = "/app/services/stella_ledger_accounting?view=month_end";
export type MonthEndStep = "review" | "reconcile" | "close";
export const MONTH_END_STEPS: readonly MonthEndStep[] = ["review", "reconcile", "close"];
export const monthEndRoute = (step: MonthEndStep) => `${MONTH_END_ROUTE}&step=${step}`;
export function monthEndStepFrom(asked: string | null | undefined): MonthEndStep {
  return (MONTH_END_STEPS as readonly string[]).includes(String(asked || "")) ? (asked as MonthEndStep) : "review";
}

/** Where Month end opens when the address names no step (Codex money-loop r3, 9 Dec 2026: "Close November" should open
 *  straight on the close step when the earlier steps are done): Close when no bank line needs a category and every
 *  bank or card account is matched to its statement, else the first step. PURE. */
export function monthEndStartStep(asked: string | null | undefined, d: { unreviewed?: number; to_reconcile?: number } | null | undefined): MonthEndStep {
  if (asked) return monthEndStepFrom(asked);
  if (d && Number(d.unreviewed || 0) === 0 && Number(d.to_reconcile || 0) === 0) return "close";
  return "review";
}

export interface MonthEndAccount {
  coa_account_id: string;
  code: string | null;
  name: string;
  type: string;
  is_bank_or_card: boolean;
  reconciled_through: string | null;
  in_progress: number;
  done: boolean;
  next_window: { start: string; end: string };
}
export interface MonthEndData {
  today: string;
  period: { start: string; end: string };
  unreviewed: number;
  accounts: MonthEndAccount[];
  to_reconcile: number;
  bank_accounts: number;
}

/** YYYY-MM-DD -> 10/31/2026. */
export function usDate(iso?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? `${Number(m[2])}/${Number(m[3])}/${m[1]}` : "";
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "October" for a period inside one month, else "10/1/2026 to 11/15/2026". */
export function periodName(p: { start: string; end: string } | null | undefined): string {
  if (!p) return "the month";
  return p.start.slice(0, 7) === p.end.slice(0, 7) ? MONTHS[Number(p.start.slice(5, 7)) - 1] : `${usDate(p.start)} to ${usDate(p.end)}`;
}

export const MONTH_END_WORDS = {
  title: "Month end",
  subtitle: (d: MonthEndData | null) => `Three steps to finish ${periodName(d?.period)}. Do them in order.`,
  accountingSubtitle: "Tools your bookkeeper uses: opening balances, journal entries, the change record, documents and deadlines.",
  movedReconcile: { text: "Bank reconciliation is under Month end now, with Close the month.", button: "Open Month end: Reconcile" },
  movedClose: { text: "Closing a month is under Month end now, next to Reconcile.", button: "Open Month end: Close the month" },
  showOthers: "Show other accounts",
  hideOthers: "Bank and card accounts only",
  bankOnlyHint: "Bank and card accounts only.",
  periodsTitle: "Periods you closed",
} as const;

/** The three tabs, each with what is left on it. */
export function monthEndTabs(d: MonthEndData | null): { key: MonthEndStep; label: string }[] {
  const month = periodName(d?.period);
  return [
    { key: "review", label: d && d.unreviewed > 0 ? `1 Review (${d.unreviewed} left)` : "1 Review" },
    { key: "reconcile", label: d && d.to_reconcile > 0 ? `2 Reconcile (${d.to_reconcile} account${d.to_reconcile === 1 ? "" : "s"})` : "2 Reconcile" },
    { key: "close", label: `3 Close ${month}` },
  ];
}

/** Step 1's sentence. */
export function reviewWords(d: MonthEndData): { lead: string; detail: string; clear: boolean } {
  const month = periodName(d.period);
  if (d.unreviewed > 0) {
    return {
      clear: false,
      lead: `${d.unreviewed} bank line${d.unreviewed === 1 ? "" : "s"} from ${month} still need${d.unreviewed === 1 ? "s" : ""} a category.`,
      detail: "Books you close with these open will be missing costs.",
    };
  }
  return { clear: true, lead: `Every bank line from ${month} has a category.`, detail: "Nothing is waiting in the Inbox for this month." };
}

/** Step 2's line for one account. */
export function accountLine(a: MonthEndAccount, period: { start: string; end: string }): { detail: string; button: string | null } {
  const month = periodName(period);
  if (a.done) return { detail: `Reconciled through ${usDate(a.reconciled_through)}`, button: null };
  const detail = a.reconciled_through ? `Last reconciled through ${usDate(a.reconciled_through)}` : "Never reconciled";
  return { detail: a.in_progress > 0 ? `${detail} · one is started` : detail, button: a.in_progress > 0 ? "Carry on" : `Reconcile ${month}` };
}

/** The accounts Start a reconciliation lists: bank and card first; every other one behind the link (s3.2). */
export function startAccounts<T extends { coa_account_id: string }>(all: T[], data: MonthEndData | null, showOthers: boolean): T[] {
  if (!data) return all;
  const bank = new Set(data.accounts.filter((a) => a.is_bank_or_card).map((a) => String(a.coa_account_id).toUpperCase()));
  const first = all.filter((a) => bank.has(String(a.coa_account_id).toUpperCase()));
  // A chart with no account that reads as a bank or card account hides nothing: every account is offered.
  if (!first.length || showOthers) return [...first, ...all.filter((a) => !bank.has(String(a.coa_account_id).toUpperCase()))];
  return first;
}

/** The dates a new reconciliation of this account opens on (s3.3). null: leave the boxes as they are. */
export function startWindow(accountId: string, data: MonthEndData | null): { start: string; end: string } | null {
  const a = data?.accounts.find((x) => String(x.coa_account_id).toUpperCase() === String(accountId).toUpperCase());
  return a ? a.next_window : null;
}

/** "Periods you closed": the Closed / Reopened pills and the rows each shows (s4.2). */
export type PeriodFilter = "closed" | "reopened";
export function periodPills(rows: Array<{ status: string }>): { key: PeriodFilter; label: string; count: number }[] {
  const closed = rows.filter((r) => r.status === "closed").length;
  return [
    { key: "closed", label: "Closed", count: closed },
    { key: "reopened", label: "Reopened", count: rows.length - closed },
  ];
}
export function periodsFor<T extends { status: string }>(rows: T[], filter: PeriodFilter): T[] {
  return rows.filter((r) => (filter === "closed" ? r.status === "closed" : r.status !== "closed"));
}

/** "July 2001" for a period inside one month, else "7/1/2001 to 8/15/2001": a closed period can be any year. */
export function periodNameWithYear(p: { start: string; end: string }): string {
  return p.start.slice(0, 7) === p.end.slice(0, 7) ? `${periodName(p)} ${p.start.slice(0, 4)}` : periodName(p);
}

/** The Reopen question, asked in the app's own box. It names the year (29 Nov 2026: "Reopen July?" did not). */
export function reopenAsk(p: { period_start: string; period_end: string }): { title: string; body: string; confirmLabel: string; cancelLabel: string } {
  const name = periodNameWithYear({ start: String(p.period_start).slice(0, 10), end: String(p.period_end).slice(0, 10) });
  return {
    title: `Reopen ${name}?`,
    body: "Everything in it becomes editable again. This is recorded.",
    confirmLabel: "Yes, reopen it",
    cancelLabel: "Keep it closed",
  };
}
/** Close anyway asks once more, like Reopen (Codex close-the-month, 8 Dec 2026: "Close anyway closed November at once"). */
export function closeAnywayAsk(month: string, left: number): { title: string; body: string; confirmLabel: string; cancelLabel: string } {
  return {
    title: `Close ${month} with ${left} thing${left === 1 ? "" : "s"} still to do?`,
    body: "Everything dated in it is locked as it is now. You can reopen it later, and that is recorded.",
    confirmLabel: "Yes, close it",
    cancelLabel: "Not yet",
  };
}
export const DELETE_RECONCILIATION_ASK = {
  title: "Delete this reconciliation?",
  body: "Nothing in your ledger changes: only this worksheet goes.",
  confirmLabel: "Yes, delete it",
} as const;

// 7 Dec 2026, Brandon's money-loop walk: "what are we trying to accomplish here. Are there supposed to be
// outstanding items that are flagged as opened, I don't really understand the purpose here. I'm not an
// accountant." The page now says what closing is for, and "Safe to close" appears ONLY when nothing is left.
export const CLOSE_PURPOSE = {
  lead: "Closing a month locks it, so nobody changes that month's numbers by accident.",
  how: "Do it once everything for the month is reviewed: every bank line has a category (step 1) and each bank or card account matches its statement (step 2). Closing is never a trap: you can reopen a month, and it is recorded when you do.",
  reconcileWhat: "Reconcile means checking that what STELLA shows for an account matches the bank's own statement.",
} as const;

export interface CloseLeftItem {
  key: "inbox" | "reconcile" | "ledger";
  text: string;
  button: string;
  /** Where the button goes. */
  route: string;
}
export interface CloseReadiness {
  /** True ONLY when nothing is left. null: still reading. */
  safe: boolean | null;
  month: string;
  items: CloseLeftItem[];
  /** Said in the Close dialog when something is left: what happens if you close anyway. */
  ifYouCloseAnyway: string | null;
  /** This month is already locked (a closed period covers it): nothing is left to do for it. */
  closed: boolean;
}

/** Is the month already inside a closed period? Periods come from GET /ledger/periods. */
export function periodIsClosed(
  period: { start: string; end: string } | null | undefined,
  periods: Array<{ period_start: string; period_end: string; status: string }> | null | undefined,
): boolean {
  if (!period || !periods) return false;
  return periods.some((p) => p.status === "closed" && String(p.period_start).slice(0, 10) <= period.start && String(p.period_end).slice(0, 10) >= period.end);
}

/** What is left before this month can be closed, in plain words, each with the button that goes to it. */
export function closeReadiness(
  d: MonthEndData | null,
  tb: { balanced: boolean; difference: number } | null,
  closed = false,
): CloseReadiness {
  if (!d) return { safe: null, month: periodName(null), items: [], ifYouCloseAnyway: null, closed: false };
  const month = periodName(d.period);
  if (closed) return { safe: null, month, items: [], ifYouCloseAnyway: null, closed: true };
  const items: CloseLeftItem[] = [];
  if (d.unreviewed > 0) {
    items.push({
      key: "inbox",
      text: `${d.unreviewed} bank line${d.unreviewed === 1 ? "" : "s"} still need${d.unreviewed === 1 ? "s" : ""} a category`,
      button: "Open the Inbox",
      route: "/app/services/stella_ledger_inbox",
    });
  }
  if (d.to_reconcile > 0) {
    items.push({
      key: "reconcile",
      text: `${d.to_reconcile} bank or card account${d.to_reconcile === 1 ? "" : "s"} not yet matched to ${d.to_reconcile === 1 ? "its" : "their"} statement`,
      button: "Reconcile",
      route: monthEndRoute("reconcile"),
    });
  }
  if (tb && !tb.balanced) {
    items.push({
      key: "ledger",
      text: `Your ledger is out by $${Math.abs(tb.difference).toFixed(2)}`,
      button: "Open the Trial Balance",
      route: "/app/services/stella_ledger_trial_balance",
    });
  }
  const safe = items.length === 0;
  return {
    safe,
    month,
    items,
    closed: false,
    ifYouCloseAnyway: safe ? null
      : `If you close ${month} anyway, the lines above are locked as they are. Costs that were never categorized stay missing from your profit and tax numbers until you reopen the month (it is recorded) or post an adjusting entry.`,
  };
}
