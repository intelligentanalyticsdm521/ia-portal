// Codex walk A, 8 Dec 2026: five STELLA Payroll findings, each pinned to its key line.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const rd = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Fix it only navigates; it saves no checker answer", () => {
  const s = rd("src/pages/stella/payroll/StellaRunPayrollPage.tsx");
  assert.match(s, /if \(a === "fix_it"\) \{ const to = safeAppRoute\(f\.fix\?\.route\); if \(to\) navigate\(to\); return; \}/);
  assert.ok(s.indexOf('if (a === "fix_it")') < s.indexOf("/answer`, { answer: a }"));
});
test("Workers: Saved notice and default location words", () => {
  const s = rd("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(s, /`Saved \$\{name\}\.`/);
  assert.match(s, /locationOptionLabel\(dflt\)/);
});
test("People: Edit in Team > Workers link beside Last day worked", () => {
  const s = rd("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx");
  assert.match(s, /oliver_workers\?worker=\$\{encodeURIComponent\(workerId\)\}`[^\n]*data-tour="payroll-person-edit-worker">Edit in Team &gt; Workers/);
});
test("Switch results link each matched person to their totals", () => {
  const s = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.match(s, /data-switch-enter-totals/); assert.match(s, /startOnDetails focus="earlier"/); // payroll r6: the window opens in place
});
test("Reserve line opens the details once asked for", () => {
  const s = rd("src/pages/stella/payroll/PayrollChecker.tsx");
  assert.match(s, /See the reserve<\/button>/);
  assert.match(s, /Your payroll reserve/);
});

// 8 Dec 2026 (Codex set-up-payroll, second run): it looked for setup on Payroll runs; with STELLA Payroll that page links to Run payroll.
test("Payroll runs links to Run payroll for IDA payroll setup", () => {
  const src = fs.readFileSync(new URL("../src/pages/stella/StellaPayrollRunsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /payrollRowsShown\(stellaPayroll\) && <Link to="\/app\/services\/stella_payroll_runs\?view=run"[^>]*data-tour="stella-payroll-setup-link">IDA payroll setup and this period's payroll: Run payroll<\/Link>/);
});
test("final pay says what Set final pay waits on", () => {
  const src = fs.readFileSync(new URL("../src/components/stella/PayrollFinalPay.tsx", import.meta.url), "utf8");
  assert.match(src, /\{!choice && <span [^>]*data-final-pay-left>Pick how to pay it, then Prepare final pay for review. Cancel puts the last day back as it was\.<\/span>\}/);
});
