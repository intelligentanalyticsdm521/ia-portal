// The Shop and donations are ARION Pro and up (Brandon, 22 Oct 2026).
// Lite and Standard see the locked card with an upgrade, never an error; plan
// surfaces show the TOTAL per sale at each plan with "See full fee terms";
// only /fees splits it into our fee and Stripe's processing.
//
// MUTATION-TESTED 22 Oct 2026: the plan refusal sent to "coming soon" (red),
// the Business row given a fee on /fees (red), the fee link pointed away
// from /fees (red): each restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shopFeeRows } from "../src/lib/publicFees.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const BODY = {
  payments_terms: "x", stripe_rate: "y", plans: [],
  shop: {
    summary: "Pro: 2.9% + 45¢ per sale · Business: 2.9% + 30¢ per sale",
    plans: [
      { plan: "pro", label: "Pro", total: "2.9% + 45¢ per sale", stripe: { percent: 2.9, flat: 0.3 }, ours: { percent: 0, flat: 0.15, cap: null, line: "$0.15 per payment" } },
      { plan: "business", label: "Business", total: "2.9% + 30¢ per sale", stripe: { percent: 2.9, flat: 0.3 }, ours: null },
    ],
  },
};

test("/fees splits the Shop's fee by ARION plan: Pro our $0.15 + Stripe's; Business none of ours", () => {
  const rows = shopFeeRows(BODY);
  assert.deepEqual(rows[0], { plan: "pro", label: "ARION Pro", total: "2.9% + 45¢ per sale", ours: "$0.15 per payment", stripe: "2.9% + $0.30 per card payment" });
  assert.equal(rows[1].ours, "None");
  assert.equal(rows[1].total, "2.9% + 30¢ per sale");
  assert.deepEqual(shopFeeRows({ payments_terms: "", stripe_rate: "", plans: [] }), [], "an older API without the Shop section shows no Shop table");
  assert.match(read("src/pages/public/PublicFeesPage.tsx"), /shopFeeRows\(body\)[\s\S]*data-shop-fees/);
});

test("Lite and Standard: the plan refusal is the locked card with an upgrade, never coming soon or an error", () => {
  const shop = code(read("src/arion/pages/website/WebsiteShop.tsx"));
  const catchBlock = shop.slice(shop.indexOf("} catch (e) {"), shop.indexOf("}, [api]);"));
  assert.ok(catchBlock.indexOf("shopPlanNeeded(e)") >= 0 && catchBlock.indexOf("shopPlanNeeded(e)") < catchBlock.indexOf("notOnOliver(e)"), "a plan refusal is read before the no-OLIVER case");
  assert.match(catchBlock, /setLoad\(\{ state: 'locked', needs \}\)/);
  assert.match(shop, /if \(load\.state === 'locked'\) return <ShopLocked needs=\{load\.needs\} \/>/);
  assert.match(shop, /function notOnOliver[\s\S]*?\{\n  const err/, "the plan refusal is no longer counted as no OLIVER");
  const locked = shop.slice(shop.indexOf("function ShopLocked"), shop.indexOf("function ShopComingSoon"));
  assert.match(locked, /Upgrade to \{needs\}/);
  assert.match(locked, /href="\/app\/settings\/plan-pricing"/);
  // 8 Dec 2026 (Brandon): "we don't need to advertise this until they go to add the shop": no fees on the locked card.
  assert.doesNotMatch(locked, /<ShopFeeTotals /);
  assert.doesNotMatch(locked, /ErrorBanner|0\.15|15¢|our fee/i);
});

test("the plan surfaces' fee sentence: the per-plan totals from /public/fees, linked to /fees; no lock card shows it (8 Dec 2026)", () => {
  const totals = code(read("src/arion/pages/website/shop/ShopFeeTotals.tsx"));
  assert.match(totals, /\/public\/fees/);
  assert.match(totals, /shop\?\.summary/, "the per-plan totals, never our share");
  assert.match(totals, /<a href="\/fees"[^>]*>See full fee terms<\/a>/);
  assert.doesNotMatch(totals, /0\.15|15¢|ours|our fee/i);
  const wall = code(read("src/components/PlanWall.tsx"));
  assert.doesNotMatch(wall, /ShopFeeTotals/);
  assert.match(wall, /extra=\{serviceKey && LOCK_EXTRAS\[serviceKey\]/);
  assert.match(code(read("src/components/FeatureLocked.tsx")), /\{extra && <div className="mt-2">\{extra\}<\/div>\}/);
});

test("the Storefront tab shows the server's per-plan totals and its link, never a number of its own", () => {
  const sf = code(read("src/arion/pages/website/shop/ShopStorefront.tsx"));
  assert.match(sf, /\{status\.fees_line\}\. <Link to=\{status\.fees_href\}[^>]*>\{status\.fees_link_label\}<\/Link>/);
  assert.doesNotMatch(sf, /\d+(\.\d+)?% \+|\$0\.15/);
});

test("the catalog gates the Shop on ARION Pro (platform-api migration 092)", () => {
  const seedPath = path.resolve(ROOT, "..", "platform-api-septa", "db", "seed", "feature_catalog.json");
  if (!existsSync(seedPath)) return; // a checkout without the sibling repo
  const by = Object.fromEntries(JSON.parse(readFileSync(seedPath, "utf8")).features.map((r) => [r.key, r]));
  for (const k of ["arion_website_shop", "oliver_shop", "oliver_donations"]) {
    assert.equal(`${by[k].product}/${by[k].min_tier}`, "arion/pro", k);
  }
});
