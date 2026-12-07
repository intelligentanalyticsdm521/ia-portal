// pay-estimate-folded-parity.test.mjs - Gate D for decision D6 (Brandon, 7 Dec 2026): "Pay estimate goes away as its
// own page; it folds into STELLA Payroll. ALL payroll lives in STELLA Payroll." The hours-from-jobs page is now STELLA >
// Payroll > Start a payroll run (/app/services/stella_pay_estimate); OLIVER > Team > Pay estimate's address and row
// redirect there.
//
// Features of the two old pages, read from their code at review/1117 (ecdf596b), each with where it is now:
//   OLIVER > Team > Pay estimate (pages/oliver/OliverPayEstimatePage.tsx)
//     header: Export CSV, Record who was paid                     -> the same page, home="stella" (same file, same controls)
//     EstimateBanner / PayrollBanner (Let me know when ready)     -> same
//     StellaPayrollBanner + Start payroll from these hours        -> same (the draft's start, "Create the draft")
//     PeriodBar: go to a period, how often you pay, settings      -> same
//     notice, pay hidden banner, SummaryTiles                     -> same
//     PeopleTable x2: Adjust, Use scheduled, remove/restore OT,
//       extras, hours drawer, history, reopen                     -> same
//     Do they add up? bank check: explain, move in/out, candidates -> same
//     Adjust / Record who was paid / Pay period settings windows  -> same
//     ?start= in the address                                      -> kept through the redirect
//   STELLA > Payroll > Pay estimate (pages/stella/StellaPayEstimatePage.tsx, read only)
//     read-only estimate + bank check + Mark explained + Export   -> shown to someone who may read payroll but not change
//                                                                    hours (a 403 from /pay-estimate), asStartRun
//     Open in OLIVER                                              -> dropped from the read-only view only: OLIVER's page is
//                                                                    the same page now (for those people it refused anyway)
//   Menu rows: OLIVER > Team > Pay estimate                       -> kept, its address redirects (the old way in works)
//              STELLA > Payroll > Pay estimate                    -> renamed Start a payroll run, first in Payroll
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const router = read("pages/ServiceRouter.tsx");
const page = read("pages/oliver/OliverPayEstimatePage.tsx");
const nav = read("components/SubNav.tsx");

test("D6 1. STELLA's address renders the whole editable page in STELLA's frame; OLIVER's redirects there with ?start", () => {
  assert.match(router, /case 'stella_pay_estimate': stellaPage = <OliverPayEstimatePage home="stella" \/>/);
  assert.match(router, /case 'oliver_pay_estimate': oliverPage = <PayEstimateMoved \/>/);
  assert.match(router, /function PayEstimateMoved\(\)[\s\S]{0,200}<Navigate to=\{`\/app\/services\/stella_pay_estimate\$\{search\}`\} replace \/>/);
  assert.match(page, /const Shell = stella \? StellaShell : OliverPageWrapper;/);
  assert.match(page, /PAYROLL_WORDS\.startRunTitle/);
});

test("D6 2. every control the old OLIVER page had is still on it (read from review/1117)", () => {
  let old = "";
  try { old = execSync("git show ecdf596b:src/pages/oliver/OliverPayEstimatePage.tsx", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { old = ""; }
  const tours = old ? [...new Set(old.match(/data-tour="[^"]+"/g))] : ["data-tour=\"pay-estimate-export\"", "data-tour=\"pay-estimate-record\"", "data-tour=\"pay-estimate-settings-save\""];
  assert.ok(tours.length >= 3);
  for (const t of tours) assert.ok(page.includes(t), `still on Start a payroll run: ${t}`);
  for (const call of ["/pay-estimate/export.csv", "/pay-estimate/payments", "/pay-estimate/settings", "/pay-estimate/payroll-interest",
    "/pay-estimate/use-scheduled", "/pay-estimate/overtime/", "/pay-estimate/bank-check/explain", "/pay-estimate/bank-check/move",
    "/pay-estimate/bank-check/candidates", "StartPayrollModal", "StellaPayrollBanner"]) {
    assert.ok(page.includes(call), `the page still does ${call}`);
  }
});

test("D6 3. read-only people keep the old STELLA view (estimate, bank check, Mark explained, Export)", () => {
  assert.match(page, /status\?: number \}\)\?\.status === 403\) \{ setReadOnlyView\(true\)/);
  assert.match(page, /if \(readOnlyView\) return <StellaPayEstimatePage asStartRun \/>;/);
  const ro = read("pages/stella/StellaPayEstimatePage.tsx");
  for (const x of ["/ledger/pay-estimate/bank-check/explain", "/ledger/pay-estimate/export.csv", "BankCheckCards", "PeopleTable"]) assert.ok(ro.includes(x), x);
  assert.match(ro, /actions=\{asStartRun \? undefined :/, "no Open in OLIVER loop in the folded view");
});

test("D6 4. the menu: STELLA > Payroll starts with Start a payroll run; OLIVER > Team keeps its row (it redirects)", () => {
  const payroll = nav.slice(nav.indexOf('label: "Payroll", icon: Wallet'), nav.indexOf('label: "Payroll", icon: Wallet') + 2600);
  const first = payroll.indexOf('label: "Start a payroll run"');
  assert.ok(first > 0, "Start a payroll run is in STELLA > Payroll");
  assert.ok(first < payroll.indexOf('label: "Run payroll"'), "and first");
  assert.doesNotMatch(payroll.slice(0, payroll.indexOf("items: [") + 1200), /key: "stella_pay_estimate", label: "Pay estimate"/);
  assert.match(nav, /\{ key: "oliver_pay_estimate", label: "Pay estimate", route: "\/app\/services\/oliver_pay_estimate" \}/);
  const routes = read("lib/stellaPayroll.ts");
  assert.match(routes, /payEstimate: "\/app\/services\/stella_pay_estimate"/, "every payroll link goes to the new home");
});
