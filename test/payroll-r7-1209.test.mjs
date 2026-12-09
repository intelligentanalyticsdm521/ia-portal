// Codex payroll r6 (9 Dec 2026): final pay is one guided panel; every old-payroll person row has Enter totals; Bring in your old payroll is in the Payroll menu.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SUB_NAV_CONFIGS } from "../src/components/SubNav.tsx";
const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("r7-1. the final pay panel shows the final pay date, has the state rule's choice already picked, and Cancel undoes the last day in one press", () => {
  const f = rd("src/components/stella/PayrollFinalPay.tsx");
  assert.match(f, /data-final-pay-date/);
  assert.match(f, /d\.default_choice \|\| ""/);
  assert.match(f, /const cancel = async/); assert.match(f, /data-final-pay-cancel/);
  assert.match(f, /last_day_worked: was \|\| null/);
  assert.ok(!/onClick=\{\(\) => put\("later"\)\}/.test(f), "no separate Later button");
  assert.match(rd("src/lib/stellaPayrollPlans.ts"), /pay_date_words\?: string/);
});
test("r7-2. every person row in See what IDA found has Enter totals, with no select first", () => {
  const s = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.ok(!s.includes('{p.worker_id && p.status !== "not_in_old" && ('), "rows are not left out for a status");
  assert.match(s, /\{p\.worker_id && \(/); assert.match(s, /data-switch-enter-totals-wait/);
});
test("r7-3. the Payroll menu has Bring in your old payroll (Authority)", () => {
  const g = SUB_NAV_CONFIGS.stella.groups.find((x) => x.sectionId === "stella_payroll");
  const row = g.items.find((i) => i.label === "Bring in your old payroll");
  assert.ok(row); assert.equal(row.route, "/app/services/stella_payroll_runs?view=run&step=switch"); assert.equal(row.stellaPayrollReview, true);
});
test("r7-4. How To names the guided panel and the menu row", () => {
  const h = rd("src/help/howto/stella-payroll.ts");
  assert.match(h, /Cancel puts the last day back as it was/);
  assert.match(h, /Ledger & Reporting → Payroll → Bring in your old payroll/);
});
test("r7-5. on the old-payroll page only Bring in your old payroll is lit, not Run payroll too", async () => {
  const { navRowActive, plainRowShadowed } = await import("../src/lib/agentNav.ts");
  const path = "/app/services/stella_payroll_runs";
  const run = `${path}?view=run`, bring = `${path}?view=run&step=switch`;
  const sibs = [`${path}?view=setup`, run, bring, `${path}?view=people`];
  const lit = (route, search) => navRowActive(route, path, search) && !plainRowShadowed(route, sibs, path, search);
  assert.equal(lit(bring, "?view=run&step=switch"), true);
  assert.equal(lit(run, "?view=run&step=switch"), false, "Run payroll steps back");
  assert.equal(lit(run, "?view=run"), true, "Run payroll is lit on its own page");
  assert.equal(lit(bring, "?view=run"), false);
  assert.equal(lit(`${path}?view=people`, "?view=people"), true);
});
