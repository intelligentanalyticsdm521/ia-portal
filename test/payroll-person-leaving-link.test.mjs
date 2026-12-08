// test/payroll-person-leaving-link.test.mjs - 8 Dec 2026 (Codex final-pay ease 3): Payroll > People > a person links to the
// worker record's Last day worked (the Checker's own deep link), and the How To says so (Gate B).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const page = fs.readFileSync(new URL("../src/pages/stella/payroll/StellaPayrollPeoplePage.tsx", import.meta.url), "utf8");
const how = fs.readFileSync(new URL("../src/help/howto/stella-payroll.ts", import.meta.url), "utf8");

test("the payroll person window links to Last day worked on the worker record", () => {
  assert.match(page, /<Link to=\{`\/app\/services\/oliver_workers\?worker=\$\{encodeURIComponent\(workerId\)\}`\}[^>]*data-tour="payroll-person-last-day">Last day worked and final pay<\/Link>/);
});

test("the How To names the new way in", () => {
  assert.match(how, /Payroll → People → the person, press Last day worked and final pay/);
});
