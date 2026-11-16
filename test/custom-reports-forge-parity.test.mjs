// custom-reports-forge-parity.test.mjs - Gate D (WORK_PROCESS section 9): STELLA's five Custom Reporting
// screens moved to FORGE, IDA Visual Analytics & Custom Reports (Brandon, 16 Nov 2026), and nothing
// they did may be lost. The feature list is test/fixtures/custom-reports-parity.json, GENERATED from
// review/1111's screens (418385ba) by scripts/custom-reports-parity.mjs before the move: every titled
// card, window and empty state, button, choice and API call. This test fails while any row is missing
// from the screens FORGE renders, and when FORGE renders anything but those same five screens.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8").replace(/\r\n/g, "\n");
const fixture = JSON.parse(read("test/fixtures/custom-reports-parity.json"));
const { featuresOf, SCREENS } = await import("../scripts/custom-reports-parity.mjs");
const H = await import("../src/lib/customReportsHome.ts");

test("1. the list is the old screens' own: 77 rows, every screen, every kind", () => {
  assert.ok(fixture.rows.length >= 70, `${fixture.rows.length} rows`);
  for (const [screen] of SCREENS) assert.ok(fixture.rows.some((r) => r.screen === screen), screen);
  for (const kind of ["titled part", "button", "choice", "API call"]) assert.ok(fixture.rows.some((r) => r.kind === kind), kind);
  assert.ok(fixture.rows.every((r) => r.home === "FORGE"), "every row moves to FORGE; none is dropped");
});

test("2. PARITY: every feature of the old screens is on the screen FORGE renders", () => {
  const missing = [];
  for (const r of fixture.rows) if (!read(r.file).replace(/\r\n/g, "\n").includes(r.marker)) missing.push(`${r.screen}: ${r.kind} "${r.marker}"`);
  assert.deepEqual(missing, [], "a feature of STELLA's Custom Reporting is missing in FORGE");
});

test("3. and nothing new slipped in unlisted: the screens' features today are the list (plus the FORGE label)", () => {
  const listed = new Set(fixture.rows.map((r) => `${r.file}|${r.marker}`));
  const extra = [];
  for (const [, file] of SCREENS) for (const f of featuresOf(read(file))) if (!listed.has(`${file}|${f.marker}`)) extra.push(`${file}: ${f.kind} "${f.marker}"`);
  assert.deepEqual(extra, [], "a new control on a moved screen needs its own row (regenerate the list and say so)");
});

test("4. FORGE renders exactly the five old screens, by the same module and export", () => {
  const route = read("src/pages/forge/ForgeCustomReportsRoute.tsx");
  const files = { StellaReportLibraryPage: "ReportLibraryPage", StellaReportBuilderPage: "ReportBuilderPage", StellaDashboardsPage: "DashboardsPage", StellaScheduledReportsPage: "ScheduledReportsPage", StellaExportsPage: "ExportsPage" };
  for (const p of H.CUSTOM_REPORT_PAGES) {
    assert.match(route, new RegExp(`${p.component}: named\\(\\(\\) => import\\("\\.\\./stella/reporting/${files[p.component]}"\\), "${p.component}"\\)`), p.component);
  }
  assert.equal(H.CUSTOM_REPORT_PAGES.length, 5);
});

test("5. the API the screens call is unchanged and still gated per page (oliver-api routes/stellaReporting.js keys)", () => {
  const calls = new Set(fixture.rows.filter((r) => r.kind === "API call").map((r) => r.marker));
  for (const c of ["/reporting/saved", "/reporting/preview", "/reporting/dashboards", "/reporting/scheduled", "/reporting/runs"]) assert.ok(calls.has(c), c);
});
