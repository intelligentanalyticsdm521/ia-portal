// test/payroll-typed-opening-fields.test.mjs - N-PAYROLL-TYPED-OPENING-FIELDS (8 Dec 2026): People > a person > Pay earlier this
// year takes the four totals the guided switch reads (W-2 box 1, box 16, 401(k), FUTA-exempt); a blank box 1 / box 16 is
// left out of the save so the server works it out (gross less 401(k); box 16 = box 1), never sent as $0.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const page = fs.readFileSync(new URL("../src/pages/stella/payroll/EarlierPayEditor.tsx", import.meta.url), "utf8") + fs.readFileSync(new URL("../src/lib/stellaPayroll.ts", import.meta.url), "utf8"); // payroll r9: the typed form is the shared editor
const server = fs.readFileSync(new URL("../../int-oliver/lib/payrollTaxContext.js", import.meta.url), "utf8").replace(/\r/g, "");

test("the typed form has the four fields the switch reads", () => {
  for (const k of ["federal_income_wages", "iowa_income_wages", "retirement_401k", "futa_exempt_wages"]) assert.ok(page.includes(`["${k}", "`), k);
  assert.match(page, /DERIVED_WHEN_BLANK = new Set\(\["federal_income_wages", "iowa_income_wages"\]\)/);
  assert.match(page, /if \(blank && DERIVED_WHEN_BLANK\.has\(k\)\) continue;/, "a blank box 1 / box 16 is not sent as 0");
});

test("the server reads each of the four (readOpeningBody)", { skip: !server && "int-oliver not beside this checkout" }, () => {
  for (const k of ["retirement_401k", "futa_exempt_wages", "federal_income_wages", "iowa_income_wages"]) assert.ok(server.includes(`"${k}"`), k);
});

test("the How To names the four", () => {
  const how = fs.readFileSync(new URL("../src/help/howto/stella-payroll.ts", import.meta.url), "utf8");
  assert.match(how, /federal taxable wages for W-2 box 1, Iowa wages for box 16, 401\(k\) taken from pay and FUTA-exempt wages/);
});
