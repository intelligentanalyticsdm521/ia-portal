// test/route-match-anchor.test.mjs - a tour step's route may end in a section anchor (17 Nov 2026).
//
// The add-ons walk, step 1 (clicked on DEV by Claude): Ask IDA > "how do I buy an add-on" > Tour opened
// Plan & Pricing, dimmed the page and never showed a card: the step's route is
// /app/settings/plan-pricing#addons, atRoute compared it with the path /app/settings/plan-pricing, and the
// runner waited forever for a match. Escape did not close it.
// MUTATION (made, red here, restored): drop the `.split("#")[0]` in src/lib/routeMatch.ts -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { atRoute } from "../src/lib/routeMatch.ts";
import { ADDONS_STEP } from "../src/journeys/content/accountPages.ts";

test("a route with a section anchor is at its page", () => {
  assert.equal(atRoute("/app/settings/plan-pricing#addons", "/app/settings/plan-pricing", ""), true);
  assert.equal(atRoute("/app/settings/plan-pricing#addons", "/app/settings/plan-pricing", "?x=1"), true);
  assert.equal(atRoute("/app/services/argus_chat?view=new#top", "/app/services/argus_chat", "?view=new"), true);
  assert.equal(atRoute("/app/settings/plan-pricing#addons", "/app/settings/other", ""), false);
  assert.equal(atRoute("/app/services/argus_chat?view=new", "/app/services/argus_chat", "?view=old"), false);
});

test("the add-ons Tour step is at its page once Plan & Pricing is open", () => {
  assert.match(ADDONS_STEP.route, /#addons$/);
  assert.equal(atRoute(ADDONS_STEP.route, "/app/settings/plan-pricing", ""), true);
});
