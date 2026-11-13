// HESTIA program reports on screen: report cells, filters and totals, the
// board one-pager, an award's Payments tab, "Save anyway", the yearly-limit
// warning and its settings card (Phase 3, stream P; src/pages/forge/forgeProgram.ts).
//
// forge-api works out every figure (its test/program-reports*.test.mjs). What
// is pinned here is how they READ: money as $1,234.00 and dates as
// Oct 10, 2026 everywhere a person looks (table, file, one-pager); "Fewer
// than 5" left as words; the total line agreeing with the rows; a filter
// starting at its default; the Payments tab saying what is left to pay; the
// form recognising the API's question and asking the limit only when it has
// a client, an amount and a date; one notice after the limit is saved.
//
// forgeConfig.ts reads import.meta.env (through forgeSoftware.ts), which this
// runner cannot load, so the wiring into it is pinned from its source.
//
// MUTATION-TESTED — see the stream P report (each guard broken, this file
// run, the catching test named there). Added at integration (10 Oct 2026),
// each red then restored: scheduleFilters keeping the defaults; a choice
// said by its stored value; a date said as stored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  boardActions, boardLineText, boardPreparedText, capChanged, capDraftFrom, capPayload, capQuery, capSavedText, capWarningText, confirmCodeOf,
  dayText, filtersAtDefaults, initialFilters, isTotalRow, momentText, moneyText, paymentsSummary, programColumns, programCsvRows,
  programScheduleFiltersWords, reportCellText, rightAligned, scheduleFilters, totalCells,
} from "../src/pages/forge/forgeProgram.ts";
import { describeActivity } from "../src/pages/forge/forgeHistory.ts";
import { OFF_MEANS, featureSavedNotice } from "../src/pages/forge/forgeFeatureWords.ts";
import { FEATURES_OFF, FORM_SWITCHES, featuresFromSettings, switchSavedText } from "../src/pages/forge/forgePeople.ts";

const src = (rel) => readFileSync(path.join(import.meta.dirname, "..", rel), "utf8");

/* ------------------------------------------------------------- cells */

test("a report cell reads as words: money to the cent, dates in words, counts grouped", () => {
  assert.equal(reportCellText("money", 1234), "$1,234.00");
  assert.equal(reportCellText("money", -0.01), "-$0.01");
  assert.equal(reportCellText("money", "2500.5"), "$2,500.50");
  assert.equal(reportCellText("date", "2026-10-10"), "Oct 10, 2026");
  assert.equal(reportCellText("date", "2026-01-01"), "Jan 1, 2026", "never shifted a day by a time zone");
  assert.equal(reportCellText("count", 12345), "12,345");
  assert.equal(reportCellText("count", "Fewer than 5"), "Fewer than 5", "a hidden group stays words");
  assert.equal(reportCellText("count", "Not shown"), "Not shown");
  assert.equal(reportCellText("text", "Due in 30 days"), "Due in 30 days");
  assert.equal(reportCellText("money", null), "");
  assert.equal(reportCellText("date", ""), "");
  assert.equal(moneyText(0), "$0.00");
  assert.equal(dayText("not a date"), "");
  assert.equal(rightAligned("money") && rightAligned("count") && !rightAligned("text") && !rightAligned("date"), true);
});

const result = {
  columnDefs: [
    { key: "period", label: "Period", kind: "text" },
    { key: "awards_made", label: "Awards made", kind: "count" },
    { key: "committed", label: "Committed", kind: "money" },
    { key: "period_start", label: "From", kind: "date" },
  ],
  data: [
    { period: "Jan 2026", awards_made: 1, committed: 2000, period_start: "2026-01-01" },
    { period: "Feb 2026", awards_made: 2, committed: 2800.5, period_start: "2026-02-01" },
  ],
  totals: { label: "Total", values: { period: "Total", awards_made: 3, committed: 4800.5 } },
};

test("the total line is drawn from the API's totals, in the columns' order, with no figure where there is none", () => {
  assert.deepEqual(totalCells(result), ["Total", "3", "$4,800.50", ""]);
  assert.equal(totalCells({ ...result, totals: null }), null, "no total line when the report has none");
  assert.deepEqual(programColumns(result), result.columnDefs);
  assert.equal(programColumns({ columnDefs: undefined }), null, "an older report draws its columns as before");
});

test("a program report's file has the table's headings and words, and the total line last", () => {
  const { columns, rows } = programCsvRows(result);
  assert.deepEqual(columns.map((c) => c.label), ["Period", "Awards made", "Committed", "From"]);
  assert.deepEqual(rows, [
    { period: "Jan 2026", awards_made: "1", committed: "$2,000.00", period_start: "Jan 1, 2026" },
    { period: "Feb 2026", awards_made: "2", committed: "$2,800.50", period_start: "Feb 1, 2026" },
    { period: "Total", awards_made: "3", committed: "$4,800.50", period_start: "" },
  ]);
});

test("a row that is a total (All counties) is marked, nothing else is", () => {
  assert.equal(isTotalRow({ county: "All counties", is_total: true }), true);
  assert.equal(isTotalRow({ county: "Polk", is_total: false }), false);
  assert.equal(isTotalRow({ county: "Polk" }), false);
});

/* ----------------------------------------------------------- filters */

test("a program report's filters start at their defaults, and know when they have moved", () => {
  const defs = [
    { key: "period", label: "Count by", type: "choice", default: "month", choices: [{ value: "month", label: "Month" }] },
    { key: "from", label: "From", type: "date", default: "2026-01-01" },
    { key: "county", label: "County", type: "text", default: null },
    { key: "year", label: "Year", type: "choice", default: 2026, choices: [{ value: 2026, label: "2026" }] },
  ];
  const start = initialFilters(defs);
  assert.deepEqual(start, { period: "month", from: "2026-01-01", county: "", year: "2026" });
  assert.equal(filtersAtDefaults(defs, start), true);
  assert.equal(filtersAtDefaults(defs, { ...start, county: "Polk" }), false);
  assert.deepEqual(initialFilters(undefined), {});
});

/* ------------------------------------------------------- the one-pager */

test("a one-pager line reads by its kind, and a real zero is shown as one", () => {
  assert.equal(boardLineText({ label: "Committed", value: 10000.25, kind: "money" }), "$10,000.25");
  assert.equal(boardLineText({ label: "Paid", value: 0, kind: "money" }), "$0.00");
  assert.equal(boardLineText({ label: "Awards made", value: 0, kind: "count" }), "0");
  assert.equal(boardLineText({ label: "Hours given", value: "12.5 hours", kind: "text" }), "12.5 hours");
});

test("the one-pager page draws the API's sentences once and offers Print only once loaded", () => {
  const page = src("src/pages/forge/ForgeBoardSummaryPage.tsx");
  assert.match(page, /\{s\.off && <p[^>]*>\{s\.off\}<\/p>\}/, "a feature that is off is said in words");
  assert.match(page, /\{!s\.off && s\.empty && /, "the empty sentence is not said on top of the off one");
  assert.match(page, /actions=\{actions\.print \? \(/, "no buttons until the summary has loaded");
  const sw = src("src/pages/forge/forgeSoftware.ts");
  assert.match(sw, /\{ path: 'board-summary', label: 'Board summary', kind: 'board_summary', unreleased: true, hidden: true, section: 'Home' \}/,
    "opened from Reports, not added to anyone's menu, and only with the release");
});

test("the one-pager offers Download PDF beside Print, and neither until it has loaded", () => {
  assert.deepEqual(boardActions(null), { print: false, downloadPdf: false }, "nothing to press while it loads");
  assert.deepEqual(boardActions({ title: "Board summary" }), { print: true, downloadPdf: true });
  const page = src("src/pages/forge/ForgeBoardSummaryPage.tsx");
  assert.match(page, /const actions = boardActions\(summary\)/, "the page draws its buttons from the rule");
  assert.match(page, /downloadBoardSummaryPdf\(p, readerTimeZone\(\)\)/, "the PDF comes from the API, made in the reader's zone");
  const api = src("src/lib/forgeApi.ts");
  assert.match(api, /`\/forge\/board-summary\/pdf\$\{/, "the API's PDF route");
});

test("Prepared reads as a moment in words, never the browser's 10/10/2026, 4:35:12 PM", () => {
  assert.equal(momentText("2026-10-10T21:35:12Z", "America/Chicago"), "Oct 10, 2026 at 4:35 PM");
  assert.equal(momentText("2026-01-05T15:00:00Z", "America/New_York"), "Jan 5, 2026 at 10:00 AM");
  assert.equal(momentText("not a date"), "");
  assert.equal(momentText(null), "");
  assert.equal(boardPreparedText("2026-10-10T21:35:12Z", "America/Chicago"), "Prepared Oct 10, 2026 at 4:35 PM.");
  assert.equal(boardPreparedText(""), "", "nothing said rather than a broken sentence");
  assert.equal(momentText("2026-10-10T21:35:12Z", "Mars/Olympus_Mons").length > 0, true, "an unknown zone falls back to the reader's clock");
  const page = src("src/pages/forge/ForgeBoardSummaryPage.tsx");
  assert.doesNotMatch(page, /toLocaleString\(\)/, "the page uses the shared wording");
});

/* ----------------------------------------------------------- payments */

test("an award's Payments tab says what was paid of what was awarded, and what is left", () => {
  assert.equal(paymentsSummary([]), "No payments recorded yet.");
  const rows = [{ amount: 1500, award_amount: 2000 }, { amount: 249.99, award_amount: 2000 }];
  assert.equal(paymentsSummary(rows), "$1,749.99 paid of $2,000.00 awarded, in 2 payments. $250.01 still to pay.");
  assert.equal(paymentsSummary([{ amount: 2000, award_amount: 2000 }]), "$2,000.00 paid of $2,000.00 awarded, in 1 payment. Paid in full.");
  assert.equal(paymentsSummary([{ amount: 2100, award_amount: 2000 }]), "$2,100.00 paid of $2,000.00 awarded, in 1 payment. $100.00 more than the award.");
  assert.equal(paymentsSummary([{ amount: 0.1, award_amount: 0.3 }, { amount: 0.2, award_amount: 0.3 }]),
    "$0.30 paid of $0.30 awarded, in 2 payments. Paid in full.", "added in cents");
  assert.equal(paymentsSummary([{ amount: 1, award_amount: 1.15 }, { amount: 0.15, award_amount: 1.15 }]),
    "$1.15 paid of $1.15 awarded, in 2 payments. Paid in full.", "1.15 is 114.99999999999999 hundredths in floating point; in cents it is 115");
  assert.equal(paymentsSummary([{ amount: 50, award_amount: null }]), "$50.00 paid in 1 payment. This award has no amount recorded.");
});

test("the Payments tab is on the award, behind its feature, and shows amounts to the cent", () => {
  const cfg = src("src/pages/forge/forgeConfig.ts");
  assert.match(cfg, /\{ entity: 'assistance_payments', foreignKey: 'assistance_id', title: 'Payments', archive: true, addLabel: 'Add payment',[\s\S]*?release: 'program',\s*feature: 'assistance_payments' \}/);
  assert.match(cfg, /f\('amount', 'Amount', 'money', \{ required: true, cents: true \}\)/);
  assert.match(cfg, /if \(field\.type === 'money'\) return field\.cents \? moneyExact\(v\) : money\(v\);/);
  assert.match(cfg, /f\('report_submitted_on', 'Report sent', 'date', \{ inList: false, feature: 'funder_reports' \}\)/);
  const custom = src("src/pages/forge/forgeCustomize.ts");
  assert.match(custom, /assistance_payments: paymentsOn/, "the tab follows the organization's switch");
});

/* -------------------------------------------------------- Save anyway */

test("the API's question is told from a refusal by its code", () => {
  assert.equal(confirmCodeOf({ code: "confirm_over_award" }), "confirm_over_award");
  assert.equal(confirmCodeOf({ code: "invalid_value" }), null);
  assert.equal(confirmCodeOf({ code: "confirm_" }), null);
  assert.equal(confirmCodeOf(new Error("x")), null);
  assert.equal(confirmCodeOf(null), null);
  const form = src("src/pages/forge/ForgeEntityPage.tsx");
  assert.match(form, /const body = confirm \? \{ \.\.\.base, confirm \} : base;/, "Save anyway sends the code back");
  assert.match(form, /confirm \? 'Save anyway' :/);
  assert.match(form, /if \(confirm\) \{ setConfirm\(null\); setErr\(null\); \}/, "changing a value takes the question back");
});

/* -------------------------------------------------------- the yearly limit */

test("the form asks about the limit only with a client (or award), an amount and a date", () => {
  assert.equal(capQuery("assistance", { client_id: "", value_amount: "500" }, null), null);
  assert.equal(capQuery("assistance", { client_id: "12", value_amount: "" }, null), null);
  assert.equal(capQuery("assistance", { client_id: "12", value_amount: "0" }, null), null);
  assert.deepEqual(capQuery("assistance", { client_id: 12, value_amount: "2,500.00", start_date: "2026-03-01T00:00:00Z" }, null),
    { kind: "award", client_id: "12", amount: "2,500.00", on: "2026-03-01" });
  assert.deepEqual(capQuery("assistance", { client_id: 12, value_amount: 300, start_date: "" }, 77),
    { kind: "award", client_id: "12", amount: "300", on: "", exclude_assistance_id: "77" }, "editing leaves the award itself out");
  assert.deepEqual(capQuery("assistance_payments", { assistance_id: 5, amount: "10", paid_on: "2026-10-01" }, 9),
    { kind: "payment", assistance_id: "5", amount: "10", on: "2026-10-01", exclude_payment_id: "9" });
  assert.equal(capQuery("services", { client_id: 1, amount: 5 }, null), null, "only awards and payments are asked about");
});

test("the warning is shown only when the API says the amount goes past the limit", () => {
  assert.equal(capWarningText({ applies: true, over: true, message: "This award would bring …" }), "This award would bring …");
  assert.equal(capWarningText({ applies: true, over: false, message: null }), null);
  assert.equal(capWarningText({ applies: false, reason: "off" }), null);
  assert.equal(capWarningText(null), null);
});

test("the limit's card starts at the scope's defaults and says what the limit now is", () => {
  assert.deepEqual(capDraftFrom(null), { on: false, amount: "2500.00", year: "calendar", counts: "awarded" });
  const stored = { assistance_cap_on: true, assistance_cap_amount: 3000, assistance_cap_year: "fiscal", assistance_cap_counts: "paid" };
  assert.deepEqual(capDraftFrom(stored), { on: true, amount: "3000.00", year: "fiscal", counts: "paid" });
  assert.deepEqual(capPayload({ on: true, amount: " 2,500 ", year: "calendar", counts: "awarded" }),
    { assistance_cap_on: true, assistance_cap_amount: "2,500", assistance_cap_year: "calendar", assistance_cap_counts: "awarded" });
  assert.equal(capChanged(capDraftFrom(stored), stored), false);
  assert.equal(capChanged({ ...capDraftFrom(stored), amount: "3100.00" }, stored), true);
  assert.equal(capSavedText({ assistance_cap_on: true, assistance_cap_amount: 2500, assistance_cap_year: "calendar", assistance_cap_counts: "awarded" }),
    "Saved. The yearly limit is on: $2,500.00 per client per calendar year, counting assistance awarded. "
      + "The Assistance form warns when an award would go past it.");
  assert.equal(capSavedText({ assistance_cap_on: false }),
    "Saved. The yearly limit is off: no Assistance form warns, and the limit report says it is off.");
});

/* -------------------------------------------- switches, features, history */

test("Track funder reports sent is a switch on Organization Setup, off until turned on", () => {
  assert.equal(FEATURES_OFF.funder_reports, false);
  assert.equal(featuresFromSettings({ track_funder_reports: true }).funder_reports, true);
  assert.equal(featuresFromSettings({ track_funder_reports: 1 }).funder_reports, false, "anything but a plain true is off");
  assert.ok(FORM_SWITCHES.some((s) => s.key === "track_funder_reports" && s.label === "Track funder reports sent"));
  assert.equal(switchSavedText("track_funder_reports", true), "Saved. The Funding Applications form now asks when each report was sent.");
  assert.match(switchSavedText("track_funder_reports", false), /Dates already recorded are kept\.$/);
});

test("Payments on assistance says what it does when turned on and what it means while off", () => {
  assert.equal(featureSavedNotice("assistance_payments", "Payments on assistance", true),
    "Saved. Payments on assistance are on: each assistance award has a Payments tab, and Reports can show what was committed against what was paid.");
  assert.match(featureSavedNotice("assistance_payments", "Payments on assistance", false), /^Saved\. Payments on assistance are off\./);
  assert.match(OFF_MEANS.assistance_payments, /no Payments tab/);
});

test("a payment recorded reads as a sentence on the award's History", () => {
  const row = (new_value) => ({ action: "payment_added", field_name: null, old_value: null, new_value });
  assert.equal(describeActivity(row("$500.00 on Oct 10, 2026 by Check")), "recorded a payment of $500.00 on Oct 10, 2026 by Check");
  assert.equal(describeActivity(row(null)), "recorded a payment");
  // Archiving and bringing back a payment are on the award's History too (lead, 10 Oct 2026).
  const on = (action, new_value) => ({ action, field_name: null, old_value: null, new_value });
  assert.equal(describeActivity(on("payment_archived", "$500.00 on Oct 10, 2026 by Check")),
    "archived a payment of $500.00 on Oct 10, 2026 by Check");
  assert.equal(describeActivity(on("payment_restored", "$500.00 on Oct 10, 2026 by Check")),
    "brought back a payment of $500.00 on Oct 10, 2026 by Check");
});

test("a wide report scrolls inside its card, never the whole page", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeReportsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /<div ref=\{reportTop\} className="min-w-0 scroll-mt-20 space-y-4">/, "the report column may shrink, and is where a picked report scrolls to");
  /* Reports redesign (13 Nov 2026): picking one also puts it in the address, so Back and a shared link reach it. */
  assert.match(src, /onClick=\{\(\) => \{ choose\(r\.key, catalogue\); reveal\(\); onOpen\(r\.key\); \}\}/, "picking a report from the list brings it into view");
  assert.match(src, /overflow-x-auto/, "and its table scrolls inside the card");
  assert.match(src, /lg:sticky lg:top-20 lg:max-h-\[calc\(100vh-6rem\)\] lg:self-start lg:overflow-y-auto/, "the list stays put on a wide screen");
});

test("the report header never shows the last report's count while the next one runs; dropdowns fit their words", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeReportsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /title=\{!running && result && result\.rowCount > 0/);
  assert.match(src, /action=\{!running && result \?/);
  assert.equal((src.match(/<select className=\{CHOICE_CONTROL\}/g) ?? []).length, 2);
  assert.match(src, /CHOICE_CONTROL = CONTROL\.replace\('w-44', 'w-auto min-w-\[11rem\] max-w-full'\)/);
});

test("choosing another report clears the last one's rows at once", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeReportsPage.tsx", import.meta.url), "utf8");
  const choose = src.slice(src.indexOf("const choose = useCallback"), src.indexOf("}, []);", src.indexOf("const choose = useCallback")));
  assert.match(choose, /setResult\(null\);/);
  assert.match(choose, /setRunError\(null\);/);
  // ...and the frame before its run starts says Running…, not "No rows".
  assert.match(src, /\{running \|\| \(active && !result && !runError\) \? \(\s*<div className="py-8 text-center text-sm text-slate-500">Running…<\/div>/);
});

test("an older report's filters are dropdowns of what it holds, from the API, never a box wanting a code or an ID", async () => {
  // Found clicking, 10 Oct 2026: typing "Awarded, not received" into the
  // Grant pipeline's Stage box found nothing; Donor wanted a person's ID.
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeReportsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /withParams\(\(p\) => reportFilters\(p, key\)\)/);
  assert.match(src, /const defs = activeReport\?\.filterDefs \?\? \(active \? olderDefs\[active\] \?\? waitingDefs : undefined\);/);
  assert.match(src, /type: 'choice', choices: \[\{ value: '', label: 'Any' \}\], default: null/, "waiting: Any only, in its place");
  assert.doesNotMatch(src, /Clear filters|onChange=\{\(e\) => setFilters\(\(cur\) => \(\{ \.\.\.cur, \[f\]: e\.target\.value \}\)\)\}/, "the old typed boxes are gone");
  assert.match(src, /personId: 'Donor', campaignId: 'Campaign',\s*fundId: 'Fund'/);
});

test("the one-pager says its heading once on screen and once on paper", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeBoardSummaryPage.tsx", import.meta.url), "utf8");
  assert.match(src, /@media screen \{\s*#forge-board-sheet \.forge-print-only \{ display: none; \}/);
  assert.match(src, /<div className="forge-print-only">\s*<h2/);
});

/* Stream E's scheduled emails of a program report (merged at integration,
   10 Oct 2026): a filter left at its default is not stored, so "From" and
   "To" move with the date on every send; what is kept reads as words. */
test("a scheduled program report keeps only the filters moved off their defaults, said in words", () => {
  const defs = [
    { key: "period", label: "Count by", type: "choice", default: "month",
      choices: [{ value: "month", label: "Month" }, { value: "quarter", label: "Quarter" }, { value: "fiscal_year", label: "Fiscal year" }] },
    { key: "from", label: "From", type: "date", default: "2026-01-01" },
    { key: "to", label: "To", type: "date", default: "2026-10-10" },
    { key: "county", label: "County", type: "text", default: null, emptyLabel: "Every county" },
  ];
  const atDefaults = { period: "month", from: "2026-01-01", to: "2026-10-10", county: "" };
  assert.deepEqual(scheduleFilters(defs, atDefaults), {}, "nothing stored at the defaults");
  assert.equal(programScheduleFiltersWords(defs, {}), "With the report's starting filters, worked out on the day each email is made.");

  const moved = { period: "fiscal_year", from: "2025-01-01", to: "2026-10-10", county: "Polk" };
  const kept = scheduleFilters(defs, moved);
  assert.deepEqual(kept, { period: "fiscal_year", from: "2025-01-01", county: "Polk" }, "the moved ones only; To stays today's");
  const words = programScheduleFiltersWords(defs, kept);
  assert.equal(words, "With the filters: Count by Fiscal year · From Jan 1, 2025 · County Polk. "
    + "The others start where the report starts them, on the day each email is made.");
  assert.doesNotMatch(words, /fiscal_year|2025-01-01|undefined|null/, "words, never a stored code or date");

  /* An older report's donor no longer among its choices (no rows now) reads by
     the name the API read from the record, never its number (found clicking 11 Oct). */
  const donorDefs = [{ key: "personId", label: "Donor", type: "choice", default: null,
    choices: [{ value: "", label: "Any" }, { value: "20613", label: "Wren Mergetest" }] }];
  assert.equal(programScheduleFiltersWords(donorDefs, { personId: "20613" }, { personId: "Wren Mergetest" }).split(".")[0],
    "With the filters: Donor Wren Mergetest");
  const gone = programScheduleFiltersWords(donorDefs, { personId: "23328" }, { personId: "Rclick Ninedonor" });
  assert.match(gone, /^With the filters: Donor Rclick Ninedonor\./);
  assert.doesNotMatch(gone, /23328/);
  const page = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeReportSchedules.tsx"), "utf8");
  assert.match(page, /filterWords\(s\.filters, s\.filter_names\)/, "the card passes the names");

  /* An older report describes no filters: every filter on the screen is kept, as before. */
  assert.deepEqual(scheduleFilters(undefined, { stage: "received" }), { stage: "received" });
});

test("the one-pager's Back to Reports is the first thing top-left of its header, never among the actions", async () => {
  // Found clicking, 10 Oct 2026: it sat at the right beside Download PDF and Print.
  const fs = await import("node:fs");
  const page = fs.readFileSync(new URL("../src/pages/forge/ForgeBoardSummaryPage.tsx", import.meta.url), "utf8");
  const layout = fs.readFileSync(new URL("../src/pages/forge/ForgeLayout.tsx", import.meta.url), "utf8");
  assert.match(page, /back=\{\{ to: screenRoute\('hestia', 'reports'\), label: 'Back to Reports' \}\}/);
  assert.equal((page.match(/Back to Reports/g) ?? []).length, 1, "once, as the header's back");
  assert.ok(layout.indexOf("{back && (") < layout.indexOf(">FORGE</div>"), "drawn before the FORGE line, top-left");
});
