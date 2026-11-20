// ARION > Insights on production, Brandon 20 Nov 2026: "The insights reports are broken."
//  - Intelligent Analytics: "No trend data for this site yet" for a site with 18,000 stored rows.
//    GET /arion/insights/metrics took 17-20 s and the Portal gave up at 20 s; the failure was drawn
//    as "no data" (D-ARION-INSIGHTS-TIMEOUT).
//  - IDA AI: a site with nothing stored drew a dashboard of blanks, "IA says / From your books"
//    and "Not enough history" (D-ARION-INSIGHTS-EMPTY-DASHBOARD, -IA-SAYS, -FROM-BOOKS).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arionHasNumbers, arionData } from "../src/analytics/insightsData.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the metrics fetch waits a minute, not the default 20 seconds", () => {
  const api = read("src/lib/arionApi.ts");
  const fn = api.slice(api.indexOf("export async function getInsightsMetrics"), api.indexOf("export async function getSearchPerformance"));
  assert.match(fn, /path: `\/arion\/insights\/metrics\?\$\{qp\.toString\(\)\}`, timeoutMs: 60_000/);
});

test("a failed fetch says it failed, with Try again; it never says the site has no data", () => {
  const page = read("src/pages/insights/ProductInsightsPages.tsx");
  const arion = page.slice(page.indexOf("export function ArionIAInsights"), page.indexOf("export function SparkIAInsights"));
  assert.match(arion, /\.catch\(\(\) => \{ if \(!cancelled\) \{ setPayload\(null\); setFailed\(true\); setLoading\(false\); \} \}\)/);
  assert.match(arion, /if \(failed && !payload\)[\s\S]{0,300}<InsightsError onRetry=\{\(\) => setAttempt\(\(n\) => n \+ 1\)\} \/>/);
  assert.match(arion, /\[activeSiteId, arionApi, attempt\]/);
  assert.ok(arion.indexOf("if (failed && !payload)") < arion.indexOf("No trend data for this site yet. Connect"));
});

test("an answer with no stored numbers draws the empty answer, not a dashboard of blanks", () => {
  assert.equal(arionHasNumbers(null), false);
  assert.equal(arionHasNumbers({ source: "prod", months: ["2026-11"], metrics: {} }), false);
  assert.equal(arionHasNumbers({ source: "prod", months: ["2026-10", "2026-11"], metrics: { ga_sessions: [null, null] } }), false);
  assert.equal(arionHasNumbers({ source: "prod", months: ["2026-10", "2026-11"], metrics: { ga_sessions: [12, null] } }), true);
  assert.equal(arionHasNumbers({ source: "prod", months: ["2026-11"], metrics: {}, detail: { top_pages: { id: "top_pages", items: [] } } }), true);
  const page = read("src/pages/insights/ProductInsightsPages.tsx");
  assert.match(page, /arionHasNumbers\(payload\) \? arionData\(payload,/);
  // The builder itself is unchanged for a real payload.
  assert.ok(arionData({ source: "prod", months: ["2026-10", "2026-11"], metrics: { ga_sessions: [12, 14] } }, { seed: "t", sparkPayload: null, oliverPayload: null }));
});

test("the callout panel is IDA talking on every address (approved mockup: IDA says)", () => {
  const bi = read("src/components/insights/InsightsBI.tsx");
  assert.match(bi, /const WHO = IDA_NAME;/);
  assert.ok(!/const WHO = BRAND\.platformShortName/.test(bi));
  assert.match(read("src/lib/askIda.ts"), /export const IDA_NAME = "IDA";/);
});

test("\"From your books\" is STELLA's words only", () => {
  const bi = read("src/components/insights/InsightsBI.tsx");
  assert.match(bi, /: !scored && m\.product === "stella" \? `From your books, /);
  assert.equal((bi.match(/From your books/g) || []).length, 2, "the line and its comment");
});
