// test/insights-round3.test.mjs - Insights round 3 (11 Nov 2026), the three
// items left from round 2 of Brandon's Insights walk (register "11 Nov 2026:
// Insights v2 walk (Part 2) findings", round 2 notes (d), (e) and (g)).
//
//   1. ARGUS never draws a made-up number. Its numbers came from
//      demoArgusMetrics / demoArgusDetail (seeded from the business id) with no
//      label, and the Business Pulse filled any product without numbers from
//      the seeded generators (memory feedback_no_fabricated_catalog). Now:
//      the journey is the products' real series, what nothing counts yet says
//      "Not enough data yet", a business with no numbers sees the empty state,
//      and the seeded series is only the dev-only labeled sample.
//   2. Every number ARGUS scores has its own plain-words guide entry, so "What
//      this means" is never the generic fallback.
//   3. The ARION Sessions card and the "Visits by channel" note state one
//      total (Sessions, ga_sessions), and every row of a report reads the
//      same months.
//
// Written to fail on the code before this change (checked: rel/ida-candidate-1112
// c15d5339 with only this file added: 12 of its 13 tests fail there).
//
// MUTATIONS RUN (edit -> this test -> restore), each turned this file RED:
//   M10 insightsData.argusData: demoArgusMetrics(seed) in place of argusMetricsFrom   -> 1 (4)
//   M11 healthSummary.demoBusinessPulse: fall back to the seeded series again        -> 1 "the Pulse", "no numbers" (2)
//   M12 metricGuide: delete journey_visits                                            -> 2 (2)
//   M13 InsightsBI reportNote: ignore reportHeadline                                  -> 3 "the note" (1)
//   M14 insightsBI.reportRows: drop the report's common end                           -> 3 "same months" (1)
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { argusData, arionData } from "../src/analytics/insightsData.ts";
import { demoBusinessPulse } from "../src/analytics/healthSummary.ts";
import * as ArgusDash from "../src/analytics/argusDashboards.ts";
import { allAreas, INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";
import { METRIC_GUIDE } from "../src/analytics/metricGuide.ts";
import {
  parseBIAddress, groupInsights, insightMeaning, reportRows, windowRead, findDataPoint, kpiChange, kpiOf,
} from "../src/analytics/insightsBI.ts";
import { demoSparkMetrics } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const SEED = "insights-round3";
const NOW = new Date(Date.UTC(2026, 9, 15)); // October 2026: SPARK's window ends here, as LUMEN's does
const at = (product, key, search = "") => parseBIAddress(INSIGHTS_KEYS[product][key], search);
// SPARK as the Portal's hook keeps LUMEN's answer: series and detail, no month names.
const SPARK = { source: "prod", metrics: demoSparkMetrics(SEED).metrics, detail: demoSparkDetail(SEED) };
const OWN = ["customer_journey", "automation_data"];

const dpsOf = (model, group = "trends") => model[group].flatMap((a) => a.dash.sections.flatMap((s) => s.dataPoints.map((dp) => ({ area: a.key, dp }))));
const findDp = (model, key) => dpsOf(model).find((x) => x.dp.key === key)?.dp;

// ── the page, rendered (react-dom/server, as test/insights-bi.test.mjs does) ──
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
      export const render = (props, at) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [at || "/"] }, createElement(InsightsBIView, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  plugins: [stub],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const draw = (data, a, extra = {}) => ui.render({ data, address: a, answers: {}, ...extra });

// ── 1 ──────────────────────────────────────────────────────────────────────
describe("1. ARGUS never draws a made-up number", () => {
  const none = argusData({ seed: SEED, arionPayload: null, sparkPayload: null, oliverPayload: null, others: [], now: NOW });
  const arionOnly = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: null, oliverPayload: null, others: [], now: NOW });
  const both = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: null, others: [], now: NOW });

  test("a business with no numbers anywhere: nothing measured, no product score, no Pulse, and the page knows (hasNumbers false)", () => {
    assert.equal(none.hasNumbers, false);
    for (const { area, dp } of dpsOf(none.model)) assert.ok(dp.unmeasured, `${area}.${dp.key} drew ${JSON.stringify(dp.series)}`);
    for (const { dp } of dpsOf(none.model, "intelligence")) assert.ok(dp.unmeasured || dp.series.every((v) => v == null), dp.key);
    const pulse = none.tiles.find((t) => t.key === "pulse");
    assert.equal(pulse.score, null, "no Pulse from nothing");
    assert.ok(pulse.none, "the Pulse card says why it is blank");
    for (const t of none.tiles) assert.equal(t.score, null, t.key);
  });

  test("ARGUS's own numbers are the products' series, month for month: Website Visits is ARION's Sessions, Leads and New Customers are SPARK's", () => {
    // ARION names its months (point i is months[i]); SPARK's window ends in October 2026.
    const arionAt = new Map(ARION.metrics.ga_sessions.map((v, i) => [ARION.months[i], v]));
    const sparkMonths = Array.from({ length: SPARK.metrics.leads_new.length }, (_, i) => {
      const d = new Date(Date.UTC(2026, 9 - (SPARK.metrics.leads_new.length - 1 - i), 1));
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    });
    const leadsAt = new Map(SPARK.metrics.leads_new.map((v, i) => [sparkMonths[i], v]));
    const custAt = new Map(SPARK.metrics.customers_new.map((v, i) => [sparkMonths[i], v]));
    const visits = findDp(both.model, "journey_visits");
    const leads = findDp(both.model, "journey_leads");
    const cust = findDp(both.model, "journey_customers");
    assert.ok(visits && !visits.unmeasured && leads && !leads.unmeasured && cust && !cust.unmeasured);
    // The months ARGUS reads: the latest 13 any input names (ARION Oct 2025 to Sep 2026, SPARK to Oct 2026).
    const months = [...new Set([...arionAt.keys(), ...sparkMonths])].filter((m) => arionAt.get(m) != null || leadsAt.has(m)).sort().slice(-13);
    assert.equal(visits.series.length, months.length);
    months.forEach((m, i) => {
      assert.equal(visits.series[i], arionAt.get(m) ?? null, `visits ${m}`);
      assert.equal(leads.series[i], leadsAt.get(m) ?? null, `leads ${m}`);
      assert.equal(cust.series[i], custAt.get(m) ?? null, `customers ${m}`);
    });
    const rate = findDp(both.model, "journey_visit_to_lead");
    const i = months.indexOf("2026-09");
    assert.equal(rate.series[i], Number(((leadsAt.get("2026-09") / arionAt.get("2026-09")) * 100).toFixed(2)));
    // Total Impressions is ARION's search and profile impressions added up.
    const impr = findDp(both.model, "journey_impressions");
    const j = ARION.months.indexOf("2026-09");
    assert.equal(impr.series[months.indexOf("2026-09")], Math.round(ARION.metrics.gsc_impressions[j] + (ARION.metrics.bing_impressions?.[j] ?? 0) + ARION.metrics.gbp_impressions[j]));
  });

  test("what nothing counts yet is blank and says Not enough data yet (Attributed Revenue, events, automation runs, integrations, freshness), never the seeded series", () => {
    const seeded = ArgusDash.demoArgusMetrics(SEED).metrics;
    for (const key of ["journey_revenue", "platform_events", "automation_runs", "integrations_healthy", "data_freshness"]) {
      const dp = findDp(both.model, key);
      assert.ok(dp.unmeasured, `${key} drew ${JSON.stringify(dp.series)}`);
      assert.equal(dp.unmeasured.kind, "data", key);
      assert.match(dp.unmeasured.reason, /^Not enough data yet/);
    }
    for (const { dp } of dpsOf(both.model)) {
      if (dp.unmeasured || !seeded[dp.key]) continue;
      assert.notDeepEqual(dp.series.slice(-seeded[dp.key].length), seeded[dp.key], `${dp.key} is the seeded series`);
    }
    // ARION alone: the journey's SPARK numbers are blank, not filled in.
    for (const key of ["journey_leads", "journey_customers", "journey_visit_to_lead", "journey_lead_to_customer"]) assert.ok(findDp(arionOnly.model, key).unmeasured, key);
    assert.ok(!findDp(arionOnly.model, "journey_visits").unmeasured);
    // A product with no numbers rolls up as not connected, not as a seeded score.
    const cross = arionOnly.model.trends.find((a) => a.key === "cross_platform");
    const spark = cross.dash.sections.find((s) => s.key === "spark");
    assert.equal(spark.score, null);
    assert.ok(spark.dataPoints.every((d) => d.unmeasured), "every SPARK area not connected");
  });

  test("ARGUS's reports are built from real rows only: Impressions by channel from ARION, Leads by source from SPARK; nothing invented for revenue or events", () => {
    const ids = new Set(allAreas(both.model).flatMap((a) => a.sections.flatMap((s) => s.reports.map((r) => r.id))));
    assert.ok(ids.has("argus_impressions_by_channel") && ids.has("argus_leads_by_source"), [...ids].join(", "));
    for (const id of ["argus_revenue_by_source", "argus_events_by_product", "argus_revenue_fc", "argus_revenue_opp", "argus_events_fc", "argus_events_anom"]) assert.ok(!ids.has(id), id);
    const leads = allAreas(both.model).flatMap((a) => a.sections.flatMap((s) => s.reports)).find((r) => r.id === "argus_leads_by_source");
    assert.deepEqual(leads.items.map((i) => i.name).sort(), SPARK.detail.spark_lead_sources.items.map((i) => i.name).sort());
    const noneIds = allAreas(none.model).flatMap((a) => a.sections.flatMap((s) => s.reports.map((r) => r.id)));
    assert.deepEqual(noneIds, [], "no numbers, no reports");
  });

  test("the Business Pulse leaves out a product with no numbers (it filled it from the seeded series), here and on the home strip", () => {
    const p = demoBusinessPulse(SEED, { arionPayload: ARION, sparkPayload: null, oliverPayload: null });
    assert.notEqual(p.components.arion, null);
    assert.equal(p.components.spark, null);
    assert.equal(p.components.oliver, null);
    assert.equal(p.pulse, p.components.arion, "the Pulse is the products that have numbers");
    const nothing = demoBusinessPulse(SEED, {});
    assert.equal(nothing.pulse, null);
    assert.equal(nothing.argus.score, null);
    // The seeded series only when a caller asks for the labeled sample (the dev-only flag).
    assert.notEqual(demoBusinessPulse(SEED, { sample: true }).components.spark, null);
    // ARION's own Pulse card follows the same rule.
    const ar = arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null });
    const tile = ar.tiles.find((t) => t.key === "pulse");
    assert.equal(tile.score, p.pulse);
  });

  test("ARGUS's own Business Pulse is the products' Pulse (found clicking: it read n/a beside three product scores)", () => {
    const p = demoBusinessPulse(SEED, { arionPayload: ARION, sparkPayload: SPARK, oliverPayload: null });
    assert.notEqual(p.pulse, null);
    const tile = both.tiles.find((t) => t.key === "pulse");
    assert.equal(tile.score, p.pulse);
    assert.equal(tile.prior, p.prior);
  });

  test("rendered: ARGUS's blank numbers say Not enough data yet; the dev-only sample says it is a sample", () => {
    const a = at("argus", "trends", "?area=customer_journey");
    const html = draw(arionOnly, a);
    assert.match(html, /Not enough data yet/);
    const own = draw(arionOnly, at("argus", "trends", "?area=automation_data"));
    assert.doesNotMatch(own, /Not connected yet/, "nothing to connect: nothing counts these yet");
    assert.doesNotMatch(own, /needs connected data/, "nothing to connect: nothing counts these yet");
    assert.match(own, /Not enough data yet/);
    // Its small chart on Trends says the same (found clicking: "Not connected yet ... It needs connected data").
    const trends = draw(arionOnly, at("argus", "trends"));
    const mini = trends.slice(trends.indexOf("Automation &amp; Data Health"));
    assert.match(mini.slice(0, 1500), /Not enough data yet/);
    assert.doesNotMatch(mini.slice(0, 1500), /It needs connected data/);
    assert.doesNotMatch(mini.slice(0, 1500), /Connect its data/);
    const sample = argusData({ seed: SEED, arionPayload: null, sparkPayload: null, oliverPayload: null, others: [], sample: true, now: NOW });
    assert.equal(sample.hasNumbers, true);
    assert.match(draw(sample, at("argus", "home"), { sample: true }), /Sample data, not your numbers/);
  });

  test("the ARGUS page: the empty state with no numbers, the sample only behind the dev-only flag, OLIVER beside it only with its own numbers", () => {
    const src = read("src/pages/insights/ProductInsightsPages.tsx");
    const ar = src.slice(src.indexOf("export function ArgusIAInsights"));
    assert.match(ar, /if \(!data\.hasNumbers\)/);
    assert.match(ar, /<InsightsEmpty[\s\S]*?title="Not enough data yet"/);
    assert.match(ar, /const sample = demo && !arionPayload && !spark\.payload && !oliver\.payload;/);
    assert.match(ar, /argusData\(\{[^}]*sample \}\)/);
    assert.match(ar, /\(oliver\.payload \|\| sample\) && !productOff\(products, "oliver"\)/);
    assert.match(ar, /sample=\{sampleShown\}/);
    // The empty state's links are real pages.
    const catalog = read("src/config/serviceCatalog.ts");
    for (const m of ar.matchAll(/to: "\/app\/services\/([a-z_]+)"/g)) assert.match(catalog, new RegExp(`key: '${m[1]}'`), m[1]);
  });

  test("months line up: a payload that names its months is read by them; one that does not ends this month", () => {
    assert.equal(typeof ArgusDash.argusMetricsFrom, "function");
    const arion = { source: "prod", months: ["2026-01", "2026-02", "2026-03"], metrics: { ga_sessions: [100, 200, 400] } };
    const spark = { source: "prod", metrics: { leads_new: [5, 10, 20], customers_new: [1, null, 4] } };
    const p = ArgusDash.argusMetricsFrom({ arion, spark }, new Date(Date.UTC(2026, 3, 2)));
    assert.deepEqual(p.months, ["2026-01", "2026-02", "2026-03", "2026-04"]);
    assert.deepEqual(p.metrics.journey_visits, [100, 200, 400, null]);
    assert.deepEqual(p.metrics.journey_leads, [null, 5, 10, 20]);
    assert.deepEqual(p.metrics.journey_visit_to_lead, [null, 2.5, 2.5, null]);
    assert.deepEqual(p.metrics.journey_lead_to_customer, [null, 20, null, 20]);
    assert.equal(p.metrics.journey_revenue, undefined);
    assert.equal(p.source, "prod");
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────
describe("2. every number ARGUS scores has its own plain-words guide", () => {
  const data = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: null, others: [], now: NOW });
  const keys = new Set();
  for (const area of allAreas(data.model)) for (const s of area.dash.sections) for (const dp of s.dataPoints) keys.add(dp.key);
  test(`every ARGUS key has a guide entry (${keys.size} keys: its journey, automation and data, and each product area it rolls up)`, () => {
    assert.ok(keys.size >= 27, String(keys.size));
    assert.deepEqual([...keys].filter((k) => !METRIC_GUIDE[k]), []);
    const EM = new RegExp(String.fromCharCode(0x2014));
    for (const k of keys) for (const f of ["why", "small", "strategy"]) {
      const t = METRIC_GUIDE[k][f];
      assert.ok(t.length > 20, `${k}.${f}`);
      for (const b of [EM, /\btenant/i, /\bcredits\b/i, /\b(colour|organise|analyse|optimise|behaviour)/i]) assert.doesNotMatch(t, b, `${k}.${f}`);
    }
  });
  test("What this means on an ARGUS item uses its own words, not the generic fallback", () => {
    const a = at("argus", "home");
    let n = 0;
    for (const g of ["trends", "intelligence"]) {
      const gi = groupInsights(data.model[g], a);
      for (const it of data.model[g].flatMap((x) => [...gi[x.key].well, ...gi[x.key].focus])) {
        if (!it.dp) continue;
        const m = insightMeaning(it, "ARGUS", a);
        assert.deepEqual(m.guide, METRIC_GUIDE[it.dp.key], it.id);
        assert.doesNotMatch(m.guide.small, /^Look at what changed in /, it.id);
        n++;
      }
    }
    assert.ok(n >= 1, "at least one ARGUS item checked");
  });
});

// ── 3 ──────────────────────────────────────────────────────────────────────
describe("3. Sessions and Visits by channel state one total", () => {
  const data = arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null });
  test("the note under Visits by channel states Sessions, read as the Sessions card reads it, and says the bars split it", () => {
    for (const search of ["", "?range=1", "?range=6&cmp=prev"]) {
      const a = at("arion", "home", search);
      const html = draw(data, a);
      const hit = findDataPoint(data.model.trends, "ga_sessions");
      const card = kpiOf(hit.area, hit.section, hit.dp, a);
      const w = windowRead(hit.dp.series, a.range, a.compare);
      assert.equal(card.value, w.cur);
      const v = html.slice(html.indexOf('data-bi-visual="Visits by channel"'));
      assert.ok(v.length > 30, "the Visits by channel visual is drawn");
      const note = (v.match(/data-bi-note="[a-z]+"[\s\S]*?title="([^"]+)"/) || [])[1]?.replace(/&#x27;/g, "'");
      assert.ok(note, "its note");
      // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the card and the note name the metric by its label, now "Visits (people who stayed or clicked)" (engaged visits); the ga_sessions key and the numbers are unchanged.
      assert.match(note, /Visits \(people who stayed or clicked\)/);
      assert.match(note, /, the same as the Visits \(people who stayed or clicked\) card; the bars split it by channel\.$/);
      assert.match(note, /the bars split it by channel/);
      const ch = kpiChange(card);
      if (ch.short) assert.ok(note.includes(ch.words) || note.includes(ch.short), `${search}: note "${note}" vs card ${ch.short}`);
    }
  });
  test("every row of a report reads the same months: a channel with nothing last month reads zero, not an older month", () => {
    const report = {
      id: "channel_breakdown", section: "audience_conversion.traffic_volume", label: "Traffic by Channel", itemLabel: "Channel", primaryLabel: "Sessions", format: "number", higherIsBetter: true,
      items: [
        { name: "Organic Search", series: [100, 100, 100, 120] },
        { name: "Email", series: [40, 50, null, null] },
      ],
    };
    const a = at("arion", "home", "?range=1");
    const rows = reportRows(report, a);
    const email = rows.find((r) => r.name === "Email");
    assert.equal(rows.find((r) => r.name === "Organic Search").cur, 120);
    assert.equal(email.cur, 0, `Email read ${email.cur} for this month`);
    // Over 3 months the rows add up to the months' totals (a missing month in a count is a zero).
    const three = reportRows(report, at("arion", "home", "?range=3"));
    assert.equal(three.find((r) => r.name === "Email").cur, 50 / 3);
  });
  test("Leads by source (SPARK, ARGUS) states the leads number too, as its card reads it (found clicking: 270% beside 222%)", () => {
    const both = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: null, others: [], now: NOW });
    const a = at("argus", "home");
    const html = draw(both, a);
    const v = html.slice(html.indexOf('data-bi-visual="Leads by source"'));
    const note = (v.match(/data-bi-note="[a-z]+"[\s\S]*?title="([^"]+)"/) || [])[1]?.replace(/&#x27;/g, "'");
    assert.ok(note, "its note");
    assert.match(note, /Leads Captured/);
    assert.match(note, /, the same as the Leads Captured card; the bars split it by source\.$/);
    const hit = findDataPoint(both.model.trends, "journey_leads");
    const ch = kpiChange(kpiOf(hit.area, hit.section, hit.dp, a));
    if (ch.short) assert.ok(note.includes(ch.words), `note "${note}" vs card ${ch.words}`);
  });
});

// The words on screen in this change's new copy: no em dash, never "tenant" or "credits".
test("the new words on screen: no em dash, never tenant or credits", () => {
  const src = read("src/pages/insights/ProductInsightsPages.tsx");
  const ar = src.slice(src.indexOf("export function ArgusIAInsights"));
  const strings = [...ar.matchAll(/"([^"\n]{12,})"/g)].map((m) => m[1]);
  for (const s of strings) {
    assert.doesNotMatch(s, new RegExp(String.fromCharCode(0x2014)), s);
    assert.doesNotMatch(s, /\btenant|\bcredits\b/i, s);
  }
});
