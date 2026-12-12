// Codex payroll walk A r2 (8 Dec 2026) + money-loop r2: each finding pinned. Each assertion fails if its fix is reverted.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { payrollSubtotalNote, downgradeLoses, penaltyLead } from "../src/lib/stellaPayrollPlans.ts";
import { nextRunRow, payrollDashboardLinks, OPENING_GROUPS } from "../src/lib/stellaPayroll.ts";
import { addsUpHeading } from "../src/lib/payEstimate.ts";
import { needsReviewLines, NEEDS_REVIEW_ROUTE } from "../src/pages/stella/transactionsRows.ts";
const rd = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const PLANS = [
  { key: "essentials", name: "Essentials", lines: [{ bold: null, text: "Run payroll" }] },
  { key: "growth", name: "Growth", lines: [{ bold: null, text: "Everything in Essentials" }, { bold: "IDA Payroll Checker", text: ": looks over every payroll" }, { bold: null, text: "Priority support" }] },
  { key: "authority", name: "Authority", lines: [{ bold: null, text: "Everything in Growth" }, { bold: "Same-day deposits", text: ": approve on payday morning" }] },
];

test("1. the subtotal says STELLA Payroll is not in it, with the plan's own price line", () => {
  const w = payrollSubtotalNote({ name: "Authority", price_words: "$95 a month + $9 a person", you_words: "You: $95 + 10 × $9 = $185.00 a month" }, 10);
  assert.match(w, /not in this subtotal/);
  assert.match(w, /\$185\.00 a month for 10 people/);
  assert.equal(payrollSubtotalNote(null, 10), null);
  assert.match(rd("src/pages/settings/TenantSettings.tsx"), /<StellaPayrollSubtotalNote \/>/);
});
test("1. the summary shows what moving down takes away, in the cards' words", () => {
  const d = downgradeLoses(PLANS, "authority");
  assert.equal(d.to.key, "growth");
  assert.deepEqual(d.lines.map((l) => l.bold), ["Same-day deposits"]);
  assert.equal(downgradeLoses(PLANS, "essentials"), null);
  assert.match(rd("src/components/stella/StellaPayrollAddon.tsx"), /data-stella-payroll-downgrade/);
});
test("6. deposits pane carries the promise's first sentence and cap with no extra tab click", () => {
  assert.equal(penaltyLead("If IDA errs, IDA pays it. Penalties from your side are yours."), "If IDA errs, IDA pays it.");
  const s = rd("src/components/stella/StellaPayrollPlans.tsx");
  assert.ok(s.indexOf("data-deposits-promise") > s.indexOf('data-deposits-pane="paid"') && s.indexOf("data-deposits-promise") < s.indexOf('data-deposits-pane="penalty"'));
});
const DONE = { addon: { status: "on" }, setup: { all_done: true, steps: [], done_count: 5 }, first_payday: "2026-12-11", next_payroll: null };
test("2. Payroll runs opens with the open payroll's own row", () => {
  const r = nextRunRow({ ...DONE, draft: { payroll_draft_id: "d1", pay_date: "2026-12-11" } });
  assert.equal(r.label, "Open it"); assert.match(r.to, /draft=d1/); assert.match(r.title, /11 Dec 2026/);
  assert.equal(nextRunRow({ ...DONE, draft: null }).label, "Start a payroll run");
  assert.equal(nextRunRow({ ...DONE, setup: { all_done: false }, draft: null }), null);
  assert.equal(nextRunRow({ addon: null }), null);
  assert.match(rd("src/pages/stella/StellaPayrollRunsPage.tsx"), /nextRunRow\(stellaPayroll\)/);
});
test("3. the Dashboard's Payroll card lists the menu's pages once payroll is added", () => {
  const labels = payrollDashboardLinks({ addon: { status: "on" }, setup: { all_done: true }, plan: { key: "growth" } }).map((l) => l.label);
  assert.deepEqual(labels, ["Start a payroll run", "Run payroll", "Extra check", "Payroll runs", "People", "Taxes & forms", "Time off"]);
  assert.ok(payrollDashboardLinks({ addon: { status: "on" }, plan: { key: "authority" } }).some((l) => l.label === "Payroll review"));
  assert.deepEqual(payrollDashboardLinks({ addon: null }), []);
  assert.match(rd("src/pages/stella/StellaDashboardPage.tsx"), /<StellaPayrollDashboardCard \/>/);
});
test("4. the worker dialog has End employment at the top (payroll r9: it replaced the scroll-to link)", () => {
  const s = rd("src/pages/oliver/OliverWorkersPage.tsx");
  assert.ok(s.includes("<WorkerEndEmployment ending={ending}") && s.indexOf("<WorkerEndEmployment") < s.indexOf("<WorkerLastDay"));
  assert.match(rd("src/components/stella/PayrollFinalPay.tsx"), /export function WorkerEndEmployment/);
});
test("5. the old-payroll boxes come in three short sections with FUTA-exempt help", () => {
  assert.equal(OPENING_GROUPS.length, 3);
  assert.equal(OPENING_GROUPS.flatMap((g) => g.fields).length, 13);
  const f = OPENING_GROUPS.flatMap((g) => g.fields).find((x) => x[0] === "futa_exempt_wages");
  assert.match(f[2], /section 125/);
  assert.match(rd("src/pages/stella/payroll/EarlierPayEditor.tsx"), /data-opening-group=/);
});
test("5. matched people show every imported total in the table", () => {
  const s = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.match(s, /data-switch-person-totals/);
  assert.match(rd("src/lib/stellaPayrollPlans.ts"), /totals_lines\?:/);
});
test("money-loop: Do they add up names both periods", () => {
  const h = addsUpHeading({ period: { label: "Dec 6 - Dec 19" }, bank_period: { label: "Dec 20 - Jan 2" } });
  assert.match(h, /Recorded for Dec 6 - Dec 19/); assert.match(h, /bank lines dated Dec 20 - Jan 2/);
});
test("money-loop: totals first, tables folded", () => {
  const s = rd("src/pages/stella/StellaPayEstimatePage.tsx");
  assert.ok(s.indexOf("<SummaryTiles") < s.indexOf("<details"));
  assert.ok(!/<PeopleTable[^>]*\/>\s*\n\s*<PeopleTable/.test(s));
});
test("money-loop: Inbox and Transactions share one meaning of needs review", () => {
  const rows = [
    { status: "categorized", coa_account_id: "u" }, { status: "categorized", coa_account_id: "r" }, { status: "needs_categorization", coa_account_id: null },
    { status: "flagged", coa_account_id: "r" }, { status: "void", coa_account_id: null }, { status: "personal", coa_account_id: null },
  ];
  const n = needsReviewLines(rows, (id) => (id === "u" ? "Uncategorized" : "Rent"));
  assert.equal(n.length, 3);
  assert.match(NEEDS_REVIEW_ROUTE, /needs=1/);
  assert.match(rd("src/pages/stella/StellaLedgerInboxPage.tsx"), /data-inbox-elsewhere/);
  assert.match(rd("src/pages/stella/StellaTransactionsPage.tsx"), /key: "needs", label: "Needs a category"/);
});
