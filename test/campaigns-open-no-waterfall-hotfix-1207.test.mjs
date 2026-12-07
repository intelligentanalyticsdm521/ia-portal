// SPARK > Campaigns opened slowly on production (7 Dec 2026, D-CAMPAIGNS-SLOW-OPEN).
// Intelligent Analytics, 13 campaigns: the list read "Loading" for 5 s and the chart
// was still loading at 7 s. Cause: three calls ran one behind the other. The page gave
// loading to SparkPageShell, which does not draw its children while loading, so the
// chart (GET /campaigns/perf) and the usage banner began only after the list; and the
// A/B tests (GET /ab-tests) were asked for only after the list had come back.
//
// MUTATION CHECK: loading={loading} back on the shell -> "the shell is never given
// loading" RED; the ab-tests call awaited after the list -> "asked for before the list
// is awaited" RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../src/pages/spark/SparkCampaignsPage.tsx", import.meta.url), "utf8");

test("the shell is never given loading, so the chart and banner start their calls at once", () => {
  assert.match(page, /<SparkPageShell title="Campaigns"[^>]*loading=\{false\}/);
  assert.doesNotMatch(page, /<SparkPageShell title="Campaigns"[^>]*loading=\{loading\}/);
});

test("the list shows its own Loading row while it reads", () => {
  assert.match(page, /loading && campaigns\.length === 0/);
  assert.match(page, /Loading campaigns/);
});

test("the A/B tests are asked for before the list is awaited", () => {
  const ab = page.indexOf('get<{ data: AbTestRow[] }>("/api/v1/ab-tests")');
  const list = page.indexOf("await loadAllCampaigns");
  assert.ok(ab > 0 && list > 0 && ab < list);
});
