// test/insights-find-report-count.test.mjs - D-INSIGHTS-FIND-REPORT-COUNT-DIFFERS-FROM-ALL (page-by-page
// pre-walk, third pass): Ledger & Reporting > Insights > Reports said "Find a report (12)" while the All chip
// said 15. The chip counts every row in the list (the reports plus the More reports rows, rowCats); the search
// box counted only the reports (entries).
// Fix: the search box reads rowCats.length, the same list the chips count.
// MUTATION-TESTED: the placeholder put back to entries.length -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/insights/InsightsBI.tsx", import.meta.url), "utf8");
test("the search box count is the list the All chip counts", () => {
  assert.match(src, /placeholder=\{`Find a report \(\$\{rowCats\.length\}\)`\}/);
  assert.doesNotMatch(src, /Find a report \(\$\{entries\.length\}\)/);
  assert.match(src, /categoryChips\(m\.product as InsightsProduct, rowCats\)/, "the chips still count rowCats");
});
