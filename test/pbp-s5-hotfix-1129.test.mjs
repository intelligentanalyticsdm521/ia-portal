// pbp-s5-hotfix-1129.test.mjs - D-PBP-S5-BIZPROFILE-CONNECT, the live part (29 Nov 2026): Business Profile > Locations'
// empty state button Connect Google Business Profile went to /app/settings/tenant, which is no route (the Portal bounced
// to Home). It goes to Business Profile > Overview, where Connect Google is.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s5-hotfix-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Locations' Connect Google Business Profile opens Business Profile > Overview, a real route", () => {
  const src = read("src/arion/pages/business/BusinessLocations.tsx");
  assert.doesNotMatch(src, /href="\/app\/settings\/tenant/);
  // Production carries the address; the review line names it once (GbpStatusCard GBP_OVERVIEW_ROUTE).
  assert.match(src, /href=(?:"\/app\/services\/arion_business_overview"|\{GBP_OVERVIEW_ROUTE\})/);
  if (/\{GBP_OVERVIEW_ROUTE\}/.test(src)) assert.match(read("src/arion/pages/business/GbpStatusCard.tsx"), /GBP_OVERVIEW_ROUTE = '\/app\/services\/arion_business_overview'/);
  const app = read("src/App.tsx");
  assert.doesNotMatch(app, /path="settings\/tenant"/, "still no such route: the old link was dead");
  assert.match(read("src/components/SubNav.tsx"), /route: "\/app\/services\/arion_business_overview"/);
});
