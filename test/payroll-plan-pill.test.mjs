// test/payroll-plan-pill.test.mjs - 8 Dec 2026: the plan's name on Run payroll and on Review opens Compare plans
// (Haiku and Codex both clicked it first to compare plans; it was a plain label).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const parts = fs.readFileSync(new URL("../src/pages/stella/payroll/PayrollParts.tsx", import.meta.url), "utf8");
const run = fs.readFileSync(new URL("../src/pages/stella/payroll/StellaRunPayrollPage.tsx", import.meta.url), "utf8");

test("PlanPill is a button when it can open Compare plans, a label otherwise", () => {
  assert.match(parts, /if \(onOpen\) return <button type="button" onClick=\{onOpen\} title="Compare plans"/);
  assert.match(parts, /return <span style=\{\{ \.\.\.pill\("stella"\), alignSelf: "center" \}\} data-payroll-plan=\{name\}>\{name\}<\/span>;/);
});

test("both Run payroll and Review open the plans window from the pill", () => {
  assert.match(run, /<PlanPill name=\{data\?\.plan\?\.name\} onOpen=\{\(\) => setPlansOpen\(true\)\} \/>/);
  assert.match(run, /<StellaPayrollPlans open=\{plansOpen\} onClose=\{\(\) => setPlansOpen\(false\)\} show=\{data\?\.plan\?\.key \|\| undefined\} \/>/);
  assert.match(run, /<PlanPill name=\{data\?\.plan\?\.name\} onOpen=\{\(\) => setPlans\(data\?\.plan\?\.key \|\| "growth"\)\} \/>/);
});
