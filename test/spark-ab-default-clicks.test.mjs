// IDA research fix (16 Nov 2026): Apple Mail Privacy Protection inflates opens, so a new A/B test picks its
// winner by clicks unless the owner chooses opens. An explicit choice is kept.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the campaign composer defaults the A/B winner to clicks, resets to clicks, and keeps a stored open_rate", () => {
  const s = read("../src/components/spark/SparkCampaignComposerModal.tsx");
  assert.match(s, /useState<AbMetric>\("click_rate"\)/);
  assert.match(s, /setAbMetric\("click_rate"\); setAbSplit\(100\)/);
  assert.match(s, /setAbMetric\(t\.winner_metric === "open_rate" \? "open_rate" : "click_rate"\)/);
  assert.ok(s.indexOf('<option value="click_rate">Clicks (recommended)') < s.indexOf('<option value="open_rate">Opens'), "Clicks is listed first");
  assert.match(s, /Apple Mail inflates opens/);
});

test("the A/B tests page defaults to click rate in every form", () => {
  const s = read("../src/pages/spark/SparkAbTestsPage.tsx");
  assert.doesNotMatch(s, /metric: "open_rate"/);
  // review/1117: the A/B auto-finish switch (SPARK_AB_AUTO_FINISH) uses the server's default when on, clicks when off.
  assert.equal((s.match(/metric: "click_rate"/g) || []).length, 1);
  assert.match(s, /metric: cfg\.enabled \? cfg\.default_metric : "click_rate"/);
  assert.match(s, /form\.metric \|\| "click_rate"/);
});

test("Ask IDA steps and the tour say clicks are the default", () => {
  assert.match(read("../src/help/helpTerms.ts"), /pick the winner by clicks \(the default\) or opens \(Apple Mail inflates open counts\)/);
  assert.match(read("../src/journeys/content/sparkPages.ts"), /pick the winner by clicks \(the default, because Apple Mail inflates open counts\)/);
  assert.match(read("../src/help/helpIndex.json"), /pick the winner by clicks \(the default\) or opens/);
});
