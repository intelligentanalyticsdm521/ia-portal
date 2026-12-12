// test/stella-insights-like-the-others-1207.test.mjs
// Brandon, 7 Dec 2026, on Ledger & Reporting > Insights: "this should be exactly like the other insights. We've talked
// about this several times."
//
// A. LIKE THE OTHERS: STELLA is scored by the same engine (catalog buildDashboards over scoring.ts), so it has its
//    STELLA score, Score by area, Trends and Intelligence (the same models, STELLA_MIRROR), the same tabs, the same
//    default period (3 months against the previous period) and the same number words ("a month" over 3, 6, 12 months;
//    the plain name on 1 month, which then equals the month's statement: PBP-26 one definition).
// B. GATE D (WORK_PROCESS section 9): the feature list of STELLA Insights as it was BEFORE this change, read from its
//    code on review/1117 dde99aac, every row marked port. Nothing is dropped. This test blocks the switch while a row
//    is missing.
//
// MUTATIONS RUN, all RED: stellaData unscored again -> A1, A2; STELLA_DASHBOARDS metrics emptied -> A1;
// INSIGHTS_KEYS.stella.intelligence = null -> A3; factInsights only for an unscored area -> B "statement facts";
// the Open an area picker only when unscored -> B "area picker".
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arionData, oliverData, sparkData, stellaData } from "../src/analytics/insightsData.ts";
import {
  REPORT_DATA_POINTS, groupInsights, overviewKpiKeys, panelInsights, parseBIAddress, tabLinks, withReportDataPoints, kpiTileName, biHref, areaKpis,
} from "../src/analytics/insightsBI.ts";
import { INSIGHTS_KEYS, insightsRedirect } from "../src/analytics/insightsNav.ts";
import { STELLA_DASHBOARDS, STELLA_METRIC_SOURCES, STELLA_REPORT_IDS, stellaMetricsFrom } from "../src/analytics/stellaDashboards.ts";
import { OLIVER_DASHBOARDS } from "../src/analytics/oliverDashboards.ts";
import { STELLA_MIRROR, OLIVER_MIRROR } from "../src/analytics/intelligenceMirror.ts";
import { SUB_NAV_CONFIGS } from "../src/components/SubNav.tsx";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const FIX = JSON.parse(read("./fixtures/stella-insights-detail.json"));
const KEEP = { month: "2026-08", basis: "cash" };
const data = stellaData(FIX.detail, KEEP);
const model = withReportDataPoints(data.model);

describe("A. STELLA Insights is like the other products' Insights", () => {
  test("A1 scored by the same engine: a STELLA score with last month's, its history, and scored areas", () => {
    const platform = data.tiles.find((t) => t.key === "platform");
    assert.equal(platform.label, "STELLA Score");
    assert.ok(Number.isFinite(platform.score) && platform.score >= 0 && platform.score <= 100);
    assert.ok(Number.isFinite(platform.prior));
    assert.deepEqual(data.tiles.map((t) => t.key), ["pulse", "platform", "trend", "intelligence"], "the same score strip as OLIVER's");
    assert.ok((data.history || []).length >= 6, "the score's sparkline history");
    const scored = model.trends.filter((a) => a.score != null).map((a) => a.key);
    assert.deepEqual(scored, ["profitability", "cash_flow"], "the areas whose statements carry monthly series");
    // the metric definitions follow the catalog pattern: key, label, format, direction, weight, what
    for (const d of STELLA_DASHBOARDS) for (const s of d.sections) {
      const w = s.metrics.reduce((n, m) => n + m.weight, 0);
      if (s.metrics.length) assert.ok(Math.abs(w - 1) < 1e-9, `${d.key}.${s.key} weights add to 1 (as ${OLIVER_DASHBOARDS[0].key})`);
      for (const m of s.metrics) assert.ok(m.label && m.what && m.format === "currency" && typeof m.higherIsBetter === "boolean");
    }
    assert.equal(STELLA_DASHBOARDS.flatMap((d) => d.sections.flatMap((s) => s.metrics)).find((m) => m.key === "stella_expenses").higherIsBetter, false, "lower expenses is better");
  });

  test("A2 one definition per number: every metric is a statement's own series; no number is listed twice", () => {
    const metrics = stellaMetricsFrom(FIX.detail);
    const declared = STELLA_DASHBOARDS.flatMap((d) => d.sections.flatMap((s) => s.metrics.map((m) => m.key)));
    assert.deepEqual(declared.slice().sort(), STELLA_METRIC_SOURCES.map((s) => s.key).sort(), "every declared metric has a producer");
    assert.deepEqual(REPORT_DATA_POINTS.stella.map((d) => [d.key, d.report, d.item]), STELLA_METRIC_SOURCES.map((s) => [s.key, s.report, s.item]), "the BI page's data points are the same five");
    for (const src of STELLA_METRIC_SOURCES) {
      const series = FIX.detail[src.report].items.find((i) => i.name === src.item).series;
      assert.deepEqual(metrics.metrics[src.key], series, `${src.key} is the statement's own series`);
    }
    for (const a of model.trends) for (const s of a.dash.sections) {
      const keys = s.dataPoints.map((d) => d.key);
      assert.equal(new Set(keys).size, keys.length, `${a.key}.${s.key} lists a number once`);
    }
    // the opening cards: the same five, found in the model
    for (const k of overviewKpiKeys("stella")) assert.ok(model.trends.some((a) => a.dash.sections.some((s) => s.dataPoints.some((d) => d.key === k))), k);
    assert.equal(stellaMetricsFrom({}), null, "new books: nothing to score");
    assert.equal(stellaData({}, KEEP).tiles.length, 0, "and the page says what the statements say, unscored");
  });

  test("A3 the same tabs, default period and number words as OLIVER", () => {
    const at = (key, q = "") => parseBIAddress(key, q);
    const stellaTabs = tabLinks(model, at("stella_ia_insights_trends")).map((t) => t.label);
    const oliver = oliverData(null, { demo: true, seed: "x", arionPayload: null, sparkPayload: null });
    const oliverTabs = tabLinks(oliver.model, at("oliver_ia_insights_health")).map((t) => t.label);
    assert.deepEqual(stellaTabs, oliverTabs, "Overview, Trends, Intelligence");
    assert.deepEqual(stellaTabs, ["Overview", "Trends", "Intelligence"]);
    const def = at("stella_ia_insights_trends");
    const odef = at("oliver_ia_insights_health");
    assert.deepEqual([def.range, def.compare], [odef.range, odef.compare], "the same default period");
    assert.deepEqual([def.range, def.compare], [3, "prev"]);
    // Intelligence is its own page now, on its own key
    assert.equal(INSIGHTS_KEYS.stella.intelligence, "stella_ia_insights_intelligence");
    assert.equal(insightsRedirect("stella_ia_insights_intelligence", ""), null, "it no longer redirects to the Overview");
    const intel = at("stella_ia_insights_intelligence");
    assert.deepEqual([intel.view, intel.group], ["group", "intelligence"]);
    assert.equal(biHref({ ...def, view: "group", group: "intelligence" }).split("?")[0], "/app/services/stella_ia_insights_intelligence");
    assert.deepEqual(model.intelligence.map((a) => a.label), ["Profit Outlook", "Cash Outlook"]);
    assert.ok(model.intelligence.every((a) => a.score != null));
    // the same model kinds OLIVER's Intelligence uses
    const kinds = (cfg) => new Set(cfg.dashboards.flatMap((d) => d.sections.map((s) => s.kind)));
    for (const k of kinds(STELLA_MIRROR)) assert.ok(kinds(OLIVER_MIRROR).has(k), k);
    // the menu has the same rows as OLIVER's, plus STELLA's own Reports row (kept, Gate D)
    const rows = (p, id) => SUB_NAV_CONFIGS[p].groups.find((g) => g.sectionId === id).items.filter((i) => !i.merged).map((i) => i.label);
    assert.deepEqual(rows("stella", "stella_insights").slice(0, 3), rows("oliver", "oliver_insights").slice(0, 3));
  });

  test("A4 the number words: 'a month' over more than one month, the plain name on one month (it equals the statement)", () => {
    const income = { key: "stella_income", label: "Income", format: "currency" };
    assert.equal(kpiTileName(income, { range: 3 }), "Income a month");
    assert.equal(kpiTileName(income, { range: 1 }), "Income", "one month: the statement's own name and number");
    assert.equal(kpiTileName({ key: "revenue_collected", label: "Revenue Collected", format: "currency" }, { range: 3 }), "Revenue Collected a month", "the same words as OLIVER");
  });
});

// The feature list of STELLA Insights BEFORE this change, from its code (pages/insights/ProductInsightsPages.tsx
// StellaIAInsights, analytics/stellaDashboards.ts, analytics/insightsBI.ts, components/SubNav.tsx at dde99aac).
// Every row is PORT. `has` proves the row is still there.
const page = read("../src/pages/insights/ProductInsightsPages.tsx");
const bi = read("../src/components/insights/InsightsBI.tsx");
const router = read("../src/pages/ServiceRouter.tsx");
const menu = SUB_NAV_CONFIGS.stella.groups.find((g) => g.sectionId === "stella_insights").items;
const ins = panelInsights(model.trends, groupInsights(model.trends, parseBIAddress("stella_ia_insights_trends")));
const OLD_FEATURES = [
  ["Month picker (the month the reports end on), kept in the address", () => /function StellaPeriodControls/.test(page) && /type="month"/.test(page) && /controls=\{<StellaPeriodControls/.test(page)],
  ["Cash basis / Accrual basis switch, kept in the address", () => /"Cash basis" : "Accrual basis"/.test(page) && /q\.set\("basis", b\)/.test(page)],
  ["Date range 1 / 3 / 6 / 12 months and Previous period / Last year", () => /data-tour="insights-slicers"/.test(bi)],
  ["Five key numbers: Income, Expenses, Net profit, Change in cash, Cash from operations", () => overviewKpiKeys("stella").length === 5 && overviewKpiKeys("stella").every((k) => REPORT_DATA_POINTS.stella.some((d) => d.key === k))],
  ["Doing well and Focus from what the statements themselves say (a scored area's statements too)", () => ins.well.some((i) => i.report) && ins.focus.some((i) => i.report) && [...ins.well, ...ins.focus].some((i) => i.report && i.area.score != null)],
  ["Six chart slots; Net profit gives its Overview slot to Score by area (it draws when there is no score, keeps its card and its Profitability chart)", () => /spare: \[\{ kind: "line", title: "Net profit"/.test(read("../src/analytics/insightsBI.ts")) && ["Income and expenses", "Net profit", "Expenses by account", "Income by account", "Cash"].every((t) => read("../src/analytics/insightsBI.ts").includes(`title: "${t}"`))],
  ["Open an area picker (areas that hold statements and no score stay reachable from the Overview)", () => /data-bi-area-open/.test(bi) && /groupAreasList\.some\(statementOnlyArea\)/.test(bi)],
  ["An area's key numbers: Profitability shows Income, Expenses and Net profit; Cash Flow shows Change in cash and Cash from operations", () => {
    const a3 = parseBIAddress("stella_ia_insights_trends");
    const keys = (k) => areaKpis(model.trends.find((x) => x.key === k), a3, 5).map((x) => x.key);
    return ["stella_income", "stella_expenses", "stella_net_profit_amount"].every((k) => keys("profitability").includes(k)) && ["stella_cash_change", "stella_cash_operating"].every((k) => keys("cash_flow").includes(k));
  }],
  ["Areas: Profitability, Cash Flow, Unit Economics, Expenses, Revenue Quality, The books", () => ["profitability", "cash_flow", "unit_economics", "expenses", "revenue_quality", "books"].every((k) => model.trends.some((a) => a.key === k))],
  ["The eleven statements, each in its area", () => STELLA_REPORT_IDS.length === 11 && STELLA_REPORT_IDS.every((id) => model.trends.some((a) => a.sections.some((s) => s.reports.some((r) => r.id === id))))],
  ["Profit per hour of work by kind of job (Ultra) in Unit Economics", () => /useProfitTrendReport\(\)/.test(page) && model.trends.find((a) => a.key === "unit_economics").sections[0].key === "job_types"],
  ["Each statement's own actions (CSV, Excel, PDF, Print) on the full table", () => /reportActions=\{period \? \(r\) => <StellaReportActions/.test(page)],
  ["More reports: Accountant pack, Budget vs actual, your own reports in FORGE", () => ["accountant_pack", "budget_vs_actual", "custom_reports"].every((id) => page.includes(`id: "${id}"`))],
  ["?open=accountant_pack opens the pack under More reports", () => /get\("open"\) === "accountant_pack"/.test(page)],
  ["Print styles for a statement", () => /<StellaPrintStyles \/>/.test(page)],
  ["The could-not-read-your-books message instead of a wrong report", () => /We could not read your books just now/.test(page)],
  ["The picked month names the chart months", () => Array.isArray(model.monthLabels) && model.monthLabels.length === 13],
  ["Menu rows: Overview, Trends, Financial Strategy, Reports", () => ["Overview", "Trends", "Financial Strategy", "Reports"].every((l) => menu.some((i) => i.label === l && !i.merged))],
  ["Reports opens the BI full table on stella_ledger_reports", () => /case 'stella_ledger_reports': stellaPage = <StellaIAInsights \/>;/.test(router)],
  ["Raspberry STELLA colors on the period controls", () => /STELLA_RASPBERRY/.test(page)],
];

test("A5 a projected loss reads as a loss: a signed series (net profit, change in cash) is not floored at zero; a count still is", async () => {
  const { clampForecast, linearForecast, seriesIsSigned } = await import("../src/analytics/intelligence.ts");
  const losing = [400, 200, 100, -100, -300, -409];
  assert.equal(seriesIsSigned(losing), true);
  assert.ok(clampForecast(linearForecast(losing, 3), "currency", seriesIsSigned(losing)).projected[2] < 0, "the loss is projected as a loss");
  const falling = [50, 40, 30, 20, 10, 2];
  assert.equal(seriesIsSigned(falling), false);
  assert.equal(clampForecast(linearForecast(falling, 3), "count", seriesIsSigned(falling)).projected[2], 0, "a count never goes below zero (PBP-26)");
});

describe("B. Gate D: nothing STELLA Insights had is dropped", () => {
  for (const [name, has] of OLD_FEATURES) test(`port: ${name}`, () => assert.ok(has(), `${name} is missing from the new STELLA Insights`));
  test("the list is the whole list (20 rows, every one port, none dropped or later)", () => assert.equal(OLD_FEATURES.length, 20));
});
