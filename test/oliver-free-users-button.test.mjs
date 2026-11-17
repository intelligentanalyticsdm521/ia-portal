// test/oliver-free-users-button.test.mjs - D-OLIVER-FREE-USERS-BOX-UNREACHABLE, the button's words (17 Nov 2026,
// fix/mockup-parity-1117). MOCKUP_PLAN_LIMITS_2026-11-16 section 1: "On Free the box says 'Your Free plan allows
// 1 user. Upgrade to a paid plan to add more.' with one button, See OLIVER plans (Standard $49.99 a month, then
// extra users $15 a month each)." The words come from the users cap's wayUp; oliver-api seatCapShape now sends
// Free the extra user's price (oliver fix/mockup-parity-1117 df1b252), and this pins what the Portal draws from it.
// Reaching the box on Free (Team > Workers is Standard and up) is Brandon's question, not changed here.
//
// MUTATION (17 Nov 2026): planLimit.ts users branch without the "then extra users" part: 1 red; restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { wayUpButtons } from "../src/lib/planLimit.ts";

const OLIVER = { plans: { lite: 0, standard: 49.99, pro: 99.99, business: 199.99 } };
const cap = (wayUp, used, limit, sentence) => ({ code: "tier_limit_reached", sentence, cap: { setting: "CAP_USERS_ENFORCE", limit, used, unit: "users", wayUp, sentence } });

test("Free: one button, See OLIVER plans, Standard $49.99 a month, then extra users $15 a month each", () => {
  // oliver-api seatCapShape({ tier: "lite" }).wayUp since df1b252.
  const b = wayUpButtons(cap({ kind: "upgrade", label: "Upgrade your plan", priceMonthly: 15 }, 1, 1, "Your Free plan allows 1 user. Upgrade to a paid plan to add more."), { tier: "lite", prices: OLIVER });
  assert.equal(b.length, 1);
  assert.equal(b[0].label, "See OLIVER plans");
  assert.equal(b[0].detail, "Standard $49.99 a month, then extra users $15 a month each");
  assert.equal(b[0].href, "/app/settings/plan-pricing#plan-oliver");
});

test("Pro keeps the mockup's two buttons: Add an extra user $15 a month, See OLIVER plans (Business: 10 users, $199.99)", () => {
  const [add, plans] = wayUpButtons(cap({ kind: "addon", label: "Add an extra user", priceMonthly: 15 }, 5, 5, "Your Pro plan allows 5 users. Add an extra user on Plan & Pricing, or upgrade for more."), { tier: "pro", prices: OLIVER });
  assert.equal(`${add.label} ${add.detail}`, "Add an extra user $15 a month");
  assert.equal(plans.label, "See OLIVER plans");
  assert.equal(plans.detail, "Business: 10 users, $199.99 a month");
});
