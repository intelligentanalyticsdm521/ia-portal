// SPARK Campaign Performance (demo recording 13 Nov 2026): "0 in Strong (40%+
// open)" and an empty 12-month chart while the November campaign opened at 47%.
// The band tests for Strong and Healthy were stubbed `() => false`, and the
// campaigns carried no series. LUMEN now gives each campaign its open rate in
// the month it went out; the bands read it.
//
// MUTATION CHECK (13 Nov 2026): Strong's test back to `() => false` -> RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveDeepReport } from "../src/analytics/deepReport.ts";
import { deepConfigFor } from "../src/analytics/deepConfigs.ts";

const at = (i, v) => { const s = new Array(12).fill(null); s[i] = v; return s; };
const report = {
  id: "spark_campaigns", section: "campaign_performance.opens", label: "Campaign Performance", kind: "feed",
  itemLabel: "Campaign", format: "number", higherIsBetter: true,
  items: [
    { name: "November newsletter", series: at(11, 47), extra: { sent: 300, openRate: 47 } },
    { name: "October offer", series: at(10, 31), extra: { sent: 280, openRate: 31 } },
    { name: "September tips", series: at(9, 12), extra: { sent: 260, openRate: 12 } },
  ],
};

test("a 47% campaign this month is 1 in Strong; the chart counts each campaign in its month and band", () => {
  const d = deriveDeepReport(report, deepConfigFor("spark_campaigns"));
  assert.equal(d.distribution.kind, "bands");
  const [strong, healthy, weak] = d.distribution.series;
  assert.equal(strong.values[11], 1, "November: one Strong campaign");
  assert.equal(healthy.values[10], 1, "October: one Healthy");
  assert.equal(weak.values[9], 1, "September: one Weak");
  assert.match(d.narrative, /1 in Strong \(40%\+ open\)/);
  assert.ok(d.stats.some((s) => s.label === "Strong (40%+ open)" && s.value === "1"));
});
