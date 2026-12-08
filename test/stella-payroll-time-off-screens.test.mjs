// stella-payroll-time-off-screens.test.mjs - STELLA Payroll paid time off, the Portal's screens against the approved mockup
// walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html (Brandon, 7 Dec 2026, recommended on all 5 cards, D17). Reads the code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  TIME_OFF_ROUTES, TIME_OFF_TABS, TIME_OFF_WORDS, METHOD_CHOICES, timeOffTabFrom, ruleForm, ruleBody, whoCount, mondayOf, offWordsFromError,
} from "../src/lib/stellaPayrollTimeOff.ts";
import { payrollViewFrom } from "../src/lib/stellaPayroll.ts";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const PAGE = read("pages/stella/payroll/StellaPayrollTimeOffPage.tsx");
const REQ = read("pages/oliver/OliverTimeOffRequestsPage.tsx");
const SCHED = read("components/oliver/TimeOffSchedule.tsx");

test("decision 1: Ledger & Reporting > Payroll > Time off, next to People and Taxes & forms, a view of the payroll address", () => {
  const nav = read("components/SubNav.tsx");
  assert.match(nav, /label: "Taxes & forms"[^\n]*\n[\s\S]{0,400}label: "Time off", route: "\/app\/services\/stella_payroll_runs\?view=time_off", stellaPayroll: true/);
  assert.equal(payrollViewFrom("time_off"), "time_off");
  assert.match(read("pages/stella/StellaPayrollRunsPage.tsx"), /view === "time_off"\) return <StellaPayrollTimeOffPage \/>/);
  assert.equal(TIME_OFF_ROUTES.page, "/app/services/stella_payroll_runs?view=time_off");
});

test("screen 1.1: tabs Rules | Paid holidays | Balances | Requests, Add a rule, the rule rows, the Iowa line", () => {
  assert.deepEqual(TIME_OFF_TABS.map((t) => t.label), ["Rules", "Paid holidays", "Balances", "Requests"]);
  assert.equal(timeOffTabFrom("balances"), "balances"); assert.equal(timeOffTabFrom("nope"), "rules");
  assert.equal(TIME_OFF_WORDS.sub, "Your rules, paid holidays and everyone's balances");
  for (const hook of ["time-off-tabs", "time-off-add-rule", "time-off-rules", "time-off-change-rule", "data-time-off-iowa"]) assert.ok(PAGE.includes(hook), hook);
});

test("decision 3: while no rule is saved, the suggested set to edit, Save these rules / Start blank (nothing counts until saved)", () => {
  for (const hook of ["time-off-suggested", "time-off-save-suggested", "time-off-start-blank", "API.suggested"]) assert.ok(PAGE.includes(hook), hook);
});

test("screen 1.2: Add a rule window: name, who, paid as, four ways to earn, cap, carry-over, new-hire wait, final-pay switch", () => {
  assert.deepEqual(METHOD_CHOICES.map((m) => m.title), ["Per hour worked", "Per payroll", "All at once each year", "Unlimited"]);
  for (const w of ["Most anyone can have", "Earning stops at the cap.", "Carries over to next year", "The rest resets on 1 Jan.", "New hires start earning after", "Their regular rate"]) {
    assert.ok(Object.values(TIME_OFF_WORDS).includes(w), w);
  }
  assert.match(TIME_OFF_WORDS.payout, /^Pay unused hours at final pay\. Turn this on only if your written policy says so\./);
  for (const hook of ["time-off-rule-name", "time-off-rule-who", "time-off-rule-method", "time-off-rule-cap", "time-off-rule-carry", "time-off-rule-wait", "time-off-rule-payout", "time-off-rule-save"]) assert.ok(PAGE.includes(hook), hook);
  const f = ruleForm(null);
  assert.deepEqual([f.method, f.earn_hours, f.per_hours, f.payout_on_final_pay], ["per_hour_worked", "1", "30", false], "the final-pay switch is off unless turned on");
  const b = ruleBody({ ...f, name: " Vacation ", cap_hours: "80", carry_over_hours: "", wait_days: "90" });
  assert.deepEqual([b.name, b.cap_hours, b.carry_over_hours, b.wait_days, b.yearly_on], ["Vacation", 80, null, 90, null]);
  assert.equal(ruleBody({ ...f, method: "unlimited", cap_hours: "80" }).cap_hours, null);
  assert.equal(whoCount("Hourly crew (4 people)"), "4");
});

test("screen 1.3: Paid holidays, ticked list with observed dates, Add a day, who gets holiday pay, Save", () => {
  for (const hook of ["time-off-holidays", "data-holiday=", "time-off-add-day", "time-off-add-day-form", "data-holidays-who", "time-off-save-holidays", "data-holiday-year"]) assert.ok(PAGE.includes(hook), hook);
  assert.equal(TIME_OFF_WORDS.holidaysTitle(2027), "Paid holidays for 2027");
});

test("screen 1.4: Balances, earned / used / left per person, Adjust a balance with a reason, the person's history", () => {
  for (const hook of ["time-off-balances", "data-balance-person", "time-off-adjust", "time-off-adjust-reason", "time-off-adjust-left", "time-off-person", "data-history-kind"]) assert.ok(PAGE.includes(hook), hook);
  assert.ok(PAGE.includes("W.adjustStarting"), "a starting balance can be typed once");
});

test("decision 2 + screens 3.1/3.2: Team > Time off requests (a view of Workers), Say no / See the jobs / Approve and move, the Approve window", () => {
  const nav = read("components/SubNav.tsx");
  assert.match(nav, /label: "Workers", route: "\/app\/services\/oliver_workers" \},\n[\s\S]{0,500}label: "Time off requests", route: "\/app\/services\/oliver_workers\?view=time_off"/);
  assert.match(read("pages/oliver/OliverWorkersPage.tsx"), /params\.get\("view"\) === "time_off"\) return <OliverTimeOffRequestsPage \/>/);
  for (const hook of ["time-off-request-card", "time-off-say-no", "time-off-see-jobs", "time-off-approve-open", "time-off-approve-window", "data-time-off-move", "time-off-approve", "time-off-approve-back", "data-time-off-pay"]) assert.ok(REQ.includes(hook), hook);
  assert.match(REQ, /patch\(`\/jobs\/\$\{m\.job_id\}`, body\)/, "a job moved to another day goes through the job's own scheduling path");
});

test("Home 'Needs you': waiting requests with Answer", () => {
  const home = read("pages/OverviewPage.tsx");
  assert.match(home, /<TimeOffNeedsYou \/>/);
  const n = read("components/oliver/TimeOffNeedsYou.tsx");
  assert.match(n, /Needs you/); assert.match(n, /home-needs-you-time-off-open/);
});

test("screen 3.3: the schedule's week shows Off and paid holidays; booking someone who is off asks first", () => {
  for (const hook of ["schedule-who-off", "data-off-cell", "schedule-off-book", "data-off-ask", "Book anyway?"]) assert.ok(SCHED.includes(hook), hook);
  assert.equal(mondayOf("2027-07-14"), "2027-07-12"); assert.equal(mondayOf("2027-07-18"), "2027-07-12");
  const err = Object.assign(new Error('OLIVER API 409: {"error":"worker_off","message":"Luis is off Mon 12 Jul. Book Luis anyway?"}'), { status: 409, body: { error: "worker_off", message: "Luis is off Mon 12 Jul. Book Luis anyway?" } });
  assert.equal(offWordsFromError(err), "Luis is off Mon 12 Jul. Book Luis anyway?");
  assert.equal(offWordsFromError(new Error("OLIVER API 500: boom")), null);
});

test("part 4: time-off lines on Review and approve and on Start a payroll run; final pay fills from the balance", () => {
  assert.match(read("pages/stella/payroll/StellaRunPayrollPage.tsx"), /l\.time_off_words && <div[^>]*data-tour="payroll-review-time-off"/);
  assert.match(read("pages/oliver/StellaPayrollStart.tsx"), /l\.time_off_words/);
  const fp = read("components/stella/PayrollFinalPay.tsx");
  assert.match(fp, /data-final-pay-tracked/); assert.match(fp, /body\.pto_reason = reason/);
});

test("the guided switch shows the time-off balances its reports carry, with Use as starting balances", () => {
  const sw = read("pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.match(sw, /data-switch-time-off/); assert.match(sw, /\/ledger\/payroll\/stella\/time-off\/opening-from-switch/);
});

test("every Time off screen ends with the IDA AI payroll line (no em dash on screen)", () => {
  assert.match(PAGE, /<PayrollFooter \/>/);
  for (const src of [PAGE, REQ, SCHED]) assert.doesNotMatch(src.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""), /"[^"\n]*—[^"\n]*"|>[^<\n]*—[^<\n]*</, "no em dash in a shown string");
});
