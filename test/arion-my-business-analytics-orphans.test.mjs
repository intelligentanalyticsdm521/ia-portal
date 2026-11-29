// test/arion-my-business-analytics-orphans.test.mjs - D-ARION-PAGES-BLANK-ON-ADDRESS-CHANGE (29 Nov 2026): the lead said
// My Business and Website Analytics blank to "Loading ARION data" on every address change like the old Dashboard did.
// Read in code and clicked in the pane: the pages that carry `loading={loadingSites || loading}`
// (ArionMyBusinessPage, ArionWebsiteAnalyticsPage) are orphans (only the deprecated ArionDomainsPage and
// ArionWebsitesPage re-export them; nothing routes to those). The live Business Profile and Website Analytics
// menu pages do not use ArionServiceLayout. This guard fails the day someone routes an orphan, so it adopts
// arionDashWaiting (lib/arionDashboard.ts) first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

function files(dir) {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(n) ? [p] : []; });
}
const src = files(fileURLToPath(new URL("../src", import.meta.url))).map((p) => [p.split("\\").join("/"), readFileSync(p, "utf8")]);
const importers = (name) => src.filter(([p, t]) => !p.endsWith(`/${name}.tsx`) && new RegExp(`from ['"][^'"]*/${name}['"]|import[(]['"][^'"]*/${name}['"]`).test(t)).map(([p]) => p.split("/").pop());

test("the two pages that blank on every address change are reached by nothing but deprecated re-exports", () => {
  assert.deepEqual(importers("ArionMyBusinessPage"), ["ArionDomainsPage.tsx"]);
  assert.deepEqual(importers("ArionWebsiteAnalyticsPage"), ["ArionWebsitesPage.tsx"]);
  assert.deepEqual(importers("ArionDomainsPage"), []);
  assert.deepEqual(importers("ArionWebsitesPage"), []);
});
