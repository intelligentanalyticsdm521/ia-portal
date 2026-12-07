// STELLA Payroll plans: the three gaps to the approved mockup (walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html), the
// owner's side. Source level, like test/stella-payroll-plans-screens.test.mjs: the server sends the words (the API
// contract in oliver test/payroll-gaps-1207.test.mjs); these tests pin that the portal draws them.
//   1. Forecasts: the plain line that says where a payday's cash comes from when nothing is on the schedule.
//   2. Guided switch: PDF or CSV (the drop takes both; the server now reads text PDFs).
//   3. Extra check: a paper check's books line, Books and bank opening its run, and the run listed as "Extra check".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLAN_WORDS } from "../src/lib/stellaPayrollPlans.ts";
import { isExtraCheckRun, phoneLine } from "../src/lib/payrollRuns.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const REVIEW = read("src/pages/stella/payroll/StellaPayrollReviewPage.tsx");
const SWITCH = read("src/pages/stella/payroll/PayrollSwitchPage.tsx");
const EXTRA = read("src/pages/stella/payroll/PayrollExtraCheck.tsx");
const RUNS = read("src/pages/stella/StellaPayrollRunsPage.tsx");

test("gap 1: Forecasts draws the server's basis words under the tiles", () => {
  assert.match(REVIEW, /forecast\.basis_words && <div[^>]*data-tour="payroll-forecast-basis">\{forecast\.basis_words\}<\/div>/);
  assert.ok(REVIEW.indexOf("payroll-forecast-basis") > REVIEW.indexOf("payroll-forecast-tiles"), "the line sits under the three tiles");
});

test("gap 2: the guided switch's drop takes PDF and CSV", () => {
  assert.match(SWITCH, /accept="\.csv,\.pdf,text\/csv,application\/pdf"/);
});

test("gap 3: a paper extra check says it is in the books and opens its run; the run reads Extra check in Payroll runs", () => {
  assert.match(EXTRA, /made\.books_words && <div[^>]*data-tour="payroll-extra-books">/);
  assert.match(EXTRA, /x\.books_words && <div[^>]*data-extra-books=/);
  assert.match(EXTRA, /x\.payroll_run_id && onOpenRun && <button[^>]*onClick=\{\(\) => onOpenRun\(x\.payroll_run_id as string\)\}[^>]*data-tour="payroll-extra-open-run">\{PW\.booksAndBank\}/);
  assert.equal(PLAN_WORDS.booksAndBank, "Books and bank");
  assert.match(RUNS, /<ExtraChecksList onOpenRun=\{\(id\) => setParams\(\{ run: id \}\)\} \/>/);
  assert.match(RUNS, /isExtraCheckRun\(run\) \? run\.source_label : periodWords/);
  assert.equal(isExtraCheckRun({ provider: "ida", source_label: "Extra check", external_id: "extra_check:4F0C" }), true);
  assert.equal(isExtraCheckRun({ provider: "import", source_label: "Gusto", external_id: "2027-05-21" }), false);
  assert.equal(phoneLine({ provider: "ida", source_label: "Final pay", external_id: "extra_check:AB", period_start: null, period_end: null, people: 1 }), "Final pay • 1 person");
});
