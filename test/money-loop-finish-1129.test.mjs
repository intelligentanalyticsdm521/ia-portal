// test/money-loop-finish-1129.test.mjs — the Wave 1 money loop, finished (29 Nov 2026).
//
// The base-structure page edits left by the Wave 1 builder, each copying OLIVER Invoices, which already
// uses the shared pieces (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, section 1.1):
//   BASE-6   Ledger > Inbox: "Show N more" becomes the shared Pager; the queue line stays
//   BASE-16  Ledger > Inbox: Bulk assign draws the shared BulkBar (in the page flow, never sticky)
//   BASE-17  Ledger > Overview: the four money tiles are KPICard in a NumberRow; Transactions' money bar too
//   BASE-5   Ledger > Transactions: the hand-built Reimbursable / Personal pills are FilterBar pills
// and the two small findings of the Wave 1 click pass:
//   (c) the Month end menu heading lands on the Month end page itself (1 Review), as Ledger's opens Overview
//   (d) "Reopen July?" names the year: "Reopen July 2001?"
//
// Gate D (WORK_PROCESS section 9): each screen keeps every control it had; the lists below are the old
// screens' features read from their code (review/1117 590b3e29).
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · BulkBar — ignore selecting (hide at 0 always)            -> "selection mode: the bar shows at 0 …" RED
//   · BulkBar — the hint only at 0 again                        -> "the first tick never moves the list …" RED
//   · InboxBulkBar — position: sticky put back                  -> "the Inbox bar is the shared bar …" RED
//   · isOtherPage — ignore a landing's query                    -> "a landing with a query is the open page …" RED
//   · periodNameWithYear — drop the year                        -> "Reopen names the month and the year" RED
//   · Transactions — the Reimbursable pill loses its tour hook  -> "Gate D: Transactions kept everything" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

import { BulkBar } from "../src/components/oliver/ui/BulkBar.tsx";
import { FilterPills } from "../src/components/oliver/ui/FilterBar.tsx";
import { KPICard, NumberRow } from "../src/components/oliver/ui/KPICard.tsx";
import { InboxBulkBar } from "../src/pages/stella/InboxBulkBar.tsx";
import { StellaOverviewView } from "../src/pages/stella/StellaOverviewView.tsx";
import { isOtherPage, sectionLandingRoute, SUB_NAV_CONFIGS } from "../src/components/SubNav.tsx";
import { reopenAsk, periodNameWithYear } from "../src/pages/stella/accounting/monthEndWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");
const quiet = (fn) => { const e = console.error; console.error = () => {}; try { return fn(); } finally { console.error = e; } };
const render = (el) => quiet(() => renderToStaticMarkup(h(MemoryRouter, null, el)));

/* ── The shared bulk bar ─────────────────────────────────────────────────── */

describe("BulkBar: Invoices' bar, and a page with its own selection mode", () => {
  test("Invoices' use is unchanged: nothing at 0, then N selected, Clear and the actions", () => {
    assert.equal(render(h(BulkBar, { count: 0, onClear() {} })), "");
    const html = render(h(BulkBar, { count: 2, detail: "(1 draft · 1 sent)", onClear() {} }, h("button", null, "Send 1 draft")));
    assert.match(html, /<strong>2<\/strong> selected/);
    assert.ok(html.includes(">Clear<") && html.includes("Send 1 draft") && html.includes("(1 draft · 1 sent)"));
    assert.ok(html.includes("background:#E8F4FB"), "the light-blue card");
    assert.doesNotMatch(html, /sticky/);
  });

  test("selection mode: the bar shows at 0 with how to pick, and no Clear", () => {
    const html = render(h(BulkBar, { count: 0, selecting: true, hint: "Tick the lines.", onClear() {} }, h("button", null, "Done")));
    assert.ok(html.includes("Nothing selected yet") && html.includes("Tick the lines.") && html.includes(">Done<"));
    assert.ok(!html.includes(">Clear<"));
  });

  // Found clicking 29 Nov 2026 (Inbox > Bulk assign at 1366): the hint sat beside "Nothing selected yet"
  // and went with the first tick, the bar lost a line, and the second tick landed on the row below.
  test("the first tick never moves the list: the hint is the same line, under the row, either way", () => {
    const at0 = render(h(BulkBar, { count: 0, selecting: true, hint: "Tick the lines.", onClear() {} }));
    const at2 = render(h(BulkBar, { count: 2, selecting: true, hint: "Tick the lines.", onClear() {} }));
    const hintLine = (html) => (html.match(/<div style="[^"]*">Tick the lines\.<\/div>/) || [null])[0];
    assert.ok(hintLine(at0), "a line of its own under the row");
    assert.ok(at2.includes("Tick the lines."), "the hint stays after a tick");
    assert.equal(hintLine(at0), hintLine(at2), "the same line in both states");
  });
});

/* ── Ledger > Inbox ──────────────────────────────────────────────────────── */

const BAR = {
  shownCount: 100, selectedCount: 0, allSelected: false, onSelectAll() {}, onClear() {}, onDone() {},
  picker: h("span", null, "[picker]"), categoryPicked: false, onAssign() {},
  personalEligible: 0, personalSkipped: 0, asking: false, onAskPersonal() {}, onConfirmPersonal() {}, onCancelPersonal() {},
  busy: null,
};
const bar = (p) => render(h(InboxBulkBar, { ...BAR, ...p }));

describe("Ledger > Inbox on the shared pieces", () => {
  test("the Inbox bar is the shared bar: light blue, in the page flow, never sticky", () => {
    const html = bar({ selectedCount: 3, categoryPicked: true, personalEligible: 3 });
    assert.ok(html.includes('data-bulk-bar=""'), "drawn by BulkBar");
    assert.ok(html.includes("background:#E8F4FB"));
    assert.doesNotMatch(html, /position:\s*sticky/);
    assert.doesNotMatch(read("pages/stella/InboxBulkBar.tsx"), /position: "sticky"/);
  });

  test("the primary action is last, as on Invoices: Done, the picker, Mark N personal, Assign N", () => {
    const html = bar({ selectedCount: 3, categoryPicked: true, personalEligible: 3 });
    const at = (s) => html.indexOf(s);
    assert.ok(at(">Clear<") < at(">Done<") && at(">Done<") < at("[picker]") && at("[picker]") < at("Mark 3 personal") && at("Mark 3 personal") < at("Assign 3 to this category"));
  });

  test("the Inbox pages with the shared Pager and keeps its queue line", () => {
    const c = read("pages/stella/StellaLedgerInboxPage.tsx");
    assert.match(c, /<Pager page=\{page\} total=\{total\} perPage=\{INBOX_PAGE_SIZE\}/);
    assert.match(c, /\{queueLine\(total, rows\.length\)\}/);
    assert.doesNotMatch(c, /Show \$\{more\} more|showMore|moreToLoad/);
  });
});

describe("Gate D: the Inbox kept everything it had", () => {
  test("every control of the old bar is still drawn", () => {
    const none = bar({});
    for (const piece of ["Nothing selected yet", "shift-click another to pick everything between", "Select all 100 shown", ">Done<", "[picker]", "Assign to this category", "Mark personal"]) {
      assert.ok(none.includes(piece), `the bar lost: ${piece}`);
    }
    assert.ok(!bar({ selectedCount: 100, allSelected: true }).includes("Select all"));
    const some = bar({ selectedCount: 44, categoryPicked: true, personalEligible: 42, personalSkipped: 2 });
    for (const piece of [">Clear<", "Assign 44 to this category", "Mark 42 personal", "2 money-in lines will be left as they are."]) assert.ok(some.includes(piece), piece);
    assert.ok(bar({ selectedCount: 3, personalEligible: 3 }).includes("Pick a category first"));
    assert.ok(bar({ selectedCount: 6, personalEligible: 0, personalSkipped: 6 }).includes("None of these can be marked personal"));
    const ask = bar({ selectedCount: 44, personalEligible: 42, personalSkipped: 2, asking: true });
    assert.ok(ask.includes('role="alertdialog"') && ask.includes("Yes, mark 42 personal") && ask.includes(">Cancel<"));
    assert.ok(bar({ selectedCount: 44, categoryPicked: true, assignEligible: 41, assignSkipped: 3, assignSkippedSide: "in", moneyIn: 3, moneyOut: 41 }).includes("You picked 3 money-in and 41 money-out lines."));
    assert.ok(bar({ selectedCount: 120, busy: "personal", personalEligible: 120, progress: { sent: 50, total: 120 } }).includes("Marking… 50 of 120"));
    assert.ok(bar({ selectedCount: 120, categoryPicked: true, busy: "categorize", progress: { sent: 100, total: 120 } }).includes("Assigning… 100 of 120"));
    assert.ok(bar({ result: h("span", null, "Marked 42 personal.") }).includes('data-bulk-result="1"'));
  });

  test("every control of the old page is still there", () => {
    const s = read("pages/stella/StellaLedgerInboxPage.tsx");
    for (const piece of [
      "<FilterBar pills={FILTER_PILLS}", "queueLine(total, rows.length)", "Edit categories", 'data-tour="stella-inbox-approve"', 'data-tour="stella-inbox-bulk-assign"',
      'data-tour="stella-inbox-learned"', "<InboxBulkBar", 'data-tour="stella-inbox-quick-categorize"', 'data-tour="stella-inbox-categorize"', "<CoaCombobox",
      "markPersonal(r)", "canMarkPersonal(r)", 'header: "What we think"', 'header: "Reason"', "<TransactionDetailModal", "showRecord", "suggestionTitle(r.suggestion)",
      "data-shown-note", "data-queue-count", "onSelectAll={() => setSel((s) => selectAllShown(s, shownIds))}", "onDone={stopSelecting}", "result={noticeBox}", "progress={bulkProgress}",
      "<LearnedRulesWindow", "Search by counterparty or description",
    ]) assert.ok(s.includes(piece), `the Inbox lost: ${piece}`);
  });
});

/* ── Ledger > Overview ───────────────────────────────────────────────────── */

const OV = { month: "2026-10", income: 1200, expenses: -300, net: 900, owedToYou: 42.5, inboxCount: 2, expensesByAccount: [], cashflow: [], upcomingRecurring: [], accounts: [] };

describe("Ledger > Overview's money tiles are the shared number tiles", () => {
  test("four KPICard tiles in a NumberRow, as on Invoices", () => {
    const html = render(h(StellaOverviewView, { ov: OV, month: "2026-10", isCurrentMonth: true, plaidItems: [] }));
    assert.equal((html.match(/class="stat-card number-tile"/g) || []).length, 4);
    assert.match(html, /class="stat-row number-row" data-tour="stella-overview-kpis"/);
    assert.doesNotMatch(read("pages/stella/StellaOverviewView.tsx"), /function KpiTile/);
  });

  test("Gate D: the same four numbers, words, colours and tour hooks", () => {
    const html = render(h(StellaOverviewView, { ov: OV, month: "2026-10", isCurrentMonth: true, plaidItems: [] }));
    for (const piece of ["Money in", "Money out", "Net", "Owed to you", "$1,200.00", "$300.00", "$900.00", "$42.50", "in the black", "personal-card expenses", 'data-tour="stella-owed-tile"', "color:#047857", "color:#C2367F"]) {
      assert.ok(html.includes(piece), `the Overview lost: ${piece}`);
    }
    const red = render(h(StellaOverviewView, { ov: { ...OV, net: -5, owedToYou: 0 }, month: "2026-10", isCurrentMonth: true, plaidItems: [] }));
    assert.ok(red.includes("in the red") && red.includes("color:#B91C1C"));
  });
});

/* ── Ledger > Transactions ───────────────────────────────────────────────── */

describe("Ledger > Transactions on FilterBar pills and number tiles", () => {
  const c = read("pages/stella/StellaTransactionsPage.tsx");

  test("the pills are FilterBar pills: All, Reimbursable (what is owed), Personal, one at a time", () => {
    assert.match(c, /<FilterBar\s+pills=\{listPills\}\s+activePill=\{listPill\}\s+onPillChange=\{pickListPill\}/);
    assert.match(c, /const listPill = needsOnly \? "needs" : reimbOnly \? "reimbursable" : personalOnly \? "personal" : "all";/);
    assert.match(c, /setNeedsOnly\(key === "needs"\);\s*setReimbOnly\(key === "reimbursable"\);\s*setPersonalOnly\(key === "personal"\);/);
    assert.doesNotMatch(c, /onClick=\{\(\) => setReimbOnly\(!reimbOnly\)\}|onClick=\{\(\) => setPersonalOnly\(!personalOnly\)\}/, "no hand-built pill buttons");
  });

  test("a pill can carry a note, its own tour hook and hover words", () => {
    const html = render(h(FilterPills, { pills: [{ key: "all", label: "All" }, { key: "r", label: "Reimbursable", note: "$12.00 owed", dataTour: "stella-reimbursable-pill", title: "Only owed" }], active: "all", dataTour: "grp" }));
    assert.ok(html.includes('data-tour="stella-reimbursable-pill"') && html.includes("$12.00 owed") && html.includes('title="Only owed"'));
    assert.ok(html.includes('data-tour="grp-all"'), "the group hook still names the others");
  });

  test("the money bar is three KPICard tiles that still pick their tab", () => {
    assert.match(c, /<NumberRow dataTour="stella-money-bar" columns=\{3\}>/);
    assert.match(c, /<KPICard\s+label=\{label\}[\s\S]{0,200}onClick=\{\(\) => setTab\(targetTab\)\}\s+active=\{tab === targetTab\}/);
    const html = render(h(NumberRow, { columns: 3 }, h(KPICard, { label: "Net", value: "$1.00", onClick() {}, active: true })));
    assert.ok(html.includes("number-row number-row-3") && html.includes('aria-pressed="true"'));
    assert.match(read("styles/index.css"), /\.number-row\.number-row-3:not\(\.arion-page \.number-row\) \{ grid-template-columns: repeat\(3,1fr\); \}/);
  });

  test("Gate D: Transactions kept everything", () => {
    for (const piece of [
      'dataTour: "stella-reimbursable-pill"', "`${fmtMoney(owed)} owed`", 'title: "Show only personal-card expenses awaiting reimbursement"',
      `title: "Show personal charges you've excluded from your business books"`, 'searchPlaceholder="Search by counterparty, account, or memo…"',
      "Account: {coaFilterLabel}", 'aria-label="Clear account filter"', "Job: {jobFilterLabel}", 'aria-label="Clear job filter"',
      'moneyTile("Money in", toNum(money.income), "income", "#047857")', 'moneyTile("Money out", Math.abs(toNum(money.expenses)), "expenses")',
      'moneyTile("Net", toNum(money.net), "all"', "hint={rangeFooter(range)}", 'data-tour="stella-txn-range"', 'dataTour="stella-txn-tabs"',
      'if (reimbOnly) qs.set("reimbursable", "open");', 'if (personalOnly) qs.set("status", "personal");', "Nothing awaiting reimbursement",
    ]) assert.ok(c.includes(piece), `Transactions lost: ${piece}`);
  });
});

/* ── The two findings ────────────────────────────────────────────────────── */

describe("the Month end heading lands on the Month end page (1 Review)", () => {
  const stella = SUB_NAV_CONFIGS.stella.groups.find((g) => g.sectionId === "stella_month_end");
  const landing = "/app/services/stella_ledger_accounting?view=month_end"; // no step: opens on the first step still to do (9 Dec 2026)

  test("its landing is the group's own page, never its first row", () => {
    assert.equal(stella.landingRoute, landing);
    assert.equal(sectionLandingRoute(stella, false), landing);
    assert.notEqual(sectionLandingRoute(stella, false), stella.items[0].route);
    assert.equal(sectionLandingRoute(stella, true), undefined, "in the phone Menu a heading only opens its list");
  });

  test("a landing with a query is the open page only when its values match", () => {
    const path = "/app/services/stella_ledger_accounting";
    assert.equal(isOtherPage(landing, path, "?view=month_end&step=review"), false, "on 1 Review the heading opens or closes the list");
    assert.equal(isOtherPage(landing, path, "?view=month_end&step=reconcile"), false, "any step of Month end is the open page");
    assert.equal(isOtherPage(landing, path, ""), true, "Ledger > Accounting is another page");
    assert.equal(isOtherPage(landing, "/app/services/stella_ledger_inbox", "?view=month_end&step=review"), true);
  });

  test("a landing with no query keeps the 11 Nov rule", () => {
    assert.equal(isOtherPage("/app/services/stella_ledger_overview", "/app/services/stella_ledger_overview", ""), false);
    assert.equal(isOtherPage("/app/settings", "/app/settings", "?view=ida"), true);
    assert.equal(isOtherPage("/a", "/b", ""), true);
  });
});

describe("Reopen names the month and the year", () => {
  test("Reopen names the month and the year", () => {
    assert.equal(reopenAsk({ period_start: "2001-07-01T00:00:00.000Z", period_end: "2001-07-31T00:00:00.000Z" }).title, "Reopen July 2001?");
    assert.equal(periodNameWithYear({ start: "2026-09-01", end: "2026-09-30" }), "September 2026");
    assert.equal(periodNameWithYear({ start: "2026-10-01", end: "2026-11-15" }), "10/1/2026 to 11/15/2026", "dates already carry the year");
    assert.equal(reopenAsk({ period_start: "2001-07-01", period_end: "2001-07-31" }).cancelLabel, "Keep it closed");
  });
});

/* ── Found clicking: Match, then Close, asked about unsaved changes ──────── */

// D-MATCH-CLOSE-ASKS-UNSAVED (29 Nov 2026, review line only): Inbox > PRAIRIE MULCH DEPOT W1B-A > Match >
// Pay this bill ($187.43) > Close asked "Leave with unsaved changes?". The match wrote the memo on the
// server and the window took it as the owner's typing. MUTATION CHECK: dirty compares memo to txn.memo again
// -> this test RED.
describe("a match never leaves the line window 'unsaved'", () => {
  const m = read("pages/stella/TransactionDetailModal.tsx");
  test("unsaved means what the owner typed: the memo a match writes moves the baseline with it", () => {
    assert.match(m, /const \[bookMemo, setBookMemo\] = useState\(txn\.memo \|\| ""\);/);
    assert.match(m, /memo !== bookMemo \|\|/);
    assert.doesNotMatch(m, /memo !== \(txn\.memo \|\| ""\)/);
    assert.match(m, /setMemo\(\(cur\) => \(cur === bookMemo \|\| cur\.startsWith\("The bank's copy of "\) \? \(t\?\.memo \|\| ""\) : cur\)\);\s*setBookMemo\(t\?\.memo \|\| ""\);/);
  });
});

// Found at 390 (29 Nov 2026): FilterBar's 240 px search box cut Transactions' words short
// ("Search by counterparty, account, or me"); Invoices' too. On a phone it takes its own full row.
// MUTATION CHECK: the phone rule removed -> this test RED.
describe("FilterBar's search on a phone", () => {
  test("the search box takes its own full row under 768 px", () => {
    assert.match(read("components/oliver/ui/FilterBar.tsx"), /className="filter-bar-search"/);
    assert.match(read("styles/index.css"), /@media \(max-width: 767px\) \{ input\.filter-bar-search \{ width: 100% !important; margin-left: 0 !important;/);
  });
});

// Found running the Reconcile Tour (29 Nov 2026): "Start one, and the worksheet" ringed the step tabs, because
// DbButton does not pass data-tour. The hook sits on a wrapper, as Close a period's does.
// MUTATION CHECK: the stop's selector back to stella-month-end-steps -> this test RED.
describe("the Reconcile Tour's Start one stop rings Start one", () => {
  test("the hook is on a wrapper around Start one, and the stop points at it", () => {
    assert.match(read("pages/stella/accounting/AccountingPage.tsx"), /<span data-tour="stella-reconcile-start" style=\{\{ display: "inline-flex" \}\}><DbButton onClick=\{\(\) => setCreating\(true\)\}>/);
    const j = read("journeys/content/stellaPages.ts");
    const stop = j.slice(j.indexOf('title: "Start one, and the worksheet"'), j.indexOf('title: "Start one, and the worksheet"') + 600);
    assert.match(stop, /targetSelector: '\[data-tour="stella-reconcile-start"\]'/);
  });
});
