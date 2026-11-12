// test/group-bill-invoice-layout.test.mjs — "One bill for your group" reads like the invoice.
// Brandon, walk 2.7 (12 Nov 2026): "I'd go with line items how they'd see it in their invoice and
// then I'd group the businesses/locations together ... Subtotals for the business/location with
// total discounts and then the total." Source-read of GroupBillCard.tsx (the card has no pure
// helper to drive), so each assertion pins one piece of that layout.
// Mutation (run by hand 12 Nov 2026): the old Product | Business | Plan | A month table put back
// -> G1, G2 and G3 fail.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(ROOT, "src/components/billing/GroupBillCard.tsx"), "utf8");

test("G1 one block per business, its lines inside it", () => {
  assert.match(src, /bill\.businesses\s*\n?\s*\.map\(\(b\) => \(\{ \.\.\.b, rows: bill\.rows\.filter\(\(r\) => r\.tenant_id === b\.tenant_id\) \}\)\)/);
  assert.match(src, /data-bill-business=\{b\.tenant_id\}/);
  assert.match(src, /<span className="min-w-0 flex-1">\{r\.plan_label\}<\/span>/, "each line is its plan as on the invoice");
});

test("G2 each business shows Subtotal, Group discount and its own total", () => {
  assert.match(src, />Subtotal</);
  assert.match(src, /Group discount <span/);
  assert.match(src, /\{b\.name\} total/);
});

test("G3 the group ends with all-business subtotal, group discounts and the total", () => {
  assert.match(src, /Subtotal, all businesses/);
  assert.match(src, /data-tour="group-bill-savings"><dt>Group discounts<\/dt>/);
  assert.match(src, /Total a month, one card/);
  assert.doesNotMatch(src, />Product<\/th>/, "no product-by-business table");
});

test("G4 the tour anchors the walkthroughs use are all still on the card", () => {
  for (const a of ["group-bill", "group-bill-plan", "group-bill-preview", "group-bill-savings", "group-bill-total"]) {
    assert.ok(src.includes(`data-tour="${a}"`), a);
  }
});
