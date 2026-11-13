// Insights "Last 12 months" and "Last year" (demo recording 13 Nov 2026):
// "Not enough history to compare last 12 months with previous period yet" on
// a business with three years of numbers, because the Insights pages fetched
// 13 months and the 12-month comparison needs 24. And the 12-month cards'
// hover said "$44.5k last 12 months" for what is a monthly average.
//
// MUTATION CHECKS (13 Nov 2026): INSIGHTS_HISTORY_MONTHS = 13 -> "every
// comparison the page offers fits" RED; mirror() without lastMonthsOf ->
// "the models still read 13 months" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RANGES, compareFits, windowRead, kpiValueWords, INSIGHTS_HISTORY_MONTHS, INSIGHTS_MODEL_MONTHS } from "../src/analytics/insightsBI.ts";
import { oliverData, lastMonthsOf } from "../src/analytics/insightsData.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("every comparison the page offers fits the history it fetches", () => {
  for (const r of RANGES) for (const c of ["prev", "yoy"]) {
    assert.ok(compareFits(INSIGHTS_HISTORY_MONTHS, r, c), `${r} months vs ${c} needs more than ${INSIGHTS_HISTORY_MONTHS}`);
  }
  assert.ok(INSIGHTS_HISTORY_MONTHS <= 24, "the servers' cap (LUMEN and arion-api) is 24");
});

test("the Insights pages fetch that history (SPARK, OLIVER, ARION); the hook sends the months it is given", () => {
  const pages = read("src/pages/insights/ProductInsightsPages.tsx");
  assert.match(pages, /useProductInsightsPayload\("spark", \{ months: INSIGHTS_HISTORY_MONTHS \}\)/);
  assert.match(pages, /useProductInsightsPayload\("oliver", \{ months: INSIGHTS_HISTORY_MONTHS \}\)/);
  assert.match(pages, /getInsightsMetrics\?\.\(activeSiteId, INSIGHTS_HISTORY_MONTHS\)/);
  const hook = read("src/hooks/useProductInsightsPayload.ts");
  assert.match(hook, /ia-insights\/metrics\?product=\$\{product\}&months=\$\{months\}/);
  assert.ok(!/months=13`/.test(hook));
});

test("24 months of numbers: the last 12 compare with the 12 before; the cards' monthly average says so", () => {
  const series = Array.from({ length: INSIGHTS_HISTORY_MONTHS }, (_, i) => 1000 + i * 10);
  const w = windowRead(series, 12, "prev");
  assert.notEqual(w.prev, null, "the 12 months before are there");
  assert.notEqual(windowRead(series, 12, "yoy").prev, null, "and the same 12 last year");
  assert.equal(kpiValueWords({ value: 44500, format: "currency" }, { range: 12 }), "$44.5k a month on average, last 12 months");
  assert.equal(kpiValueWords({ value: 44500, format: "currency" }, { range: 1 }), "$44.5k in the latest month");
  assert.equal(kpiValueWords({ value: 42, format: "percent" }, { range: 3 }).endsWith("on average, last 3 months"), true);
});

test("the models still read 13 months (Intelligence and the score history do not change with the longer fetch)", () => {
  const base = demoOliverMetrics("history-test");
  // A 24-month payload: 11 older months in front of the 13 the models read.
  const long = { ...base, metrics: Object.fromEntries(Object.entries(base.metrics).map(([k, s]) => [k, [...Array(11).fill(Array.isArray(s) && s.length ? s[0] : null), ...s.slice(-13)]])), months: undefined };
  const short = lastMonthsOf(long);
  for (const s of Object.values(short.metrics)) assert.ok(!Array.isArray(s) || s.length <= INSIGHTS_MODEL_MONTHS);
  const a = oliverData(long, { seed: "h", arionPayload: null, sparkPayload: null });
  const b = oliverData(short, { seed: "h", arionPayload: null, sparkPayload: null });
  const scores = (d) => d.model.intelligence.map((x) => [x.key, x.score]);
  assert.deepEqual(scores(a), scores(b), "Intelligence reads the same 13 months");
  assert.deepEqual(a.history, b.history, "the Platform Score history too");
});
