// payroll-plans-parity.test.mjs - Gate D (WORK_PROCESS section 9) for STELLA Payroll plans (approved 7 Dec 2026).
// The plans build changes screens of the first approved payroll mockup (MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07:
// 18 screens, 7 decisions). src/lib/payrollPlansParity.ts lists every one of them with where it lives now and a
// marker in the code; this test fails when a row is missing or a row's marker is gone from src, so nothing the owner
// approved is dropped by the plans build or by a later change.
// Proved once by hand (7 Dec 2026): taking data-tour="payroll-setup-steps" off Run payroll turned test 3 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAYROLL_PLANS_PARITY, FIRST_MOCKUP_SCREENS, FIRST_MOCKUP_DECISIONS } from "../src/lib/payrollPlansParity.ts";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("Gate D 1. every screen and decision of the first payroll mockup has a row (18 + 7), once, in order", () => {
  const screens = PAYROLL_PLANS_PARITY.filter((r) => /^\d+$/.test(r.n)).map((r) => r.n);
  const decisions = PAYROLL_PLANS_PARITY.filter((r) => /^D\d+$/.test(r.n)).map((r) => r.n);
  assert.deepEqual(screens, Array.from({ length: FIRST_MOCKUP_SCREENS }, (_, i) => String(i + 1)));
  assert.deepEqual(decisions, Array.from({ length: FIRST_MOCKUP_DECISIONS }, (_, i) => `D${i + 1}`));
  assert.equal(PAYROLL_PLANS_PARITY.length, FIRST_MOCKUP_SCREENS + FIRST_MOCKUP_DECISIONS);
});

test("Gate D 2. every row says what happens to it, where it lives now, and has a marker", () => {
  for (const r of PAYROLL_PLANS_PARITY) {
    assert.ok(["port", "changes", "gains"].includes(r.status), `${r.n} status`);
    assert.ok(r.approved.length > 5 && r.now.length > 5 && r.what.length > 5, `${r.n} words`);
    assert.ok(r.markers.length >= 1, `${r.n} has no marker`);
  }
  // No row is dropped: the table's own promise ("Nothing is retired without a home").
  assert.equal(PAYROLL_PLANS_PARITY.filter((r) => r.status === "dropped").length, 0);
});

test("Gate D 3. every row's marker is still in the code (a port row whose marker disappears fails here)", () => {
  const missing = [];
  for (const r of PAYROLL_PLANS_PARITY) for (const m of r.markers) {
    let src = "";
    try { src = read(m.file); } catch { missing.push(`${r.n} ${r.approved}: ${m.file} is gone`); continue; }
    if (!src.includes(m.text)) missing.push(`${r.n} ${r.approved} (${r.status}): ${m.file} no longer has ${m.text}`);
  }
  assert.deepEqual(missing, []);
});

test("Gate D 4. what the old step 2 asked for is still asked: the Iowa unemployment rate moved, it was not lost", () => {
  const bank = read("pages/stella/payroll/PayrollBankAndTaxes.tsx");
  assert.match(bank, /f\.key === "rate_percent" \? "payroll-iowa-ui-rate"/);
  assert.match(bank, /"\/ledger\/payroll\/stella\/iowa\/numbers"/);
  const run = read("pages/stella/payroll/StellaRunPayrollPage.tsx");
  assert.doesNotMatch(run, /Bank and tax accounts|W\.bankParts|bank-and-taxes"/, "the old dashed not-connected bank frame is gone from step 2");
});

test("Gate D 5. the old price is gone everywhere in src; the three plans' prices are the only ones", () => {
  const files = ["lib/stellaPayroll.ts", "lib/stellaPayrollPlans.ts", "components/stella/StellaPayrollAddon.tsx", "components/stella/StellaPayrollPlans.tsx",
    "pages/oliver/StellaPayrollStart.tsx", "pages/stella/payroll/StellaRunPayrollPage.tsx", "pages/stella/payroll/PayrollParts.tsx",
    "help/howto/stella-payroll.ts", "help/howto/payroll-runs.ts", "help/howto/payroll-review.ts", "help/howto/crew-pay.ts", "help/howto/pay-estimate.ts",
    "journeys/content/stellaPages.ts", "journeys/content/accountPages.ts", "help/helpIndex.json"];
  for (const f of files) {
    const s = read(f);
    assert.doesNotMatch(s, /\$39\b|\$6 for each person|\$39 \+ \$6/, `${f} still has the old price`);
    assert.doesNotMatch(s, /Payroll specialists|the specialists answer/i, `${f} still names the specialists`);
  }
  const plans = read("lib/stellaPayrollPlans.ts");
  for (const line of ["$40 + $5 a person", "$65 + $7 a person", "$95 + $9 a person", "From $40 a month"]) assert.ok(plans.includes(line), line);
});
