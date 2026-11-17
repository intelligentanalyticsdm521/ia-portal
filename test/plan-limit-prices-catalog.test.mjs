// test/plan-limit-prices-catalog.test.mjs
//
// D-PLAN-LIMIT-PRICE-DEV-STRIPE (17 Nov 2026). On DEV the social networks box said "Move up to ARION
// Standard, Facebook and Instagram, $29.99 a month"; getida.ai says $49.99. The box types no price:
// src/hooks/usePlanPrices.ts reads oliver-api GET /signup/catalog (the Stripe prices sign-up charges),
// and DEV's oliver-api reads the Stripe TEST account, whose plan prices are still August's. Production
// answers the getida.ai prices.
//
// This test pins the chain: every plan-limit box's price IS the catalog's price for the plan it
// names (computed from the catalog answer, never typed here), the production catalog answer of
// 17 Nov 2026 equals getida.ai's price book (arion-api scripts/dev/getida-site/design.mjs, when it
// is beside this repo), and no price is typed in the box's code.
//
// MUTATIONS (each made, red here, restored):
//   P1 the way-up button prices the CURRENT plan, not the next one   -> "the box's price is the catalog's" red
//   P2 pricesFromCatalog reads the yearly price                       -> "the box's price is the catalog's" red
//   P3 a price typed in planLimit.ts (standard: 29.99)                -> "no price typed" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { wayUpButtons, moneyMonth, nextTier } from "../src/lib/planLimit.ts";
import { pricesFromCatalog } from "../src/hooks/usePlanPrices.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const CATALOG = JSON.parse(read("test/fixtures/signup-catalog-prices-2026-11-17.json"));
const PRICES = { arion: pricesFromCatalog(CATALOG.arion), oliver: pricesFromCatalog(CATALOG.oliver), spark: pricesFromCatalog(CATALOG.spark) };
const planUsd = (product, key) => {
  const row = CATALOG[product].plans.find((p) => p.key === key);
  return row ? row.pricing.monthly_usd : null;
};
const cap = (setting, unit, wayUp = { kind: "upgrade", label: "Upgrade your plan" }, limit = 1, used = 1) =>
  ({ setting, limit, used, unit, wayUp, sentence: "x" });

test("the box's price is the catalog's, for the plan the button names (ARION, OLIVER)", () => {
  const cases = [
    ["arion", "CAP_SOCIAL_NETWORKS_ENFORCE", "social networks"],
    ["arion", "CAP_SOCIAL_POSTS_ENFORCE", "social posts a month"],
    ["arion", "CAP_ARION_STORAGE_ENFORCE", "GB"],
    ["oliver", "CAP_OLIVER_STORAGE_ENFORCE", "GB"],
  ];
  let checked = 0;
  for (const [product, setting, unit] of cases) {
    for (const tier of ["lite", "standard", "pro"]) {
      const next = nextTier(tier);
      const want = planUsd(product, next);
      assert.ok(want > 0, `${product} ${next} has a catalog price`);
      const [b] = wayUpButtons(cap(setting, unit), { tier, prices: PRICES[product] });
      assert.match(b.label, new RegExp(`${next}$`, "i"), `${setting} on ${tier}: ${b.label}`);
      assert.ok(b.detail.endsWith(moneyMonth(want)), `${setting} on ${tier}: "${b.detail}" ends with "${moneyMonth(want)}"`);
      checked++;
    }
  }
  assert.equal(checked, 12);
  // The one the coordinator clicked: ARION Free, social networks.
  const [free] = wayUpButtons(cap("CAP_SOCIAL_NETWORKS_ENFORCE", "social networks"), { tier: "lite", prices: PRICES.arion });
  assert.deepEqual([free.label, free.detail], ["Move up to ARION Standard", `Facebook and Instagram, ${moneyMonth(planUsd("arion", "standard"))}`]);
});

test("the box's price is the catalog's: OLIVER users and the extra user", () => {
  const extra = { kind: "addon", label: "Add an extra user", priceMonthly: 15 };
  const [add, plans] = wayUpButtons(cap("CAP_USERS_ENFORCE", "users", extra, 5, 5), { tier: "pro", prices: PRICES.oliver });
  assert.equal(add.detail, moneyMonth(15));
  assert.ok(plans.detail.endsWith(moneyMonth(planUsd("oliver", "business"))), plans.detail);
  const [free] = wayUpButtons(cap("CAP_USERS_ENFORCE", "users", { kind: "upgrade", label: "Upgrade your plan" }), { tier: "lite", prices: PRICES.oliver });
  assert.ok(free.detail.includes(moneyMonth(planUsd("oliver", "standard"))), free.detail);
});

test("the box's price is the catalog's: SPARK contacts on Free and on a volume", () => {
  const vols = CATALOG.spark.volumes;
  const [free] = wayUpButtons(cap("CAP_SPARK_CONTACTS_ENFORCE", "contacts", { kind: "volume", label: "x" }, 500, 500), { tier: "lite", prices: PRICES.spark });
  assert.ok(free.detail.endsWith(moneyMonth(vols[0].pricing.monthly_usd)), free.detail);
  const [up] = wayUpButtons(cap("CAP_SPARK_CONTACTS_ENFORCE", "contacts", { kind: "volume", label: "x" }, vols[0].contacts, vols[0].contacts), { tier: "standard", prices: PRICES.spark, volume: vols[0].volume });
  assert.equal(up.label, `Move to the ${vols[1].volume} volume`);
  assert.ok(up.detail.endsWith(moneyMonth(vols[1].pricing.monthly_usd)), up.detail);
});

test("the production catalog of 17 Nov 2026 is getida.ai's price book (when arion-api is beside this repo)", async (t) => {
  const design = ["C:/dev/iadm/rv-arion/scripts/dev/getida-site/design.mjs", "C:/dev/iadm/ic-arion/scripts/dev/getida-site/design.mjs"].find(existsSync);
  if (!design) { t.skip("arion-api's getida.ai design.mjs is not beside this repo"); return; }
  const { PRICE_BOOK } = await import(pathToFileURL(design).href);
  for (const [product, book] of [["arion", PRICE_BOOK.ARION], ["oliver", PRICE_BOOK.OLIVER]]) {
    for (const key of ["standard", "pro", "business"]) {
      const row = CATALOG[product].plans.find((p) => p.key === key);
      assert.deepEqual([row.pricing.monthly_usd, row.pricing.annual_usd], book[key], `${product} ${key}`);
    }
  }
  for (const v of CATALOG.spark.volumes) {
    const row = PRICE_BOOK.SPARK.volumes.find((r) => r[0] === v.volume);
    assert.ok(row, `SPARK ${v.volume} is on getida.ai`);
    assert.deepEqual([v.contacts, v.pricing.monthly_usd, v.pricing.annual_usd], [row[2], row[4], row[5]], `SPARK ${v.volume}`);
  }
  for (const key of ["pro", "business"]) {
    const a = CATALOG.spark.featureAddons[key];
    assert.deepEqual([a.pricing.monthly_usd, a.pricing.annual_usd], PRICE_BOOK.SPARK.tiers[key], `SPARK ${key}`);
  }
});

test("no price typed in the box's code (the prices are the catalog's)", () => {
  for (const f of ["src/lib/planLimit.ts", "src/hooks/usePlanPrices.ts", "src/components/planLimit/PlanLimit.tsx"]) {
    const code = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.ok(!/\b\d{1,4}\.\d{2}\b/.test(code), `${f} types a price`);
  }
});
