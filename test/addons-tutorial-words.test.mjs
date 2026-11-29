// test/addons-tutorial-words.test.mjs - D-ADDONS-TOUR-WORDS (logged 17 Nov 2026, fixed on fix/mockup-parity-1117).
// The Add-ons Self Guided stop (src/journeys/content/accountPages.ts ADDONS_STEP), the Plan & Pricing Tour stop
// and the How To "Add or remove an add-on" said "Included in your plan / Not on your plan", while the screen's
// pills (src/lib/addonOffers.ts refusedView, MOCKUP_ADDON_PURCHASE_2026-11-10) name the plan: "Included in
// Business", "Not on Pro", "On your plan", "Coming soon". The tutorials now say the screen's words; this test
// draws every pill from the real code and checks each tutorial names it in that form.
//
// MUTATION (17 Nov 2026): the Self Guided stop back to "Included in your plan: ... Not on your plan: ...": 1 red.
import { test } from "node:test";
import assert from "node:assert/strict";

import { addonRow } from "../src/lib/addonOffers.ts";
import { ADDONS_STEP, PLAN_PRICING_STEP } from "../src/journeys/content/accountPages.ts";
import { TOPIC } from "../src/help/howto/buy-add-ons.ts";

const offer = (code) => ({
  key: "oliver_booking_pages", name: "Booking pages", product: "oliver", sale: "flat", unit_words: null, unlocks: "Online booking.",
  family: null, rung: null, shared_with: null, price_cents: 1499, units: 1, availability: "live", buyable_tiers: ["standard"],
  included_from: "pro", on_sale: false, held: code === "held" ? { quantity: 1, unit_cents: 1499 } : null, refused: { code, message: "" },
});
const pill = (code, tier) => addonRow(offer(code), { tier }).pill?.text;

const selfStop = ADDONS_STEP.doIt.find((d) => d.targetSelector === "[data-addons-card]").body;
const howTo = TOPIC.sections.flatMap((s) => s.text || []).join(" ");
// The Plan & Pricing page's Add-ons Tour stop.
// 28 Nov 2026 (PBP-40): the Tour's card holds the first sentences (body); the pills' words are in the rest, which the How To shows (more).
const tourStop = () => { const o = (PLAN_PRICING_STEP.onPage || []).find((x) => x.title === "Add-ons"); return o ? `${o.body} ${o.more ?? ""}` : ""; };

test("the screen's pills, from the real code", () => {
  assert.equal(pill("included", "business"), "Included in Business");
  assert.equal(pill("needs_tier", "pro"), "Not on Pro");
  assert.equal(pill("held", "pro"), "On your plan");
  assert.equal(pill("coming_soon", "pro"), "Coming soon");
});

test("the Self Guided stop and the How To say the pills as the screen does", () => {
  for (const [name, words] of [["Self Guided stop", selfStop], ["How To", howTo]]) {
    for (const p of [pill("included", "business"), pill("needs_tier", "pro"), pill("held", "pro"), pill("coming_soon", "pro")]) {
      assert.ok(words.includes(p), `${name} names "${p}"`);
    }
    assert.doesNotMatch(words, /Included in your plan|Not on your plan/, `${name}: the old words`);
  }
});

test("the Plan & Pricing Tour stop too", () => {
  const t = tourStop();
  assert.ok(t, "the Plan & Pricing Add-ons Tour stop");
  assert.doesNotMatch(t, /Not on your plan/);
  assert.match(t, /Included in Business/);
  assert.match(t, /Not on Pro/);
});
