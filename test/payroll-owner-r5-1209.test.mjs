// Codex payroll r4 (9 Dec 2026): final-pay BROKEN (a new last day plus Save), bring-in-old-payroll, extra-check.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { payrollDashboardLinks } from "../src/lib/stellaPayroll.ts";
const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("r5-1. a new last day plus the worker form's Save saves the day and keeps the final-pay step open", () => {
  const f = rd("src/components/stella/PayrollFinalPay.tsx");
  assert.match(f, /export async function commitPendingLastDay/);
  assert.match(f, /unsaved = !!prompt && !!day && day !== savedDay/);
  assert.match(f, /pendingLastDay\.set\(String\(workerId\)/);
  assert.match(f, /choice: "later"/);
  assert.match(f, /Last day saved\. Pick how to pay the final pay below/);
  const w = rd("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(w, /if \(!isNew && await commitPendingLastDay\(workerIdForSync\)\) return;/);
  // it runs after the worker is saved and before the form closes
  assert.ok(w.indexOf("commitPendingLastDay(workerIdForSync)") < w.indexOf("onSaved(homeNote"));
});
test("r5-2. Bring in your old payroll and Extra check are one click from the Payroll landing", () => {
  const auth = payrollDashboardLinks({ addon: { status: "on" }, setup: { all_done: true }, plan: { key: "authority" } });
  const labels = auth.map((l) => l.label);
  assert.ok(labels.includes("Extra check")); assert.ok(labels.includes("Bring in your old payroll"));
  assert.match(auth.find((l) => l.label === "Extra check").to, /view=run&extra=1/);
  assert.match(auth.find((l) => l.label === "Bring in your old payroll").to, /view=run&step=switch/);
  const growth = payrollDashboardLinks({ addon: { status: "on" }, setup: { all_done: true }, plan: { key: "growth" } }).map((l) => l.label);
  assert.ok(growth.includes("Extra check")); assert.ok(!growth.includes("Bring in your old payroll"));
  assert.ok(!payrollDashboardLinks({ addon: { status: "on" }, setup: { all_done: false }, plan: { key: "growth" } }).some((l) => l.label === "Extra check"));
  assert.match(rd("src/pages/stella/payroll/StellaRunPayrollPage.tsx"), /data-payroll-bring-in-old/);
});
test("r5-3. the report checklist splits Needed before you can save from Helps us check (optional)", () => {
  const s = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.match(s, /data-switch-need-group/); assert.match(s, /data-switch-need-tag/);
  assert.match(rd("src/lib/stellaPayrollPlans.ts"), /group_words\?: string/);
});
test("r5-4. How To names all three", () => {
  const h = rd("src/help/howto/stella-payroll.ts");
  assert.match(h, /saves the last day and keeps the final pay step open/);
  assert.match(h, /Helps us check \(optional\)/);
  assert.match(h, /Extra check and Bring in your old payroll/);
});
test("r5-5. a year still being typed is not taken as the last day (typing 2026 once gave year 0002)", () => {
  const f = rd("src/components/stella/PayrollFinalPay.tsx");
  assert.ok(f.includes("(19|20)"));
  assert.match(f, /a year still being typed/);
});
test("r5-6. the Tour names Extra check and Bring in your old payroll on the Payroll card and the Run payroll header", () => {
  const t = rd("src/journeys/content/stellaPages.ts");
  assert.match(t, /Extra check and Bring in your old payroll each open in one click/);
  assert.match(t, /title: "Bring in your old payroll"/);
  assert.match(rd("src/pages/stella/payroll/StellaRunPayrollPage.tsx"), /data-tour="payroll-bring-in-old"/);
});
test("r6-4. the scan row has an Upload CSV button and says whether the save is blocked; Enter totals opens the window in place", () => {
  const s = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.match(s, /data-switch-upload-csv/); assert.match(s, /data-switch-blocks/);
  assert.match(s, /picker\.current\?\.click\(\)/);
  assert.match(s, /data-switch-enter-totals/); assert.match(s, /<EarlierPayDrawer workerId=\{totalsFor\.id\}/);
  assert.ok(!/<Link to=\{`\$\{PAYROLL_ROUTES\.people\}&person=/.test(s), "no separate link to People");
  assert.match(rd("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx"), /export function PersonWindow/);
  assert.match(rd("src/lib/stellaPayrollPlans.ts"), /replace_csv\?: boolean/);
});
