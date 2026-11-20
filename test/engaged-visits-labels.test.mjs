// test/engaged-visits-labels.test.mjs - "Yes, engaged only" (Brandon, 20 Nov 2026): the visits numbers are GA4 engaged
// sessions and every place they show says so in plain words.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the Visits card says who is counted, where the number first appears", () => {
  const src = read("src/analytics/arionDashboards.ts");
  assert.match(src, /m\("ga_sessions", "Visits \(people who stayed or clicked\)"[^\n]*Bot and drive-by visits aren't counted\./);
  assert.ok(!/m\("ga_sessions", "Sessions"/.test(src));
});

test("no 'Engaged visits' funnel step: visits are already engaged (the rate would be applied twice)", () => {
  const src = read("src/analytics/insightsBI.ts");
  assert.ok(!/label: "Engaged visits"/.test(src));
  assert.ok(!/engaged: true/.test(src));
  assert.ok(!/title: "Sessions by device"/.test(src));
});

test("the metric guide, mirror and the owner's pages say Visits", () => {
  assert.match(read("src/analytics/metricGuide.ts"), /where the person stayed or clicked \(GA4 engaged sessions\)\. Bot and drive-by visits aren't counted/);
  assert.match(read("src/analytics/intelligenceMirror.ts"), /ga_sessions: "Visits \(people who stayed or clicked\)"/);
  assert.match(read("src/arion/pages/analytics/AnalyticsOverview.tsx"), /Bot and drive-by visits aren't counted\./);
  assert.match(read("src/help/howto/reading-insights.ts"), /heading: "What Visits counts"/);
});

// Brandon: no decimal visits anywhere the owner sees them (65.7 -> 66, 32.7 -> 33, 0.7 -> under 1).
test("visits and people are whole numbers: the metrics use the count format, which rounds and says under 1", async () => {
  const dash = read("src/analytics/arionDashboards.ts");
  for (const k of ["ga_sessions", "ga_users", "ga_new_users"]) assert.match(dash, new RegExp(`m\\("${k}", "[^"]+", "count"`));
  const { fmtValue } = await import("../src/analytics/insightsBI.ts");
  assert.equal(fmtValue(65.7, "count"), "66");
  assert.equal(fmtValue(32.7, "count"), "33");
  assert.equal(fmtValue(0.7, "count"), "under 1");
  assert.equal(fmtValue(0, "count"), "0");
  assert.equal(fmtValue(1234.4, "count"), "1,234");
  const { formatValue } = await import("../src/components/insights/insightsParts.tsx");
  assert.equal(formatValue(65.7, "count"), "66");
  assert.equal(formatValue(0.3, "count"), "under 1");
});
