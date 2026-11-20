// test/oliver-payments-free.test.mjs — OLIVER Payments, the free plan
// (Brandon, 21 Oct 2026). OLIVER's `lite` plan is free and sold as "OLIVER
// Payments" (was "OLIVER Invoicing", $19.99). Marketing surfaces never show
// fee numbers: "OLIVER Payments — free. Fees apply on payments received." and
// a "See fees" link to the Fees page, the only place the numbers appear.
// Choosing Payments never opens Checkout (oliver-api tests that side).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tierDisplayName, planDisplayName } from "../src/lib/tierLabels.ts";
import { bundleDiscountPercent, isFreeCartItem, PAYMENTS_PITCH, FEES_PATH } from "../src/lib/signupCart.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("the label: OLIVER lite is Free everywhere (20 Nov 2026, was Payments); other products keep Lite", () => {
  assert.equal(tierDisplayName("oliver", "lite"), "Free");
  assert.equal(planDisplayName("oliver", "lite"), "OLIVER Free");
  assert.equal(tierDisplayName("arion", "lite"), "Lite");
  assert.equal(tierDisplayName("oliver", "standard"), "Standard");
});

test("the pitch: exactly Brandon's sentence, no fee numbers, See fees goes to the Fees page", () => {
  assert.equal(PAYMENTS_PITCH, "OLIVER Free has no monthly price. Fees apply on payments received."); // no em dash on screen (11 Nov 2026); named Free 20 Nov 2026
  assert.doesNotMatch(PAYMENTS_PITCH, /\d/);
  // 22 Oct 2026: the public pricing page links the PUBLIC fees page (no sign-in).
  assert.equal(FEES_PATH, "/fees");
});

test("the cart: OLIVER Payments is free and never counts toward the bundle discount", () => {
  assert.equal(isFreeCartItem({ product: "oliver", plan: "lite" }), true);
  assert.equal(isFreeCartItem({ product: "oliver", plan: "standard" }), false);
  assert.equal(isFreeCartItem({ product: "arion", plan: "lite" }), false);
  assert.equal(bundleDiscountPercent([{ product: "oliver", plan: "lite" }, { product: "arion", plan: "lite" }]), 0);
  assert.equal(bundleDiscountPercent([{ product: "oliver", plan: "standard" }, { product: "arion", plan: "lite" }]), 5);
});

test("Plan & Pricing (OLIVER): Free is $0, each card shows its one total rate (20 Nov 2026), the pitch and See fees, no checkout for it", () => {
  const src = read("src/pages/oliver/OliverUsagePage.tsx");
  assert.match(src, /key: "lite",\s*name: "Free",\s*monthly: 0,/);
  assert.doesNotMatch(src, /name: "Invoicing"/);
  assert.match(src, /export const PAYMENTS_PITCH = "OLIVER Free has no monthly price\. Fees apply on payments received\.";/);
  assert.match(src, /data-see-fees/);
  assert.match(src, /"Switch to FREE"/);
  assert.match(src, /r\?\.mode === "free"/, "the page understands the no-checkout answer");
  // the old blended "Card processing <numbers>" line is gone from the cards
  assert.doesNotMatch(src, /<span>Card processing<\/span>/);
});

test("the Fees page shows one total per plan (20 Nov 2026: no our part / Stripe's part)", () => {
  const src = read("src/pages/oliver/OliverFeesPage.tsx");
  assert.match(src, /feeTerms/);
  // 18 Nov 2026 (pricing v12.75): the all-in rate. 20 Nov 2026 (Brandon's Pricing walk): the split is gone.
  assert.match(src, /Per card payment, in all/);
  assert.doesNotMatch(src, /Stripe's part \(charged by Stripe\)/);
  assert.doesNotMatch(src, /Combined \(shown on Plan &amp; Pricing\)/);
  assert.doesNotMatch(src, /Total per transaction/);
});

test("in-app fee lines show no numbers and no blended rate", () => {
  for (const f of ["src/pages/settings/PaymentsPayoutsCard.tsx", "src/oliver/components/SetupPaymentsCard.tsx"]) {
    const src = read(f);
    assert.doesNotMatch(src, /blendedCard\.label/, `${f} still shows the blended number`);
    assert.match(src, /Fees apply on payments received/, f);
  }
});

test("upgrade prompts and job refusals say OLIVER Free (20 Nov 2026), never OLIVER Invoicing", () => {
  for (const f of ["src/components/oliver/customer/CreatePanels.tsx", "src/pages/oliver/JobCreateForm.tsx"]) {
    const src = read(f);
    assert.match(src, /Jobs aren't included in OLIVER Free\./, f);
    assert.doesNotMatch(src, /OLIVER Invoicing\./, f);
  }
});

test("public pricing + onboarding: Free instead of $0.00/mo, Get started free, no 'Payment received' for a free sign-up", () => {
  const signup = read("src/pages/signup/SignupPage.tsx");
  assert.match(signup, /'Get started free →'/);
  assert.match(signup, /PAYMENTS_PITCH/);
  const onb = read("src/pages/signup/OnboardingFlow.tsx");
  assert.match(onb, /freePlan \? 'OLIVER Free · no card needed'/);
});

test("help answers name no fee numbers", () => {
  const idx = JSON.parse(read("src/help/helpIndex.json"));
  const pages = idx.pages || idx.entries || [];
  const flat = JSON.stringify(idx);
  assert.ok(flat.includes("OLIVER Free has no monthly price; each plan card shows its rate per card payment.")); // 20 Nov 2026: named Free
  for (const p of Array.isArray(pages) ? pages : []) {
    if (p.id === "oliver_usage" || p.id === "oliver_fees") assert.doesNotMatch(String(p.answer), /\d+(\.\d+)?%|\$\d/);
  }
});

test("public pricing: the plan picked starts from the cart, and the buttons read from what Checkout will send (a free pick never says Checkout, never sends Standard)", () => {
  const src = read("src/pages/signup/SignupPage.tsx");
  // 15 Nov 2026: the plan the getida.ai link named for OLIVER (linkPlanFor), else the cart's, else Standard.
  assert.match(src, /useState<string>\(\(\) => linkPlanFor\('oliver'\) \|\| cartPlanOf\('oliver'\) \|\| 'standard'\)/);
  assert.match(src, /const pendingAllFree = pendingCart\.length > 0 && pendingCart\.every\(\(c\) => isFreeCartItem\(c\)\)/);
  assert.match(src, /cart=\{pendingCart\}/);
  assert.match(src, /planDisplayName\('oliver', it\.plan\)/, "the cart line says OLIVER Payments, not OLIVER Lite");
});
