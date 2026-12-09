// Codex payroll r8 -> r9 (9 Dec 2026): final-pay layout (End employment), bring-in-old-payroll effort + layout.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { quarterTotal, QUARTERS, QUARTER_FIELDS } from "../src/pages/stella/payroll/EarlierPayEditor.tsx";
const rd = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const ED = rd("src/pages/stella/payroll/EarlierPayEditor.tsx"), DR = rd("src/pages/stella/payroll/EarlierPayDrawer.tsx");
const SW = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx"), PEOPLE = rd("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx");
const FP = rd("src/components/stella/PayrollFinalPay.tsx"), WK = rd("src/pages/oliver/OliverWorkersPage.tsx");

test("r9-1: End employment sits in the worker window header and opens the last-day pane first", () => {
  assert.match(FP, /export function WorkerEndEmployment/);
  assert.ok(FP.includes('{ending ? "Back to profile" : "End employment"}'));
  assert.ok(WK.includes("headerActions={!isNew ? <WorkerEndEmployment ending={ending}"));
  assert.ok(WK.includes("[&>*:not([data-end-employment-pane])]:hidden"), "the profile sections hide while the pane is open");
  assert.ok(WK.includes("<WorkerLastDay workerId={worker.id} focusOnOpen={ending} />"));
  assert.ok(!WK.includes("WorkerFinalPayJump"), "the scroll-to link is replaced");
  assert.ok(FP.includes('querySelector<HTMLInputElement>("input[type=date]")?.focus('), "the last-day box is focused first");
  // WorkerLastDay stays mounted (Save on the worker form still commits a pending last day).
  assert.ok(WK.includes("commitPendingLastDay"));
});
test("r9-2: Enter totals opens a sheet over the results list, not the person record", () => {
  assert.match(SW, /import \{ EarlierPayDrawer \} from "\.\/EarlierPayDrawer"/);
  assert.match(SW, /<EarlierPayDrawer workerId=\{totalsFor\.id\}/);
  assert.ok(!SW.includes("<PersonWindow"), "no person window from the results list");
  assert.match(DR, /data-earlier-drawer/); assert.match(DR, /<EarlierPayEditor workerId=\{workerId\} bare/);
  assert.match(DR, /width: "min\(560px,100vw\)"/, "a sheet; the whole screen on a phone");
});
test("r9-3: the earlier pay boxes are a Q1-Q4 table of four figures, Save in view; a phone gets Q1-Q4 tabs", () => {
  assert.deepEqual(QUARTERS.map((q) => q[0]), ["q1", "q2", "q3", "q4"]);
  assert.deepEqual(QUARTER_FIELDS.map((f) => f[1]), ["Gross pay", "Federal tax withheld", "Social Security", "Medicare"]); // r10 renamed the labels
  assert.match(ED, /data-quarter-pane/); assert.match(ED, /data-quarter-tabs/); assert.match(ED, /data-quarter-tab=\{k\}/);
  assert.match(ED, /data-more-totals/, "the other nine totals fold away");
  assert.ok(ED.includes('position: "sticky", bottom: 0') && ED.includes("data-earlier-save-bar"));
  assert.ok(PEOPLE.includes("<EarlierPayEditor workerId={workerId}"), "the person window uses the same table");
});
test("r9-4: the Year total is the sum of the quarters typed, to the cent, blank when none", () => {
  assert.equal(quarterTotal({}, "gross_wages"), "");
  assert.equal(quarterTotal({ q1: { gross_wages: "100" }, q2: { gross_wages: "50.255" } }, "gross_wages"), "150.26");
  assert.equal(quarterTotal({ q1: { gross_wages: "10" }, q3: { gross_wages: "" } }, "gross_wages"), "10");
  assert.equal(quarterTotal({ q1: { gross_wages: "10" } }, "federal_income_tax"), "");
});
test("r9-5: the save confirmation and the ring survive in the shared editor", () => {
  assert.ok(ED.includes("data-earlier-saved>{saved}"));
  assert.ok(ED.includes("boxShadow: `0 0 0 2px ${P.stella}`"));
  assert.ok(ED.includes("gross, ${dollars(\"federal_income_tax\")} federal"));
});
