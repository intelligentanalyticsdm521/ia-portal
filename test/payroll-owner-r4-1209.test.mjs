// Codex r3 round 2 (9 Dec 2026): final-pay, bring-in-old-payroll, extra-check.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extraCheckChecklist } from "../src/lib/stellaPayrollPlans.ts";
const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const BLANK = { worker_id: "", reason: "", for_pay_date: "", hours: "", rate: "", amount: "", method: "", check_number: "" };

test("r4-1. final pay shows inline in the form, never as a layer over the Save button", () => {
  const s = rd("src/components/stella/PayrollFinalPay.tsx");
  assert.match(s, /data-final-pay-inline/);
  assert.match(s, /data-final-pay-starts/);
  assert.ok(!/<IadmModal/.test(s));
  assert.match(rd("src/lib/stellaPayrollPlans.ts"), /Saving this starts their final pay/);
});
test("r4-2. an extra check begun from final pay closes back to the worker", () => {
  const s = rd("src/pages/stella/payroll/StellaRunPayrollPage.tsx");
  assert.match(s, /reason"\) === "final_pay"\) navigate\(`\/app\/services\/oliver_workers\?worker=/);
});
test("r4-3. Pay earlier this year is one compact grid, labels left and amounts beside, 2-column rows on a phone", () => {
  const s = rd("src/pages/stella/payroll/EarlierPayEditor.tsx"); // payroll r9: the grid moved into the shared editor (More totals)
  assert.match(s, /data-opening-grid/);
  assert.match(s, /data-opening-row=\{k\}/);
  assert.match(s, /gridTemplateColumns: "minmax\(0,1fr\) 112px"/);
  assert.ok(!/data-opening-tabs|openingTab/.test(s), "the other totals are one grid; only the quarters get phone tabs (r9)");
});
test("r4-4. each import-results row has Enter <name>'s totals, opening that person's boxes", () => {
  const s = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.match(s, /data-switch-enter-totals/); assert.match(s, /<EarlierPayDrawer/); // payroll r9: a sheet over the list, not the person window
  assert.match(rd("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx"), /focus === "earlier"/);
});
test("r4-5. the extra check form has a live checklist, tick or circle per requirement", () => {
  const a = extraCheckChecklist(BLANK);
  assert.deepEqual(a.map((x) => x.key), ["who", "why", "amount", "method"]);
  assert.ok(a.every((x) => !x.done));
  const b = extraCheckChecklist({ ...BLANK, worker_id: "w", reason: "bonus", amount: "50" });
  assert.deepEqual(b.map((x) => x.done), [true, true, true, false]);
  const c = extraCheckChecklist({ ...BLANK, worker_id: "w", reason: "bonus", amount: "50", method: "paper_check" });
  assert.equal(c.at(-1).key, "check_number"); assert.equal(c.at(-1).done, false);
  const w = rd("src/pages/stella/payroll/PayrollExtraCheck.tsx");
  assert.match(w, /data-extra-checklist/); assert.match(w, /"✓" : "○"/);
});
