// test/rest-designs-1129-insights.test.mjs - PBP-26 of the design decisions of 28 Nov 2026
// (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, section 2, class A): "One definition per Insights
// number, whole numbers for counts, no two tiles with one name." FIX flow.
//
// The finding (PAGE_BY_PAGE_2026-12-07 section 5a item 26), seen on the review build as the Summit Lawn owner:
//   (a) STELLA Insights Overview cards "Income $3.3k / Expenses $5.2k / Net profit -$2.0k" beside its own line
//       "income $4,280.47, expenses $8,889.06, net loss $4,608.59";
//   (b) SPARK and ARGUS Intelligence "Leads 67.9, down 25%" beside Overview "Leads Captured up 222%";
//   (c) counts with decimals ("Total Contacts 134.3");
//   (d) two tiles named "Open Rate";
//   (e) Score by product SPARK 69 / OLIVER 60 beside Home's 62 / 66.
//
// THE CAUSES (review/1117 at d5914efd):
//   (a) kpiOf read every number over the date range as windowRead's MEAN (the 13 Nov 2026 rule: over more than
//       one month a card is the monthly average, said only in its hover). The default range is 3 months, so the
//       card was the Sep-Nov average under the name "Income", beside the November statement. Two meanings, one
//       name. Fix: a month's total over more than one month is named "a month" (kpiTileName).
//   (b) intelligenceMirror buildDp: a forecast's number (dp.current) is the straight-line projection 3 months
//       out, written with the default "number" format (67.9), and kpiOf named it plainly; ARGUS's mirror called
//       journey_leads "Leads" where the catalog says "Leads Captured". Fix: "<name> in 3 months", the catalog's
//       name and format.
//   (c) the catalogs wrote counts (contacts_total, emails_sent, unique_opens, impressions, visits ...) as
//       "number", whose fmtValue keeps one decimal, and the window averaged contacts_total, which is a SIZE at
//       each month's end (LUMEN productMetrics: a running count): 134.3 = the mean of three sizes beside
//       Contacts' 156. Fix: "count" (whole numbers), and LEVEL_KEYS read the window's latest month.
//   (d) SPARK Intelligence's tiles are each area's first number: Churn Prediction's is the Open Rate anomaly
//       (this month, 0) and Campaign ROI's the Open Rate forecast (-34.5: an unbounded straight line), both named
//       "Open Rate". Fix: the model's kind in the name, a tile per name (groupKpis, areaKpis), the projection
//       held at 0 to 100 for a rate (clampForecast).
//   (e) productScores drew Cross-Platform Performance's sections: each product's TRENDS roll-up (SPARK 69, its
//       Trends score), while Home's cards (CommandDashboard, healthSummary.demoBusinessPulse) and each product's
//       own Overview show its Score, half Trends and half Intelligence (62). Fix: argusData hands the model the
//       Pulse's own product Scores, the number Home reads; the help line says so.
//
// GATE D (WORK_PROCESS section 9): each changed tile set's feature list was written from its code BEFORE the
// change (review/1117 at d5914efd) and is checked here against the code after it: "kept", "renamed" (same
// feature, its name or its words now say what the number is) or "moved" (same feature, another function).
// Nothing is dropped.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import {
  parseBIAddress, overviewKpiKeys, findDataPoint, kpiOf, kpiTileName, kpiValueWords, kpiWindowLabel, kpiBaseLabel,
  windowSentence, windowRead, groupKpis, areaKpis, productScores, fmtValue, withReportDataPoints, OVERVIEW,
  LEVEL_KEYS, isMonthlyFlow, PRODUCT_SCORE_HELP, modelKindOf,
} from "../src/analytics/insightsBI.ts";
import { INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";
import { stellaData, sparkData, argusData, oliverData, arionData } from "../src/analytics/insightsData.ts";
import { demoBusinessPulse } from "../src/analytics/healthSummary.ts";
import { SPARK_DASHBOARDS, demoSparkMetrics } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";
import { OLIVER_DASHBOARDS, demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";
import { demoOliverDetail } from "../src/analytics/oliverDetail.ts";
import { ARION_DASHBOARDS } from "../src/analytics/arionDashboards.ts";
import { ARGUS_DASHBOARDS } from "../src/analytics/argusDashboards.ts";
import { ARION_MIRROR, SPARK_MIRROR, OLIVER_MIRROR, ARGUS_MIRROR, buildIntelligenceMirror } from "../src/analytics/intelligenceMirror.ts";
import { clampForecast, linearForecast } from "../src/analytics/intelligence.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const has = (rel, s) => read(rel).includes(s);

const BI = "src/analytics/insightsBI.ts";
const VIEW = "src/components/insights/InsightsBI.tsx";
const MIRROR = "src/analytics/intelligenceMirror.ts";
const DATA_TS = "src/analytics/insightsData.ts";

const at = (product, key, search = "") => parseBIAddress(INSIGHTS_KEYS[product][key], search);
const SEED = "pbp-26";
const NOW = new Date(Date.UTC(2026, 9, 15));
const asServed = (p) => ({ source: "prod", metrics: p.metrics, detail: p.detail });
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const SPARK = asServed({ ...demoSparkMetrics(SEED), detail: demoSparkDetail(SEED) });
const OLIVER = asServed({ ...demoOliverMetrics(SEED), detail: demoOliverDetail(SEED) });
const STELLA_FIX = JSON.parse(read("test/fixtures/stella-insights-detail.json"));
const tile = (areas, key, a) => { const h = findDataPoint(areas, key); return h ? kpiOf(h.area, h.section, h.dp, a) : null; };

// ── the page, rendered (react-dom/server, as test/insights-bi.test.mjs does) ──────────────────────────
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const stub = {
  name: "stub-access",
  setup(b) {
    b.onResolve({ filter: /hooks\/useProductAccess$/ }, () => ({ path: "useProductAccess", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export function useProductAccess(){ return { payload: null }; }", loader: "js" }));
  },
};
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      import { InsightsBIView } from "./src/components/insights/InsightsBI.tsx";
      export const render = (props) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ["/"] }, createElement(InsightsBIView, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  plugins: [stub],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const draw = (data, a) => ui.render({ data, address: a, answers: {} });
/** The KPI band's tile names, as drawn (the first span of each data-bi-kpi tile). */
const tileNames = (html) => [...html.matchAll(/data-bi-kpi="(?!score)[^"]*"[^>]*><span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1].replace(/&amp;/g, "&"));

// ── GATE D: the feature lists from review/1117 (d5914efd), before the change ───────────────────────────
describe("Gate D: every tile feature of the changed screens is still there", () => {
  // The KPI tile, drawn on every Insights page of every product (KpiTile in InsightsBI.tsx).
  const TILE = [
    ["name: {k.label}", "renamed: {name} = kpiTileName(k, a)", () => has(VIEW, "const name = kpiTileName(k, a);") && has(VIEW, "<span className={nameCls} style={{ color: SLATE }}>{name}</span>")],
    ["number: kpiShownValue(k, a) (fmtValue; the exact amount for one month), 18 px when longer than 7", "kept", () => has(VIEW, '{k.unmeasured ? "n/a" : kpiShownValue(k, a)}') && has(VIEW, 'kpiShownValue(k, a).length > 7 ? "text-[18px]" : "text-[23px]"')],
    ["sparkline of the last 12 months", "kept", () => has(VIEW, "<Spark data={k.spark} color={color}")],
    ["change line: arrow, deltaText, kpiAgainst", "kept", () => has(VIEW, "{deltaText(k)}</b> {kpiAgainst(k, a)}")],
    ["Not connected yet / Not enough data yet / No change to compare / No change", "kept", () => has(VIEW, '(k.unmeasuredLabel || "Not connected yet")') && has(VIEW, '"No change to compare"') && has(VIEW, '"No change"')],
    ["hover: name | value words | prior | why unmeasured", "renamed: the tile's name first, value words per definition", () => has(VIEW, "tip = `${name}|${kpiValueWords(k, a, k.area?.group === \"intelligence\")}")],
    ["click opens the number's trend", "kept", () => has(VIEW, "onClick: k && !k.unmeasured ? () => setTrend(k) : undefined")],
    ["data-bi-kpi={key}", "kept", () => has(VIEW, 'data-bi-kpi={t.hero ? "score" : t.k?.key}')],
    ["score hero tile (name, score, sparkline, since last month)", "kept", () => has(VIEW, "{t.hero.score ?? \"n/a\"}") && has(VIEW, "since last month</>}")],
    ["phone: two to a row, name on two lines", "kept", () => has(VIEW, 'mode === "phone" ? "grid grid-cols-2 gap-2"') && has(VIEW, "line-clamp-2")],
  ];
  for (const [what, now, check] of TILE) test(`Gate D, KPI tile: ${what} -> ${now}`, () => assert.ok(check(), what));

  // The Overview KPI bands (OVERVIEW[p].kpis), unchanged in keys and order.
  const BANDS = {
    arion: ["gsc_clicks", "ga_sessions", "ga_conversions", "gbp_calls", "psi_mobile_perf"],
    spark: ["leads_new", "leads_qualified", "lead_conversion_rate", "open_rate", "contacts_new"],
    oliver: ["revenue_collected", "outstanding_ar", "jobs_completed", "quote_win_rate", "repeat_rate"],
    stella: ["stella_income", "stella_expenses", "stella_net_profit_amount", "stella_cash_change", "stella_cash_operating"],
    argus: ["journey_impressions", "journey_visits", "journey_leads", "journey_customers", "journey_lead_to_customer"],
  };
  for (const [p, keys] of Object.entries(BANDS)) test(`Gate D, ${p} Overview band: ${keys.join(", ")} -> kept`, () => assert.deepEqual(overviewKpiKeys(p), keys));

  // The Trends / Intelligence summary pages and an area's band.
  const PAGES = [
    ["summary page: score hero, then each area's first number, up to 5", "moved to groupKpis (an area's next number only when the name is already on a tile)", () => has(VIEW, "...groupKpis(groupAreasList, a, 5).map(tileOf)];") && has(VIEW, "{ k: null, hero: { label: `${groupName(g!)} score`")],
    ["area band: first measured number of each section, up to 5; an unscored area adds its others", "kept (the section's next number when the name repeats)", () => /export function areaKpis[\s\S]*?if \(area\.score == null \|\| area\.dash\.sections\.length === 1\)/.test(read(BI))],
    ["Intelligence opportunity tile: 'this month' or MONTH_LABELS (PBP-11)", "kept", () => has(BI, 'MONTH_LABELS[dp.key] || `${common.label} this month`') && has(BI, 'revenue_collected: "Collected this month"')],
    ["Intelligence forecast tile: plain name", "renamed: '<name> in 3 months'", () => has(BI, '=== "forecast" ? `${common.label} in 3 months`')],
    ["Intelligence anomaly tile: plain name", "renamed: '<name> this month'", () => /modelKindOf\(section\) === "forecast" \? `\$\{common\.label\} in 3 months` : MONTH_LABELS/.test(read(BI))],
    ["Intelligence tile hover: '<value> now'", "renamed: 'in 3 months, the model's projection' / 'this month'", () => has(BI, "`${v} in 3 months, the model's projection` : `${v} this month`")],
    ["Intelligence tile number: dp.current (forecast: 3 months out; anomaly, opportunity: this month)", "kept, a projection held at 0 (100 for a rate); a signed number (a loss) keeps its sign, 7 Dec 2026", () => has(MIRROR, "const f = clampForecast(linearForecast(series, 3), format, seriesIsSigned(series));")],
    ["Intelligence note: '<who>: <label> is heading ...'", "kept, with the number's own name (kpiBaseLabel)", () => has(VIEW, "`${who}: ${kpiBaseLabel(k)} is ${ch >= 0")],
    ["trend popup: title, boxes Now / Latest month / '<range>, a month', compare, change", "renamed: the tile's name; In 3 months / This month; kpiWindowLabel", () => has(VIEW, '[modelKindOf(k.section) === "forecast" ? "In 3 months" : "This month"') && has(VIEW, "[[kpiWindowLabel(k, a), fmtValue(k.value, k.format), INK]") && has(VIEW, "</span>{kpiTileName(k, a)}</>}>")],
    ["Doing well / Focus numbers and Biggest changes (kpiOf over the window)", "kept (a size now reads its latest month)", () => has(BI, "const w = windowRead(dp.series, a.range, a.compare, undefined, LEVEL_KEYS.has(dp.key));")],
  ];
  for (const [what, now, check] of PAGES) test(`Gate D, pages: ${what} -> ${now}`, () => assert.ok(check(), what));

  // ARGUS Score by product (Overview visual 1, and the Cross-Platform Performance area's first visual).
  const PRODUCTS = [
    ["title 'Score by product', sub '› opens that product's Insights'", "kept", () => has(BI, '{ kind: "products", title: "Score by product" }') && has(VIEW, `sub: "› opens that product's Insights"`)],
    ["a bar per product: ARION, SPARK, OLIVER in their own colors, band dot", "kept", () => has(VIEW, "color: BI_DATA_COLORS[x.product].marks[0]") && has(VIEW, "dot: bandDotColor(x.score)")],
    ["bar number: Cross-Platform Performance section score (the Trends roll-up)", "renamed: the product's Score, Home's number (model.productScores)", () => has(BI, "const ps = m.productScores?.[s.key") && has(DATA_TS, "data.model.productScores = {")],
    ["bar hover: '<P>|n of 100|Up x% this month|Open <P> Insights'", "renamed: '<P> Score|n of 100|Up d since last month|Open <P> Insights'", () => has(VIEW, "tip: `${x.label} Score|${x.score} of 100${x.prior != null")],
    ["bar opens the product's Insights Overview (range, compare and page parameters kept)", "kept", () => has(VIEW, "onOpen: () => ctx.go(x.href), openLabel: `Open ${x.label} Insights`")],
    ["'<P>: no score yet ›' links (STELLA)", "kept", () => has(VIEW, "{x.label}: no score yet ›</Link>")],
    ["note: the lowest product", "kept, with its move since last month", () => has(VIEW, "scoreNote(m.name, `${low.label}, the lowest product,`, low.score, low.prior ?? null)")],
    ["help: 'the roll-up of that product's Trends areas'", "renamed: PRODUCT_SCORE_HELP", () => has(VIEW, "help: { kind: \"scores\", lines: [PRODUCT_SCORE_HELP] }") && /same number Home shows/.test(PRODUCT_SCORE_HELP)],
    ["a model without the Scores (no ARGUS page) draws the roll-up", "kept", () => has(BI, "else out.push({ product: s.key, label: s.label, score: s.score, movementPct: s.movementPct, href: href(s.key) });")],
  ];
  for (const [what, now, check] of PRODUCTS) test(`Gate D, Score by product: ${what} -> ${now}`, () => assert.ok(check(), what));

  // The Intelligence mirrors' names: before, nine said another name than the Trends catalog for the same number.
  const RENAMED = [
    [ARION_MIRROR, "ga_conversions", "Conversions", "Total Conversions"], [ARION_MIRROR, "gbp_calls", "Google Calls", "Calls"],
    [ARION_MIRROR, "lcp_ms", "Load Time (LCP)", "Largest Contentful Paint"], [ARION_MIRROR, "security_vulns", "Vulnerabilities", "Known Vulnerabilities"],
    [SPARK_MIRROR, "automation_executions", "Automation Runs", "Executions"],
    [OLIVER_MIRROR, "outstanding_ar", "Outstanding AR", "Outstanding Receivables"], [OLIVER_MIRROR, "avg_days_to_pay", "Days to Pay", "Avg Days to Pay"],
    [OLIVER_MIRROR, "repeat_rate", "Repeat Rate", "Repeat Customer Rate"], [ARGUS_MIRROR, "journey_leads", "Leads", "Leads Captured"],
  ];
  for (const [cfg, k, before, after] of RENAMED) test(`Gate D, Intelligence name: ${k} "${before}" -> renamed "${after}"`, () => assert.equal(cfg.labels[k], after));
  test("Gate D, Intelligence: every mirrored number is kept (same keys and sections as before)", () => {
    const keys = (cfg) => Object.keys(cfg.labels).sort().join(",");
    assert.equal(Object.keys(ARION_MIRROR.labels).length, 16);
    assert.equal(Object.keys(SPARK_MIRROR.labels).length, 13);
    assert.equal(Object.keys(OLIVER_MIRROR.labels).length, 14);
    assert.equal(Object.keys(ARGUS_MIRROR.labels).length, 9);
    assert.match(keys(ARGUS_MIRROR), /journey_leads/);
    assert.deepEqual(ARGUS_MIRROR.dashboards.map((d) => d.sections.map((s) => s.key)), [["funnel_forecast", "reach_forecast", "funnel_anomalies", "journey_opportunities"], ["event_forecast", "connectivity_anomalies"]]);
  });
});

// ── (a) STELLA: one name for the month, another for the monthly average ──────────────────────────────
describe("(a) STELLA Insights cards: the month is 'Income'; over more months it is 'Income a month'", () => {
  const st = stellaData(STELLA_FIX.detail);
  const m = withReportDataPoints(st.model);
  const NAMES = ["Income", "Expenses", "Net profit", "Change in cash", "Cash from operations"];
  test("over 3 months (the default) each card is named 'a month' and is the monthly average of the window", () => {
    const a = at("stella", "home");
    assert.equal(a.range, 3);
    const ks = overviewKpiKeys("stella").map((k) => tile(m.trends, k, a));
    assert.deepEqual(ks.map((k) => kpiTileName(k, a)), NAMES.map((n) => `${n} a month`));
    const inc = ks[0];
    const s = inc.dp.series;
    assert.equal(inc.value, (s[s.length - 1] + s[s.length - 2] + s[s.length - 3]) / 3, "the window's average, the 13 Nov rule, now named for it");
    assert.match(kpiValueWords(inc, a), /a month on average, last 3 months$/);
  });
  test("over 1 month each card is the month's own total under the plain name, the statement's number", () => {
    const a = at("stella", "home", "?range=1");
    const ks = overviewKpiKeys("stella").map((k) => tile(m.trends, k, a));
    assert.deepEqual(ks.map((k) => kpiTileName(k, a)), NAMES);
    for (const k of ks) assert.equal(k.value, k.dp.series[k.dp.series.length - 1], k.key);
  });
  test("drawn: the STELLA Overview band shows the 'a month' names at 3 months and the plain names at 1", () => {
    const data = { ...st, model: m };
    assert.deepEqual(tileNames(draw(data, at("stella", "home"))), NAMES.map((n) => `${n} a month`));
    assert.deepEqual(tileNames(draw(data, at("stella", "home", "?range=1"))), NAMES);
  });
  test("a rate, a size and an average are never named 'a month'", () => {
    const a = { range: 3 };
    assert.equal(kpiTileName({ key: "open_rate", label: "Open Rate", format: "percent", area: { group: "trends" } }, a), "Open Rate");
    assert.equal(kpiTileName({ key: "contacts_total", label: "Total Contacts", format: "count", area: { group: "trends" } }, a), "Total Contacts");
    assert.equal(kpiTileName({ key: "avg_invoice", label: "Average Invoice", format: "currency", area: { group: "trends" } }, a), "Average Invoice");
    assert.equal(kpiTileName({ key: "avg_days_to_pay", label: "Avg Days to Pay", format: "number", area: { group: "trends" } }, a), "Avg Days to Pay");
    assert.equal(kpiWindowLabel({ key: "avg_days_to_pay", format: "number" }, a), "Last 3 months, on average");
    assert.equal(kpiWindowLabel({ key: "leads_new", format: "count" }, a), "Last 3 months, a month");
  });
});

// ── (b) Intelligence's forecast is named for what it is, with the catalog's name ──────────────────────
describe("(b) an Intelligence forecast is '<name> in 3 months', with the Overview's name for the number", () => {
  const g = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: OLIVER, others: [], now: NOW });
  test("ARGUS Intelligence: 'Leads Captured in 3 months', a whole number; ARGUS Overview: 'Leads Captured a month'", () => {
    const ai = at("argus", "intelligence");
    const k = groupKpis(g.model.intelligence, ai)[0];
    assert.equal(k.key, "journey_leads");
    assert.equal(k.label, "Leads Captured in 3 months");
    assert.match(fmtValue(k.value, k.format), /^\d[\d,]*$/, "a whole number");
    assert.equal(kpiValueWords(k, ai, true), `${fmtValue(k.value, k.format)} in 3 months, the model's projection`);
    const ov = tile(g.model.trends, "journey_leads", at("argus", "home"));
    assert.equal(kpiTileName(ov, at("argus", "home")), "Leads Captured a month");
    assert.equal(kpiBaseLabel(k), "Leads Captured", "the sentence about it uses the number's own name");
  });
  test("SPARK Intelligence: New Leads in 3 months, whole; its anomaly and opportunity tiles say this month", () => {
    const s = sparkData(SPARK, { demo: false, seed: SEED, arionPayload: ARION, oliverPayload: OLIVER });
    const pv = s.model.intelligence.find((x) => x.key === "pipeline_value");
    const ks = areaKpis(pv, at("spark", "intelligence"));
    assert.deepEqual(ks.map((k) => k.label), ["New Leads in 3 months", "New Leads this month", "New Customers this month"]);
    assert.equal(modelKindOf(pv.sections.find((x) => x.key === "pipeline_anomalies")), "anomaly");
    for (const k of ks) assert.match(fmtValue(k.value, k.format), /^\d[\d,]*$/, k.label);
  });
  test("every mirrored number has the Trends catalog's name and format: one name, one way of writing it", () => {
    const pairs = [[ARION_MIRROR, ARION_DASHBOARDS], [SPARK_MIRROR, SPARK_DASHBOARDS], [OLIVER_MIRROR, OLIVER_DASHBOARDS], [ARGUS_MIRROR, ARGUS_DASHBOARDS]];
    for (const [cfg, defs] of pairs) {
      const cat = new Map(defs.flatMap((d) => d.sections.flatMap((s) => s.metrics.map((x) => [x.key, x]))));
      for (const [k, label] of Object.entries(cfg.labels)) {
        assert.ok(cat.has(k), `${k} is in its Trends catalog`);
        assert.equal(label, cat.get(k).label, `${k}: the Intelligence name is the Trends name`);
        assert.equal(cfg.formats?.[k] ?? "number", cat.get(k).format, `${k}: written as Trends writes it`);
      }
    }
  });
});

// ── (c) counts are whole; a size is its latest month ──────────────────────────────────────────────────
describe("(c) whole numbers for counts, and a size reads its latest month", () => {
  test("every count in the catalogs is format count (was number, one decimal: 'Total Contacts 134.3', 'Emails Sent 6.3')", () => {
    const fmt = (defs) => new Map(defs.flatMap((d) => d.sections.flatMap((s) => s.metrics.map((x) => [x.key, x.format]))));
    const counts = {
      spark: [SPARK_DASHBOARDS, ["contacts_total", "contacts_active", "emails_sent", "unique_opens", "automation_executions"]],
      argus: [ARGUS_DASHBOARDS, ["journey_impressions", "journey_visits", "platform_events", "automation_runs"]],
      arion: [ARION_DASHBOARDS, ["gsc_clicks", "gsc_impressions", "bing_clicks", "bing_impressions", "backlinks", "gbp_impressions", "gbp_impr_maps", "gbp_impr_search", "content_pageviews", "security_blocked", "social_reach", "social_impressions", "social_followers"]],
    };
    for (const [p, [defs, keys]] of Object.entries(counts)) for (const k of keys) assert.equal(fmt(defs).get(k), "count", `${p} ${k}`);
    assert.equal(fmtValue(134.3, "count"), "134");
    assert.equal(fmtValue(6.3, "count"), "6");
    assert.equal(fmtValue(134.3, "number"), "134.3", "a plain number (days, pages a visit) keeps its decimal");
  });
  test("Total Contacts over 3 months is the list at the latest month's end (Contacts' count), not the mean of three sizes", () => {
    const s = sparkData(SPARK, { demo: false, seed: SEED, arionPayload: null, oliverPayload: null });
    const a = at("spark", "trends");
    const k = tile(s.model.trends, "contacts_total", a);
    const series = k.dp.series;
    assert.equal(k.value, series[series.length - 1]);
    assert.equal(k.prior, series[series.length - 4], "against the size at the end of the 3 months before");
    assert.notEqual(k.value, (series.at(-1) + series.at(-2) + series.at(-3)) / 3, "the fixture is one where the mean differs");
    assert.equal(kpiTileName(k, a), "Total Contacts");
    assert.equal(kpiValueWords(k, a), `${fmtValue(k.value, "count")} at the end of the latest month`);
    assert.match(windowSentence(k, a), /at the end of the latest month, against [\d,]+ 3 months before/);
    assert.equal(kpiWindowLabel(k, a), "End of the latest month");
  });
  test("windowRead: level reads the last month of each window; the default still averages", () => {
    const s = [10, 20, 30, 40, 50, 60];
    assert.deepEqual([windowRead(s, 3, "prev").cur, windowRead(s, 3, "prev").prev], [50, 20]);
    assert.deepEqual([windowRead(s, 3, "prev", undefined, true).cur, windowRead(s, 3, "prev", undefined, true).prev], [60, 30]);
    for (const k of ["contacts_total", "outstanding_ar", "open_jobs"]) assert.ok(LEVEL_KEYS.has(k), k);
    assert.ok(!LEVEL_KEYS.has("contacts_new") && isMonthlyFlow("contacts_new", "count"));
  });
  test("drawn: SPARK Trends tiles hold no decimal count", () => {
    const s = sparkData(SPARK, { demo: false, seed: SEED, arionPayload: null, oliverPayload: null });
    const html = draw(s, at("spark", "trends"));
    const counts = [...html.matchAll(/data-bi-kpi="(contacts_total|emails_sent|leads_new)"[\s\S]*?<span[^>]*>[^<]*<\/span>(?:<span[^>]*data-bi-kpi-note[^>]*>[^<]*<\/span>)?<span[^>]*>([^<]*)<\/span>/g)].map((x) => x[2]);
    assert.ok(counts.length >= 2, `the count tiles are drawn: ${counts}`);
    for (const c of counts) assert.match(c, /^[\d,]+$/, c);
  });
});

// ── (d) no two tiles with one name; no impossible projection ──────────────────────────────────────────
describe("(d) no two tiles share a name; a projected rate stays a rate", () => {
  const s = sparkData(SPARK, { demo: false, seed: SEED, arionPayload: null, oliverPayload: null });
  test("SPARK Intelligence: one Open Rate this month (the anomaly), one Open Rate in 3 months (the forecast)", () => {
    const ks = groupKpis(s.model.intelligence, at("spark", "intelligence"));
    const names = ks.map((k) => k.label);
    assert.equal(new Set(names).size, names.length, names.join(" | "));
    assert.ok(names.includes("Open Rate in 3 months"), names.join(" | "));
    assert.equal(names.filter((n) => /^Open Rate\b/.test(n)).length <= 2, true);
  });
  test("drawn: every summary and area page of every product shows each tile name once", () => {
    const data = {
      spark: s,
      oliver: oliverData(OLIVER, { seed: SEED, arionPayload: null, sparkPayload: null }),
      arion: arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null }),
      argus: argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: OLIVER, others: [], now: NOW }),
    };
    for (const [p, d] of Object.entries(data)) {
      for (const g of ["trends", "intelligence"]) {
        const base = at(p, g);
        if (!base) continue;
        const pages = [base, ...d.model[g].map((x) => parseBIAddress(INSIGHTS_KEYS[p][g], `?area=${x.key}`))];
        for (const a of pages) {
          if (!a) continue;
          const names = tileNames(draw(d, a));
          if (a === base) assert.ok(names.length >= 1, `${p} ${g}: the tiles are drawn (${names.join(" | ")})`);
          assert.equal(new Set(names).size, names.length, `${p} ${g} ${a.area || ""}: ${names.join(" | ")}`);
        }
      }
    }
  });
  test("two areas whose first number is the same reading: the second area's tile is its next number, never a second one of that name", () => {
    const cfg = { labels: { open_rate: "Open Rate", click_rate: "Click Rate" }, formats: { open_rate: "percent", click_rate: "percent" }, dashboards: [
      { key: "one", label: "One", question: "?", sections: [{ key: "a_forecast", label: "A", kind: "forecast", metrics: [{ k: "open_rate" }] }] },
      { key: "two", label: "Two", question: "?", sections: [{ key: "b_forecast", label: "B", kind: "forecast", metrics: [{ k: "open_rate" }, { k: "click_rate" }] }] },
    ] };
    const { dashboards } = buildIntelligenceMirror({ metrics: { open_rate: [20, 21, 22, 23, 24, 25], click_rate: [2, 2.1, 2.2, 2.3, 2.4, 2.5] } }, cfg);
    const areas = dashboards.map((d) => ({ key: d.key, label: d.label, group: "intelligence", score: d.score, prior: null, dash: d, sections: d.sections.map((x) => ({ key: x.key, label: x.label, section: x, reports: [] })) }));
    assert.deepEqual(groupKpis(areas, at("spark", "intelligence")).map((k) => k.label), ["Open Rate in 3 months", "Click Rate in 3 months"]);
  });
  test("a straight line run on stays inside what the number can be: a rate 0 to 100, a count from 0", () => {
    const falling = [60, 50, 40, 30, 20, 10];
    assert.ok(linearForecast(falling, 3).projected[2] < 0, "the fixture's raw projection is below zero");
    assert.equal(clampForecast(linearForecast(falling, 3), "percent").projected[2], 0);
    assert.equal(clampForecast(linearForecast([80, 90, 95, 99, 100, 100], 3), "percent").projected.every((v) => v <= 100), true);
    const { dashboards } = buildIntelligenceMirror({ metrics: { open_rate: falling } }, SPARK_MIRROR);
    const dp = dashboards.find((d) => d.key === "campaign_roi").sections.find((x) => x.key === "campaign_forecast").dataPoints[0];
    assert.equal(dp.format, "percent");
    assert.equal(dp.current, 0, "Open Rate in 3 months is 0%, never -34.5");
    assert.equal(fmtValue(dp.current, dp.format), "0.0%");
  });
});

// ── (e) Score by product is each product's Score, Home's number ──────────────────────────────────────
describe("(e) ARGUS Score by product shows each product's Score, the number Home's cards show", () => {
  const g = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: OLIVER, others: [], now: NOW });
  const home = demoBusinessPulse(SEED, { arionPayload: ARION, sparkPayload: SPARK, oliverPayload: OLIVER });
  test("each bar is Home's number (CommandDashboard reads demoBusinessPulse's components), with its move since last month", () => {
    const ps = productScores(g.model, at("argus", "home"));
    for (const p of ["arion", "spark", "oliver"]) {
      const x = ps.find((y) => y.product === p);
      assert.equal(x.score, home.components[p], p);
      assert.equal(x.prior, home.componentPriors[p], p);
    }
    const cross = g.model.trends.find((x) => x.key === "cross_platform");
    assert.ok(cross.dash.sections.some((sec) => sec.score !== home.components[sec.key]), "the fixture is one where the Trends roll-up and the Score differ");
  });
  test("drawn: the bars' hover says '<product> Score' and the help says it is Home's number", () => {
    const html = draw(g, at("argus", "home"));
    assert.match(html, /data-bi-visual="Score by product"/);
    assert.match(html, /SPARK Score\|\d+ of 100/);
    assert.match(PRODUCT_SCORE_HELP, /the same number Home shows: half its Trends score and half its Intelligence score/);
  });
  test("Home's cards read the same roll-up", () => {
    assert.match(read("src/pages/command/CommandDashboard.tsx"), /const bp = businessPulseFor\(activeTenantId, \{ arionPayload, sparkPayload, oliverPayload \}\);/);
    assert.match(read(DATA_TS), /const pulse = demoBusinessPulse\(seed, \{ arionPayload: opts\.arionPayload, sparkPayload: opts\.sparkPayload, oliverPayload: opts\.oliverPayload, sample \}\);/);
  });
});

// ── Gate B: the How To and Tour words that name these numbers ─────────────────────────────────────────
describe("Gate B: the help says what each number now is", () => {
  test("Reading your Insights: a month, a size, in 3 months, this month; ARGUS's Score is Home's", () => {
    const h = read("src/help/howto/reading-insights.ts");
    assert.ok(h.includes("New Leads a month is the monthly average over those months, so it can differ from the month's own number. Pick 1 mo for the latest month alone. Counts are whole numbers."));
    assert.ok(h.includes("A card that is a size (Total Contacts, Outstanding Receivables) is the size at the end of the latest month"));
    assert.ok(h.includes("One that says in 3 months (New Leads in 3 months) is where the model expects it to be three months from now, never below zero."));
    assert.ok(h.includes("each product's Score (the same number Home shows)"));
  });
  test("Insights basics, STELLA basics, and the STELLA, SPARK and ARGUS Tours", () => {
    assert.ok(has("src/help/howto/insights-basics.ts", "each bar is one product's Score, the same number as that product's card on Home"));
    assert.ok(has("src/help/howto/stella-basics.ts", "each card says a month (Income a month): it is the monthly average over those months"));
    assert.ok(has("src/journeys/content/stellaPages.ts", "Over 3, 6 or 12 months a card says a month (Income a month)"));
    assert.ok(has("src/journeys/content/argusPages.ts", "Score by product shows each product's Score, the same number as its card on Home"));
    for (const f of ["src/journeys/content/sparkPages.ts", "src/journeys/content/argusPages.ts"]) assert.ok(has(f, "in 3 months is the projection, this month is the latest month."), f);
  });
});

// Wave 7 click (29 Nov 2026, Automations & Integrations > Insights > Found to paid read "Leads 54.7" beside the tile's 55): a funnel's
// steps are counts, so whole numbers too.
test("PBP-26 click fix: funnel steps are whole numbers (Found to paid, Visit to lead, Lead to customer)", () => {
  const src = readFileSync(new URL("../src/components/insights/InsightsBI.tsx", import.meta.url), "utf8");
  assert.match(src, /const out = steps\.map\(\(s\) => \(\{ name: s\.label, v: Math\.round\(s\.k!\.value!\) \}\)\);/);
  assert.match(src, /v: Math\.round\(\(base\.value \* rate\.value\) \/ 100\)/);
});
