// The menu never wears a lock over a page that opens (video series batch 2, 13 Nov 2026).
//
// Settings > ARGUS > What IDA may do showed a lock for a business without
// ARGUS while the page opened and worked: the page is one of
// ARGUS_PAGES_OPEN_WHEN_OFF, which ProductGate and PlanWall exempt
// (gateExemptServiceKey), and SubNav locked the row on the catalog's
// allowed:false alone. menuRowLocked gives the menu the walls' answer.
//
// MUTATION CHECK (13 Nov 2026): menuRowLocked without the exemption
// (`return !pageEntitled(key, ctx)` and productLocked alone) -> "What IDA may do
// is not locked" RED. Restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { menuRowLocked } from "../src/arion/arionNavMap.ts";
import { planWallLocks } from "../src/components/navVisibility.ts";
import { gateExemptServiceKey } from "../src/lib/productAccess.ts";

const feature = (key, product, allowed, needs = null) => ({ [key]: { allowed, needs, product, availability: "live", reason: "" } });
/** A business that owns SPARK and OLIVER, not ARGUS. */
const ctx = {
  features: {
    ...feature("argus_settings", "argus", false, "ARGUS"),
    ...feature("argus_workflows", "argus", false, "ARGUS"),
    ...feature("argus_reports_builder", "argus", false, "ARGUS"),
    ...feature("spark_newsletters", "spark", false, "SPARK Pro"),
    ...feature("spark_campaigns", "spark", true),
  },
  products: { argus: { owned: false, decided: true }, spark: { owned: true, decided: true } },
};

test("What IDA may do (argus_settings) is not locked when ARGUS is off: its page opens", () => {
  assert.equal(gateExemptServiceKey("argus_settings"), true, "the page's own gate leaves it open");
  assert.equal(planWallLocks("argus_settings", ctx, true), false, "PlanWall: open");
  assert.equal(menuRowLocked("argus_settings", ctx, false), false, "the menu agrees: no lock");
  assert.equal(menuRowLocked("argus_workflows", ctx, true), false, "an exempt page in a product-off ARGUS menu: no lock");
});

test("a page that does not open still wears its lock", () => {
  assert.equal(menuRowLocked("argus_reports_builder", ctx, true), true, "ARGUS off, not exempt: locked");
  assert.equal(menuRowLocked("spark_newsletters", ctx, false), true, "a plan below the feature: locked");
  assert.equal(menuRowLocked("spark_campaigns", ctx, false), false);
  assert.equal(menuRowLocked("spark_campaigns", ctx, true), true, "the product ended: locked");
});

test("SubNav reads menuRowLocked", () => {
  const src = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");
  // A row moved under ARGUS (Webhooks, 12 Nov 2026) keeps its own product's lock; every other row reads menuRowLocked.
  assert.match(src, /FEATURE_GATING_ENABLED && \(MOVED_ROW_PRODUCT\[it\.key\] \? movedRowLocked\(it\.key\) : menuRowLocked\(it\.key, visCtx, it\.key\.startsWith\("my_brand_"\) \? myBrandLocked : productLocked\)\)/);
});
