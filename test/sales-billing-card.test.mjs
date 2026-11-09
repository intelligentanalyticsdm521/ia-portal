// test/sales-billing-card.test.mjs — Plan & Pricing has NO Sales card (Brandon,
// 6 Nov 2026: "Sales is just a navigation and feature of spark"), and no Sales
// feature sits behind an add-on in the catalog the Portal is built against
// (platform-api db/seed/feature_catalog.json).
//
// Brandon, 3 Nov 2026: the SPARK Sales add-on is retired. Its features are in
// SPARK Pro and SPARK Business (smart pricing OLIVER Pro, Property Maps any Pro
// plan), so the card sells nothing and no line may sit on an add-on row.
//
// MUTATION RUN: the Sales card put back -> RED; a row moved back to addon
// spark_sales -> RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_PATH } from "../scripts/gen-help-index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(ROOT, "src/components/billing/UsageAndSalesAddOns.tsx"), "utf8");
const seed = JSON.parse(readFileSync(SEED_PATH, "utf8"));
const rows = new Map((seed.features || []).map((f) => [f.key, f]));

test("Plan & Pricing has no Sales card: Sales is a section of SPARK (Brandon, 6 Nov 2026)", () => {
  const code = src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  assert.doesNotMatch(code, /Sales comes with|SPARK Pro|SPARK Business|data-sales/, "no Sales card words");
  assert.doesNotMatch(code, /checkout\(/, "nothing sold here");
  assert.match(code, /data-usage-link/, "the AI and agent usage link stays");
});

test("no Sales feature is back behind an add-on in the catalog the Portal is built against", () => {
  const live = [...rows.values()].filter((r) => r.addon === "spark_sales" && r.availability !== "hidden").map((r) => r.key);
  assert.deepEqual(live, [], "a row with addon spark_sales must be hidden");
  const pm = rows.get("spark_sales_property_measure");
  assert.equal(pm.name, "Property Maps");
  assert.equal(pm.product, "spark", "Property Maps is SPARK Pro and up (Brandon, 6 Nov 2026)");
  assert.equal(pm.min_tier, "pro");
  assert.equal(rows.get("spark_sales_smart_pricing").product, "oliver");
});
