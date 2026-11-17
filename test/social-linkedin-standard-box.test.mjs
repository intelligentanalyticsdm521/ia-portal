// test/social-linkedin-standard-box.test.mjs - D-LINKEDIN-STANDARD-LOCK-NOT-NETWORK-BOX (logged 17 Nov 2026,
// fixed on fix/mockup-parity-1117).
//
// On ARION Standard the LinkedIn card was locked by its catalog row (my_brand_social_connect_linkedin,
// min Pro) and showed "Upgrade to ARION Pro" to the public /pricing?platform=my_brand, so the approved red
// box (MOCKUP_PLAN_LIMITS_2026-11-16 section 2) could never show: "On Standard, connecting LinkedIn says
// 'Your plan connects 2 social networks...' with Move up to ARION Pro (adds LinkedIn, TikTok and YouTube,
// $99.99 a month)". Now the card shows Connect, and Connect draws that box on the page (no sign-in window);
// every upgrade button opens Plan & Pricing at the ARION card.
//
// MUTATIONS (17 Nov 2026, each made once, this file red, restored):
//   M1 channelConnectView returns "upgrade" for every plan-locked card: 1 red
//   M2 wayUpButtons ignores toTier (the next plan only): 1 red (Free + LinkedIn would say Standard)
//   M3 the card's link back to /pricing?platform=my_brand: 1 red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { networkCapWords, networkPlanLimit, wayUpButtons, planPricingHref } from "../src/lib/planLimit.ts";
import { channelConnectView } from "../src/pages/myBrand/SocialChannelsPage.tsx";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const PRICES = { plans: { lite: 0, standard: 49.99, pro: 99.99, business: 199.99 } };
const STANDARD_FULL = { limit: 2, used: 2, networks: ["facebook", "instagram"], full: true, refusal: null };

test("the card: a network the plan does not connect shows Connect, which draws the box, when the plan's number is known", () => {
  assert.equal(channelConnectView({ planLocked: true, room: STANDARD_FULL }), "plan_box");
  assert.equal(channelConnectView({ planLocked: false, room: STANDARD_FULL }), "connect");
  assert.equal(channelConnectView({ planLocked: true, room: null }), "upgrade", "no number known: the Upgrade link");
  assert.equal(channelConnectView({ comingSoon: "Not yet", planLocked: true, room: STANDARD_FULL }), "coming_soon");
});

test("Standard + LinkedIn: the mockup's words and button, word for word", () => {
  const limit = networkPlanLimit({ limit: 2, used: 2, toTier: "pro" });
  assert.equal(limit.sentence, "Your plan connects 2 social networks. Disconnect one, or upgrade to connect more.");
  assert.equal(limit.code, "social_network_limit_reached");
  const [b, ...rest] = wayUpButtons(limit, { tier: "standard", prices: PRICES });
  assert.equal(rest.length, 0);
  assert.equal(b.label, "Move up to ARION Pro");
  assert.equal(b.detail, "adds LinkedIn, TikTok and YouTube, $99.99 a month");
  assert.equal(b.href, "/app/settings/plan-pricing#plan-arion");
});

test("Free + LinkedIn goes to the plan LinkedIn needs (Pro), not the next one (Standard has no LinkedIn)", () => {
  const [b] = wayUpButtons(networkPlanLimit({ limit: 1, used: 1, toTier: "pro" }), { tier: "lite", prices: PRICES });
  assert.equal(b.label, "Move up to ARION Pro");
  assert.equal(networkCapWords(1), "Your plan connects 1 social network. Disconnect one, or upgrade to connect more.");
  // Without toTier the networks box still names the next plan (Free -> Standard, the approved Instagram case).
  const [s] = wayUpButtons(networkPlanLimit({ limit: 1, used: 1 }), { tier: "lite", prices: PRICES });
  assert.equal(s.label, "Move up to ARION Standard");
  assert.equal(s.detail, "Facebook and Instagram, $49.99 a month");
});

test("the page: Connect on a plan_box card sets the red box from the room, and no upgrade button opens the public pricing page", () => {
  const src = read("src/pages/myBrand/SocialChannelsPage.tsx");
  const open = src.slice(src.indexOf("function openOAuthPopup"), src.indexOf("function openAccountSwitch"));
  assert.match(open, /=== "plan_box"\) \{\s*setError\(null\);\s*setLimit\(networkPlanLimit\(\{ limit: networkRoom\.limit, used: networkRoom\.used, toTier: gate\.entry\(def\.featureKey\)\?\.min_tier \}\)\);\s*return;/);
  assert.ok(open.indexOf('"plan_box"') < open.indexOf("launchOAuthPopup(platform)"), "the box answers before any sign-in window");
  assert.doesNotMatch(src, /\/pricing\?platform=/);
  assert.match(src, /href=\{planPricingHref\("arion"\)\}/);
  assert.equal(planPricingHref("arion"), "/app/settings/plan-pricing#plan-arion");
});

test("the Portal's words equal platform-api's networkCapMessage", () => {
  const platform = path.join(ROOT, "..", "rv-platform", "lib", "socialOAuth", "networkCap.js");
  let src = null;
  try { src = readFileSync(platform, "utf8"); } catch { /* sibling checkout not here: the words test above holds */ }
  if (!src) return;
  assert.match(src, /`Your plan connects \$\{n\}\. Disconnect one, or upgrade to connect more\.`/);
});
