// test/pay-estimate-screens.test.mjs - OLIVER > Team > Pay estimate and STELLA > Payroll > Pay estimate.
//
// Approved by Brandon 16 Nov 2026 (walks/MOCKUP_PAY_ESTIMATE_2026-11-16.html, all 12 Recommended).
// "Built screen must MATCH the approved mockup row for row": MOCKUP_ROWS below is every label,
// button and sentence the mockup's screens show; each must be in the built screens' source. Also:
// where the rows sit in the menus, the words helpers, Gate B (Tour, Self Guided, How To, help
// index), the Workers drawer's "Rate from now on", and that the crew app gets nothing.
//
// MUTATION-TESTED 16 Nov 2026: moving Pay estimate after Performance in the Team group, dropping
// "Mark the difference explained" from PayEstimateParts, and statusWords returning "Paid" without
// the amount each turned a case red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  PAY_WORDS, moneyOrHidden, statusWords, needsLookWords, onListWords, sideBySide, recordedWords, bankLineWords, defaultPaid,
  money, dayWords, cadenceShort, CADENCE_OPTIONS, METHOD_OPTIONS, HOURS_RULES,
} from "../src/lib/payEstimate.ts";
import { topicById } from "../src/help/topics.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const SCREENS = [
  "src/pages/oliver/OliverPayEstimatePage.tsx",
  "src/pages/oliver/PayEstimateParts.tsx",
  "src/pages/stella/StellaPayEstimatePage.tsx",
  "src/lib/payEstimate.ts",
].map(read).map((src) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ")).join("\n"); // code only: a word in a comment is not on the screen

/** Every row of the approved mockup's screens 1 to 7 (labels, buttons, captions, sentences). */
const MOCKUP_ROWS = [
  // screen 1
  "Pay estimate", "What each person earned this pay period, from their hours on your jobs and their rate.",
  "Export CSV", "Record who was paid",
  "This is an estimate.", "IDA does not pay anyone, hold back taxes or file anything. Employee amounts are before taxes. Check the hours, then pay your team the way you do today.",
  "We're building STELLA Payroll.", "Paying your team, holding back and filing taxes, all in IDA. We're working on making this better.",
  "Let me know when it's ready", "Pay period:", "Pay period settings",
  "estimated for everyone", "employees, before taxes", "contractors", "counted from", "need a look before you pay",
  "Employees (W-2)", "Amounts are before taxes. Taxes are not estimated.",
  "Name", "Hours", "Rate", "Pay from hours", "Extras", "Estimated pay", "Status",
  "Adjust", "'s hours came from", "Day", "Job", "Hours counted", "Where from", "Fix hours", "Use ",
  "Remove", "Edit", "Employees total", "Contractors total",
  "Contractors (1099)", "Their 1099 counts what you really paid them (your bank lines in STELLA), never this estimate.",
  "Contractors never get overtime here. A worker with no rate shows \\\"Add a rate\\\" instead of an amount.",
  // screen 2
  "Hours on each job", "Why (optional, kept in the history)", "Hourly rate", "This pay period only",
  "From now on (also changes", "rate on Workers)", "Add a line", "Kind", "Amount", "Note",
  "Kinds: Bonus, Reimbursement, Other. Overtime is added for you (and can be removed).",
  "Salaried: no overtime for", "Save", "Cancel", "History for this pay period",
  "Recording who was paid locks these numbers. \\\"Reopen\\\" unlocks them, and that is recorded here too.",
  // screen 3
  "Who you paid for", "Person", "Estimate", "You paid", "Paid on", "How", "Total",
  "How: Bank transfer, Zelle, Check, Cash, Payroll service, Other. Leave a person blank if you did not pay them this period.",
  "Save who was paid",
  // screen 4
  "From your OLIVER Team. Read only here: change hours and pay in OLIVER.", "Open in OLIVER",
  "Bank lines dated", "(the next pay period)", "You recorded as paid", "Bank lines in",
  "Why it may not add up.",
  "A payroll service's one debit usually also holds the taxes it pays for you and its fee. Those belong in Payroll Taxes and in a fee category, not in Wages & Salaries. Other reasons: a payment you did not record here, a bank line not yet categorized, or a payment that landed in another pay period.",
  "Open the bank line in STELLA", "Change what you recorded", "Mark the difference explained",
  "IDA never changes either side by itself. \\\"Explained\\\" asks for a note and keeps it with the period.",
  "Their 1099s count these bank lines (the real payments), never what you recorded here.",
  "\\\"Adds up\\\" means within $1.00. Your books and taxes come from the bank lines; what you recorded is only the list of who got what.",
  // screen 5
  "You're on the list.", "Take me off the list",
  // screen 6
  "How often you pay", "Weekly", "Every two weeks", "Twice a month (1st to 15th, 16th to end of month)", "Monthly",
  "First day of a pay period", "Your weeks start on Sunday, on your business's clock", "The next period is",
  "Overtime", "Add time-and-a-half for employees over 40 hours in a week. Federal rule only. Your state may differ (California also counts over 8 hours in a day).",
  "Which hours count (fixed rules)", "1. Hours logged on the job", "Counted", "2. Else the job's start and finish times",
  "Counted, unless over 12 hours", "3. Else the scheduled time", "Only when you click \\\"Use\\\"", "A worker taken off the job",
  "Not counted", "A job's day", "Start day, else finish day, else scheduled day",
  "Same rules your crew sees on their own timesheet in the crew app, so you and they see the same hours.",
  // screen 7
  "(estimate, not payroll).csv",
];

test("every row of the approved mockup is on the built screens", () => {
  const missing = MOCKUP_ROWS.filter((row) => !SCREENS.includes(row));
  assert.deepEqual(missing, []);
});

test("menus: Team is Workers, Pay estimate (redirects, D6), Performance; STELLA's Payroll section starts with Start a payroll run", () => {
  const nav = read("src/components/SubNav.tsx");
  const w = nav.indexOf('key: "oliver_workers"');
  const pe = nav.indexOf('key: "oliver_pay_estimate", label: "Pay estimate", route: "/app/services/oliver_pay_estimate"');
  const perf = nav.indexOf('key: "oliver_crew_performance"');
  assert.ok(w > 0 && pe > w && perf > pe, "Workers, then Pay estimate, then Performance");
  // Brandon, 16 Nov 2026: STELLA's Pay estimate is the first row of its own Payroll section, not in Ledger.
  const ledger = nav.slice(nav.indexOf('label: "Ledger", icon: CreditCard'), nav.indexOf('label: "Payroll", icon: Wallet'));
  assert.ok(nav.indexOf('label: "Payroll", icon: Wallet') > 0, "a Payroll section");
  assert.doesNotMatch(ledger, /stella_pay_estimate/, "not in Ledger");
  const payroll = nav.slice(nav.indexOf('label: "Payroll", icon: Wallet'), nav.indexOf('label: "Bills, Assets & Budgets"'));
  // Decision D6 (7 Dec 2026): the Pay estimate folded into STELLA Payroll as "Start a payroll run", the section's
  // first row (Run payroll, shown once STELLA Payroll is added, follows it; Brandon 8 Dec 2026 Q1: Payroll setup sits
  // between them while setup is not finished).
  assert.match(payroll, /sectionId: "stella_payroll",\s*items: \[[\s\S]*?\{ key: "stella_pay_estimate", label: "Start a payroll run", route: "\/app\/services\/stella_pay_estimate" \},[\s\S]*?\{ key: "stella_payroll_runs", id: "stella_payroll_setup", label: "Payroll setup"[^}]*\},\s*\{ key: "stella_payroll_runs", id: "stella_run_payroll", label: "Run payroll", route: "\/app\/services\/stella_payroll_runs\?view=run", stellaPayroll: true \}/);
  // 16 Nov 2026 (feat/payroll-connections-1116): the same line also sends Payroll runs to the Payroll section.
  assert.match(nav, /if \(path\.includes\("\/stella_pay_estimate"\)[^\n]*\) return "stella_payroll";/);
  assert.match(nav, /path\.includes\("\/oliver_pay_estimate"\)[^\n]*return "oliver_team"/);
  const cat = read("src/config/serviceCatalog.ts");
  assert.match(cat, /key: 'oliver_pay_estimate', displayName: 'Pay estimate', section: 'OLIVER'/);
  assert.match(cat, /key: 'stella_pay_estimate', displayName: 'Start a payroll run', section: 'STELLA'/);
  const router = read("src/pages/ServiceRouter.tsx");
  // Decision D6: OLIVER's address redirects; STELLA's renders the whole page (test/pay-estimate-folded-parity.test.mjs).
  assert.match(router, /case 'oliver_pay_estimate': oliverPage = <PayEstimateMoved \/>/);
  assert.match(router, /case 'stella_pay_estimate': stellaPage = <OliverPayEstimatePage home="stella" \/>/);
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  assert.ok(keys.includes("oliver_pay_estimate") && keys.includes("stella_pay_estimate"), "both are catalog keys");
});

test("the words: status, needs a look, the list, side by side", () => {
  assert.equal(statusWords({ status: "open", payment: null }), "Open");
  assert.equal(statusWords({ status: "paid", payment: { amount: 640, paid_on: "2026-11-18", method: "payroll_service", method_words: "Payroll service", recorded_by_name: null } }), "Paid $640.00, 18 Nov");
  assert.equal(needsLookWords(2), "2 lines need a look");
  assert.equal(needsLookWords(1), "1 line needs a look");
  assert.equal(onListWords({ email: "jordan@samplehomeservices.com", asked_by: "Jordan Lee", asked_at: "2026-11-16T15:00:00" }),
    "We'll email jordan@samplehomeservices.com when STELLA Payroll is ready. Asked 16 Nov 2026 by Jordan Lee.");
  const side = {
    recorded: [
      { worker_id: "a", name: "Luis Ortega", amount: 1832.2, paid_on: "2026-11-18", method: "payroll_service", method_words: "Payroll service" },
      { worker_id: "b", name: "Priya Shah", amount: 640, paid_on: "2026-11-18", method: "payroll_service", method_words: "Payroll service" },
    ],
    lines: [{ transaction_id: "t", posted_date: "2026-11-18", description: "PAYROLL SERVICE DEBIT", amount: 2681.32, moved_in: false }],
  };
  const rows = sideBySide(side);
  assert.equal(rows.length, 2);
  assert.equal(recordedWords(rows[0].left), "Luis Ortega, 18 Nov, payroll service");
  assert.equal(bankLineWords(rows[0].right), "18 Nov · PAYROLL SERVICE DEBIT");
  assert.equal(rows[1].right, undefined);
  assert.equal(money(4132.2), "$4,132.20");
  assert.equal(dayWords("2026-11-02"), "Mon 2 Nov");
  assert.equal(cadenceShort("biweekly"), "Every two weeks");
  assert.deepEqual(CADENCE_OPTIONS.map((o) => o.value), ["weekly", "biweekly", "semimonthly", "monthly"]);
  assert.deepEqual(METHOD_OPTIONS.map((o) => o.label), ["Bank transfer", "Zelle", "Check", "Cash", "Payroll service", "Other"]);
  assert.equal(HOURS_RULES.length, 5);
});

test("Record who was paid starts at the estimate; a person with no rate starts blank", () => {
  assert.equal(defaultPaid({ estimated: 1832.2, payment: null }), "1832.20");
  assert.equal(defaultPaid({ estimated: null, payment: null }), "");
  assert.equal(defaultPaid({ estimated: 700, payment: { amount: 640 } }), "640.00");
});

test("STELLA's view is read only: no Adjust, no Record, and Open in OLIVER", () => {
  const st = read("src/pages/stella/StellaPayEstimatePage.tsx");
  assert.match(st, /<PeopleTable side="employee" people=\{est\.people\} actions=\{\{\}\} readOnly payHidden=\{est\.pay_hidden\} \/>/);
  assert.doesNotMatch(st, /recordPaid|RecordPaidModal|\/pay-estimate\/hours|\/pay-estimate\/payments/);
  assert.match(st, /\/app\/services\/oliver_pay_estimate/);
  assert.match(st, /\/ledger\/pay-estimate\/bank-check/);
});

test("the Workers drawer's rate means from now on", () => {
  const w = read("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(w, /<Field label="Rate from now on \(optional\)">/);
  assert.match(w, /A pay period that has started keeps the rate it started with\./);
});

test("Gate B: Tour, Self Guided and How To for Pay estimate, and the help index", () => {
  const t = topicById("pay-estimate");
  assert.ok(t, "How To topic registered");
  // Decision D6 (7 Dec 2026): the page is STELLA > Payroll > Start a payroll run now; OLIVER's row still opens it.
  assert.deepEqual(t.path, ["Ledger & Reporting", "Payroll", "Start a payroll run"]);
  assert.equal(t.open.route, "/app/services/stella_pay_estimate");
  const steps = new Map(ALL_JOURNEYS.flatMap((j) => j.steps).map((s) => [s.id, s]));
  for (const id of t.tour) assert.ok(steps.has(id), `tour step ${id}`);
  for (const id of t.selfGuided) assert.ok(steps.get(id)?.doIt?.length, `self guided ${id} has practice steps`);
  assert.ok(steps.get("oliver.oliver_pay_estimate").onPage.length >= 5);
  assert.ok(steps.get("stella.stella_pay_estimate").doIt?.length, "STELLA's stop is the whole page now, with its practice");
  assert.ok(steps.get("stella.stella_pay_estimate").onPage.length >= 6);
  const idx = read("src/help/helpIndex.json");
  assert.match(idx, /oliver_pay_estimate/);
  assert.match(idx, /pay-estimate/);
});

test("the crew app gets nothing: the pages read only the owner's /pay-estimate and /ledger routes", () => {
  // The crew app is its own repo (oliver-employee-portal) and its API (/employee) serves no pay.
  assert.doesNotMatch(SCREENS, /["'`]\/employee\//);
  assert.match(SCREENS, /`\/pay-estimate\$\{q\}`/);
});

// ── Brandon's answers, 16 Nov 2026 ───────────────────────────────────────────────────────────
test("Not this period, Undo and Count a line from another date: on the OLIVER page only", () => {
  for (const w of ["Not this period", "Count a line from another date", "Count it here", "Not counted in this pay period:", "Undo"]) {
    assert.ok(SCREENS.includes(w), w);
  }
  const oliver = read("src/pages/oliver/OliverPayEstimatePage.tsx");
  assert.match(oliver, /onMoveOut: \(side, tid\) => act\(\(\) => post\("\/pay-estimate\/bank-check\/move", \{ start: p0, side, transaction_id: tid, action: "out" \}\)/);
  assert.match(oliver, /\/pay-estimate\/bank-check\/candidates\?start=/);
  const stella = read("src/pages/stella/StellaPayEstimatePage.tsx");
  assert.doesNotMatch(stella, /move=|bank-check\/move|candidates/, "STELLA's view moves nothing");
});

test("a consultant without the business's yes sees Hidden, never an amount; the switch is on Team Access", () => {
  assert.equal(moneyOrHidden(640, true), "Hidden");
  assert.equal(moneyOrHidden(640, false), "$640.00");
  assert.match(PAY_WORDS.payHidden, /Settings > OLIVER > Team Access/);
  const parts = read("src/pages/oliver/PayEstimateParts.tsx");
  assert.match(parts, /\{hide \? "Hidden" : p\.estimated == null/);
  assert.match(parts, /\{hide \? "Hidden" : p\.no_rate/);
  const team = read("src/pages/oliver/OliverTeamAccessPage.tsx");
  assert.match(team, /<ConsultantPayCard \/>/);
  assert.match(team, /put<\{ consultant_pay_visible: boolean \}>\("\/pay-estimate\/consultant-access", \{ consultant_pay_visible: next \}\)/);
  assert.equal(PAY_WORDS.consultantSwitch, "Let my consultant see pay on Pay estimate (rates and amounts, read only)");
  const steps = new Map(ALL_JOURNEYS.flatMap((j) => j.steps).map((s) => [s.id, s]));
  const ta = [...steps.values()].find((s) => s.id.endsWith("oliver_team_access"));
  assert.ok(ta?.onPage?.some((o) => o.title === "Your consultant and pay"), "Team Access tour stop");
  assert.ok(topicById("pay-estimate").sections.some((x) => x.heading === "Your consultant and pay"));
  assert.match(JSON.stringify(topicById("team-roles-agency")), /Let my consultant see pay on Pay estimate/);
});

// ── Pay type per worker (Brandon 16 Nov 2026: "set per employee by the client") ───────────────
import { PAY_TYPE_OPTIONS, payTypesFor, workerPayWords, payAmountField } from "../src/lib/payEstimate.ts";

test("Workers: Pay type is set per person; contractors are Hourly or Per job; the list shows the pay", () => {
  assert.deepEqual(PAY_TYPE_OPTIONS.map((o) => o.label), ["Hourly", "Per job", "Salary"]);
  assert.deepEqual(payTypesFor("contractor").map((o) => o.value), ["hourly", "per_job"]);
  assert.deepEqual(payTypesFor("employee").map((o) => o.value), ["hourly", "per_job", "salary"]);
  assert.equal(workerPayWords({ hourly_rate: 28 }), "$28.00/hr");
  assert.equal(workerPayWords({ pay_type: "per_job", pay_per_job_mode: "flat", pay_per_job_amount: 150 }), "$150.00 per job");
  assert.equal(workerPayWords({ pay_type: "per_job", pay_per_job_mode: "percent", pay_per_job_percent: 10 }), "10% of the invoice");
  assert.equal(workerPayWords({ pay_type: "salary", pay_salary_amount: 1800 }), "$1,800.00 a pay period");
  assert.equal(workerPayWords({ pay_type: "salary" }), null);
  const w = read("src/pages/oliver/OliverWorkersPage.tsx");
  assert.match(w, /<Field label="Pay type">/);
  assert.match(w, /payTypesFor\(worker\.type\)\.map/);
  assert.match(w, /\.\.\.payChanges\(worker!, loadedPay\),/, "an edit sends pay only when it changed (only an admin may set pay)");
});

test("Pay estimate: the type on the row, per-job line pay, and Adjust edits the amount the type uses", () => {
  const parts = read("src/pages/oliver/PayEstimateParts.tsx");
  assert.match(parts, /\{p\.pay_type_words \|\| "Hourly"\}/);
  assert.match(parts, /This job pays/);
  assert.equal(payAmountField({ pay_type: "salary", rate: null, pay: { salary_amount: 1800 } }).label, "Salary for a pay period");
  assert.equal(payAmountField({ pay_type: "per_job", rate: null, pay: { per_job_mode: "percent", per_job_percent: 10 } }).value, "10");
  assert.equal(payAmountField({ pay_type: "hourly", rate: 28 }).value, "28.00");
  const page = read("src/pages/oliver/OliverPayEstimatePage.tsx");
  assert.match(page, /api\.put\("\/pay-estimate\/rate", \{ start: p0, worker_id: person\.worker_id, amount: rate, scope/);
  assert.match(page, /\(person\.pay_type \|\| "hourly"\) === "hourly" && \(/, "the salaried switch is for hourly pay only");
  const steps = new Map(ALL_JOURNEYS.flatMap((j) => j.steps).map((s) => [s.id, s]));
  // 28 Nov 2026 (PBP-4): the pay type is inside a person's drawer, so it is a Self Guided step (which opens the drawer), not a Tour stop.
  assert.ok(steps.get("oliver.oliver_workers").doIt.some((o) => o.title === "How each person is paid"));
  assert.ok(topicById("pay-estimate").sections.some((x) => x.heading === "How each person is paid (pay type)"));
});
