// test/codex-answers-stella-1208.test.mjs - 8 Dec 2026: Brandon's answers Q1, Q2, Q3, Q7 (portal half) and Q14.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { payrollSetupRowShown, payrollRowsShown } from "../src/hooks/useStellaPayroll.ts";
import { payrollViewFrom } from "../src/lib/stellaPayroll.ts";
import { oneClickMatchBody } from "../src/pages/stella/matchMoneyOutWords.ts";
import { waitingOn, WAITING_BADGE_WORDS } from "../src/lib/consultingClient.ts";
import { shownStatus } from "../src/pages/stella/transactionsRows.ts";
import { productScores } from "../src/analytics/insightsBI.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// Q1
test("Q1 Payroll setup row shows while setup is not finished and goes once it is done", () => {
  assert.equal(payrollSetupRowShown(null), false);
  assert.equal(payrollSetupRowShown({ addon: null }), false);
  assert.equal(payrollSetupRowShown({ addon: { plan: "essentials" }, setup: { all_done: false, steps: [], done_count: 2 } }), true);
  assert.equal(payrollSetupRowShown({ addon: { plan: "essentials" }, setup: { all_done: true, steps: [], done_count: 5 } }), false);
  assert.equal(payrollRowsShown({ addon: {} }), true);
});
test("Q1 the row is in the Payroll group, opens the setup that lives on Run payroll, and the page serves it", () => {
  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /id: "stella_payroll_setup", label: "Payroll setup", route: "\/app\/services\/stella_payroll_runs\?view=setup", stellaPayroll: true, stellaPayrollSetup: true/);
  assert.match(nav, /\.filter\(\(it\) => !it\.stellaPayrollSetup \|\| stellaPayrollSetupOn\)/);
  assert.equal(payrollViewFrom("setup"), "setup");
  assert.match(read("src/pages/stella/StellaPayrollRunsPage.tsx"), /view === "run" \|\| view === "setup"\) return <StellaRunPayrollPage \/>/);
});

// Q2
test("Q2 Score by product has an ARGUS row from the same figure Home shows", () => {
  const model = {
    product: "argus", trends: [{ key: "cross_platform", dash: { sections: [{ key: "arion", label: "ARION", score: 50 }, { key: "spark", label: "SPARK", score: 55 }, { key: "oliver", label: "OLIVER", score: 60 }] } }],
    intelligence: [],
    productScores: { arion: { score: 62, prior: 60 }, spark: { score: 66, prior: 64 }, oliver: { score: 70, prior: 68 }, argus: { score: 64, prior: 61 } },
  };
  const rows = productScores(model, { product: "argus", view: "overview", range: "12m", compare: "prior" });
  const argus = rows.find((r) => r.product === "argus");
  assert.ok(argus, "ARGUS row present");
  assert.equal(argus.label, "ARGUS");
  assert.equal(argus.score, 64);
  assert.equal(argus.prior, 61);
  assert.deepEqual(rows.map((r) => r.product).slice(0, 4), ["arion", "spark", "oliver", "argus"]);
  // a model without it (STELLA, others) is unchanged
  assert.equal(productScores({ ...model, productScores: { arion: { score: 62, prior: 60 } } }, { product: "argus", view: "overview", range: "12m", compare: "prior" }).some((r) => r.product === "argus"), false);
  assert.match(read("src/analytics/insightsData.ts"), /argus: \{ score: pulse\.argus\.score, prior: pulse\.argus\.prior \}/);
  assert.match(read("src/pages/command/CommandDashboard.tsx"), /argus: bp\.argus\.score/);
});

// Q3
test("Q3 one-press Match: the same body the window's best-match button sends, nothing without a best match", () => {
  assert.deepEqual(oneClickMatchBody({ kind: "bill_payment", bill_payment_ids: ["a", "b"], chips: [] }), { bill_payment_ids: ["a", "b"] });
  assert.deepEqual(oneClickMatchBody({ kind: "receipt", receipt_transaction_id: "r1", chips: [] }), { receipt_transaction_id: "r1" });
  assert.deepEqual(oneClickMatchBody({ kind: "pay_bill", bill_id: "b9", amount: 10, chips: [] }), { pay_bill: { bill_id: "b9" } });
  assert.equal(oneClickMatchBody(null), null);
  assert.equal(oneClickMatchBody({ kind: "bill_payment", bill_payment_ids: [], chips: [] }), null);
});
test("Q3 the Inbox row matches in one press, offers Undo, and an unsure line still opens the window", () => {
  const page = read("src/pages/stella/StellaLedgerInboxPage.tsx");
  assert.match(page, /async function matchOnePress\(r: InboxItem\)/);
  assert.match(page, /match-candidates`\)/);
  assert.match(page, /if \(!body\) \{ setBusy\(null\); setDetail\(r\); return; \}/);
  assert.match(page, /\/ledger\/transactions\/\$\{r\.transaction_id\}\/match`, body\)/);
  assert.match(page, /\/unmatch`, \{\}\)/);
  assert.match(page, /unmatch: r/);
  assert.match(page, /onClick=\{\(\) => void matchOnePress\(r\)\}|void matchOnePress\(r\)/);
  assert.match(page, /\} catch \{\s*setDetail\(r\);/);
  // the Match button only exists on a line STELLA is sure of
  assert.match(page, /if \(r\.match_hint\) \{\s*return \(/);
});

// Q7 (portal half)
test("Q7 Home Needs you shows the morning check's lines, only while one waits", () => {
  const c = read("src/components/stella/PayrollNeedsYou.tsx");
  assert.match(c, /\/ledger\/payroll\/stella\/needs-you/);
  assert.match(c, /if \(!d \|\| !d\.waiting \|\| !d\.items\?\.length\) return null;/);
  assert.match(read("src/pages/OverviewPage.tsx"), /<PayrollNeedsYou \/>/);
});

// Q14
test("Q14 waiting badge: you / us / none", () => {
  assert.equal(waitingOn("client_review"), "you");
  assert.equal(waitingOn("client_revision_review"), "you");
  for (const s of ["new", "in_progress", "revision", "approved"]) assert.equal(waitingOn(s), "us", s);
  assert.equal(waitingOn("completed"), null);
  assert.equal(waitingOn("cancelled"), null);
  assert.deepEqual({ ...WAITING_BADGE_WORDS }, { you: "Waiting on you", us: "Waiting on us" });
});
test("Q14 the badge is on every request in the board and the list", () => {
  const b = read("src/components/consulting/v2/ClientRequestsBoard.tsx");
  assert.equal((b.match(/<WaitingBadge stage=\{r\.stage\} \/>/g) || []).length, 2);
});

// Gate B
test("the How Tos say what changed", () => {
  assert.match(read("src/help/howto/stella-payroll.ts"), /Payroll setup row that opens the same setup steps/);
  assert.match(read("src/help/howto/stella-payroll.ts"), /IDA cannot see inside GovConnectIowa yet/);
  assert.match(read("src/help/howto/bank-inbox.ts"), /press Match on the row: it matches at once/);
  assert.match(read("src/help/howto/insights-basics.ts"), /ARGUS has a bar too/);
  assert.match(read("src/help/howto/consulting-client.ts"), /Waiting on you \(it is your turn, in Your review\) or Waiting on us/);
});

// Codex BROKEN 8 Dec: SHELL OIL read "categorized" beside an account of Uncategorized.
test("a line is categorized only with a real account (register and detail header)", () => {
  assert.equal(shownStatus("categorized", null, null), "needs_categorization");
  assert.equal(shownStatus("categorized", "", undefined), "needs_categorization");
  assert.equal(shownStatus("categorized", "x", "Uncategorized"), "needs_categorization");
  assert.equal(shownStatus("categorized", "x", "Uncategorized Expense"), "needs_categorization");
  assert.equal(shownStatus("categorized", "x", "Suspense"), "needs_categorization");
  assert.equal(shownStatus("categorized", "x", "Ask My Accountant"), "needs_categorization");
  assert.equal(shownStatus("categorized", "x", "Vehicle & Fuel"), "categorized");
  assert.equal(shownStatus("reconciled", "x", "Vehicle & Fuel"), "reconciled");
  assert.equal(shownStatus("personal", null, null), "personal");
  assert.equal(shownStatus(null, null, null), "needs_categorization");
  assert.match(read("src/pages/stella/StellaTransactionsPage.tsx"), /const key = shownStatus\(r\.status, r\.coa_account_id, coaNameById\.get/);
  assert.match(read("src/pages/stella/TransactionDetailModal.tsx"), /const shown = shownStatus\(status, coaAccountId,/);
});
