// test/payroll-connections-screens.test.mjs - ARGUS payroll connections: ARGUS > Connections >
// Integrations (the Payroll card) and its Payroll page, STELLA > Payroll > Payroll runs, one run, a
// waiting run, the Inbox's payroll suggestion and the phone layout.
//
// Approved by Brandon 16 Nov 2026 (walks/MOCKUP_ARGUS_PAYROLL_CONNECTIONS_2026-11-16.html, all 14
// Recommended answers), with his later change: the runs live in STELLA's own Payroll section beside
// Pay estimate (not Ledger). "Built screen must MATCH the approved mockup row for row": MOCKUP_ROWS is
// every label, button and sentence screens 1 to 8 show; each must be in the built screens' code.
// Also: the words helpers, the menus, the gates, the pay estimate columns hidden, and Gate B.
//
// MUTATION-TESTED 16 Nov 2026: dropping the Not this button from the Inbox suggestion, showing the pay
// estimate columns without pay_estimate_ready, a green tick on needs_reconnect, bankWords counting a
// ready run as matched, hiding an unmatched tax debit, and dropping the Payroll runs menu row each
// turned a case red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  money, signedMoney, dayMonthYear, dayMonth, periodWords, cardStateWords, waitingNote, booksWords, bankWords, phoneLine,
  runSubtitle, readySubtitle, formulaWords, bankRows, afterPostWords, suggestionWords, payrollMatchedTitle, reconnectWords,
  linkWords, readsList, runsSubtitle, mappingComplete, estimateDifference, deductionLabel,
  PAYROLL_PAGE, RUNS_PAGE, RUN_PAGE, SUGGESTION, SLOT_LABEL, SLOT_ORDER, PAYROLL_RUNS_ROUTE, PAYROLL_CONNECTION_ROUTE,
  PAYROLL_RUNS_FEATURE, PAYROLL_CONNECTION_FEATURE,
} from "../src/lib/payrollRuns.ts";
import { CONNECTIONS_CARDS } from "../src/lib/argusSettings.ts";
import { topicById } from "../src/help/topics.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const FILES = [
  "src/pages/argus/ArgusConnectionsPage.tsx",
  "src/pages/argus/ArgusPayrollPage.tsx",
  "src/pages/stella/StellaPayrollRunsPage.tsx",
  "src/pages/stella/PayrollImportModal.tsx",
  "src/pages/stella/MatchPanel.tsx",
  "src/lib/payrollRuns.ts",
  "src/lib/argusSettings.ts",
];
const SCREENS = FILES.map(read).map(code).join("\n");

/** The approved mockup's rows (screens 1 to 8), word for word. */
const MOCKUP_ROWS = [
  // screen 1
  "Payroll", "NEW", "Bring each payroll run from Gusto or another payroll service into STELLA, so your books match your bank.",
  "Connected: ",
  // screen 2
  "Integrations", "IDA reads your payroll runs and posts them to STELLA. Read only: nothing in your payroll service changes, and IDA never pays anyone.",
  "Which payroll service do you use?", "Pick one. You can switch later; runs already in your books stay.",
  "Sign in to Gusto and pick your company. New runs post on their own. About a minute.", "Connect ",
  "Any payroll service: import a payroll report",
  "Download the payroll report from your payroll service (CSV or Excel) and drop it here. Works with ADP, Paychex, QuickBooks Payroll, OnPay, Rippling, Square Payroll and others.",
  "Import a report", "ADP RUN, Paychex Flex, QuickBooks Payroll, OnPay, Rippling, Square Payroll",
  "Not connected automatically yet. Tell us which one you use and we will let you know when it is ready. Until then, import the report.",
  "Tell us I use this", "Gusto is not set up yet: IDA is waiting on Gusto's approval. Import a report until then.",
  // screen 3
  "Payroll: ", "Each payroll run posts to STELLA on its pay date: wages, employer taxes, and what you owe until the bank debits clear it. One direction only: nothing in IDA changes anything in ",
  "Connected", " company", "Runs read", " this year", "Last checked", "Payroll is paid from", "Check now", "Disconnect",
  "Where each run posts", "From your STELLA chart of accounts. Change one and the runs post again with it.",
  "Gross pay", "Employer taxes", "Employer benefits", "Reimbursements", "Owed until paid",
  "People", "Linked to your OLIVER workers by email. Link the rest once.", "OLIVER worker", "by email",
  "Link to a worker", "Add to OLIVER Team", "Office staff can stay unlinked.", "Hide what IDA reads", "Read from ",
  "Each payroll run: pay date, pay period, gross pay, employee and employer taxes, deductions, benefits, reimbursements, net pay",
  "Each person on the run: name, work email, their own amounts", "When a run is processed, paid, changed or reversed",
  "Never read, never sent", "Social Security numbers, bank account numbers, home addresses",
  ": it only ever goes one way", "IDA never starts, changes or pays a payroll",
  "stopped answering for ", "Reconnect to keep runs coming in. Nothing already in your books changes.", "Reconnect ",
  // screen 4
  "Payroll runs", "Payroll connection", "Gross pay, ", "Employer taxes, ", "Still owed (2300)", "Waiting for you",
  "from before you connected", "ready to post.", "already booked to Wages & Salaries; \"Post and match\" uses them instead of adding the wages twice.",
  "Review", "All", "Posted", "Ready to post", "Bank not matched",
  "Pay date", "Pay period", "Total cost", "Books", "Bank", "Posted, dated ", "Debit due ", " matched", "booked by hand",
  // screen 5
  "Payroll paid ", "Pay period ", "In your books", "Account", "Debit", "Credit", "Balanced",
  " less employee taxes ", " and deductions ", " = net pay ",
  "Paid from the bank", "still owed", "deduction, paid by you",
  "Each matched line moves its amount off 2300; it is not counted as wages a second time.", " stays on 2300 until you record paying it.",
  "Record the ", "People on this run", "Person", "Hours", "Gross", "Taxes withheld", "Deductions", "Net pay",
  "Pay estimate", "Difference", "Not linked to a worker", "No estimate",
  // screen 6
  "Not in your books yet.", "You already booked these bank lines by hand. Posting the run on top of them would put ",
  " of wages in your books twice.", "Bank line", "Booked to today", "Amount", "After \\\"Post and match\\\"", "Matched to this run",
  "Post and match", "Post without matching", "Leave it out of my books",
  "Wages and taxes then come from the run (with each person's amounts); ", " of deductions stays owed until you record paying it.",
  // screen 7
  "This looks like your payroll paid ", "taxes debit: employee ", " + employer ", "Match to payroll", "Not this",
  // screen 8
  " by hand", "Bank ",
];

test("every row of the approved mockup is on the built screens", () => {
  const missing = MOCKUP_ROWS.filter((row) => !SCREENS.includes(row));
  assert.deepEqual(missing, []);
});

test("no em or en dash, no 'tenant', no 'credits' and no AI vendor on the screens' words", () => {
  for (const f of FILES) {
    const src = code(read(f));
    const strings = [...src.matchAll(/"([^"\n]*)"|`([^`\n]*)`/g)].map((m) => m[1] || m[2] || "");
    for (const s of strings) {
      assert.doesNotMatch(s, /—|–/, `${f}: a dash in "${s}"`);
      assert.doesNotMatch(s, /\btenant\b|\bcredits\b/i, `${f}: "${s}"`);
      assert.doesNotMatch(s, /\b(OpenAI|Anthropic|Claude|ChatGPT|Gemini)\b/, `${f}: "${s}"`);
    }
  }
});

// -- the words, with the mockup's own numbers ---------------------------------------------------
const nov13 = {
  payroll_run_id: "R13", provider: "gusto", source_label: "Gusto", status: "posted", pay_date: "2026-11-13",
  period_start: "2026-10-27", period_end: "2026-11-09", debit_date: "2026-11-11", deduction_label: "401(k)",
  processed_at: "2026-11-11T15:00:00Z", posted_at: "2026-11-11T15:00:00Z", people: 3,
  totals: { gross: 6240, employee_taxes: 1123.2, employer_taxes: 592.8, employee_deductions: 112, employer_contributions: 0,
    reimbursements: 0, net_pay: 5004.8, total_cost: 6832.8, liability: 6832.8, net_debit: 5004.8, tax_debit: 1716,
    company_debit: 6720.8, kept_back: 112, reconciles: true },
  bank: { expected: 2, matched: 2, paid: 6720.8, still_owed: 112 },
};
const now = new Date(2026, 10, 16, 10, 0);

test("dates and money read like the mockup", () => {
  assert.equal(money(141920), "$141,920.00");
  assert.equal(dayMonthYear("2026-11-13"), "13 Nov 2026");
  assert.equal(dayMonth("2026-11-27"), "27 Nov");
  assert.equal(periodWords("2026-11-10", "2026-11-23"), "10 to 23 Nov");
  assert.equal(periodWords("2026-10-27", "2026-11-09"), "27 Oct to 9 Nov");
  assert.equal(periodWords("2026-10-27", "2026-11-09", true), "27 Oct to 9 Nov 2026");
  assert.equal(signedMoney(98), "+$98.00");
  assert.equal(signedMoney(0), "$0.00");
  assert.equal(signedMoney(-12.5), "-$12.50");
  assert.equal(estimateDifference(2240, 2142), 98);
  assert.equal(estimateDifference(2000, null), null);
});

test("screen 4: Books and Bank, and the phone card's shorter words", () => {
  assert.deepEqual(booksWords({ status: "posted", pay_date: "2026-11-27" }, now), { text: "Posted, dated 27 Nov", tone: "ok" });
  assert.deepEqual(booksWords({ status: "posted", pay_date: "2026-11-13" }, now), { text: "Posted", tone: "ok" });
  assert.equal(booksWords({ status: "ready", pay_date: "2026-10-02" }, now).text, "Ready to post");
  const nov27 = { status: "posted", pay_date: "2026-11-27", debit_date: "2026-11-25", bank: { expected: 2, matched: 0, paid: 0, still_owed: 6832.8 } };
  assert.equal(bankWords(nov27, now).text, "Debit due 25 Nov");
  assert.deepEqual(bankWords(nov13, now), { text: "2 of 2 matched", tone: "ok" });
  assert.deepEqual(bankWords({ ...nov13, bank: { ...nov13.bank, matched: 1 } }, now), { text: "1 of 2 matched", tone: "wait" });
  const oct2 = { status: "ready", pay_date: "2026-10-02", debit_date: "2026-09-30", hand_booked: 2, bank: { expected: 2, matched: 0, paid: 0, still_owed: 6570 } };
  assert.equal(bankWords(oct2, now).text, "2 lines booked by hand");
  assert.equal(bankWords(oct2, now, true).text, "2 lines by hand");
  assert.equal(bankWords(nov13, now, true).text, "Bank 2 of 2");
  assert.equal(phoneLine(nov13), "27 Oct to 9 Nov • 3 people");
});

test("screen 4: the blue note and the subtitle", () => {
  assert.deepEqual(waitingNote([{ hand_booked: 2 }], true), {
    lead: "1 run from before you connected is ready to post.",
    rest: "2 bank lines from that pay date are already booked to Wages & Salaries; \"Post and match\" uses them instead of adding the wages twice.",
  });
  assert.equal(waitingNote([{ hand_booked: 0 }], false).lead, "1 run is ready to post.");
  assert.equal(waitingNote([], true), null);
  const gusto = [{ provider: "gusto", label: "Gusto", state: "connected", last_sync_at: new Date(2026, 10, 16, 9, 15).toISOString() }];
  assert.equal(runsSubtitle(gusto, null, now), "From Gusto, checked today 9:15 AM.");
  assert.equal(runsSubtitle([], "ADP RUN", now), "From your ADP RUN reports.");
});

test("screen 5: the run's words, the entry formula and Paid from the bank", () => {
  assert.equal(RUN_PAGE.title("2026-11-13"), "Payroll paid 13 Nov 2026");
  assert.equal(runSubtitle(nov13), "Pay period 27 Oct to 9 Nov 2026. From Gusto. Posted 11 Nov when Gusto processed it.");
  assert.equal(formulaWords(nov13.totals), "Gross $6,240.00 less employee taxes $1,123.20 and deductions $112.00 = net pay $5,004.80.");
  // Walk 17 Nov 2026: net pay that holds the reimbursements names them, so the sentence adds up.
  assert.equal(formulaWords({ ...nov13.totals, gross: 2896, employee_taxes: 427.92, employee_deductions: 50, reimbursements: 25, net_pay: 2443.08, net_includes_reimbursements: true }),
    "Gross $2,896.00 less employee taxes $427.92 and deductions $50.00, plus reimbursements $25.00 = net pay $2,443.08.");
  const rows = bankRows(nov13, [
    { transaction_id: "a", payroll_part: "net", amount: 5004.8, posted_date: "2026-11-11", description: "GUSTO NET 1113 ••4410" },
    { transaction_id: "b", payroll_part: "tax", amount: 1716, posted_date: "2026-11-11", description: "GUSTO TAX 1113 ••4410" },
  ]);
  assert.deepEqual(rows.map((x) => [x.label, x.amount, x.state]), [
    ["11 Nov: GUSTO NET 1113 ••4410", 5004.8, "matched"],
    ["11 Nov: GUSTO TAX 1113 ••4410", 1716, "matched"],
    ["401(k) deduction, paid by you", 112, "owed"],
  ]);
  assert.equal(RUN_PAGE.matchedNote(112), "Each matched line moves its amount off 2300; it is not counted as wages a second time. The $112.00 stays on 2300 until you record paying it.");
  assert.equal(RUN_PAGE.recordPayment(deductionLabel("401(k)")), "Record the 401(k) payment");
  assert.equal(RUN_PAGE.recordPayment(deductionLabel(null)), "Record the deductions payment");
  // A debit not matched yet is listed as waiting, never as paid.
  const half = bankRows({ ...nov13, bank: { expected: 2, matched: 1, paid: 5004.8, still_owed: 1828 } },
    [{ transaction_id: "a", payroll_part: "net", amount: 5004.8, posted_date: "2026-11-11", description: "GUSTO NET" }]);
  assert.deepEqual(half.map((x) => x.state), ["matched", "waiting", "owed"]);
  assert.equal(half[2].amount, 112);
});

test("screen 6: the waiting run's words", () => {
  const t = { ...nov13.totals, gross: 6000, employer_taxes: 570, total_cost: 6570, liability: 6570 };
  assert.equal(readySubtitle(t), "Gross $6,000.00, employer taxes $570.00, total cost $6,570.00. Not in your books yet.");
  assert.equal(RUN_PAGE.handBookedWarn(6000), "You already booked these bank lines by hand. Posting the run on top of them would put $6,000.00 of wages in your books twice.");
  assert.equal(afterPostWords(t, [{ amount: 4812 }, { amount: 1650 }]),
    "Wages and taxes then come from the run (with each person's amounts); the two bank lines clear 2300 instead. $108.00 of deductions stays owed until you record paying it.");
});

test("screen 7: the Inbox suggestion and the matched title", () => {
  const w = suggestionWords({ payroll_run_id: "R", pay_date: "2026-10-30", part: "tax", employee_taxes: 1064.6, employer_taxes: 577.6, net_debit: 5015.4, tax_debit: 1642.2 }, 1642.2);
  assert.equal(w.lead, "This looks like your payroll paid 30 Oct 2026");
  assert.equal(w.detail, "(taxes debit: employee $1,064.60 + employer $577.60 = $1,642.20)");
  assert.deepEqual(SUGGESTION, { match: "Match to payroll", notThis: "Not this" });
  assert.match(payrollMatchedTitle("2026-10-30", "tax"), /^Matched to your payroll paid 30 Oct 2026 \(payroll taxes\)/);
  const panel = code(read("src/pages/stella/MatchPanel.tsx"));
  assert.match(panel, /\{ payroll_run_id: runId \}/, "Match to payroll posts the run id");
  assert.match(panel, /onClick=\{\(\) => setNotThis\(true\)\}/, "Not this hides the suggestion");
  assert.match(panel, /setNotThis\(true\)\} disabled=\{busy\}[\s\S]{0,300}\{SUGGESTION\.notThis\}/, "the Not this button is on the screen");
  assert.match(panel, /matchPayroll\(suggestion\.payroll_run_id\)\} disabled=\{busy\}[\s\S]{0,400}SUGGESTION\.match/, "the Match to payroll button is on the screen");
  assert.match(panel, /!notThis && !isMatched && !payrollMatched \? data\?\.payroll\?\.suggestion/, "no suggestion over a line already matched");
});

test("screens 1 to 3: the card, the four states, never a green tick over a dead connection", () => {
  const card = CONNECTIONS_CARDS.find((c) => c.label === "Payroll");
  assert.deepEqual(card, { label: "Payroll", to: PAYROLL_CONNECTION_ROUTE, sentence: "Bring each payroll run from Gusto or another payroll service into STELLA, so your books match your bank.", badge: "NEW" });
  const labels = CONNECTIONS_CARDS.map((c) => c.label);
  assert.deepEqual(labels, ["Connected Accounts", "Webhook connections", "Webhooks", "Payroll", "QuickBooks, an outside website and more"], "the four cards stay; Payroll before the Coming card");
  assert.deepEqual(cardStateWords([{ label: "Gusto", state: "connected" }]), { text: "✓ Connected: Gusto", tone: "ok" });
  assert.deepEqual(cardStateWords([{ label: "Gusto", state: "needs_reconnect" }]), { text: "Needs reconnect: Gusto", tone: "warn" });
  assert.equal(cardStateWords([{ label: "Gusto", state: "not_set_up" }]), null);
  assert.equal(reconnectWords({ label: "Gusto", company_name: "Ridgeline Plumbing LLC", last_sync_at: "2026-11-14T10:00:00Z", last_error: "the sign-in expired" }),
    "Gusto stopped answering for Ridgeline Plumbing LLC on 14 Nov: the sign-in expired. Reconnect to keep runs coming in. Nothing already in your books changes.");
  const page = code(read("src/pages/argus/ArgusPayrollPage.tsx"));
  assert.match(page, /disabled=\{gusto\.state === "not_set_up" \|\| connectLocked \|\| busy \|\| ro\}/, "Connect is greyed while not set up (and for a consultant)");
  assert.match(page, /live\.state === "connected" \? PAYROLL_PAGE\.connectedPill : PAYROLL_PAGE\.reconnectPill/, "the pill is green only when connected");
  assert.deepEqual(SLOT_ORDER.map((s) => SLOT_LABEL[s]), ["Gross pay", "Employer taxes", "Employer benefits", "Reimbursements", "Owed until paid"]);
  assert.deepEqual(linkWords({ worker_name: "Luis Ortega", matched_by: "email", oliver_worker_id: "W" }), { name: "Luis Ortega", how: "by email" });
  assert.equal(linkWords({ worker_name: null, matched_by: null, oliver_worker_id: null }), null);
  assert.equal(readsList("Gusto").never[1], "Anything from IDA back into Gusto: it only ever goes one way");
});

test("Add to OLIVER Team is the owner's click on OLIVER's own add (never automatic), then the link", () => {
  const page = code(read("src/pages/argus/ArgusPayrollPage.tsx"));
  assert.match(page, /oliver\.post<\{ worker_id: string \}>\("\/workers", \{ first_name: first, last_name: last, email, type: "employee" \}\)/);
  assert.match(page, /if \(!open\) return <button[^>]*onClick=\{\(\) => setOpen\(true\)\}>\{PAYROLL_PAGE\.addToTeam\}/, "the first click only opens the form");
});

test("the pay estimate columns stay hidden until that page ships (question 12)", () => {
  const page = code(read("src/pages/stella/StellaPayrollRunsPage.tsx"));
  assert.match(page, /const showEstimate = !!d\?\.pay_estimate_ready;/);
  assert.match(page, /\{showEstimate && RUN_PAGE\.estimateColumns\.map/);
  assert.equal((page.match(/\{showEstimate && /g) || []).length, 3, "both header columns and both cells are behind it");
});

test("screen 8: phone width shows one card per run, never the wide table", () => {
  const page = code(read("src/pages/stella/StellaPayrollRunsPage.tsx"));
  assert.match(page, /runs\.length > 0 && isPhone && \(/);
  assert.match(page, /runs\.length > 0 && !isPhone && \(/);
});

test("Import a report: the column picker needs the five amounts a run cannot post without", () => {
  assert.equal(mappingComplete({ pay_date: "A", gross_pay: "B", employee_taxes: "C", employer_taxes: "D" }), false);
  assert.equal(mappingComplete({ pay_date: "A", gross_pay: "B", employee_taxes: "C", employer_taxes: "D", net_pay: "E" }), true);
  const modal = code(read("src/pages/stella/PayrollImportModal.tsx"));
  assert.match(modal, /"\/ledger\/payroll\/import\/preview"/);
  assert.match(modal, /fd\.append\("batch_id", batchId\)/, "a retry is safe");
  assert.match(modal, /preview\.status === "refused"/, "the refusal naming the column is shown");
});

test("menus: STELLA > Payroll holds Pay estimate then Payroll runs; ARGUS Integrations lights for the Payroll page", () => {
  const nav = read("src/components/SubNav.tsx");
  const payroll = nav.slice(nav.indexOf('label: "Payroll", icon: Wallet'), nav.indexOf('label: "Bills, Assets & Budgets"'));
  const pe = payroll.indexOf('key: "stella_pay_estimate"');
  const pr = payroll.indexOf('{ key: "stella_payroll_runs", label: "Payroll runs", route: "/app/services/stella_payroll_runs" }');
  assert.ok(pe > 0 && pr > pe, "Pay estimate, then Payroll runs, in the one Payroll section");
  assert.equal((nav.match(/sectionId: "stella_payroll"/g) || []).length, 1, "one Payroll section, never a second");
  const ledger = nav.slice(nav.indexOf('label: "Ledger", icon: CreditCard'), nav.indexOf('label: "Payroll", icon: Wallet'));
  assert.doesNotMatch(ledger, /stella_payroll_runs/, "not in Ledger (Brandon's later change)");
  assert.match(nav, /path\.includes\("\/stella_payroll_runs"\)\) return "stella_payroll";/);
  assert.match(nav, /key: "forge_integrations", label: "Integrations", route: "\/app\/services\/forge_integrations", activeRoutes: \["\/app\/services\/argus\/payroll", "\/app\/services\/argus\/integrations", "\/app\/services\/argus\/connect-your-ai"\]/);
  assert.equal(PAYROLL_RUNS_ROUTE, "/app/services/stella_payroll_runs");
  assert.match(read("src/config/serviceCatalog.ts"), /key: 'stella_payroll_runs', displayName: 'Payroll runs', section: 'STELLA'/);
  assert.match(read("src/pages/ServiceRouter.tsx"), /case 'stella_payroll_runs': stellaPage = <StellaPayrollRunsPage \/>/);
  assert.match(read("src/App.tsx"), /path="services\/argus\/payroll"/);
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  assert.ok(keys.includes(PAYROLL_RUNS_FEATURE) && keys.includes(PAYROLL_CONNECTION_FEATURE), "both are catalog keys");
});

test("gates: the Gusto connection reads the catalog's stella_payroll_connection; no STELLA is said in words", () => {
  const page = code(read("src/pages/argus/ArgusPayrollPage.tsx"));
  assert.match(page, /gate\.locked\(PAYROLL_CONNECTION_FEATURE\)/);
  assert.match(page, /PAYROLL_PAGE\.connectNeeds\(gate\.needs\(PAYROLL_CONNECTION_FEATURE\)\)/);
  assert.match(page, /PAYROLL_PAGE\.noStella/);
  assert.equal(PAYROLL_PAGE.connectNeeds("STELLA Standard"), "The automatic Gusto connection needs STELLA Standard. Import a report on any plan.");
});

test("Gate B: Tour stops, Self Guided and the How To", () => {
  const steps = new Map(ALL_JOURNEYS.flatMap((j) => j.steps.map((s) => [s.id, s])));
  const runs = steps.get("stella.stella_payroll_runs");
  assert.ok(runs, "STELLA's Payroll runs stop");
  assert.ok((runs.doIt || []).length >= 2, "its Self Guided opens Import a report and leaves");
  assert.ok((runs.onPage || []).some((s) => s.targetSelector === '[data-tour="stella-payroll-import"]'));
  const integ = steps.get("argus.forge_integrations");
  assert.ok((integ.onPage || []).some((s) => s.targetSelector === '[data-tour="argus-payroll-card"]'), "the Integrations stop shows the Payroll card");
  assert.match(steps.get("stella.stella_ledger_inbox").onPage.find((s) => /Match/.test(s.title)).body, /Match to payroll/);
  const topic = topicById("payroll-runs");
  assert.ok(topic, "the How To");
  assert.deepEqual(topic.path, ["Ledger & Reporting", "Payroll", "Payroll runs"]);
  assert.deepEqual(topic.selfGuided, ["stella.stella_payroll_runs"]);
  for (const id of topic.tour) assert.ok(steps.has(id), id);
  assert.match(JSON.stringify(topicById("bank-inbox").sections), /Match to payroll/, "the Inbox How To teaches the payroll match");
  const index = JSON.parse(read("src/help/helpIndex.json"));
  const flat = JSON.stringify(index);
  assert.match(flat, /"id": ?"stella_payroll_runs"/, "the help index has the page");
});

// -- a consultant in the business: the Pay estimate's switch (Brandon 16 Nov 2026) --------------
import { PAY_HIDDEN_NOTE, CONSULTANT_READ_ONLY_NOTE, HIDDEN, OWNER_VIEWER } from "../src/lib/payrollRuns.ts";
import { PAY_WORDS } from "../src/lib/payEstimate.ts";

test("consultant: amounts read Hidden, the note names the same switch as the Pay estimate", () => {
  assert.equal(PAY_HIDDEN_NOTE, PAY_WORDS.payHidden, "one switch, one sentence");
  assert.equal(money(null), HIDDEN);
  assert.equal(HIDDEN, "Hidden");
  assert.equal(money(0), "$0.00", "a real zero is still a zero");
  assert.deepEqual({ ...OWNER_VIEWER }, { consultant: false, pay_hidden: false, can_write: true }, "no viewer answer = the business's own team");
  assert.match(CONSULTANT_READ_ONLY_NOTE, /^Read only: /);
});

test("consultant: every write control is off the screen, and nothing is worked out from hidden amounts", () => {
  const runs = code(read("src/pages/stella/StellaPayrollRunsPage.tsx"));
  assert.match(runs, /actions=\{viewer\.can_write \? <button[\s\S]{0,200}?data-tour="stella-payroll-import"/, "no Import a report");
  assert.match(runs, /\{viewer\.can_write && <div style=\{\{ display: "flex", gap: 8, flexWrap: "wrap" \}\} data-tour="stella-payroll-post">/, "no Post and match / Post / Leave it out");
  assert.match(runs, /\{viewer\.can_write && owedDeductions > 0 && \(/, "no Record the payment");
  assert.match(runs, /\{!hidden && <div[^>]*>\{formulaWords\(run\.totals\)\}/, "no formula over hidden amounts");
  assert.match(runs, /\{!hidden && <div[^>]*>\{RUN_PAGE\.handBookedWarn\(run\.totals\.gross\)\}/);
  assert.match(runs, /\{hidden \? HIDDEN : money\(debits\)\}/);
  assert.match(runs, /payHidden \? PAY_HIDDEN_NOTE : CONSULTANT_READ_ONLY_NOTE/);
  const page = code(read("src/pages/argus/ArgusPayrollPage.tsx"));
  assert.match(page, /const ro = !viewer\.can_write;/);
  assert.match(page, /\{!ro && <button type="button" style=\{btn\(\)\} onClick=\{\(\) => setImporting\(true\)\}>/, "no Import a report");
  assert.match(page, /: !ro && <button[\s\S]{0,200}?"\/ledger\/payroll\/interest"/, "no Tell us I use this");
  assert.match(page, /\) : ro \? \(\s*<span[^>]*>\{PAYROLL_PAGE\.officeStaff\}<\/span>/, "no Link to a worker or Add to OLIVER Team");
  assert.match(page, /disabled=\{busy \|\| ro\}/, "account picks locked");
  assert.match(page, /viewer\.pay_hidden \? PAY_HIDDEN_NOTE : CONSULTANT_READ_ONLY_NOTE/);
});

// Walk 17 Nov 2026 (DEV, Automations & Integrations > Connections > Integrations > Payroll > People): the table was 420px wide
// in a 382px card at 1280px, so it scrolled sideways and hid half the name ("t Crew One"). D-PAYROLL-PEOPLE-TABLE-SCROLLS.
test("MUTATION guard: the People table fits its card (no fixed minimum width; long emails wrap)", () => {
  const page = code(read("src/pages/argus/ArgusPayrollPage.tsx"));
  const people = page.slice(page.indexOf("const peopleCard"), page.indexOf("</table>", page.indexOf("const peopleCard")));
  assert.doesNotMatch(people, /minWidth:\s*\d/);
  assert.match(people, /tableLayout: "fixed"/);
  assert.match(people, /overflowWrap: "anywhere" }}>\{p\.email\}/);
});

// Walk 18 Nov 2026: a run's People row said only "OLIVER worker" for "Test Crew One", linked to Marcus Webb.
test("a run's People row names the linked worker when the payroll service calls the person something else", async () => {
  const { RUN_PAGE } = await import("../src/lib/payrollRuns.ts");
  assert.equal(RUN_PAGE.linkedTo("Test Crew One", "Marcus Webb"), "OLIVER worker: Marcus Webb");
  assert.equal(RUN_PAGE.linkedTo("Luis Ortega", "Luis Ortega"), "OLIVER worker", "the mockup's words when the names match");
  assert.equal(RUN_PAGE.linkedTo("Ana Ruiz", null), "OLIVER worker");
  const page = (await import("node:fs")).readFileSync(new URL("../src/pages/stella/StellaPayrollRunsPage.tsx", import.meta.url), "utf8");
  assert.match(page, /RUN_PAGE\.linkedTo\(p\.display_name, p\.worker_name\)/);
});
