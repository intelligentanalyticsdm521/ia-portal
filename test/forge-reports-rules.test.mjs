// HESTIA Reports redesign (approved 13 Nov 2026): the pure rules of the new
// screen (src/pages/forge/forgeReportsRules.ts) and of the board setting.
//
//   tabs       Overview first, the four areas, All reports
//   numbers    a KPI reads in its own kind; its change says up or down and
//              whether that is good, in words; a feature off says so instead
//   small chart on a full report, drawn from the rows the table shows; a
//              total line never drawn as a bar
//   table      search and sort keep a report's total line out of the match
//              and at the end
//   slicers    clicking the same bar twice clears it
//   colors     FORGE Build Green leads; the dark anchor is never a series
//   board      unticking a box adds it to the unticked list, ticking removes it
//
// MUTATION-TESTED: kpiChange ignoring `up` (a rise always "good")
//   -> "a rise in reports past due is bad news".
import test from "node:test";
import assert from "node:assert/strict";

const R = await import("../src/pages/forge/forgeReportsRules.ts");

test("tabs in the approved order", () => {
  assert.deepEqual(R.REPORT_TABS.map((t) => t.label), ["Overview", "Programs", "Fundraising", "Grants", "Money & compliance", "All reports"]);
  assert.equal(R.isTabKey("grants"), true);
  assert.equal(R.isTabKey("constructor"), false);
  assert.equal(R.areaOfReport({ key: "lybunt-sybunt" }), "fundraising");
  assert.equal(R.areaOfReport({ key: "x", area: "grants" }), "grants");
});

test("figures read in their own kind", () => {
  assert.equal(R.formatValue(136250, "money"), "$136K");
  assert.equal(R.formatValue(136250, "money", true), "$136,250");
  assert.equal(R.formatValue(81, "percent"), "81%");
  assert.equal(R.formatValue(3346, "hours"), "3.3K hrs");
  assert.equal(R.formatValue(784, "count"), "784");
  assert.equal(R.formatValue(null, "money"), "—");
});

// D-HESTIA-REPORT-HOURS-ROUNDED (HESTIA job walk, 20 Nov 2026): one volunteer gave 3.5 hours; the
// Reports tiles said "4 hrs" and the Volunteer hours chart bars said 4 while the table, the Overview
// tile and the volunteer's Hours tab said 3.5. A small figure keeps its tenth; money still rounds.
test("a small hours or count figure keeps its tenth, never rounded up for a funder", () => {
  assert.equal(R.formatValue(3.5, "hours"), "3.5 hrs");
  assert.equal(R.formatValue(12, "hours"), "12 hrs");
  assert.equal(R.formatValue(3.5, "count"), "3.5", "the full report's small chart draws hours as a count");
  assert.equal(R.formatValue(784, "count"), "784");
  assert.equal(R.formatValue(450.5, "money"), "$451", "money tiles stay whole dollars");
  assert.equal(R.formatValue(3346, "hours"), "3.3K hrs");
});

const K = (o) => ({ key: "k", label: "K", format: "count", value: 10, compare: 8, up: true, spark: null, note: null, report: null, off: null, tip: null, ...o });

test("a change says which way and whether it is good", () => {
  assert.deepEqual(R.kpiChange(K({ value: 114, compare: 100 }), "same time last year"), { text: "▲ 14% vs same time last year", tone: "good" });
  assert.deepEqual(R.kpiChange(K({ value: 81, compare: 79, format: "percent" }), "same time last year"), { text: "▲ 2 pts vs same time last year", tone: "good" });
  assert.equal(R.kpiChange(K({ value: 5, compare: null }), "previous period").text, "No figure to compare with previous period");
});

test("a rise in reports past due is bad news", () => {
  assert.equal(R.kpiChange(K({ value: 3, compare: 1, up: false }), "previous period").tone, "bad");
});

test("a feature that is off, or a note, is said instead of a change", () => {
  assert.deepEqual(R.kpiChange(K({ off: "Volunteer hours are turned off for your organization." }), "x"), { text: "Volunteer hours are turned off for your organization.", tone: null });
  assert.equal(R.kpiChange(K({ note: "Awarded, not yet received, today" }), "x").text, "Awarded, not yet received, today");
});

test("the small chart is drawn from the table's rows, never a total line", () => {
  const rows = [
    { period_start: "2026-10-01", county: "Polk", people_served: 6 },
    { period_start: "2026-10-01", county: "Dallas", people_served: 2 },
    { period_start: "2026-11-01", county: "Polk", people_served: 7 },
    { period_start: "2026-11-01", county: "Dallas", people_served: 3 },
    { period_start: "2026-11-01", county: "All counties", people_served: 10, is_total: true },
  ];
  const m = R.miniChart("people-served", rows, (_k, v) => String(v), () => "count");
  assert.equal(m.kind, "bars");
  assert.deepEqual(m.items, [{ label: "Polk", value: 7 }, { label: "Dallas", value: 3 }], "the latest period only, no total line");
  const lyb = R.miniChart("lybunt-sybunt", [{ lapse_status: "LYBUNT" }, { lapse_status: "LYBUNT" }, { lapse_status: "SYBUNT" }], (_k, v) => (v === "LYBUNT" ? "Gave last year" : String(v)), () => "text");
  assert.deepEqual(lyb.items, [{ label: "Gave last year", value: 2 }, { label: "SYBUNT", value: 1 }], "codes in the table's own words");
  assert.equal(R.miniChart("nope", rows, String, () => undefined), null);
  assert.equal(R.miniChart("gift-size", [], String, () => "money"), null);
});

test("a report cut at its row limit charts the server's counts over all of it (15 Nov 2026)", () => {
  // People by role, 1,268 people, the table cut at 1,000: the rows alone said Donor 523 of 657.
  const shown = [{ roles: "Donor" }, { roles: "Donor" }, { roles: "Client" }];
  const counts = { column: "roles", items: [{ value: "Client", count: 552 }, { value: "Donor", count: 657 }, { value: "Donor, Client", count: 16 }] };
  const m = R.miniChart("people-roles", shown, (_k, v) => String(v), () => "text", counts);
  assert.deepEqual(m.items, [{ label: "Donor", value: 657 }, { label: "Client", value: 552 }, { label: "Donor, Client", value: 16 }]);
  const lyb = R.miniChart("lybunt-sybunt", [], (_k, v) => (v === "LYBUNT" ? "Gave last year" : String(v)), () => "text", { column: "lapse_status", items: [{ value: "LYBUNT", count: 1200 }] });
  assert.deepEqual(lyb.items, [{ label: "Gave last year", value: 1200 }], "codes in the table's own words");
  // Not cut (no counts) or counts for another column: the rows, as before.
  assert.deepEqual(R.miniChart("people-roles", shown, (_k, v) => String(v), () => "text", null).items, [{ label: "Donor", value: 2 }, { label: "Client", value: 1 }]);
  assert.deepEqual(R.miniChart("people-roles", shown, (_k, v) => String(v), () => "text", { column: "other", items: [] }).items, [{ label: "Donor", value: 2 }, { label: "Client", value: 1 }]);
});

test("a column's label stays in its own band: ranges shorten before anything is cut (15 Nov 2026)", async () => {
  // "Who we serve, by age" on a narrow card: "18 to 24" ran into "25 to 34".
  const { columnLabel } = await import("../src/pages/forge/ForgeReportCharts.tsx");
  assert.equal(columnLabel("18 to 24", 80), "18 to 24", "room enough: the words");
  assert.equal(columnLabel("18 to 24", 27), "18-24");
  assert.equal(columnLabel("65 and over", 27), "65+");
  assert.ok(columnLabel("Grocery support", 27).length * 6.2 <= 27 + 6.2, "anything else is cut to its band");
});

test("search and sort leave a total line out of the match and at the end", () => {
  const rows = [{ n: "b", v: 2 }, { n: "a", v: 10 }, { n: "Total", v: 12, is_total: true }];
  assert.deepEqual(R.sortRows(rows, "v", -1).map((r) => r.n), ["a", "b", "Total"]);
  assert.deepEqual(R.sortRows(rows, "n", 1).map((r) => r.n), ["a", "b", "Total"]);
  assert.deepEqual(R.searchRows(rows, "tot", (r) => r.n), []);
  assert.deepEqual(R.searchRows(rows, "", (r) => r.n), rows);
});

test("clicking the same bar twice clears it", () => {
  const s = R.sliceBy(R.DEFAULT_SLICERS, "county", "Polk");
  assert.equal(s.county, "Polk");
  assert.equal(R.sliceBy(s, "county", "Polk").county, "");
});

test("FORGE green leads the charts; the dark anchor is a surface, never a series", () => {
  assert.equal(R.FORGE_GREEN, "#27AE7A");
  assert.match(R.REPORT_TOKENS_CSS, /--fr-d1:#27AE7A/);
  const series = R.REPORT_TOKENS_CSS.match(/--fr-d\d:[^;]+/g).join(" ");
  assert.ok(!series.includes("#1A3A2E"), "never a chart color");
  assert.match(R.REPORT_TOKENS_CSS, /--fr-anchor:#1A3A2E/);
});

test("the board setting: unticking adds, ticking removes", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeBoardReportsSetting.tsx", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("export function toggleHidden"), src.indexOf("export function ForgeBoardReportsSetting"));
  const toggleHidden = new Function(`${body.replace("export function toggleHidden(hidden: string[], key: string, on: boolean): string[]", "return function (hidden, key, on)")}`)();
  assert.deepEqual(toggleHidden([], "lybunt-sybunt", false), ["lybunt-sybunt"]);
  assert.deepEqual(toggleHidden(["lybunt-sybunt", "area:grants"], "lybunt-sybunt", true), ["area:grants"]);
  assert.match(src, /disabled=\{r\.locked \|\| !a\.shown \|\| state\.saving\}/, "Demographics (locked) cannot be ticked; an unticked area's reports wait for it");
  assert.match(src, /setState\(\{ saved: 'Saved\.' \}\)/);
});

/* Found clicking, 13 Nov 2026 (lead, 1366x768, Overview): "$350" and "$690",
   the two lines' end labels, drew on top of each other. */
test("line end labels never overlap, keep their order, and stay inside the chart", () => {
  assert.deepEqual(R.spreadLabels([100, 104], 12, 10, 200), [100, 112]);
  assert.deepEqual(R.spreadLabels([104, 100], 12, 10, 200), [112, 100], "order kept by height, results in the order given");
  assert.deepEqual(R.spreadLabels([50, 150], 12, 10, 200), [50, 150], "far apart: untouched");
  const pinned = R.spreadLabels([198, 199, 200], 12, 10, 200);
  assert.deepEqual(pinned, [176, 188, 200], "pushed back up from the bottom");
  const ys = R.spreadLabels([60, 61, 62, 63], 12, 10, 200).sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i += 1) assert.ok(ys[i] - ys[i - 1] >= 12);
});

/* Found clicking, 13 Nov 2026 (lead, 1366x768 and 1280x720): the dashboard's
   second chart row ran below the fold. The dashboard is sized to what is left
   of the window; it must never be forced taller than that at 720 px high.
   Measured then: the dashboard started 268 px down; the tab row (48) and the
   subtitle (24) now leave the space above it, so it starts about 196 px down. */
test("one screen at 1280x720 and 1366x768: the dashboard is never forced past the fold", async () => {
  const fs = await import("node:fs");
  const dash = fs.readFileSync(new URL("../src/pages/forge/ForgeReportsDashboard.tsx", import.meta.url), "utf8");
  const page = fs.readFileSync(new URL("../src/pages/forge/ForgeReportsPage.tsx", import.meta.url), "utf8");
  const min = Number(/export const FIT_MIN_HEIGHT = (\d+);/.exec(dash)[1]);
  for (const h of [720, 768]) assert.ok(min <= h - 196 - 16, `at ${h} px high the dashboard may be at most ${h - 212} px; it is never forced to ${min}`);
  assert.match(dash, /function useFitHeight\(min = FIT_MIN_HEIGHT\)/);
  assert.match(dash, /setH\(Math\.max\(min, window\.innerHeight - top - 16\)\)/, "sized to the rest of the window");
  const header = page.slice(page.indexOf("const header = ("), page.indexOf("return (", page.indexOf("const header = (")));
  assert.match(header, /<ReportTabs tab=\{tab\}/, "the tabs share the header row");
  assert.match(page, /subtitle=\{tab === 'all' \? 'Every report, one click to the full table\.' : undefined\}/, "no subtitle line on a dashboard");
  assert.match(dash, /grid min-h-0 flex-1 grid-cols-12 grid-rows-2 gap-2/, "both chart rows share the height left");
});

/* Found clicking, 13 Nov 2026 (lead, 1280x720): the Overview donut's legend
   read "Gif…", "Gra…"; the Grant pipeline's middle bar read "d, not re". */
test("chart names wrap onto a second line instead of being cut", () => {
  assert.deepEqual(R.wrapLabel("Grants received", 70), ["Grants", "received"]);
  assert.deepEqual(R.wrapLabel("Running the office", 70), ["Running the", "office"]);
  assert.deepEqual(R.wrapLabel("Individuals", 200), ["Individuals"]);
  for (const l of R.wrapLabel("Awarded, not received yet from the funder", 60)) assert.ok(l.length <= Math.floor(60 / R.CHAR_PX));
});

test("the funnel's names sit in their own column, the donut's legend wraps", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeReportCharts.tsx", import.meta.url), "utf8");
  const funnel = src.slice(src.indexOf("export function Funnel"), src.indexOf("export function Goal"));
  assert.match(funnel, /<T x=\{0\} y=\{yy \+ bh \/ 2 \+ 4\} fill="var\(--fr-slate\)" size=\{11\.5\}>\{clip\(s\.label, lw - 6\)\}<\/T>/, "a name never inside a bar");
  assert.match(funnel, /const lw = Math\.min\(160, W \* 0\.45\);/, "room for \"Awarded, not received\" (about 130 px)");
  assert.doesNotMatch(funnel, /clip\(s\.label, Math\.max\(w/, "a name never clipped to its bar's width");
  const donut = src.slice(src.indexOf("export function Donut"), src.indexOf("export function Funnel"));
  assert.match(donut, /wrapLabel\(p\.label, textPx\)/);
  assert.doesNotMatch(donut, /clip\(p\.label/);
});
