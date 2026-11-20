// test/argus-real-numbers.test.mjs - hotfix 11 Nov 2026 (production): ARGUS
// Insights drew seeded sample numbers as if they were the business's own.
//
// Found on the candidate in Brandon's Insights walk (register "11 Nov 2026:
// Insights v2 walk (Part 2) findings", round 2 note (d)) and present on
// production: argusData built every ARGUS number from demoArgusMetrics /
// demoArgusDetail (a series seeded from the business id), rolled a product with
// no numbers up from its seeded series, and the Business Pulse (ARGUS, every
// product's Pulse card, the home strip) did the same. OLIVER Insights drew its
// seeded series for a business with no OLIVER numbers with no label. Memory
// feedback_no_fabricated_catalog: the platform never shows made-up data as real.
//
// The same fix is on rel/ida-candidate-1112 (fix/insights-round3, with
// test/insights-round3.test.mjs); this file is its production half.
// Written to fail on origin/main 07c8e17f.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { argusData, arionData } from "../src/analytics/insightsData.ts";
import { demoBusinessPulse } from "../src/analytics/healthSummary.ts";
import * as ArgusDash from "../src/analytics/argusDashboards.ts";
import { demoSparkMetrics } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const SEED = "argus-real-numbers";
const NOW = new Date(Date.UTC(2026, 9, 15));
const SPARK = { source: "prod", metrics: demoSparkMetrics(SEED).metrics, detail: demoSparkDetail(SEED) };

const areasOf = (model) => [...model.trends, ...model.intelligence];
const dpsOf = (model) => model.trends.flatMap((a) => a.dash.sections.flatMap((s) => s.dataPoints));
const findDp = (model, key) => dpsOf(model).find((dp) => dp.key === key);

describe("ARGUS never draws a made-up number (production hotfix)", () => {
  const none = argusData({ seed: SEED, arionPayload: null, sparkPayload: null, oliverPayload: null, others: [], now: NOW });
  const arionOnly = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: null, oliverPayload: null, others: [], now: NOW });
  const both = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK, oliverPayload: null, others: [], now: NOW });

  test("no numbers anywhere: nothing measured, no score, no Pulse, and the page knows (hasNumbers false)", () => {
    assert.equal(none.hasNumbers, false);
    for (const dp of dpsOf(none.model)) assert.ok(dp.unmeasured, `${dp.key} drew ${JSON.stringify(dp.series)}`);
    for (const t of none.tiles) assert.equal(t.score, null, t.key);
  });

  test("Website Visits is ARION's Sessions and Leads is SPARK's New Leads, month for month; nothing equals the seeded series", () => {
    const visits = findDp(both.model, "journey_visits");
    const arionAt = new Map(ARION.metrics.ga_sessions.map((v, i) => [ARION.months[i], v]));
    const real = visits.series.filter((v) => v != null);
    assert.ok(real.length >= 6);
    for (const v of real) assert.ok([...arionAt.values()].includes(v), String(v));
    const leads = findDp(both.model, "journey_leads");
    assert.deepEqual(leads.series.filter((v) => v != null).slice(-6), SPARK.metrics.leads_new.slice(-6));
    const seeded = ArgusDash.demoArgusMetrics(SEED).metrics;
    for (const dp of dpsOf(both.model)) {
      if (dp.unmeasured || !seeded[dp.key]) continue;
      assert.notDeepEqual(dp.series.slice(-seeded[dp.key].length), seeded[dp.key], dp.key);
    }
  });

  test("what nothing counts yet says Not enough data yet (revenue, events, automation runs, integrations, freshness)", () => {
    for (const key of ["journey_revenue", "platform_events", "automation_runs", "integrations_healthy", "data_freshness"]) {
      const dp = findDp(both.model, key);
      assert.ok(dp.unmeasured, key);
      assert.match(dp.unmeasured.reason, /^Not enough data yet/);
    }
    for (const key of ["journey_leads", "journey_customers"]) assert.ok(findDp(arionOnly.model, key).unmeasured, key);
    const spark = arionOnly.model.trends.find((a) => a.key === "cross_platform").dash.sections.find((s) => s.key === "spark");
    assert.equal(spark.score, null, "a product with no numbers is not connected, not a seeded score");
  });

  test("its reports are built from real rows only; nothing invented for revenue or events", () => {
    const ids = new Set(areasOf(both.model).flatMap((a) => a.sections.flatMap((s) => s.reports.map((r) => r.id))));
    assert.ok(ids.has("argus_impressions_by_channel") && ids.has("argus_leads_by_source"));
    for (const id of ["argus_revenue_by_source", "argus_events_by_product"]) assert.ok(!ids.has(id), id);
    assert.equal(areasOf(none.model).flatMap((a) => a.sections.flatMap((s) => s.reports)).length, 0);
  });

  test("the Business Pulse leaves out a product with no numbers; ARGUS's Pulse is the products' Pulse", () => {
    const p = demoBusinessPulse(SEED, { arionPayload: ARION, sparkPayload: null, oliverPayload: null });
    assert.equal(p.components.spark, null);
    assert.equal(p.components.oliver, null);
    assert.equal(p.pulse, p.components.arion);
    assert.equal(demoBusinessPulse(SEED, {}).pulse, null);
    assert.equal(demoBusinessPulse(SEED, {}).argus.score, null);
    const q = demoBusinessPulse(SEED, { arionPayload: ARION, sparkPayload: SPARK, oliverPayload: null });
    assert.equal(both.tiles.find((t) => t.key === "pulse").score, q.pulse);
    assert.equal(arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null }).tiles.find((t) => t.key === "pulse").score, p.pulse);
  });

  test("the pages: ARGUS shows the empty state with no numbers and a Sample label on any sample; OLIVER's seeded series is labeled", () => {
    const src = read("src/pages/insights/ProductInsightsPages.tsx");
    const ar = src.slice(src.indexOf("export function ArgusIAInsights"));
    assert.match(ar, /if \(!data\.hasNumbers\)/);
    assert.match(ar, /<InsightsEmpty[\s\S]*?title="Not enough data yet"/);
    // Release line (Insights BI design): the sample label is InsightsBIView's `sample` prop, which
    // draws "Sample data, not your numbers" (Insights round 3); production's older page used a badge.
    assert.match(ar, /sample=\{sampleShown\}/);
    const ol = src.slice(src.indexOf("export function OliverIAInsights"), src.indexOf("export function ArgusIAInsights"));
    // D-OLIVER-INSIGHTS-REVENUE-WRONG (20 Nov 2026): OLIVER's seeded series only behind the dev-only flag.
    assert.match(ol, /sample=\{demo && !state\.payload\}/);
    assert.match(read("src/components/insights/InsightsBI.tsx"), /\{sample && <span[^>]*data-bi-sample>Sample data, not your numbers<\/span>\}/);
    const catalog = read("src/config/serviceCatalog.ts");
    for (const m of ar.matchAll(/to: "\/app\/services\/([a-z_]+)"/g)) assert.match(catalog, new RegExp(`key: '${m[1]}'`), m[1]);
  });
});
