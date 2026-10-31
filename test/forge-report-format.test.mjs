// HESTIA Reports screen and its downloads (src/pages/forge/forgeReportFormat.ts),
// Phase 3 stream X, scope D17.
//
// The API describes each report column (heading, kind, a code list's labels)
// and makes the CSV, Excel and PDF files from that description; the screen
// formats with the same rules so the table and the files say the same words.
// The expected strings below are the ones forge-api's test/export-render.test.mjs
// pins for the files.
//
// MUTATION-TESTED (each broken on purpose, this file run, the catching test named):
//   · reportColumns keeps tenant_id                         -> "the API's column description is used, the organization's id never shown"
//   · the money case removed from reportCellText            -> "cells read as the files read them"
//   · the date formatter loses timeZone 'UTC'                -> "cells read as the files read them" and
//                                                              "a calendar date is that day in Iowa too"
//   · fileNameFromDisposition keeps path characters         -> "a downloaded file is named by the API, never a path"
//   · downloadNotice drops the row-limit sentence           -> "one notice per download, in its own words"
//   · receiptPdfNotice ignores where the button was          -> "a receipt's PDF notice is said once …"
//   · reportDownloadsState shows the buttons before a load,  -> "the download buttons appear only once …"
//     or lets them be pressed while a report runs
//   · (integration, 10 Oct) heldDownloadsState drops the     -> "picking another report keeps the buttons …"
//     last report (buttons vanish while the next one runs),
//     or lets the last report's buttons be pressed
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import {
  downloadNotice, fallbackFileName, fileNameFromDisposition, humanizeHeading, isNumericColumn,
  REPORT_FORMATS, reportCellText, reportColumns, reportExportQuery,
} from "../src/pages/forge/forgeReportFormat.ts";

test("the API's column description is used, the organization's id never shown", () => {
  const info = [
    { key: "tenant_id", label: "x", type: "text" },
    { key: "pipeline_stage", label: "Stage", type: "choice", choices: { awaiting_decision: "Awaiting decision" } },
    { key: "amount_awarded", label: "Amount Awarded", type: "money" },
  ];
  assert.deepEqual(reportColumns({ columns: ["tenant_id", "pipeline_stage", "amount_awarded"], columnInfo: info }).map((c) => c.label),
    ["Stage", "Amount Awarded"]);
  /* An API that sends no description yet: the old guess from the names, not a blank screen. */
  const guessed = reportColumns({ columns: ["tenant_id", "fiscal_year", "gift_count", "average_gift", "percent_to_goal", "first_gift_on", "person_id", "donor_name"] });
  assert.deepEqual(guessed.map((c) => [c.key, c.type, c.label]), [
    ["fiscal_year", "year", "Fiscal Year"], ["gift_count", "count", "Gift Count"], ["average_gift", "money", "Average Gift"],
    ["percent_to_goal", "percent", "Percent To Goal"], ["first_gift_on", "date", "First Gift On"], ["person_id", "id", "Person ID"],
    ["donor_name", "text", "Donor Name"],
  ]);
  assert.equal(humanizeHeading("raised_current_fy"), "Raised Current FY");
  assert.ok(isNumericColumn({ key: "a", label: "A", type: "money" }));
  assert.ok(!isNumericColumn({ key: "a", label: "A", type: "date" }));
});

test("cells read as the files read them: money, dates, percentages, flags, codes", () => {
  const col = (type, extra = {}) => ({ key: "x", label: "X", type, ...extra });
  assert.equal(reportCellText(col("money"), 1234), "$1,234.00");
  assert.equal(reportCellText(col("money"), -1234.5), "-$1,234.50");
  assert.equal(reportCellText(col("money"), 0), "$0.00");
  assert.equal(reportCellText(col("money"), null), "", "missing is empty, never $0.00");
  assert.equal(reportCellText(col("date"), "2026-10-10"), "Oct 10, 2026");
  assert.equal(reportCellText(col("date"), "2026-01-01"), "Jan 1, 2026");
  assert.equal(reportCellText(col("percent"), 45.54), "45.5%");
  assert.equal(reportCellText(col("count"), 1234567), "1,234,567");
  assert.equal(reportCellText(col("year"), 2026), "2026", "a year is never 2,026");
  assert.equal(reportCellText(col("id"), 10018), "10018");
  assert.equal(reportCellText(col("yesno"), 1), "Yes");
  assert.equal(reportCellText(col("yesno"), 0), "No", "a flag reads Yes or No, never 1 or 0");
  assert.equal(reportCellText(col("choice", { key: "pipeline_stage", choices: { awarded_not_received: "Awarded, not received" } }), "awarded_not_received"),
    "Awarded, not received");
  assert.equal(reportCellText(col("choice", { key: "size_band" }), "03. $100-249"), "$100-249");
  assert.equal(reportCellText(col("choice", { key: "status" }), "Never Approved"), "Never Approved", "a value a person typed stays as typed");
  assert.equal(reportCellText(col("choice", { key: "frequency" }), "monthly"), "Monthly");
  assert.equal(reportCellText(col("choice", { key: "payment_method" }), "ach"), "ACH");
  assert.equal(reportCellText(col("text"), "with_donor_restriction"), "With donor restriction");
  assert.equal(reportCellText(col("text"), "Harbor Hope"), "Harbor Hope");
});

test("a calendar date is that day in Iowa too (checked in a process running on Iowa's clock)", () => {
  /* A date sent as YYYY-MM-DD and shown in the reader's zone west of
     Greenwich reads a day early. The clock of this process cannot be moved
     reliably once it runs, so a child process runs on Iowa's. */
  const r = spawnSync(process.execPath, ["--import", "./scripts/test-ts-loader.mjs", "--input-type=module", "-e",
    "import { reportCellText } from './src/pages/forge/forgeReportFormat.ts';"
    + "console.log([reportCellText({ key: 'x', label: 'X', type: 'date' }, '2026-10-10'), reportCellText({ key: 'x', label: 'X', type: 'date' }, '2026-01-01')].join('|'))"],
  { env: { ...process.env, TZ: "America/Chicago" }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "Oct 10, 2026|Jan 1, 2026");
});

test("an export asks for the screen's filters, the format and the reader's zone", () => {
  assert.equal(reportExportQuery({ fiscalYear: "2026", stage: "", status: undefined }, "xlsx", "America/Chicago"),
    "?fiscalYear=2026&format=xlsx&tz=America%2FChicago");
  assert.equal(reportExportQuery({ format: "csv", tz: "UTC" }, "pdf"), "?format=pdf", "a filter cannot change the format or the zone");
  assert.deepEqual(REPORT_FORMATS.map((f) => [f.format, f.label]), [["csv", "Export CSV"], ["xlsx", "Export Excel"], ["pdf", "Export PDF"]]);
});

test("a downloaded file is named by the API, never a path", () => {
  assert.equal(fileNameFromDisposition('attachment; filename="grant-pipeline-2026-10-10.xlsx"', "x.xlsx"), "grant-pipeline-2026-10-10.xlsx");
  assert.equal(fileNameFromDisposition("attachment; filename=acknowledgement-HHF-2024-00012.pdf", "x.pdf"), "acknowledgement-HHF-2024-00012.pdf");
  assert.equal(fileNameFromDisposition('attachment; filename="../../etc/passwd"', "x.csv"), "passwd", "only the last part of a path");
  assert.equal(fileNameFromDisposition('attachment; filename="C:\\temp\\a:b.pdf"', "x.pdf"), "a-b.pdf");
  assert.equal(fileNameFromDisposition(null, "fallback.csv"), "fallback.csv");
  assert.equal(fileNameFromDisposition("attachment", "fallback.csv"), "fallback.csv");
  assert.equal(fallbackFileName("Grant pipeline", "pdf", new Date(2026, 9, 10, 23, 30)), "grant-pipeline-2026-10-10.pdf",
    "dated the reader's day");
});

test("one notice per download, in its own words", () => {
  assert.equal(downloadNotice("grant-pipeline-2026-10-10.xlsx", 8, false), "Downloaded grant-pipeline-2026-10-10.xlsx — 8 rows.");
  assert.equal(downloadNotice("a.pdf", 1, false), "Downloaded a.pdf — 1 row.");
  assert.equal(downloadNotice("a.csv", 0, false), "Downloaded a.csv — no rows.");
  assert.equal(downloadNotice("a.csv", null, false), "Downloaded a.csv.");
  assert.equal(downloadNotice("a.csv", 5000, true),
    "Downloaded a.csv — 5,000 rows. This is the row limit: the report has more. Narrow it with a filter and download it again.");
});

test("a receipt's PDF notice is said once, beside the button pressed, never while the file is on its way", async () => {
  const { receiptPdfNotice } = await import("../src/pages/forge/forgeReportFormat.ts");
  const done = { id: 7, place: "card", done: "Downloaded acknowledgement-HHF-2024-00007.pdf." };
  assert.deepEqual(receiptPdfNotice(done, 7, "card"), { text: "Downloaded acknowledgement-HHF-2024-00007.pdf.", tone: "ok" });
  assert.equal(receiptPdfNotice(done, 7, "row"), null, "not again in the receipt's row");
  assert.equal(receiptPdfNotice(done, 8, "card"), null, "not on another receipt");
  assert.equal(receiptPdfNotice({ id: 7, place: "row", busy: true }, 7, "row"), null, "nothing while it is on its way");
  assert.deepEqual(receiptPdfNotice({ id: 7, place: "row", error: "This acknowledgement hasn't been issued, so it has no receipt number to print." }, 7, "row"),
    { text: "This acknowledgement hasn't been issued, so it has no receipt number to print.", tone: "error" });
  assert.equal(receiptPdfNotice(null, 7, "row"), null);
});

test("the download buttons appear only once a report has loaded, then hold still", async () => {
  const { reportDownloadsState } = await import("../src/pages/forge/forgeReportFormat.ts");
  assert.deepEqual(reportDownloadsState({ result: null, active: "gift-size", running: true }), { show: false, disabled: true },
    "nothing under the cursor while the first report loads");
  const loaded = { key: "gift-size", rowCount: 4 };
  assert.deepEqual(reportDownloadsState({ result: loaded, active: "gift-size", running: false }), { show: true, disabled: false });
  assert.deepEqual(reportDownloadsState({ result: loaded, active: "gift-size", running: true }), { show: true, disabled: true },
    "held, not hidden, while it runs again");
  assert.deepEqual(reportDownloadsState({ result: loaded, active: "donor-summary", running: false }), { show: true, disabled: true },
    "the result on screen is another report's");
  assert.deepEqual(reportDownloadsState({ result: { key: "gift-size", rowCount: 0 }, active: "gift-size", running: false }), { show: true, disabled: true },
    "no rows, nothing to download");
});

/* The Reports screen clears its result the moment another report is picked,
   and when one refuses (stream P); the buttons hold on the last report that
   loaded (stream X). Merged at integration, 10 Oct 2026. */
test("picking another report keeps the buttons where they are, held, until it has loaded", async () => {
  const { heldDownloadsState } = await import("../src/pages/forge/forgeReportFormat.ts");
  const gift = { key: "gift-size", rowCount: 4 };
  const served = { key: "people-served", rowCount: 3 };
  assert.deepEqual(heldDownloadsState({ result: null, lastLoaded: null, active: "gift-size", running: true }),
    { report: null, show: false, disabled: true }, "nothing until the first report has loaded");
  assert.deepEqual(heldDownloadsState({ result: gift, lastLoaded: gift, active: "gift-size", running: false }),
    { report: gift, show: true, disabled: false }, "a loaded report with rows can be downloaded");
  assert.deepEqual(heldDownloadsState({ result: null, lastLoaded: gift, active: "people-served", running: true }),
    { report: gift, show: true, disabled: true }, "another report picked: still there, held, while it runs");
  assert.deepEqual(heldDownloadsState({ result: null, lastLoaded: gift, active: "people-served", running: false }),
    { report: gift, show: true, disabled: true }, "the picked report refused: the last one's buttons are not pressable");
  assert.deepEqual(heldDownloadsState({ result: null, lastLoaded: gift, active: "gift-size", running: false }),
    { report: gift, show: true, disabled: true },
    "the same report refused with new filters: the rows that loaded before are not offered as this run's file");
  assert.deepEqual(heldDownloadsState({ result: served, lastLoaded: served, active: "people-served", running: false }),
    { report: served, show: true, disabled: false }, "the new report loaded: its buttons");
});
