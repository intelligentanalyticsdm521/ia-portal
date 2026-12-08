// test/payroll-check-fixes-1208.test.mjs - Portal side of the 8 Dec 2026 STELLA Payroll click-check fixes:
//   D-PAYROLL-FIXIT-WRONG-PERIOD   Start a payroll run opens the person ?worker= names (once), on the ?start= period
//   D-PAYROLL-BANK-DAY-UTC         "had $6,210.44 on Tue 8 Dec" for a reading taken the evening of Mon 7 Dec
//   D-PAYROLL-IOWA-DID-IT-SHOWN    "I did it" looked live (faded raspberry) beside "Nothing to do today"; now grey and off
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { ownerDay } from "../src/lib/payrollRuns.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Start a payroll run opens the Checker's person once, only where hours can change", () => {
  const s = read("src/pages/oliver/OliverPayEstimatePage.tsx");
  assert.match(s, /useState<string \| null>\(\(\) => new URLSearchParams\(location\.search\)\.get\("start"\)/, "?start= picks the period");
  assert.match(s, /const fixFor = useRef<string \| null>\(new URLSearchParams\(location\.search\)\.get\("worker"\)\);/);
  assert.match(s, /fixFor\.current = null;/, "once: closing the window does not reopen it");
  assert.match(s, /if \(person && est\.can_change\) setAdjusting\(person\);/);
});

test("the bank reading's day is the owner's day", () => {
  assert.equal(ownerDay("2026-12-08T01:48:11.803Z"), new Date("2026-12-08T01:48:11.803Z").toLocaleDateString("en-CA"));
  const s = read("src/pages/stella/payroll/StellaRunPayrollPage.tsx");
  assert.match(s, /dayNoYear\(ownerDay\(rv\.bank\.as_of\)\)/);
  assert.doesNotMatch(s, /rv\.bank\.as_of\.slice\(0, 10\)/);
});

test("Iowa's I did it is off AND looks off (grey) while Iowa has not issued IDA's logon", () => {
  const s = read("src/pages/stella/payroll/PayrollBankAndTaxes.tsx");
  assert.match(s, /style=\{btn\(a\.not_ready_words \? "plain" : "primary", busy \|\| !!a\.not_ready_words\)\} disabled=\{busy \|\| !!a\.not_ready_words\}/);
});
