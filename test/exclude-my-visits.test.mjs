// test/exclude-my-visits.test.mjs - D-INSIGHTS-INTERNAL-TRAFFIC (20 Nov 2026): "Exclude this browser from my stats".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { excludeLink, EXCLUDE_AVAILABLE_FROM, liveHasExclude } from "../src/arion/sites/excludeMyVisits.ts";

test("the link opens the live site once with the flag the site's analytics check reads", () => {
  assert.equal(excludeLink("https://intelligentanalyticsdm.com/", true), "https://intelligentanalyticsdm.com/?ia_exclude=1");
  assert.equal(excludeLink("https://example.org", false), "https://example.org/?ia_exclude=0");
  assert.equal(excludeLink("", true), null);
  assert.equal(excludeLink(null, true), null);
});

test("a website published before the check existed is told to publish once", () => {
  assert.equal(liveHasExclude(null), false);
  assert.equal(liveHasExclude("2026-11-19T10:00:00Z"), false);
  assert.equal(liveHasExclude(EXCLUDE_AVAILABLE_FROM), true);
  assert.equal(liveHasExclude("2026-12-01T00:00:00Z"), true);
});

test("Settings > ARION > Publishing shows the card with both buttons and the plain words", () => {
  const src = fs.readFileSync(new URL("../src/arion/pages/settings/PublishingSettings.tsx", import.meta.url), "utf8");
  assert.match(src, /<ExcludeMyVisitsCard/);
  const card = fs.readFileSync(new URL("../src/arion/sites/ExcludeMyVisitsCard.tsx", import.meta.url), "utf8");
  for (const t of ["exclude-this-browser", "count-this-browser", "Exclude this browser from my stats"]) assert.ok(card.includes(t), t);
  assert.match(card, /does not change visits already counted/i);
});

test("ARION Insights' Sessions card says its visits include your own until you exclude them", () => {
  const src = fs.readFileSync(new URL("../src/analytics/arionDashboards.ts", import.meta.url), "utf8");
  assert.match(src, /Direct means people who typed your address[^"]*includes you and your team[^"]*Exclude this browser from my stats/);
});
