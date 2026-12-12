// Money loop designs, 28 Nov 2026: Month end (items 6 and 7 of Wave 1).
//
//   RR-s2.1  a "Month end" group in the STELLA menu with Reconcile and Close the month; one page, three
//            tabs that switch the pane (1 Review, 2 Reconcile, 3 Close)
//   RR-s2.2  both old doors stay, as links that open the new page
//   RR-s2.3  Accounting says "Tools your bookkeeper uses: ..."
//   RR-s3.2  Start a reconciliation: bank and card accounts first, with "Show other accounts"
//   RR-s3.3  its dates start the day after the last reconciliation; delete asks in the app's own box
//   RR-s4.2  "Periods you closed" with a Closed / Reopened pill filter; Reopen asks in the app's own box
//   NOT built (they wait on Brandon): s3.1 the opening balance, s4.1 the warning at close
//
// Gate D: the Bank Reconciliation screen and the Period Close screen moved whole. Every control of each
// is pinned below, read from the code that draws them.
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; 28 Nov 2026):
//   · startAccounts - other accounts dropped for good          -> "every other account is one press away" RED
//   · periodsFor - reopened rows shown under Closed            -> "reopened periods are behind their own pill" RED
//   · PeriodClosePage - window.confirm back                    -> "no browser boxes" RED
//   · AccountingPage - opening balance filled from the server  -> "the opening balance is not decided here" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  MONTH_END_WORDS, MONTH_END_ROUTE, monthEndRoute, monthEndStepFrom, monthEndTabs, reviewWords, accountLine, startAccounts, startWindow,
  periodPills, periodsFor, reopenAsk, periodName, DELETE_RECONCILIATION_ASK,
} from "../src/pages/stella/accounting/monthEndWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");
const NATIVE = /(?<![.\w$])(?:window\s*\.\s*)?(?:confirm|prompt|alert)\s*\(/;

const acct = (id, name, bank, through, extra = {}) => ({
  coa_account_id: id, code: id, name, type: "asset", is_bank_or_card: bank, reconciled_through: through, in_progress: 0,
  done: through === "2026-10-31", next_window: through ? { start: "2026-10-01", end: "2026-10-31" } : { start: "2026-10-01", end: "2026-10-31" }, ...extra,
});
const DATA = {
  today: "2026-11-28", period: { start: "2026-10-01", end: "2026-10-31" }, unreviewed: 10, to_reconcile: 1, bank_accounts: 2,
  accounts: [acct("1000", "Cash - Operating", true, "2026-09-30"), acct("2100", "Business credit card", true, "2026-10-31"), acct("1200", "Accounts Receivable", false, null), acct("1600", "Equipment", false, null)],
};
const ALL = DATA.accounts.map((a) => ({ coa_account_id: a.coa_account_id, code: a.code, name: a.name }));

describe("RR-s2: Month end has its own place", () => {
  test("the menu group, with Reconcile and Close the month, inside STELLA's own menu", () => {
    const nav = read("components/SubNav.tsx");
    assert.match(nav, /label: "Month end", icon: CreditCard, collapsible: true, sectionId: "stella_month_end",/);
    // A view of the Accounting page's own address: the same catalog page and plan answer, no new page key.
    assert.ok(nav.includes('{ key: "stella_ledger_accounting", id: "stella_month_end_reconcile", label: "Reconcile", route: "/app/services/stella_ledger_accounting?view=month_end&step=reconcile" }'));
    assert.ok(nav.includes('{ key: "stella_ledger_accounting", id: "stella_month_end_close", label: "Close the month", route: "/app/services/stella_ledger_accounting?view=month_end&step=close" }'));
    assert.match(nav, /get\("view"\) === "month_end"\) \{\s+return "stella_month_end";/, "the address opens the Month end group, not Ledger");
    const ledger = nav.slice(nav.indexOf('sectionId: "stella_ledger"'), nav.indexOf('sectionId: "stella_payroll"'));
    assert.equal((ledger.match(/\{ key: "stella_ledger_/g) || []).length, 8, "Ledger keeps its eight rows: nothing was moved out to make room");
    assert.match(read("pages/stella/accounting/AccountingPage.tsx"), /return params\.get\("view"\) === MONTH_END_VIEW \? <StellaMonthEndPage \/> : <AccountingTabsPage \/>;/);
    assert.equal(MONTH_END_ROUTE, "/app/services/stella_ledger_accounting?view=month_end");
    assert.equal(monthEndRoute("close"), "/app/services/stella_ledger_accounting?view=month_end&step=close");
  });

  test("three tabs that say what is left, opening on Review", () => {
    assert.deepEqual(monthEndTabs(DATA).map((t) => t.label), ["1 Review (10 left)", "2 Reconcile (1 account)", "3 Close October"]);
    assert.deepEqual(monthEndTabs({ ...DATA, unreviewed: 0, to_reconcile: 0 }).map((t) => t.label), ["1 Review", "2 Reconcile", "3 Close October"]);
    assert.deepEqual(monthEndTabs(null).map((t) => t.key), ["review", "reconcile", "close"]);
    assert.equal(monthEndStepFrom("close"), "close");
    assert.equal(monthEndStepFrom(null), "review");
    assert.equal(monthEndStepFrom("x"), "review");
    assert.equal(MONTH_END_WORDS.subtitle(DATA), "Three steps to finish October. Do them in order.");
    assert.equal(periodName({ start: "2026-10-01", end: "2026-11-15" }), "10/1/2026 to 11/15/2026");
  });

  test("step 1 and step 2 say it in plain words", () => {
    assert.deepEqual(reviewWords(DATA), { clear: false, lead: "10 bank lines from October still need a category.", detail: "Books you close with these open will be missing costs." });
    assert.equal(reviewWords({ ...DATA, unreviewed: 1 }).lead, "1 bank line from October still needs a category.");
    assert.equal(reviewWords({ ...DATA, unreviewed: 0 }).clear, true);
    assert.deepEqual(accountLine(DATA.accounts[0], DATA.period), { detail: "Last reconciled through 9/30/2026", button: "Reconcile October" });
    assert.deepEqual(accountLine(DATA.accounts[1], DATA.period), { detail: "Reconciled through 10/31/2026", button: null });
    assert.deepEqual(accountLine({ ...DATA.accounts[0], reconciled_through: null }, DATA.period), { detail: "Never reconciled", button: "Reconcile October" });
    assert.equal(accountLine({ ...DATA.accounts[0], in_progress: 1 }, DATA.period).button, "Carry on");
  });

  test("the page reports and never stops a close (s4.1 waits on Brandon)", () => {
    const page = read("pages/stella/accounting/MonthEndPage.tsx");
    assert.match(page, /api\.get<MonthEndData>\("\/ledger\/month-end"\)/);
    assert.match(page, /<ReconcileTab monthEnd=\{data\} startFor=\{startFor\}/);
    assert.match(page, /<PlanWall serviceKey="stella_settings_period_close">\s+<PeriodCloseBody onChanged=\{load\} ready=\{ready\} \/>/, "closing keeps its plan wall");
    const close = read("pages/stella/accounting/PeriodClosePage.tsx");
    // 7 Dec 2026 (Brandon): the Close dialog now lists what is left and says what closing anyway does; it still never refuses.
    assert.match(close, /Close anyway/);
    assert.doesNotMatch(close, /Fix these first|disabled=\{[^}]*ready/, "closing is never refused on open items");
  });

  test("both old doors stay, as links that open the new page; Accounting's new sentence", () => {
    const acc = read("pages/stella/accounting/AccountingPage.tsx");
    assert.match(acc, /\{ key: "reconcile", label: "Bank Reconciliation" \}/, "the Accounting tab is still listed");
    assert.match(acc, /<Link to=\{monthEndRoute\("reconcile"\)\}/);
    assert.match(acc, /subtitle=\{MONTH_END_WORDS\.accountingSubtitle\}/);
    assert.equal(MONTH_END_WORDS.accountingSubtitle, "Tools your bookkeeper uses: opening balances, journal entries, the change record, documents and deadlines.");
    for (const tab of ["Move from QuickBooks", "Opening Balances", "Journal Entries", "Bank Reconciliation", "Audit Log", "Document Library", "Compliance Reminders"]) {
      assert.ok(acc.includes(`label: "${tab}"`), `Accounting kept its ${tab} tab`);
    }
    const close = read("pages/stella/accounting/PeriodClosePage.tsx");
    assert.match(close, /export function StellaPeriodClosePage\(\) \{\s+return \(\s+<StellaShell title="Period Close"/);
    assert.match(close, /<Link to=\{monthEndRoute\("close"\)\}/);
    assert.match(read("components/SubNav.tsx"), /\{ key: "stella_settings_period_close", label: "Period Close", route: "\/app\/services\/stella_settings_period_close" \}/, "Settings > STELLA > Period Close is still a row");
  });
});

describe("RR-s3.2 and RR-s3.3: Start a reconciliation", () => {
  test("bank and card accounts first; every other account is one press away", () => {
    assert.deepEqual(startAccounts(ALL, DATA, false).map((a) => a.code), ["1000", "2100"]);
    assert.deepEqual(startAccounts(ALL, DATA, true).map((a) => a.code), ["1000", "2100", "1200", "1600"]);
    assert.deepEqual(startAccounts(ALL, null, false).map((a) => a.code), ["1000", "2100", "1200", "1600"], "the read did not answer: the list as it was");
    const none = { ...DATA, accounts: DATA.accounts.map((a) => ({ ...a, is_bank_or_card: false })) };
    assert.equal(startAccounts(ALL, none, false).length, 4, "a chart with no bank account hides nothing");
    assert.equal(MONTH_END_WORDS.showOthers, "Show other accounts");
  });

  test("the dates start the day after the last reconciliation", () => {
    assert.deepEqual(startWindow("1000", DATA), { start: "2026-10-01", end: "2026-10-31" });
    assert.equal(startWindow("9999", DATA), null);
    assert.equal(startWindow("1000", null), null);
    const acc = read("pages/stella/accounting/AccountingPage.tsx");
    assert.match(acc, /setForm\(\(f\) => \(\{ \.\.\.f, coa_account_id: id, \.\.\.\(w \? \{ statement_start: w\.start, statement_end: w\.end \} : \{\}\) \}\)\);/);
  });

  test("the opening balance is not decided here (s3.1 waits on Brandon)", () => {
    const acc = read("pages/stella/accounting/AccountingPage.tsx");
    assert.match(acc, /opening_balance: "0", closing_balance: ""/, "it starts where it started before");
    const pick = acc.slice(acc.indexOf("function pickAccount(id: string)"), acc.indexOf("const loadDetail = useCallback"));
    assert.doesNotMatch(pick, /opening_balance/);
    assert.doesNotMatch(read("pages/stella/accounting/monthEndWords.ts").replace(/^\s*\/\/.*$/gm, ""), /opening_balance|closing_balance/i);
  });

  test("Gate D: the Bank Reconciliation screen kept every control", () => {
    const acc = read("pages/stella/accounting/AccountingPage.tsx");
    const tab = acc.slice(acc.indexOf("export function ReconcileTab("));
    const had = [
      'title="Reconciliations"', "Start one", '{ key: "period", label: "Statement" }', '{ key: "account_name", label: "Account" }', '{ key: "closing_balance", label: "Closing"',
      '{ key: "cleared_count", label: "Cleared"', '{ key: "status", label: "Status" }', "<Trash2 size={12} />", 'title="No reconciliations yet"',
      'label="Statement movement"', 'label="Cleared so far"', 'label="Difference"', "Finish", "There is still a difference to explain.", "<BankStatementImport",
      'type="checkbox" checked={l.is_cleared}', 'title="Start a reconciliation"', 'label="Statement from"', 'label="to"', 'label="Opening balance"', 'label="Closing balance"',
      "The number on your statement", "/complete`", ">Back<",
    ];
    for (const piece of had) assert.ok(tab.includes(piece), `Bank Reconciliation lost: ${piece}`);
  });

  test("delete asks in the app's own box", () => {
    assert.deepEqual(DELETE_RECONCILIATION_ASK, { title: "Delete this reconciliation?", body: "Nothing in your ledger changes: only this worksheet goes.", confirmLabel: "Yes, delete it" });
    const acc = read("pages/stella/accounting/AccountingPage.tsx");
    const tab = acc.slice(acc.indexOf("export function ReconcileTab("));
    assert.doesNotMatch(tab, NATIVE);
    assert.match(tab, /setAsk\(\{ \.\.\.DELETE_RECONCILIATION_ASK, onConfirm: \(\) => void runAbandon\(r\) \}\);/);
  });
});

describe("RR-s4.2: Periods you closed", () => {
  const ROWS = [{ status: "closed", id: 1 }, { status: "open", id: 2 }, { status: "closed", id: 3 }];

  test("reopened periods are behind their own pill", () => {
    assert.deepEqual(periodPills(ROWS), [{ key: "closed", label: "Closed", count: 2 }, { key: "reopened", label: "Reopened", count: 1 }]);
    assert.deepEqual(periodsFor(ROWS, "closed").map((r) => r.id), [1, 3]);
    assert.deepEqual(periodsFor(ROWS, "reopened").map((r) => r.id), [2]);
    assert.equal(MONTH_END_WORDS.periodsTitle, "Periods you closed");
  });

  test("Reopen asks in the app's own box, with Keep it closed", () => {
    assert.deepEqual(reopenAsk({ period_start: "2026-09-01T00:00:00.000Z", period_end: "2026-09-30T00:00:00.000Z" }),
      { title: "Reopen September 2026?", body: "Everything in it becomes editable again. This is recorded.", confirmLabel: "Yes, reopen it", cancelLabel: "Keep it closed" });
  });

  test("no browser boxes on the Period Close screen", () => {
    const close = read("pages/stella/accounting/PeriodClosePage.tsx");
    assert.doesNotMatch(close, NATIVE);
    assert.match(close, /setAsk\(\{ \.\.\.reopenAsk\(p\), onConfirm: \(\) => void runReopen\(p\) \}\);/);
    assert.match(close, /<FilterBar pills=\{periodPills\(rows\)\} activePill=\{filter\}/);
    assert.match(close, /rows=\{periodsFor\(rows, filter\)\.map\(/);
  });

  test("Gate D: the Period Close screen kept every control", () => {
    const close = read("pages/stella/accounting/PeriodClosePage.tsx");
    const body = close.slice(close.indexOf("export function PeriodCloseBody("));
    const had = [
      "Close a period", "Your ledger is out by", "STELLA will refuse to close a period over an", '{ key: "period", label: "Period" }',
      '{ key: "state", label: "Status" }', '{ key: "closed_at", label: "Closed", type: "datetime" }', '{ key: "notes", label: "Notes" }', "<Unlock size={12} /> Reopen",
      'title="No periods closed yet"', 'label="From"', 'label="To"', 'label="Notes"', "Optional: what was reviewed before closing?", "Close the period", "Cancel",
      "Everything dated inside this range is locked.", '"/ledger/periods/close"', "/reopen`", "/ledger/trial-balance?basis=cash",
    ];
    for (const piece of had) assert.ok(body.includes(piece), `Period Close lost: ${piece}`);
  });
});
