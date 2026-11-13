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
