// D-OLIVER-INSIGHTS-REVENUE-WRONG (20 Nov 2026, production). Brandon: "OLIVER says I made $51.4k".
//
// OLIVER > Insights > Overview drew "Revenue Collected $51.4k" for Intelligent Analytics. That number is
// not in any table: it is demoOliverMetrics(<the business id>), the seeded sample series, which
// oliverData() used whenever the business's own metrics did not arrive (GET /ia-insights/metrics failed
// or came back empty). IA actually collected $179.98, $179.98 and $164.98 in Aug-Oct 2026 (3-month
// average $175, the OLIVER invoices' amount_paid by month on production).
//
// Fixture: IA's business id and its real monthly revenue collected (read from production 20 Nov 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { oliverData } from "../src/analytics/insightsData.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";
import { windowRead, fmtValue } from "../src/analytics/insightsBI.ts";

const IA = "8C9527B9-8999-4B31-A306-F3D4CCC39FBD";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the $51.4k is IA's seeded sample: 3-month Revenue Collected of demoOliverMetrics(IA)", () => {
  const s = demoOliverMetrics(IA).metrics.revenue_collected;
  assert.equal(fmtValue(windowRead(s, 3, "prev").cur, "currency"), "$51.4k");
});

test("no real OLIVER numbers is no data, never the seeded series (production has no demo flag)", () => {
  assert.equal(oliverData(null, { seed: IA, arionPayload: null, sparkPayload: null }), null);
  assert.equal(oliverData(null, { demo: false, seed: IA, arionPayload: null, sparkPayload: null }), null);
  // The sample is the dev-only flag's alone.
  assert.ok(oliverData(null, { demo: true, seed: IA, arionPayload: null, sparkPayload: null }));
});

test("IA's real series reads $175, the amount actually collected", () => {
  const rc = [null, null, null, null, null, 395.87, 179.98, 179.98, 179.98, 179.98, 179.98, 164.98, null];
  const d = oliverData({ source: "prod", metrics: { revenue_collected: rc } }, { seed: IA, arionPayload: null, sparkPayload: null });
  assert.ok(d);
  const dp = d.model.trends.flatMap((a) => a.dataPoints || a.datapoints || []).find((x) => x.key === "revenue_collected");
  const series = dp?.series || rc;
  assert.equal(fmtValue(windowRead(series, 3, "prev").cur, "currency"), "$175");
});

test("the OLIVER Insights page shows its error or empty state, and the Sample label only under the dev flag", () => {
  const src = read("src/pages/insights/ProductInsightsPages.tsx");
  const ol = src.slice(src.indexOf("export function OliverIAInsights"), src.indexOf("// ── STELLA"));
  assert.match(ol, /const demo = insightsDemoAllowed\(\)/);
  assert.match(ol, /oliverData\(state\.payload, \{ demo,/);
  assert.match(ol, /if \(!data\)/);
  assert.match(ol, /<InsightsError \/>/);
  assert.match(ol, /<InsightsEmpty/);
  assert.match(ol, /sample=\{demo && !state\.payload\}/);
  const catalog = read("src/config/serviceCatalog.ts");
  for (const m of ol.matchAll(/to: "\/app\/services\/([a-z_]+)"/g)) assert.match(catalog, new RegExp(`key: '${m[1]}'`), m[1]);
  // insightsData: no unconditional seeded fallback left.
  assert.doesNotMatch(read("src/analytics/insightsData.ts"), /real \|\| demoOliverMetrics\(seed\)/);
});
