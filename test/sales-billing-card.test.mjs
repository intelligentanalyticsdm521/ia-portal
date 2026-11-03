// test/sales-billing-card.test.mjs — the SPARK Sales card on Plan & Pricing lists
// what each rung REALLY includes (Brandon, 23 Oct 2026), and every feature a line
// names is a live catalog row at that rung (platform-api db/seed/feature_catalog.json).
// Authority names Measure the property and Smart pricing (audit finding:
// UsageAndSalesAddOns.tsx:18 did not).
//
// MUTATION RUN: Authority's words without "Smart pricing" -> RED.
// 2 Nov 2026 (Sales & Leads menu): Essentials names your own sales booking page
// and the Proposals list; Growth says follow-up journeys, not sequences. Both
// stand on the catalog rows that are live today (booking links, sequences)
// until platform-api adds rows of their own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(ROOT, "src/components/billing/UsageAndSalesAddOns.tsx"), "utf8");
const rung = (key) => new RegExp(`key: '${key}', name: '[A-Za-z]+', words: '([^']+)'`).exec(src)?.[1] || "";
const seed = JSON.parse(readFileSync(path.resolve(ROOT, "..", "platform-api-septa", "db", "seed", "feature_catalog.json"), "utf8"));
const rows = new Map((seed.features || []).map((f) => [f.key, f]));

/** Each phrase on a line, and the catalog row it promises. */
const CLAIMS = {
  essentials: [
    ["one pipeline", "spark_sales_pipeline_limit"],
    ["a Proposals list", "spark_sales_quote_tracking"],
    ["your own sales booking page", "spark_sales_booking_links"],
    ["proposals from the deal card", "spark_sales_proposals"],
    ["proposal tracking", "spark_sales_quote_tracking"],
    ["booking links", "spark_sales_booking_links"],
    ["deal goes quiet", "spark_sales_quiet_alerts"],
    ["deal steps in workflows", "spark_sales_deal_steps"],
    ["revenue forecast total", "spark_sales_forecast"],
  ],
  growth: [
    ["revenue forecast by rep", "spark_sales_forecast_by_rep"],
    ["follow-up journeys", "spark_sales_sequences"],
    ["click-to-call", "spark_sales_click_to_call"],
    ["renewal and upsell deals", "spark_sales_account_growth"],
  ],
  authority: [
    ["win and loss reasons", "spark_sales_forecast_reasons"],
    ["manager approval", "spark_sales_proposal_approval"],
    ["AI deal assistant", "spark_sales_ai_assistant"],
    ["round robin", "spark_sales_round_robin"],
    ["Measure the property", "spark_sales_property_measure"],
    ["Smart pricing", "spark_sales_smart_pricing"],
  ],
};
const ORDER = ["essentials", "growth", "authority"];

test("each line names what its rung includes, and each one is live in the catalog at that rung or below", () => {
  for (const [key, claims] of Object.entries(CLAIMS)) {
    const words = rung(key);
    assert.ok(words, `${key} has words`);
    for (const [phrase, featureKey] of claims) {
      assert.ok(words.toLowerCase().includes(phrase.toLowerCase()), `${key}: "${phrase}"`);
      const row = rows.get(featureKey);
      assert.ok(row, `${featureKey} is in the catalog`);
      assert.equal(row.availability, "live", `${featureKey} is live (a line never promises what is not built)`);
      assert.equal(row.addon, "spark_sales");
      assert.ok(ORDER.indexOf(row.addon_min_tier) <= ORDER.indexOf(key), `${featureKey} comes with ${key}`);
    }
  }
});

test("Growth says follow-up journeys, never sequences (the one Workflow Builder replaced them)", () => {
  assert.match(rung("growth"), /follow-up journeys/);
  assert.doesNotMatch(rung("growth"), /sequence/i);
  assert.doesNotMatch(rung("essentials"), /from your OLIVER booking page/, "the sales booking page is the add-on's own");
});

test("Authority names Measure the property and Smart pricing", () => {
  assert.match(rung("authority"), /Measure the property/);
  assert.match(rung("authority"), /Smart pricing/);
});
