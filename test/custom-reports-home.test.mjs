// custom-reports-home.test.mjs - STELLA's Custom Reporting left STELLA for FORGE, IDA Visual Analytics &
// Custom Reports (Brandon, 16 Nov 2026: "Custom Reporting is also still there that should be removed ...
// the rest goes into IDA Visual Analytics & Custom Reports or whatever we're naming that software";
// A10-2 12 Nov 2026). lib/customReportsHome.ts, components/SubNav.tsx, pages/ServiceRouter.tsx,
// pages/forge/ForgeCustomReportsRoute.tsx, App.tsx.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const H = await import("../src/lib/customReportsHome.ts");
const { SUB_NAV_CONFIGS } = await import("../src/components/SubNav.tsx");

const KEYS = ["stella_report_library", "stella_report_builder", "stella_report_dashboards", "stella_report_scheduled", "stella_report_exports"];

test("1. the name is written in ONE place, and the FORGE menu group says exactly it", () => {
  assert.equal(H.VISUAL_ANALYTICS_NAME, "IDA Visual Analytics & Custom Reports");
  const forge = SUB_NAV_CONFIGS.forge.groups.find((g) => g.sectionId === H.FORGE_REPORTS_SECTION);
  assert.ok(forge, "FORGE has the group");
  assert.equal(forge.label, H.VISUAL_ANALYTICS_NAME, "SubNav's literal (read by the help index) equals the one name");
  assert.equal(forge.softwareKey, "visual_analytics", "its own software (19 Nov 2026): never listed under a client's build such as HESTIA");
  assert.deepEqual(forge.items.map((i) => i.key), KEYS, "the same five keys, in STELLA's order");
  assert.deepEqual(forge.items.map((i) => i.route), H.CUSTOM_REPORT_PAGES.map((p) => H.forgeRoute(p.page)));
  assert.deepEqual(forge.items.map((i) => i.label), ["Report Library", "Report Builder", "Dashboards", "Scheduled Reports", "Exports"]);
});

test("2. STELLA's menu has no Custom Reporting at all; Insights is Overview, Trends and Reports", () => {
  const stella = SUB_NAV_CONFIGS.stella;
  assert.equal(stella.groups.some((g) => g.label === "Custom Reporting" || g.sectionId === "stella_report"), false);
  for (const g of stella.groups) for (const i of g.items) assert.equal(KEYS.includes(i.key), false, `${i.key} left STELLA`);
  const insights = stella.groups.find((g) => g.sectionId === "stella_insights");
  const rows = insights.items.filter((i) => !i.merged);
  // 17 Nov 2026 (named Financial Strategy from the one table on review/1125): Profit plan (IDA Ultra's Profit Analyst, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17) between Trends and Reports.
  // 7 Dec 2026: Intelligence is a row of its own, as on the other products.
  assert.deepEqual(rows.map((i) => i.label), ["Overview", "Trends", "Intelligence", "Financial Strategy", "Reports"]);
  assert.equal(rows[1].route, "/app/services/stella_ia_insights_trends?g=trends");
  assert.equal(rows[2].route, "/app/services/stella_ia_insights_intelligence");
  assert.equal(rows[3].route, "/app/services/stella_ia_insights_books_plan");
  assert.equal(rows[4].route, "/app/services/stella_ledger_reports");
});

test("3. every old STELLA address lands on its FORGE page, keeping the query; other keys untouched", () => {
  assert.equal(H.movedCustomReportTarget("stella_report_builder", "?x=1"), "/app/services/forge/reports/builder?x=1");
  assert.equal(H.movedCustomReportTarget("stella_report_exports", ""), "/app/services/forge/reports/exports");
  assert.equal(H.movedCustomReportTarget("stella_ledger_reports", ""), null, "the statements stay in STELLA");
  assert.equal(H.movedCustomReportTarget(null, ""), null);
  const router = read("pages/ServiceRouter.tsx");
  const wrapper = router.slice(router.indexOf("export function ServiceRouter()"));
  assert.ok(wrapper.indexOf("movedCustomReportTarget(serviceKey") < wrapper.indexOf("<ProductGate"), "moved before STELLA's gates judge it");
  for (const k of KEYS) assert.doesNotMatch(router, new RegExp(`case '${k}'`), `${k} renders no STELLA page`);
});

test("4. the FORGE route: a known page renders, an unknown one lands on the library; the access answer decides the card", () => {
  assert.deepEqual(H.forgeReportsResolve("scheduled"), { action: "render", page: H.pageForKey("stella_report_scheduled") });
  assert.deepEqual(H.forgeReportsResolve("nope"), { action: "redirect", to: "/app/services/forge/reports/library" });
  assert.equal(H.accessView(null, false), "loading");
  assert.equal(H.accessView({ open: true, reason: "grandfathered" }, false), "page");
  assert.equal(H.accessView({ open: false, reason: "coming_soon" }, false), "coming_soon");
  assert.equal(H.accessView(null, true), "page", "an unreadable answer never blanks the page; oliver-api still judges every call");
  const app = read("App.tsx");
  assert.ok(app.indexOf('path="services/forge/reports/:page"') > 0 && app.indexOf('path="services/forge/reports/:page"') < app.indexOf('path="services/forge/:software/*"'), "declared before the software route");
  const route = read("pages/forge/ForgeCustomReportsRoute.tsx");
  assert.match(route, /api\.get<CustomReportsAccess>\("\/reporting\/access"\)/);
  assert.match(route, /<PlanWall serviceKey=\{verdict\.page\.key\}>/);
  assert.doesNotMatch(route, /ProductGate product=\{?"stella"/, "STELLA's product gate no longer applies");
});

test("5. the menu: a deep link opens the FORGE group; its rows lock on their own plan answer, never on FORGE being off", () => {
  assert.equal(H.forgeReportsSection("/app/services/forge/reports/builder"), "forge_reports");
  assert.equal(H.forgeReportsSection("/app/services/forge/hestia/clients"), null);
  const nav = read("components/SubNav.tsx");
  assert.match(nav, /productKey === "forge" && pageForKey\(it\.key\) \? FEATURE_GATING_ENABLED && !pageEntitled\(it\.key, visCtx\)/);
});

test("6. every link to the screens points at FORGE; nothing links to an old STELLA address", () => {
  for (const f of ["pages/stella/stellaDashboard.ts", "lib/automationKnobs.ts", "components/insights/ReportsHubPage.tsx", "pages/stella/reporting/ReportLibraryPage.tsx", "config/serviceCatalog.ts"]) {
    assert.doesNotMatch(read(f), /\/app\/services\/stella_report_/, f);
  }
  assert.equal(H.customReportRoute("stella_report_library"), "/app/services/forge/reports/library");
});
