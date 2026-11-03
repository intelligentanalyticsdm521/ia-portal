// test/sales-billing-card.test.mjs — the Sales card on Plan & Pricing lists what
// each SPARK plan REALLY includes (Brandon, 23 Oct 2026), and every feature a line
// names is a live catalog row at that SPARK tier or below (platform-api
// db/seed/feature_catalog.json, the production catalog the help index is built
// from: HELP_SEED for a release, else platform-api origin/main).
//
// Brandon, 3 Nov 2026: the SPARK Sales add-on is retired. Its features are in
// SPARK Pro and SPARK Business (smart pricing OLIVER Pro, Property Maps any Pro
// plan), so the card sells nothing and no line may sit on an add-on row.
//
// MUTATION RUN: Business's words without "round robin" -> RED; a row moved back
// to addon spark_sales -> RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_PATH } from "../scripts/gen-help-index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(ROOT, "src/components/billing/UsageAndSalesAddOns.tsx"), "utf8");
const plan = (key) => new RegExp(`key: '${key}', name: '[A-Za-z ]+', words: '([^']+)'`).exec(src)?.[1] || "";
const seed = JSON.parse(readFileSync(SEED_PATH, "utf8"));
const rows = new Map((seed.features || []).map((f) => [f.key, f]));

/** Each phrase on a line, and the catalog row it promises. */
const CLAIMS = {
  pro: [
    ["up to 5 pipelines", "spark_sales_pipeline_limit"],
    ["a Proposals list", "spark_sales_quote_tracking"],
    ["your own sales booking page", "spark_sales_booking_links"],
    ["proposals from the deal card", "spark_sales_proposals"],
    ["proposal tracking", "spark_sales_quote_tracking"],
    ["booking links", "spark_sales_booking_links"],
    ["deal goes quiet", "spark_sales_quiet_alerts"],
    ["deal steps in workflows", "spark_sales_deal_steps"],
    ["revenue forecast total", "spark_sales_forecast"],
    ["follow-up journeys", "spark_sales_sequences"],
    ["click-to-call", "spark_sales_click_to_call"],
  ],
  business: [
    ["revenue forecast by rep", "spark_sales_forecast_by_rep"],
    ["renewal and upsell deals", "spark_sales_account_growth"],
    ["win and loss reasons", "spark_sales_forecast_reasons"],
    ["manager approval", "spark_sales_proposal_approval"],
    ["AI deal assistant", "spark_sales_ai_assistant"],
    ["round robin", "spark_sales_round_robin"],
  ],
};
const ORDER = ["pro", "business"];

test("each line names what its SPARK plan includes, and each one is live in the catalog at that tier or below, with no add-on", () => {
  for (const [key, claims] of Object.entries(CLAIMS)) {
    const words = plan(key);
    assert.ok(words, `${key} has words`);
    for (const [phrase, featureKey] of claims) {
      assert.ok(words.toLowerCase().includes(phrase.toLowerCase()), `${key}: "${phrase}"`);
      const row = rows.get(featureKey);
      assert.ok(row, `${featureKey} is in the catalog`);
      assert.equal(row.availability, "live", `${featureKey} is live (a line never promises what is not built)`);
      assert.equal(row.addon, null, `${featureKey} is in a plan, not an add-on (3 Nov 2026)`);
      assert.equal(row.product, "spark", featureKey);
      assert.ok(ORDER.indexOf(row.min_tier) >= 0 && ORDER.indexOf(row.min_tier) <= ORDER.indexOf(key), `${featureKey} comes with SPARK ${key}`);
    }
  }
});

test("the card sells nothing and never names the retired add-on or its rungs", () => {
  const code = src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  assert.doesNotMatch(code, /checkout\(/, "no checkout on this card");
  assert.doesNotMatch(code, /SPARK Sales|Essentials|Growth|Authority/, "no add-on words on screen");
  assert.match(plan("pro"), /follow-up journeys/);
  assert.doesNotMatch(plan("pro"), /sequence/i);
});

test("no Sales feature is back behind an add-on in the catalog the Portal is built against", () => {
  const live = [...rows.values()].filter((r) => r.addon === "spark_sales" && r.availability !== "hidden").map((r) => r.key);
  assert.deepEqual(live, [], "a row with addon spark_sales must be hidden");
  const pm = rows.get("spark_sales_property_measure");
  assert.equal(pm.name, "Property Maps");
  assert.equal(pm.product, null, "Property Maps is any Pro plan");
  assert.equal(pm.min_tier, "pro");
  assert.equal(rows.get("spark_sales_smart_pricing").product, "oliver");
});
