// test/search-rows-show-menu-path.test.mjs - D-SEARCH-ROWS-SHOW-INTERNAL-NAMES (29 Nov 2026): top bar Search rows
// read "LUMEN · /app/services/spark_calendar" and "MY_BRAND · ..." (an internal product code and a raw address).
// Fix: the row's second line is the menu path, the way Help says it ("Digital Presence > Creative Studio > Social Hub").
// MUTATION-TESTED: the old `{r.product} · {r.route}` line put back -> test 4 red; the path join removed -> test 1 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathsByKey, searchRowWhere, RAIL_GROUP_BY_SECTION } from "../src/lib/searchRowWhere.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const index = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const paths = pathsByKey(index.entries);

test("a page in the menu reads its menu path, joined with >", () => {
  assert.equal(searchRowWhere("my_brand_calendar", "MY_BRAND", paths), "Digital Presence > Creative Studio > Social Hub");
  assert.equal(searchRowWhere("oliver_schedule", "OLIVER", paths), "Invoicing & Administration > Jobs > Schedule");
});
test("a page with no menu row of its own reads the menu group its product lives in", () => {
  assert.equal(paths.has("spark_calendar"), false);
  assert.equal(searchRowWhere("spark_calendar", "LUMEN", paths), "CRM & Marketing");
  assert.equal(searchRowWhere("whatever", "NOT_A_SECTION", paths), "IDA");
});
test("no catalog row's line shows a product code or an address", () => {
  for (const s of SERVICE_CATALOG) {
    const line = searchRowWhere(s.key, s.section, paths);
    assert.doesNotMatch(line, /\/app\/|LUMEN|MY_BRAND|_/, `${s.key}: ${line}`);
    assert.ok(line.length > 0, s.key);
  }
  for (const g of Object.values(RAIL_GROUP_BY_SECTION)) assert.doesNotMatch(g, /LUMEN|MY_BRAND|_/);
});
test("the Search row uses the menu path, not the product code and route", () => {
  const src = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(src, /searchRowWhere\(r\.key, r\.product, paths\)/);
  assert.doesNotMatch(src, /\{r\.product\} · \{r\.route\}/);
});
