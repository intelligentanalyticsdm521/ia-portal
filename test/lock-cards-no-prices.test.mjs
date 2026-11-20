// Lock cards say no price (A-HESTIA-LOCK-NO-PRICES, production defect 20 Nov 2026).
//
// Brandon, 19 Nov: "we don't need to put the prices here just go to the new FORGE plan and pricing with
// friendly message here." Brandon, 20 Nov on production: "The upgrade Hestia plan card still shows prices
// instead of just upgrade after I said to remove them." The rule is applied wherever the shared "Not in your
// plan" card (components/FeatureLocked.tsx) is drawn: HESTIA's lock (ForgePlanLock.tsx) and every PlanWall
// extra. ARION's Shop keeps its per-sale fee line (a fee disclosure Brandon asked for on 22 Oct, not a plan
// price; listed for his call).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const forgePlan = await import("../src/pages/forge/forgePlan.ts");

test("1. HESTIA's lock card: no price line, a friendly line and See HESTIA plans to FORGE Plan & Pricing", () => {
  const lock = read("src/pages/forge/ForgePlanLock.tsx");
  assert.doesNotMatch(lock, /lockPriceLine|data-forge-plan-price|priceWords/, "the price line is gone from the card");
  assert.match(lock, /sentence=\{lockFriendlyLine\(lock\)\}/);
  assert.match(lock, /plansHref=\{lockPlansHref\(lock\)\}/);
  assert.equal(forgePlan.lockPriceLine, undefined, "no function writes the lock's price any more");
  const fake = { feature: "donations", label: "Donations", plan: "pro", planLabel: "HESTIA Pro", priceMonthly: 275 };
  const friendly = forgePlan.lockFriendlyLine(fake);
  assert.doesNotMatch(friendly, /\$|a month|billed yearly/, `no price in "${friendly}"`);
  assert.doesNotMatch(forgePlan.lockShortLine(fake), /\$|a month/, "the one-row note has no price");
  assert.match(forgePlan.lockPlansHref(fake), /^\/app\/services\/forge_plans\?software=hestia&feature=donations$/);
  assert.equal(forgePlan.LOCK_PLANS_LABEL, "See HESTIA plans");
});

test("2. the FORGE plans page is routed, so the lock's button never lands on a dead page", () => {
  const app = read("src/App.tsx") + read("src/pages/ServiceRouter.tsx");
  assert.match(app, /forge_plans/, "the route /app/services/forge_plans is wired");
});

test("3. every other lock card drawn by the shared card: no plan price (Find leads drops its package price inline)", () => {
  const card = read("src/components/spark/sales/SalesPlanCard.tsx");
  assert.match(card, /const price = useLeadsFromPrice\(!inline\);/, "inline (the lock card) never reads or shows the price");
  assert.match(card, /if \(!enabled \|\| !activeTenantId\) return;/);
  const wall = read("src/components/PlanWall.tsx");
  assert.match(wall, /spark_leadgen_new: \(\) => <LeadsPlanCard inline \/>/, "PlanWall draws the inline card");
  const shared = read("src/components/FeatureLocked.tsx");
  assert.doesNotMatch(shared, /\$\d|a month/, "the shared card writes no price of its own");
});
