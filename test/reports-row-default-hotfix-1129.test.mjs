// D-STELLA-REPORTS-ROW-DEFAULT production hotfix (29 Nov 2026): a row click on the report that opens first
// (no report in the address) did nothing, because biHref drops an item that has no report.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/reports-row-default-hotfix-1129.test.mjs
// MUTATION CHECK (run by hand): openRow without `report: a.report || report.id` -> the first test went red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(ROOT, "src/components/insights/InsightsBI.tsx"), "utf8").replace(/\r\n/g, "\n");

test("a report's row carries the report in its address, even on the report that opens first", () => {
  assert.match(src, /const openRow = \(name: string\) => navigate\(biHref\(\{ \.\.\.a, report: a\.report \|\| report\.id, item: name \}\), \{ replace: true \}\)/);
  assert.match(src, /onClick=\{\(\) => openRow\(r\.name\)\} data-bi-row=\{r\.name\}/);
  assert.doesNotMatch(src, /onClick=\{\(\) => navigate\(biHref\(\{ \.\.\.a, item: r\.name \}\)/, "the old row click is gone");
});

test("biHref drops an item with no report (why the report must ride along)", async () => {
  const { biHref } = await import("../src/analytics/insightsBI.ts");
  const base = { product: "stella", view: "catalogue", range: 3, compare: "prev" };
  assert.doesNotMatch(biHref({ ...base, item: "Meals" }), /item=/);
  assert.match(biHref({ ...base, report: "stella_expenses_by_account", item: "Meals" }), /item=Meals/);
});
