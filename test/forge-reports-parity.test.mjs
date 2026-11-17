// HESTIA Reports redesign: GATE D parity (WORK_PROCESS section 9; memory
// feedback_rewrite_parity_gate). A rewrite never drops a feature.
//
// THE OLD REPORTS PAGE'S FULL FEATURE LIST, read from its code before the
// redesign (src/pages/forge/ForgeReportsPage.tsx at 8610572e, with what it
// imports: ForgeReportDownloads, ForgeReportSchedules, forgeReportFormat,
// forgeProgram, ForgeBoardSummaryPage; forge-api routes/reports.js and
// lib/programReportData.js). Each line is pinned by a test below and marked
// where it lives now. "KEPT" = in the new code, same behavior.
//
// REPORTS (21, from the API catalogue; the screen draws whatever it lists)
//   R1  People served by county            KEPT  Programs
//   R2  Services by type and provider      KEPT  Programs
//   R3  Demographics of people served      KEPT  Programs (sensitive: only listed
//                                                 for and run by people who may
//                                                 see sensitive fields; API rule)
//   R4  Assistance committed and paid      KEPT  Programs
//   R5  Clients near the yearly limit      KEPT  Programs
//   R6  Volunteer hours                    KEPT  Programs
//   R7  Program activity                   KEPT  Programs
//   R8  Assistance awarded                 KEPT  Programs
//   R9  Grant pipeline                     KEPT  Grants (was in "Program")
//   R10 Funder reports due                 KEPT  Grants (was in "Program")
//   R11 Giving summary by period           KEPT  Fundraising
//   R12 Donors - lifetime giving           KEPT  Fundraising
//   R13 Lapsed donors (LYBUNT / SYBUNT)    KEPT  Fundraising
//   R14 Campaign performance               KEPT  Fundraising
//   R15 Fund activity                      KEPT  Fundraising
//   R16 Gift size distribution             KEPT  Fundraising
//   R17 Recurring giving health            KEPT  Fundraising
//   R18 Pledges outstanding                KEPT  Fundraising
//   R19 Acknowledgements outstanding       KEPT  Money & compliance (was "Compliance")
//   R20 Statement of Activities            KEPT  Money & compliance (was "Financial")
//   R21 Functional expense                 KEPT  Money & compliance (was "Financial")
// THE LIST AND PICKING
//   L1  catalogue from GET /forge/reports; an error says "the report list"   KEPT
//   L2  every report listed by its group                                      KEPT (by area: dashboards' lists, All reports, level 3 left list)
//   L3  "For the board": Board summary (one page, printable), only while the
//       program reports are on                                               KEPT (header button, Money list, All reports)
//   L4  picking a report: its filters at their defaults, the last rows and
//       refusal cleared at once, brought into view                           KEPT
//   L5  the list stays put on a wide screen (sticky, own scroll)             KEPT (level 3 left list)
//   L6  the first report opened on arrival                                   CHANGED BY THE APPROVED DESIGN: the Overview
//                                                                             opens first; every report is one click away
// FILTERS
//   F1  a program report's filters by kind: choice, date, one of your lists
//       (with "Every status" and a value no longer on the list), words       KEPT
//   F2  words typed (a county) run 400 ms after typing stops                 KEPT
//   F3  an older report's filters: dropdowns of what it holds, from the API;
//       "Any" only while they load; typed boxes if they cannot be read       KEPT
//   F4  filter words: Fiscal year, Quarter, Tax year, Year, Donor, Campaign,
//       Fund, Status, Lapse status, Restriction, Stage, Revenue or expense   KEPT
//   F5  dropdowns as wide as their longest choice                            KEPT
//   F6  "Back to the defaults" once a filter moves                           KEPT
// RESULT
//   T1  "Running…" while it runs (and the frame before)                      KEPT
//   T2  a refusal (feature off, not for this role) in the report's card      KEPT
//   T3  "N rows" and "Generated …", never the last report's while running    KEPT
//   T4  the row-limit sentence                                               KEPT
//   T5  a view report's notes (the basis of its totals)                      KEPT (in "In short")
//   T6  a program report's summary sentences                                 KEPT (in "In short")
//   T7  the empty sentence (the report's own, or "No rows for this report yet.") KEPT
//   T8  the table: program kinds right-aligned, em dash for blank; view
//       columns by type; Lapse status, Stage, Restriction as pills           KEPT
//   T9  a program report's total line (tfoot) and its total rows in bold     KEPT
//   T10 "How this is counted"                                                 KEPT
//   T11 a wide table scrolls inside its card                                 KEPT
// EXPORT AND EMAIL
//   X1  Export CSV, Excel, PDF from the API, held while running / another
//       report / refused / no rows; notice under the buttons                 KEPT (ForgeReportDownloads unchanged)
//   E1  Scheduled emails panel for the report, only while the feature is on:
//       Email this report on a schedule, Run now, Change, Stop, the filters
//       kept (program reports: only those off their defaults, in words)      KEPT (ForgeReportSchedules unchanged; opened by
//                                                                             "Email on a schedule" beside the export buttons)
// BOARD SUMMARY (its own page)
//   B1  page, Download PDF, Print, Back to Reports, a section that is off
//       says so, How these are counted                                       KEPT (ForgeBoardSummaryPage unchanged)
// NEW, AND HOW THEY ARE BOUND
//   N1  board members see what their administrator ticks (Roles > What board
//       members see in Reports); default = today; Demographics never        NEW (API enforces; Portal mirrors)
//   N2  Scheduled emails list from every dashboard                           NEW
//   N3  table search and column sort; small chart; slicers; KPIs; insights   NEW
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL(`../src/pages/forge/${f}`, import.meta.url), "utf8");
const page = read("ForgeReportsPage.tsx");
const dash = read("ForgeReportsDashboard.tsx");
const rules = read("forgeReportsRules.ts");
const board = read("ForgeBoardSummaryPage.tsx");
const sched = read("ForgeReportSchedules.tsx");
const roles = read("ForgeRolesPage.tsx");
const api = fs.readFileSync(new URL("../src/lib/forgeApi.ts", import.meta.url), "utf8");

const REPORT_KEYS = ["people-served", "services-delivered", "demographics", "committed-vs-paid", "assistance-limit",
  "volunteer-hours", "program-activity", "assistance-summary", "giving-summary", "donor-summary", "lybunt-sybunt",
  "campaign-performance", "fund-activity", "gift-size", "recurring-health", "pledge-status", "funder-pipeline",
  "funder-reports", "receipts-due", "statement-of-activities", "functional-expense"];

test("R1-R21: every report of the old page has an area, a dashboard list and a small chart", async () => {
  const { REPORT_AREA, MINI_CHARTS } = await import("../src/pages/forge/forgeReportsRules.ts");
  assert.equal(REPORT_KEYS.length, 21);
  /* Plus People by role (13 Nov 2026, people tags): new, in Programs. */
  const NOW = [...REPORT_KEYS, "people-roles"].sort();
  assert.deepEqual(Object.keys(REPORT_AREA).sort(), NOW);
  assert.deepEqual(Object.keys(MINI_CHARTS).sort(), NOW);
  assert.equal(REPORT_AREA["people-roles"], "programs");
  assert.equal(REPORT_AREA["funder-pipeline"], "grants");
  assert.equal(REPORT_AREA["funder-reports"], "grants");
  for (const k of ["receipts-due", "statement-of-activities", "functional-expense"]) assert.equal(REPORT_AREA[k], "money");
  // The screen lists what the API lists (Demographics only for those who may see sensitive fields: API rule).
  assert.match(page, /withParams\(listReportCatalogue\)/);
  assert.match(dash, /catalogue\.filter\(\(r\) => areaOfReport\(r\) === area\)/, "an area's reports on its dashboard");
  assert.match(dash, /catalogue\.filter\(\(r\) => areaOfReport\(r\) === a && match\(r\)\)/, "All reports, by area");
});

test("L1-L5: the list, its error, the Board summary link, picking a report", () => {
  assert.match(page, /describeError\(err, 'the report list'\)/);
  assert.match(page, /programReportsEnabled && cat\?\.boardSummary !== false \? screenRoute\('hestia', 'board-summary'\)/);
  assert.match(dash, /Board summary \(one page, printable\)/);
  assert.match(dash, /Board summary \(one page\)/);
  assert.match(page, /<Link to=\{boardSummaryTo\}[^>]*>\s*Board summary\s*<\/Link>/);
  const choose = page.slice(page.indexOf("const choose = useCallback"), page.indexOf("}, [slicers.county]);"));
  for (const s of ["setActive(key);", "initialFilters(defs)", "setResult(null);", "setRunError(null);"]) assert.ok(choose.includes(s), s);
  assert.match(page, /el\.scrollIntoView\(\{ block: 'start', behavior: 'smooth' \}\)/);
  assert.match(page, /lg:sticky lg:top-20 lg:max-h-\[calc\(100vh-6rem\)\] lg:self-start lg:overflow-y-auto/);
});

test("F1-F6: every filter kind, typed words, older reports' dropdowns, the words, Back to the defaults", () => {
  assert.match(page, /if \(def\.type === 'choice'\)/);
  assert.match(page, /if \(def\.type === 'lookup'\)/);
  assert.match(page, /<option value="">\{def\.emptyLabel \?\? 'Any'\}<\/option>/);
  assert.match(page, /value && !options\.some\(\(o\) => o\.value === value\) && <option value=\{value\}>\{humanizeValue\(value\)\}<\/option>/);
  assert.match(page, /if \(def\.type === 'text'\) return <TypedFilter/);
  assert.match(page, /type="date"/);
  assert.match(page, /setTimeout\(\(\) => onChange\(text\), 400\)/);
  assert.match(page, /withParams\(\(p\) => reportFilters\(p, key\)\)/);
  assert.match(page, /type: 'text', emptyLabel: 'Any', default: null/, "typed boxes when the choices cannot be read");
  assert.match(page, /lineKind: 'Revenue or expense'/);
  assert.match(page, /CHOICE_CONTROL = CONTROL\.replace\('w-44', 'w-auto min-w-\[11rem\] max-w-full'\)/);
  assert.match(page, /!filtersAtDefaults\(defs, filters\) && \(\s*<Button onClick=\{\(\) => setFilters\(initialFilters\(defs\)\)\}>Back to the defaults<\/Button>/);
});

test("T1-T11: running, refusal, count, limit, notes, summary, empty, table, totals, basis, scrolling", () => {
  assert.match(page, />Running…<\/div>/);
  /* 17 Nov 2026 (D-HESTIA-OFF-FEATURE-RED-ALERT): a refusal keeps its amber box in the report's own card;
     "this feature is turned off" and "not in your plan" are said in the same place in ordinary ink. */
  assert.match(page, /runError \? \(\s*<div data-report-notice=\{runInfo \? 'information' : 'refused'\}[\s\S]{0,260}: 'rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800'\}>\{runError\}<\/div>/);
  assert.match(page, /title=\{!running && result && result\.rowCount > 0 \? `\$\{result\.rowCount\.toLocaleString\(\)\} row/);
  assert.match(page, /Generated \{new Date\(result\.generatedAt\)\.toLocaleString\(\)\}/);
  assert.match(page, /This report hit the row limit and is showing a partial result\. Narrow it with a filter\./);
  assert.match(page, /const inShort = result \? \(program \? result\.summary \?\? \[\] : result\.notes \?\? \[\]\) : \[\];/, "notes (view) and summary (program) in In short");
  assert.match(page, /result\?\.emptyMessage \?\? 'No rows for this report yet\.'/);
  assert.match(page, /programCellText\(c\.kind, row\[c\.key\]\) \|\| <span className="text-slate-400">—<\/span>/);
  assert.match(page, /const PILL_COLUMNS = new Set\(\['lapse_status', 'pipeline_stage', 'restriction_class'\]\);/);
  assert.match(page, /program && isTotalRow\(row\) \? 'font-semibold' : ''/);
  assert.match(page, /\{totals\[i\]\}/);
  assert.match(page, /How this is counted<\/h3>/);
  assert.match(page, /overflow-x-auto/);
});

test("X1, E1: export and scheduled emails are the same components, unchanged", () => {
  assert.match(page, /<ForgeReportDownloads\s+reportKey=\{downloads\.report\.key\}\s+filters=\{filters\}\s+subject="this report"\s+disabled=\{downloads\.disabled\}/);
  assert.match(page, /const downloads = heldDownloadsState\(\{ result, lastLoaded, active, running \}\);/);
  assert.match(page, /<ForgeReportSchedules\s+reportKey=\{activeReport\.key\}\s+reportTitle=\{activeReport\.title\}\s+filters=\{kept\}\s+filterLabel=\{filterLabel\}\s+describeFilters=\{describeKept\}/);
  assert.match(page, /const scheduleOn = featuresLoaded && featureOn\(features, 'report_email'\);/, "only while the feature is on");
  assert.match(page, /scheduleFilters\(defs, filters\)/);
  for (const s of ["Email this report on a schedule", "Run now", "Change", "Stop"]) assert.ok(sched.includes(s), s);
});

test("B1: the Board summary keeps its page, PDF, Print and Back", () => {
  for (const s of ["Download PDF", "window.print()", "back={{ to: screenRoute('hestia', 'reports'), label: 'Back to Reports' }}", "How these are counted", "{s.off &&"]) {
    assert.ok(board.includes(s), s);
  }
});

test("N1-N3: board members' Reports setting, Scheduled emails from every dashboard", () => {
  assert.match(roles, /<ForgeBoardReportsSetting \/>/);
  assert.match(api, /'\/forge\/access\/board-reports', \{ method: 'PUT', body: \{ hidden \} \}/);
  assert.match(page, /<Button onClick=\{\(\) => setSchedulesOpen\(true\)\}>Scheduled emails<\/Button>/);
  assert.match(dash, /withParams\(\(p\) => listReportSchedules\(p\)\)/);
  assert.match(rules, /FORGE_GREEN = '#27AE7A'/);
});
