// STELLA Payroll plans, the owner's screens (mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, approved by
// Brandon 7 Dec 2026; decisions D15 and D16). Source level, like test/stella-payroll-screens-1207.test.mjs: pins each
// part's rows, buttons, addresses and calls, and the pure rules in src/lib/stellaPayrollPlans.ts. The screens' words
// are the server's (the API contract); these tests pin that the portal draws them and never writes its own.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PLAN_WORDS, PLAN_ROUTES, PLAN_KEYS, bankItemFrom, itemTone, checkboxWords, planTotalWords, lockedCard, extraCheckQuery, extraCheckBody,
  barHeights, safeAppRoute, errorCode, payrollReviewShown,
} from "../src/lib/stellaPayrollPlans.ts";
import { PAYROLL_WORDS, payrollViewFrom } from "../src/lib/stellaPayroll.ts";
import { payrollReviewRowShown, payrollRowsShown } from "../src/hooks/useStellaPayroll.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ADDON = read("src/components/stella/StellaPayrollAddon.tsx");
const PLANS = read("src/components/stella/StellaPayrollPlans.tsx");
const BANK = read("src/pages/stella/payroll/PayrollBankAndTaxes.tsx");
const RUN = read("src/pages/stella/payroll/StellaRunPayrollPage.tsx");
const CHECKER = read("src/pages/stella/payroll/PayrollChecker.tsx");
const PEOPLE = read("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx");
const REVIEW = read("src/pages/stella/payroll/StellaPayrollReviewPage.tsx");
const SWITCH = read("src/pages/stella/payroll/PayrollSwitchPage.tsx");
const EXTRA = read("src/pages/stella/payroll/PayrollExtraCheck.tsx");
const FINAL = read("src/components/stella/PayrollFinalPay.tsx");
const PARTS = read("src/pages/stella/payroll/PayrollParts.tsx");
const TAXES = read("src/pages/stella/payroll/StellaPayrollTaxesPage.tsx");
const RUNS = read("src/pages/stella/StellaPayrollRunsPage.tsx");

// ── part 1: plans ──
test("part 1: the STELLA card row reads From $40 a month, one line a plan, Compare plans and What's included; Not on Free kept", () => {
  assert.equal(PLAN_WORDS.fromWords, "From $40 a month");
  assert.deepEqual(PLAN_WORDS.rowLines.map((l) => `${l.name} ${l.words}`), [
    "Essentials $40 + $5 a person · everything to run payroll",
    "Growth $65 + $7 a person · + IDA Payroll Checker, next-day deposits",
    "Authority $95 + $9 a person · + same-day deposits, forecasts, quarterly review, guided switch",
  ]);
  assert.deepEqual([...PLAN_KEYS], ["essentials", "growth", "authority"]);
  assert.equal(PAYROLL_WORDS.addonPrice, "From $40 a month");
  assert.match(ADDON, /plans\?\.from_words \|\| PW\.fromWords/, "the server's words first");
  assert.match(ADDON, /plans\?\.row_lines\?\.length \? plans\.row_lines : PW\.rowLines/);
  assert.match(ADDON, /data-stella-payroll-add data-tour="payroll-compare-plans">\{PW\.comparePlans\}/);
  assert.match(ADDON, /data-stella-payroll-included>\{W\.whatsIncluded\}/);
  assert.match(ADDON, /\{W\.notOnFree\}/); assert.match(ADDON, /data-stella-payroll-see-paid>\{W\.seePaidPlans\}/);
  assert.match(ADDON, /data-stella-payroll-change-plan data-tour="payroll-change-plan">\{PW\.changePlan\}/, "a business that has it: Change plan");
  assert.match(ADDON, /plans\?\.person_words \|\| PW\.personWords/);
});

test("part 1: Compare plans: three cards, none picked until tapped, one at a time on a phone, the total line, the deposits link", () => {
  assert.match(PLANS, /"\/ledger\/payroll\/stella\/plans"/);
  assert.match(PLANS, /const \[picked, setPicked\] = useState<PlanKey \| null>\(null\)/, "none picked until tapped");
  assert.match(PLANS, /const visible = isPhone \? cards\.filter\(\(p\) => p\.key === shown\) : cards;/);
  assert.match(PLANS, /data-tour="payroll-plans-switch"/);
  for (const w of ["p.price_words", "p.you_words", "p.lines.map", "p.pick_label", "PW.picked"]) assert.ok(PLANS.includes(w), w);
  assert.match(PLANS, /data-plan-total>\{planTotalWords\(card, data\.people\)\}/);
  assert.match(PLANS, /data-tour="payroll-plans-deposits-link">\{PW\.depositsLink\}/);
  assert.equal(PLAN_WORDS.pickFirst, "Pick a plan to see your price.");
  assert.equal(planTotalWords(null, 6), "Pick a plan to see your price.");
  assert.equal(planTotalWords({ name: "Growth", monthly_cents: 10700 }, 6), "Growth for 6 people: $107.00 a month, from your first payday.");
  assert.equal(planTotalWords({ name: "Essentials", monthly_cents: 4500 }, 1), "Essentials for 1 person: $45.00 a month, from your first payday.");
  assert.equal(planTotalWords({ name: "Growth", monthly_cents: 1, total_words: "the server's line" }, 6), "the server's line");
});

test("part 1: the deposits window has two panes; the confirm window adds with the plan; a plan change uses PUT and the server's sentence", () => {
  assert.deepEqual([...PLAN_WORDS.depositsTabs], ["When your team is paid", "Penalty promise"]);
  for (const w of ["data.deposits.rows.map", "data.deposits.faster_words", "data.penalty.title", "data.penalty.words", "data.penalty.cap_words"]) assert.ok(PLANS.includes(w), w);
  assert.match(PLANS, /\/ledger\/payroll\/stella\/quote\$\{q\}/); assert.match(PLANS, /`\?plan=\$\{p\.key\}/);
  assert.match(PLANS, /title=\{quote\?\.title \|\|/, "Add STELLA Payroll Growth is the server's title");
  assert.match(PLANS, /send\("POST", "\/ledger\/payroll\/stella\/add", \{ plan: picked \}\)/);
  assert.match(PLANS, /\{PW\.backToPlans\}<\/button>\s*<button[^>]*data-stella-payroll-confirm/);
  assert.match(PLANS, /send\("PUT", "\/ledger\/payroll\/stella\/plan", \{ plan: picked \}\)/);
  assert.match(PLANS, /setNote\(\{ ok: true, text: r\.message \|\| "Saved\." \}\)/);
  assert.match(PLANS, /\{data\.change_words\}/);
});

// ── part 2: bank and payroll taxes ──
test("part 2: step 2 is Bank and payroll taxes; six rows with their pills and buttons; each owner row opens its own pane", () => {
  assert.equal(PLAN_WORDS.bankTitle, "Bank and payroll taxes");
  assert.equal(PAYROLL_WORDS.bankTitle, "Bank and payroll taxes");
  assert.match(RUN, /if \(params\.get\("step"\) === "bank"\) return <BankAndTaxesPage \/>;/);
  assert.match(RUN, /data-setup-foot>\{data\.setup\?\.foot_words \|\| W\.setupFoot\}/);
  assert.match(RUN, /<PlanPill name=\{data\?\.plan\?\.name\} onOpen=\{/); // 8 Dec 2026: the pill opens Compare plans
  assert.match(BANK, /bt\.items\.map/); assert.match(BANK, /data-bank-item-status>\{it\.status_words\}/); assert.match(BANK, /\{it\.action && <button/);
  assert.equal(bankItemFrom("bank"), "bank"); assert.equal(bankItemFrom("sign"), "sign"); assert.equal(bankItemFrom("iowa_withholding"), "iowa_withholding");
  assert.equal(bankItemFrom("iowa_numbers"), "iowa_unemployment", "the Iowa numbers are on the unemployment screen (two rows, one screen)");
  assert.equal(bankItemFrom("eftps"), null); assert.equal(bankItemFrom(null), null);
  assert.equal(PLAN_ROUTES.bankItem("sign"), "/app/services/stella_payroll_runs?view=run&step=bank&item=sign");
  assert.equal(itemTone("done"), "ok"); assert.equal(itemTone("done_by_ida"), "ok"); assert.equal(itemTone("waiting"), "warn"); assert.equal(itemTone("needs_you"), "stella");
});

test("part 2: link the bank: synced account first, Another account, Plaid's own loader, exchange by mode, Change", () => {
  assert.match(BANK, /import \{ PlaidLinkLauncher \} from "\.\.\/StellaBankPage";/, "the loader STELLA bank sync uses");
  assert.match(read("src/pages/stella/StellaBankPage.tsx"), /export function PlaidLinkLauncher\(/);
  assert.ok(BANK.indexOf("data.synced.map") < BANK.indexOf('data-tour="payroll-bank-another"'), "the synced account is offered first");
  assert.match(BANK, /"\/ledger\/payroll\/stella\/bank\/link-token", synced \? \{ raw_plaid_item_id: synced\.raw_plaid_item_id \} : \{\}/);
  assert.match(BANK, /\{ raw_plaid_item_id: synced\.raw_plaid_item_id, account_id: synced\.account_id \}/);
  assert.match(BANK, /\{ public_token: publicToken, account_id: metadata\.accounts\?\.\[0\]\?\.id \|\| null, institution_name:/);
  assert.match(BANK, /send\("DELETE", "\/ledger\/payroll\/stella\/bank"\)/);
  assert.match(BANK, /data-bank-statement>\{data\.statement_words\}/); assert.match(BANK, /\{data\.consent_words\}/);
  assert.doesNotMatch(BANK, /account_number|routing_number/, "nobody types an account or routing number");
});

test("part 2: sign Form 8655: the PDF in a new tab, the terms, the whole agreement, the Pub 1474 checkbox from the template, signed once", () => {
  assert.match(BANK, /await openPdf\(data\.form_path\)/);
  assert.match(BANK, /data\.terms\.map/); assert.match(BANK, /\{data\.agreement\.read_label\}/); assert.match(BANK, /data\.agreement\.sections\.map/);
  assert.match(BANK, /checkboxWords\(data\.checkbox_words, \{ name, title, business: data\.business_name \}\)/);
  assert.match(BANK, /\{data\.record_words\}/);
  assert.match(BANK, /"\/ledger\/payroll\/stella\/authorization\/sign", \{ signer_name: name\.trim\(\), signer_title: title\.trim\(\), agree: true \}/);
  assert.match(BANK, /const canPress = !!data\?\.can_sign && agree && name\.trim\(\) !== "" && title\.trim\(\) !== "" && !busy;/);
  assert.match(BANK, /\{signed \? \(\s*<div[^>]*data-tour="payroll-signed"/, "once signed: the signed line and the fax line, no second sign");
  assert.match(BANK, /signed\.signed_words/); assert.match(BANK, /signed\.fax_words/);
  const t = "I am {name}, {title}, and I can sign for {business}. By ticking this box I sign Form 8655 and agree to the IDA AI payroll agreement electronically. My electronic signature counts as my handwritten signature.";
  assert.equal(checkboxWords(t, { name: "Jordan Miller", title: "Owner", business: "Summit Lawn & Landscape LLC" }),
    "I am Jordan Miller, Owner, and I can sign for Summit Lawn & Landscape LLC. By ticking this box I sign Form 8655 and agree to the IDA AI payroll agreement electronically. My electronic signature counts as my handwritten signature.");
  assert.match(checkboxWords(t, { name: " ", title: "", business: "X" }), /^I am \(your name\), \(your title\), and I can sign for X\./);
});

test("part 2: Iowa: steps with Copy, Open in a new tab, I did it (off while not ready), the paper line with How; the three fields with Save", () => {
  assert.match(BANK, /navigator\.clipboard\.writeText\(value\)/);
  assert.match(BANK, /<a href=\{a\.open\.url\} target="_blank" rel="noreferrer noopener"/);
  assert.match(BANK, /disabled=\{busy \|\| !!a\.not_ready_words\} onClick=\{\(\) => onDone\(false\)\}/);
  assert.match(BANK, /\{a\.not_ready_words && <Notice tone="stella">\{a\.not_ready_words\}<\/Notice>\}/);
  assert.match(BANK, /`\/ledger\/payroll\/stella\/iowa\/\$\{which\}\/done`, undo \? \{ undo: true \} : \{\}/);
  assert.match(BANK, /\{a\.paper\.how_label\}/); assert.match(BANK, /\{how && <Notice>\{a\.paper\.how_words\}<\/Notice>\}/);
  assert.match(BANK, /which === "unemployment" && data \? \(/, "the numbers sit on the unemployment screen");
  assert.match(BANK, /send<\{ iowa\?: IowaData \}>\("PUT", "\/ledger\/payroll\/stella\/iowa\/numbers", body\)/);
  assert.match(BANK, /for \(const \[k, v\] of Object\.entries\(typed\)\)/, "a masked number left alone is not sent");
});

// ── part 3: Payroll Checker ──
test("part 3: the Checker card, its answers, the Approve label and block; Essentials sees one line with See Growth", () => {
  assert.ok(RUN.indexOf('data-tour="payroll-review-numbers"') < RUN.indexOf("<CheckerCard") && RUN.indexOf("<CheckerCard") < RUN.indexOf('data-tour="payroll-review-money"'), "after the three numbers, before the money");
  for (const w of ["checker.title", "checker.answered_words", "f.rule_label", "f.headline", "f.detail", "f.answer_words", "f.fix.label", "PW.looksRight"]) assert.ok(CHECKER.includes(w), w);
  assert.match(CHECKER, /onAnswer\(f, "looks_right"\)/); assert.match(CHECKER, /onAnswer\(f, "fix_it"\)/); assert.match(CHECKER, /onAnswer\(f, null\)/, "an answered finding can be un-answered");
  assert.match(CHECKER, /if \(checker\.state === "upsell"\)/); assert.match(CHECKER, /data-tour="payroll-checker-see-growth">\{checker\.upsell\.button\}/);
  assert.match(RUN, /findings\/\$\{encodeURIComponent\(f\.finding_id\)\}\/answer`, \{ answer: a \}/);
  assert.match(RUN, /if \(a === "fix_it"\) \{ const to = safeAppRoute\(f\.fix\?\.route\); if \(to\) navigate\(to\); return; \}/, "Fix it only goes where the server says; it saves no answer (8 Dec 2026)");
  assert.match(RUN, /disabled=\{busy \|\| !!data\?\.approve\?\.blocked\} onClick=\{approve\} data-tour="payroll-approve"[^>]*>\{data\?\.approve\?\.label \|\| W\.approve\}/);
  assert.match(RUN, /if \(code === "checker_unanswered" \|\| code === "balance_short"\) await load\(\);/);
  assert.match(RUN, /data\?\.timing\?\.approve_by_words/, "the header carries the timing words");
  assert.match(RUN, /onSeePlan=\{\(\) => setPlans\("growth"\)\}/);
  assert.equal(safeAppRoute("/app/services/stella_payroll_runs?view=people&person=w1&tab=details&focus=deductions&review=d1&finding=f1"), "/app/services/stella_payroll_runs?view=people&person=w1&tab=details&focus=deductions&review=d1&finding=f1");
  assert.equal(safeAppRoute("https://elsewhere.example/app"), null); assert.equal(safeAppRoute("//elsewhere.example"), null); assert.equal(safeAppRoute(null), null);
  assert.equal(errorCode({ body: { error: "balance_short" } }), "balance_short"); assert.equal(errorCode(new Error("x")), null);
});

test("part 3: Fix it lands on the person: Payroll details, the Checker's note, Deductions for everyone, Cancel / Save and back to review", () => {
  assert.match(PEOPLE, /startOnDetails=\{params\.get\("tab"\) === "details"\} focus=\{params\.get\("focus"\)\} review=\{params\.get\("review"\)\} finding=\{params\.get\("finding"\)\}/);
  assert.match(PEOPLE, /\$\{finding \? `\?finding=\$\{encodeURIComponent\(finding\)\}` : ""\}/);
  assert.match(PEOPLE, /review && data\?\.checker_note && <Notice tone="stella">/);
  assert.match(PEOPLE, /\{p && tab === "Payroll details" && data\?\.deductions && \(/, "Deductions do not wait on the owner-only details");
  assert.match(PEOPLE, /data\.deductions!\.can_edit && \(row\.status === "paused"/);
  assert.match(PEOPLE, /\{PW\.turnBackOn\}/); assert.match(PEOPLE, /\{PW\.pause\}/); assert.match(PEOPLE, /data\.deductions!\.kinds\.map/);
  assert.match(PEOPLE, /send\("PUT", `\$\{deductionsPath\}\/\$\{encodeURIComponent\(row\.deduction_id\)\}`, \{ status \}\)/);
  assert.match(PEOPLE, /send<\{ deductions\?: Deductions \}>\("POST", deductionsPath, \{ kind: kind\.key, \[as\]: Number\(newAmount\) \}\)/);
  assert.match(PEOPLE, /data-tour="payroll-person-save-back">\{PW\.saveBackToReview\}/);
  assert.match(PEOPLE, /if \(review\) navigate\(PAYROLL_ROUTES\.draft\(review\)\)/);
  assert.equal(PLAN_WORDS.saveBackToReview, "Save and back to review");
});

// ── part 4: faster deposits ──
test("part 4: Run payroll after setup: the next payroll, Extra check, the faster-deposits card, the reserve window; the fast block's two choices", () => {
  assert.match(RUN, /data\.next_payroll\?\.words/); assert.match(RUN, /data-tour="payroll-start-run">\{PW\.startRun\}/);
  assert.equal(PLAN_WORDS.startRun, "Start a payroll run");
  assert.match(RUN, /\{allDone && <button type="button" style=\{btn\(\)\} onClick=\{\(\) => setExtra\(true\)\} data-tour="payroll-extra-check">\{PW\.extraCheck\}/);
  assert.match(RUN, /\{allDone && <FasterDepositsCard faster=\{data\.timing\?\.faster\}/);
  for (const w of ["faster.title", "faster.status_words", "faster.lead", "faster.reserve.title", "faster.reserve.words", "faster.reserve.button", "faster.clean.title", "faster.clean.words", "faster.clean.progress_words"]) assert.ok(CHECKER.includes(w), w);
  assert.match(CHECKER, /get<ReserveData>\("\/ledger\/payroll\/stella\/reserve"\)/);
  assert.match(CHECKER, /data\.rows\.map/); assert.match(CHECKER, /data\.notes\.map/);
  assert.match(CHECKER, /!data\.connected && data\.not_connected_words && <Notice tone="stella">/);
  assert.match(CHECKER, /send\("POST", "\/ledger\/payroll\/stella\/reserve", \{ agree: true \}\)/);
  assert.match(CHECKER, /data\?\.confirm_label/);
  assert.match(RUN, /post<ReviewData>\(`\$\{base\}\/balance-check`, \{\}\)/);
  assert.match(RUN, /send<ReviewData>\("POST", `\$\{base\}\/move-payday`, \{ pay_date: payDate \}\)/);
  for (const w of ["block.title", "block.words", "block.choices.map", "block.paydays.map", "block.reserve.words", "block.reserve.button"]) assert.ok(CHECKER.includes(w), w);
});

// ── part 5: Payroll review ──
test("part 5: Payroll review is a row after Taxes & forms, only on Authority; tabs Review | Forecasts; the locked card for anyone else", () => {
  const nav = read("src/components/SubNav.tsx");
  const sec = nav.slice(nav.indexOf('sectionId: "stella_payroll"'), nav.indexOf('label: "Month end"'));
  assert.ok(sec.indexOf('label: "Payroll review"') > sec.indexOf('label: "Taxes & forms"'));
  assert.match(sec, /id: "stella_payroll_review", label: "Payroll review", route: "\/app\/services\/stella_payroll_runs\?view=review", stellaPayrollReview: true/);
  assert.match(nav, /\.filter\(\(it\) => !it\.stellaPayrollReview \|\| stellaPayrollReviewOn\)/);
  assert.equal(payrollViewFrom("review"), "review");
  assert.match(RUNS, /if \(view === "review"\) return <StellaPayrollReviewPage \/>;/);
  const on = (key, review) => ({ addon: { status: "on" }, plan: { key, features: { review } } });
  assert.equal(payrollReviewShown(on("authority", true)), true); assert.equal(payrollReviewRowShown(on("authority", true)), true);
  assert.equal(payrollReviewShown(on("growth", false)), false); assert.equal(payrollReviewShown(on("essentials", false)), false);
  assert.equal(payrollReviewShown({ addon: null, plan: { key: "authority", features: { review: true } } }), false, "not added: no row");
  assert.equal(payrollReviewShown(null), false); assert.equal(payrollRowsShown(on("growth", false)), true, "the other three rows are on every plan");
  assert.deepEqual([...PLAN_WORDS.reviewTabs], ["Review", "Forecasts"]);
  assert.equal(PLAN_ROUTES.forecasts, "/app/services/stella_payroll_runs?view=review&tab=forecasts");
  assert.match(REVIEW, /params\.get\("tab"\) === "forecasts" \? "forecasts" : "review"/);
  assert.deepEqual(lockedCard({ locked: { title: "T", words: "W", button: "See Authority" } }), { title: "T", words: "W", button: "See Authority" });
  assert.deepEqual(lockedCard({ locked: true, locked_card: { title: "T", words: "W", button: "See Authority" } }), { title: "T", words: "W", button: "See Authority" });
  assert.equal(lockedCard({ locked: false }), null); assert.equal(lockedCard({ locked: true }).button, "See Authority");
  assert.match(REVIEW, /data-tour="payroll-review-see-authority">\{lock\.button\}/);
  assert.match(REVIEW, /<StellaPayrollPlans open=\{plans\} onClose=\{\(\) => setPlans\(false\)\} show="authority" \/>/);
});

test("part 5: Review: title, by-line, Talk it through, tiles, sections, Recommendations, Write; Forecasts: tiles, the bank line, striped bars", () => {
  for (const w of ["review?.title", "review?.by_words", "talkTop.label", "review.tiles", "review.sections", "review.recommendations.map", "x.talk.label", "review.can_write", "review.write_label", "review.usage_words", "data.empty_words"]) assert.ok(REVIEW.includes(w), w);
  assert.match(REVIEW, /openAskArgus\(\{ newChat: true, message \}\)/);
  assert.match(REVIEW, /send<ReviewReport>\("POST", "\/ledger\/payroll\/stella\/review\/write", \{ quarter: review\.quarter\.start \}\)/);
  for (const w of ["forecast.tiles", "forecast.bank_words", "forecast.overtime.title", "forecast.overtime.note", "forecast.labor_per_job"]) assert.ok(REVIEW.includes(w), w);
  assert.match(REVIEW, /background: b\.forecast \? STRIPES : P\.stella/);
  assert.equal(PLAN_WORDS.forecastLegend, "Striped = forecast from your schedule.");
  assert.deepEqual(barHeights([{ label: "a", hours: 31, forecast: false }, { label: "b", hours: 15.5, forecast: true }, { label: "c", hours: 0, forecast: true }], 120), [120, 60, 0]);
  assert.deepEqual(barHeights([{ label: "a", hours: 100, forecast: false }, { label: "b", hours: 0.5, forecast: false }], 100), [100, 3], "a bar with hours never draws as nothing");
  assert.deepEqual(barHeights([], 100), []);
});

// ── part 6: guided switch ──
test("part 6: on Authority step 5 Yes opens the guided switch; file drop (field files), the checklist, what IDA found, one question at a time, Save", () => {
  assert.match(RUN, /const guided = !!data\?\.plan\?\.features\?\.guided_switch;/);
  assert.match(RUN, /if \(ok && guided && answer === "yes"\) setParams\(\{ view: "run", step: "switch" \}\)/);
  assert.match(RUN, /\{a === "yes" && !guided && <Notice tone="stella">Enter each person's totals/, "Essentials and Growth keep the typed way");
  assert.match(RUN, /if \(params\.get\("step"\) === "switch"\) return <PayrollSwitchPage \/>;/);
  assert.equal(PLAN_ROUTES.guidedSwitch, "/app/services/stella_payroll_runs?view=run&step=switch");
  assert.match(SWITCH, /for \(const f of files\) fd\.append\("files", f\);/);
  assert.match(SWITCH, /upload<SwitchData>\("\/ledger\/payroll\/stella\/switch\/files", fd\)/);
  assert.match(SWITCH, /accept="\.csv,\.pdf,text\/csv,application\/pdf"/);
  assert.match(SWITCH, /send<SwitchData>\("PUT", "\/ledger\/payroll\/stella\/switch", \{ provider: e\.target\.value \}\)/);
  for (const w of ["data.drop.title", "data.drop.words", "data.drop.button", "data.needs_title", "needStatusWord(n)", "data.found_label", "data.found.people.map", "data.found.tax_history.words", "data.answer_label", "data.save_label", "q.saw_words", "q.options.map", "q.next_words", "data.locked_words"]) assert.ok(SWITCH.includes(w), w);
  assert.match(SWITCH, /send<SwitchData>\("POST", "\/ledger\/payroll\/stella\/switch\/answers", \{ key: q\.key, answer: choice \}\)/);
  assert.match(SWITCH, /send<SwitchData>\("POST", "\/ledger\/payroll\/stella\/switch\/save", \{\}\)/);
  assert.match(SWITCH, /\{PW\.nextQuestion\}/); assert.equal(PLAN_WORDS.nextQuestion, "Next question");
});

// ── part 7: extra check and final pay ──
test("part 7: Extra check: the fields, the worked-out lines as they change, two ways to pay, Review, then record; Payroll runs lists them", () => {
  assert.equal(extraCheckQuery({}), "/ledger/payroll/stella/extra-checks/new");
  assert.equal(extraCheckQuery({ worker_id: "w1", reason: "missed_hours", for_pay_date: "2027-05-21", hours: "6", rate: "24", amount: "", method: "direct_deposit" }),
    "/ledger/payroll/stella/extra-checks/new?worker_id=w1&reason=missed_hours&for_pay_date=2027-05-21&hours=6&rate=24&method=direct_deposit");
  assert.deepEqual(extraCheckBody({ worker_id: "w1", reason: "missed_hours", for_pay_date: "2027-05-21", hours: "6", rate: "24", amount: "", method: "paper_check", check_number: " 1042 " }),
    { worker_id: "w1", reason: "missed_hours", for_pay_date: "2027-05-21", method: "paper_check", hours: 6, rate: 24, check_number: "1042" });
  assert.equal("check_number" in extraCheckBody({ worker_id: "w1", reason: "r", for_pay_date: "d", hours: "", rate: "", amount: "50", method: "direct_deposit", check_number: "9" }), false, "a check number only goes with a paper check");
  assert.match(EXTRA, /const query = extraCheckQuery\(form\);/); assert.match(EXTRA, /window\.setTimeout\(\(\) => \{\s*get<ExtraCheckNew>\(query\)/, "debounced");
  for (const w of [">Who<", ">Why<", ">For the payroll of<", "pv.line_words", "pv.taxes_words", "pv.net_words", "pv.methods.map", "m.needs_check_number", "PW.extraCheckReview"]) assert.ok(EXTRA.includes(w), w);
  assert.equal(PLAN_WORDS.extraCheckReview, "Prepare check for review");
  assert.match(EXTRA, /send<\{ extra_check\?: ExtraCheck \}>\("POST", "\/ledger\/payroll\/stella\/extra-checks", extraCheckBody\(form\)\)/);
  assert.match(EXTRA, /get<\{ rows: ExtraCheck\[\] \}>\("\/ledger\/payroll\/stella\/extra-checks"\)/);
  assert.match(EXTRA, /\{x\.is_final_pay \? PW\.finalPay : PW\.extraCheck\}/);
  assert.match(EXTRA, /openPdf\(x\.stub_path \|\| `\/ledger\/payroll\/stella\/extra-checks\/\$\{encodeURIComponent\(x\.extra_check_id\)\}\/stub\.pdf`\)/);
  assert.match(RUNS, /<ExtraChecksList onOpenRun=/);
  assert.match(RUN, /useState\(\(\) => params\.get\("extra"\) === "1"\)/, "a final pay can open the window filled in");
});

test("part 7: Workers: Last day worked shows only with STELLA Payroll; the prompt's rows, PTO question, two choices, Later / Set final pay; Final pay on the People card", () => {
  assert.match(read("src/pages/oliver/OliverWorkersPage.tsx"), /<WorkerLastDay workerId=\{worker\.id\} focusOnOpen=\{ending\} \/>/);
  assert.match(FINAL, /const on = !!overview\?\.addon \|\| !!info\?\.on;\s*if \(!on\) return null;/);
  assert.match(FINAL, /\$\{path\}\?last_day=\$\{encodeURIComponent\(lastDay\)\}/); assert.match(FINAL, /if \(!d\?\.on\) return;/);
  for (const w of ["p.deadline_words", "p.rows", "p.total", "p.pto.ask_policy_words", "p.pto.hours_label", "p.pto.hint", "p.choices", "p.crew_words", "p.later_label", "p.set_label"]) assert.ok(FINAL.includes(w), w);
  assert.match(FINAL, /\{ last_day_worked: day, choice: pick \}/); assert.match(FINAL, /send<FinalPayData>\("PUT", path, \{ last_day_worked: null \}\)/);
  assert.match(FINAL, /safeAppRoute\(r\.data\?\.extra_check_route\)/);
  assert.equal(PLAN_WORDS.lastDay, "Last day worked");
  assert.match(RUN, /const fin = data\?\.final_pay\?\.\[l\.worker_id\] \|\| null;/); assert.match(RUN, /data-tour="payroll-review-final-pay">\{fin\.label\}/); assert.match(RUN, /\{fin\.words\}/);
});

// ── penalty promise, support, EFTPS ──
test("decision 8 + EFTPS: Ask IDA first, then Still stuck with the reply time; door 2 kept; no specialists; Enroll at EFTPS to view from the server", () => {
  assert.match(PARTS, /data-payroll-help-door="payroll"/); assert.match(PARTS, /openAskArgus\(\{ newChat: true \}\)/);
  assert.match(PARTS, /data-tour="payroll-help-still-stuck">\{PAYROLL_WORDS\.helpStillStuck\}/);
  assert.equal(PAYROLL_WORDS.helpStillStuck, "Still stuck? Send it to IDA support"); assert.equal(PAYROLL_WORDS.helpAsk, "Ask IDA");
  assert.match(PARTS, /support\?\.reply_words/); assert.match(PARTS, /support\?\.first_words \|\| PAYROLL_WORDS\.helpPayrollBody/);
  assert.match(PARTS, /data-payroll-help-door="app"/); assert.match(PARTS, /data-tour="payroll-help-contact"/);
  for (const [k, v] of Object.entries(PAYROLL_WORDS)) if (typeof v === "string") assert.doesNotMatch(v, /specialist/i, `PAYROLL_WORDS.${k}`);
  for (const f of [PARTS, RUN, PEOPLE, TAXES, BANK, CHECKER, REVIEW, SWITCH, EXTRA, FINAL, PLANS, ADDON]) assert.doesNotMatch(f, /specialists/i);
  assert.match(TAXES, /\{data\.eftps_label \|\| W\.openEftps\}/); assert.match(TAXES, /data-eftps-words>\{data\.eftps_words\}/); assert.match(TAXES, /\{data\.letter_words \|\| W\.letter\}/);
  assert.equal(PAYROLL_WORDS.openEftps, "Enroll at EFTPS to view");
});

test("every new payroll page ends with the IDA AI line; no em dash in a shown word", () => {
  for (const [name, f] of [["bank", BANK], ["review", REVIEW], ["switch", SWITCH]]) assert.match(f, /<PayrollFooter \/>/, name);
  for (const [name, f] of Object.entries({ BANK, CHECKER, REVIEW, SWITCH, EXTRA, FINAL, PLANS, ADDON, words: read("src/lib/stellaPayrollPlans.ts") })) assert.doesNotMatch(f, /\u2014/, `${name} has an em dash`);
});

test("Gate B: How To, Tour and Self Guided for the new screens", () => {
  const topic = read("src/help/howto/stella-payroll.ts");
  for (const h of ["Pick a plan and add STELLA Payroll", "Change your payroll plan", "Bank and payroll taxes (step 2): the six items", "Deductions: pause one, turn it back on, add one",
    "IDA Payroll Checker (Growth and Authority)", "Faster deposits and the payroll reserve", "Bring in your old payroll (Authority)", "Extra check: pay someone outside the regular payroll",
    "Final pay when someone leaves", "Troubleshooting: I'm having problems with STELLA Payroll"]) assert.ok(topic.includes(`heading: "${h}"`), h);
  for (const code of ["checker_unanswered", "balance_short", "plaid_not_configured"]) assert.ok(topic.includes(code), `${code} has a troubleshooting home`);
  const review = read("src/help/howto/payroll-review.ts");
  assert.match(review, /tour: \["stella\.stella_payroll_review"\]/); assert.match(review, /selfGuided: \["stella\.stella_payroll_review"\]/);
  const stops = read("src/journeys/content/stellaPages.ts");
  assert.match(stops, /\n  stella_payroll_review: \{/);
  for (const hook of ["payroll-bank-items", "payroll-faster-deposits", "payroll-extra-check", "payroll-person-deductions", "payroll-review-tabs", "payroll-forecast-tiles", "payroll-extra-checks"]) assert.ok(stops.includes(`[data-tour="${hook}"]`), hook);
  assert.match(read("src/journeys/content/accountPages.ts"), /planStep\("plans_stella_payroll"/);
  assert.match(read("src/help/helpIndex.json"), /payroll-review/);
  assert.match(read("src/lib/idaBasic/areas.ts"), /stellapayroll: \{ key: "stellapayroll"/);
});
