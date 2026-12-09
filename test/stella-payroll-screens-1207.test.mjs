// STELLA Payroll, the owner's screens (mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html, approved by Brandon
// 7 Dec 2026). Check is dropped (decision D7, 7 Dec 2026): IDA AI provides payroll. Pins the rows, words and helpers.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PAYROLL_WORDS, PAYROLL_ROUTES, payrollViewFrom, longDay, dayNoYear, money, plain, masked, splitPeople, personLine, confirmLines, wholeDollars,
} from "../src/lib/stellaPayroll.ts";
import { payrollRowsShown } from "../src/hooks/useStellaPayroll.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const CHECK_WORD = new RegExp("\\bCheck\\b");
const SHOWN_CHECK = new RegExp("[\"`>][^\"`<\\n]*\\bCheck\\b");
const codeOnly = (src) => src.split("\n").filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join("\n");

// Decision D6 (7 Dec 2026): Pay estimate folded into STELLA Payroll as "Start a payroll run", first in the section.
test("decision 3 + D6: Start a payroll run · Run payroll · Payroll runs · People · Taxes & forms, the new three only once added", () => {
  const nav = read("src/components/SubNav.tsx");
  const sec = nav.slice(nav.indexOf('sectionId: "stella_payroll"'), nav.indexOf('label: "Month end"'));
  const order = ['label: "Start a payroll run"', 'label: "Run payroll"', 'label: "Payroll runs"', 'label: "People"', 'label: "Taxes & forms"'].map((x) => sec.indexOf(x));
  assert.ok(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1])), `order ${order}`);
  // Paid time off (D13, mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08, D17 decision 1): Time off is the fourth row shown only once added.
  // Payroll setup (Brandon 8 Dec 2026, Q1) is a fifth row, shown only while setup is not finished.
  assert.equal((sec.match(/stellaPayroll: true/g) || []).length, 5);
  assert.match(nav, /\.filter\(\(it\) => !it\.stellaPayroll \|\| stellaPayrollOn\)/);
  assert.equal(payrollRowsShown(null), false);
  assert.equal(payrollRowsShown({ addon: { status: "setting_up" } }), true);
});

test("the three pages are views of Payroll runs (no new catalog page)", () => {
  assert.equal(payrollViewFrom("run"), "run"); assert.equal(payrollViewFrom("taxes"), "taxes"); assert.equal(payrollViewFrom("x"), null);
  assert.equal(PAYROLL_ROUTES.draft("abc"), "/app/services/stella_payroll_runs?view=run&draft=abc");
  const page = read("src/pages/stella/StellaPayrollRunsPage.tsx");
  assert.match(page, /if \(view === "run" \|\| view === "setup"\) return <StellaRunPayrollPage \/>/);
});

test("the mockup's words, with IDA AI in place of Check (D7)", () => {
  assert.equal(PAYROLL_WORDS.footer, "Payroll services provided by IDA AI");
  for (const [k, v] of Object.entries(PAYROLL_WORDS)) if (typeof v === "string") assert.doesNotMatch(v, CHECK_WORD, `PAYROLL_WORDS.${k}`);
  assert.equal(PAYROLL_WORDS.startPayroll, "Start payroll from these hours");
  assert.equal(PAYROLL_WORDS.createDraft, "Create the draft");
  assert.equal(PAYROLL_WORDS.approve, "Approve payroll");
  // STELLA Payroll plans (approved 7 Dec 2026, D15): three plans from $40; the old single price is gone everywhere.
  assert.equal(PAYROLL_WORDS.addonPrice, "From $40 a month");
  assert.deepEqual([...PAYROLL_WORDS.personTabs], ["Pay stubs", "Tax forms", "Payroll details"]);
  for (const f of ["src/pages/stella/payroll/StellaRunPayrollPage.tsx", "src/pages/stella/payroll/StellaPayrollPeoplePage.tsx", "src/pages/stella/payroll/StellaPayrollTaxesPage.tsx",
    "src/pages/stella/payroll/PayrollParts.tsx", "src/pages/oliver/StellaPayrollStart.tsx", "src/components/stella/StellaPayrollAddon.tsx", "src/pages/public/YourPayPage.tsx"]) {
    assert.doesNotMatch(codeOnly(read(f)), SHOWN_CHECK, `${f}: no shown word names Check`);
  }
  for (const f of ["src/pages/stella/payroll/StellaRunPayrollPage.tsx", "src/pages/stella/payroll/StellaPayrollPeoplePage.tsx", "src/pages/stella/payroll/StellaPayrollTaxesPage.tsx"]) {
    assert.match(read(f), /<PayrollFooter \/>/, `${f} ends with the IDA AI line`);
    assert.match(read(f), /GetPayrollHelp/, `${f} has Get payroll help`);
  }
});

test("dates and money as the mockup writes them", () => {
  assert.equal(longDay("2027-04-09"), "Fri 9 Apr 2027");
  assert.equal(dayNoYear("2027-04-07"), "Wed 7 Apr");
  assert.equal(money(9700.32), "$9,700.32"); assert.equal(plain(7391), "7,391.00"); assert.equal(masked("4410"), "••4410");
  assert.equal(wholeDollars(6500), "$65"); assert.equal(wholeDollars(12499), "$124.99");
});

test("screen 2: today $0.00, the plan's monthly price from the first payday, its price a person, the STELLA bill after (Growth, as the plans mockup)", () => {
  const lines = confirmLines({ on_sale: true, plan: "growth", today_cents: 0, base_cents: 6500, per_person_cents: 700, example_people: 6, example_monthly_cents: 10700, stella_bill_after_cents: 15699, words: { nothing_now: "", next: "" } });
  assert.deepEqual(lines.map((l) => `${l.k}: ${l.v}`), ["Today: $0.00", "From your first payday: $65 a month", "Each person paid in a month: $7", "Your STELLA bill after that (6 people): $156.99 a month"]);
});

test("People: employees then contractors; the line under a name", () => {
  const p = (o) => ({ worker_id: "x", name: "N", first_name: "N", type: "employee", pay_type: "hourly", pay_words: "$32.00/hr", status: "ready", words: "Ready", needs: [], needs_words: null, setup_link_sent_at: null, has_email: true, has_phone: true, ...o });
  const { employees, contractors } = splitPeople([p({ type: "contractor" }), p({})]);
  assert.equal(employees.length, 1); assert.equal(contractors.length, 1);
  assert.equal(personLine(p({})), "Hourly $32.00/hr · direct deposit");
  assert.equal(personLine(p({ status: "blocked", pay_type: "per_job", pay_words: "$150.00 per job", needs_words: "needs a mailing address" })), "Per job $150.00 per job · needs a mailing address");
});

test("People window (D5): invite, Pay only for office staff, the person's own setup masked, pay earlier this year", () => {
  const ppl = read("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx");
  assert.match(ppl, /\/ledger\/payroll\/stella\/people\/\$\{encodeURIComponent\(workerId\)\}\/invite/);
  assert.match(read("src/pages/stella/payroll/EarlierPayEditor.tsx"), /\/ledger\/payroll\/stella\/people\/\$\{encodeURIComponent\(workerId\)\}\/ytd/); // payroll r9: the editor saves it
  assert.match(ppl, /if \(data\?\.setup\) body\.pay_only = payOnly;/);
  assert.match(ppl, /su\.tin_masked/);
  assert.doesNotMatch(ppl, /ssn[^_]*value=|tin_ref/, "the owner never sees or types a person's number");
});

test("Pay estimate: the STELLA Payroll banner takes the estimate notice's place only when on (Nothing dropped)", () => {
  const pe = read("src/pages/oliver/OliverPayEstimatePage.tsx");
  assert.match(pe, /est\.stella_payroll\?\.state !== "on" && <EstimateBanner \/>/);
  assert.match(pe, /<PayrollBanner interest=\{est\.interest\}/, "Let me know when it's ready stays until it is on sale");
  const start = read("src/pages/oliver/StellaPayrollStart.tsx");
  assert.match(start, /disabled=\{sp\.blocked\}/, "Fix N lines first is greyed out");
});

test("Gate B: How To, Tour and Self Guided name the new pages", () => {
  const topic = read("src/help/howto/stella-payroll.ts");
  assert.match(topic, /tour: \[[^\]]*"stella\.stella_run_payroll"[^\]]*"stella\.stella_payroll_people"[^\]]*"stella\.stella_payroll_taxes"/);
  assert.match(topic, /selfGuided: \[[^\]]*"stella\.stella_run_payroll"[^\]]*"stella\.stella_payroll_people"/);
  const stops = read("src/journeys/content/stellaPages.ts");
  for (const k of ["stella_run_payroll", "stella_payroll_people", "stella_payroll_taxes", "stella_pay_estimate"]) assert.match(stops, new RegExp(`\\n  ${k}: \\{`));
  assert.match(read("src/help/helpIndex.json"), /stella-payroll/);
});
