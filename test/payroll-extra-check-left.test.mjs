// test/payroll-extra-check-left.test.mjs - 8 Dec 2026 (Codex final-pay ease 3): "Review the extra check was disabled without
// an explanation" and a $0.00 final pay gave no next step. The extra check says what is still missing next to Review, the
// payday field says it is only for a correction, and the final pay window says what to do when it works out to $0.00.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { extraCheckLeft } from "../src/lib/stellaPayrollPlans.ts";

const BLANK = { worker_id: "", reason: "", for_pay_date: "", hours: "", rate: "", amount: "", method: "", check_number: "" };
const win = fs.readFileSync(new URL("../src/pages/stella/payroll/PayrollExtraCheck.tsx", import.meta.url), "utf8");
const fin = fs.readFileSync(new URL("../src/components/stella/PayrollFinalPay.tsx", import.meta.url), "utf8");

test("a blank extra check lists everything Review waits on, in field order", () => {
  assert.deepEqual(extraCheckLeft(BLANK), ["who it is for", "why", "the hours and rate, or an amount above $0.00", "how it is paid"]);
});
test("a final pay of $0.00 (the prefill Codex met) still asks for an amount and how it is paid", () => {
  assert.deepEqual(extraCheckLeft({ ...BLANK, worker_id: "w1", reason: "final_pay", amount: "0.00" }), ["the hours and rate, or an amount above $0.00", "how it is paid"]);
});
test("hours and rate count as an amount; a paper check needs its number", () => {
  assert.deepEqual(extraCheckLeft({ ...BLANK, worker_id: "w1", reason: "bonus", hours: "2", rate: "20", method: "paper_check" }), ["the check number"]);
  assert.deepEqual(extraCheckLeft({ ...BLANK, worker_id: "w1", reason: "bonus", amount: "50", method: "direct_deposit" }), []);
});
test("the window shows the missing list beside Review and the payday field is optional", () => {
  assert.match(win, /data-extra-left>To review, add \{left\.join\(", "\)\}\./);
  assert.match(win, /ready2 = !!pv && !!method && left\.length === 0/);
  assert.match(win, /None: only a correction names the payroll it fixes/);
});
test("the final pay window shows the $0.00 next step and keeps it when the lines refresh", () => {
  assert.match(fin, /data-final-pay-zero>\{p\.zero_words\}/);
  assert.match(fin, /zero_words: d\.zero_words \?\? null/);
});
test("a final pay choice the server marks disabled cannot be picked, and the How To says why", () => {
  assert.match(fin, /disabled=\{!!c\.disabled\} onChange=\{\(\) => setChoice\(c\.key\)\}/);
  const how = fs.readFileSync(new URL("../src/help/howto/stella-payroll.ts", import.meta.url), "utf8");
  assert.match(how, /it waits until the last day worked has passed, because it is paid right away/);
});
