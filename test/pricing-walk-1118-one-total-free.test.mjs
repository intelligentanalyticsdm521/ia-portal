// Brandon's Pricing walk (18 Nov 2026, found 20 Nov): D-WALK1118-PRICING-1..3.
// p2/p4: "payments and not free in the plan name" / "no free plan and it should just show the
// total fees and not the stripe vs our fees structure"; p5/p8: "these fees are not the agreed to
// fees". The agreed rates (pricing v12.75, 18 Nov 2026) are ONE total per card payment:
// Free 3.25% + 45¢, Standard 2.99% + 40¢, Pro 2.9% + 40¢, Business 2.9% + 30¢ (like getida.ai).
// New checks: N-PRICING-FREE-PLAN-NAME, N-PRICING-ONE-TOTAL-FEE.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tierDisplayName, planDisplayName } from "../src/lib/tierLabels.ts";
import { allInCardFee } from "../src/lib/publicFees.ts";
import { PLAN_CHOICES } from "../src/lib/businessGroup.ts";
import { PAYMENTS_PITCH } from "../src/lib/signupCart.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
/** The words on screen: comments taken out. */
const shown = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

test("N-PRICING-FREE-PLAN-NAME: OLIVER's free plan is named Free everywhere a plan name is read", () => {
  assert.equal(tierDisplayName("oliver", "lite"), "Free");
  assert.equal(planDisplayName("oliver", "lite"), "OLIVER Free");
  assert.deepEqual(PLAN_CHOICES.oliver[0], ["lite", "Free"]);
  assert.doesNotMatch(PAYMENTS_PITCH, /OLIVER Payments/);
  assert.match(PAYMENTS_PITCH, /^OLIVER Free/);
  const usage = read("src/pages/oliver/OliverUsagePage.tsx");
  assert.match(usage, /key: "lite",\s*name: "Free",/);
  assert.doesNotMatch(shown(usage), /"Everything in Payments"|desc: "Payments|>Payments<\/th>|Switch to PAYMENTS|OLIVER Payments is free/);
  for (const f of ["src/components/oliver/customer/CreatePanels.tsx", "src/pages/oliver/JobCreateForm.tsx"]) {
    assert.match(read(f), /Jobs aren't included in OLIVER Free\./, f);
  }
  assert.doesNotMatch(read("src/pages/signup/OnboardingFlow.tsx"), /'OLIVER Payments · free'/);
});

test("N-PRICING-ONE-TOTAL-FEE: the OLIVER plan cards show each plan's agreed rate as one total", () => {
  // processingFeePercent / Flat from oliver-api /tier-limits/plan-pricing (blendedCardFee).
  assert.equal(allInCardFee(3.25, 0.45), "3.25% + 45¢ per card payment");
  assert.equal(allInCardFee(2.99, 0.4), "2.99% + 40¢ per card payment");
  assert.equal(allInCardFee(2.9, 0.4), "2.9% + 40¢ per card payment");
  assert.equal(allInCardFee(2.9, 0.3), "2.9% + 30¢ per card payment");
  const usage = read("src/pages/oliver/OliverUsagePage.tsx");
  assert.match(usage, /allInCardFee\(p\.processingFeePercent, p\.processingFeeFlat\)/, "the cards read the all-in rate");
  assert.doesNotMatch(shown(usage), /Stripe \+ platform/, "the link no longer says the fee splits");
  assert.match(usage, /See the card fee for each plan →/);
});

test("N-PRICING-ONE-TOTAL-FEE: both Fees pages show one total per plan, never our part and Stripe's part", () => {
  const signedIn = shown(read("src/pages/oliver/OliverFeesPage.tsx"));
  const pub = shown(read("src/pages/public/PublicFeesPage.tsx"));
  for (const [name, src] of [["OliverFeesPage", signedIn], ["PublicFeesPage", pub]]) {
    assert.match(src, /Per card payment, in all/, `${name}: the one total`);
    assert.match(src, /data-fee-all-in/, `${name}: the total cell`);
    assert.doesNotMatch(src, /Our part|Our fee|Stripe's part|Stripe&apos;s processing|Stripe's processing \(|how it splits|r\.ours|r\.stripe|ourFeeCell|mine\.stripe|mine\.ia|stripe_rate/, `${name}: no split`);
  }
  assert.doesNotMatch(signedIn, /platform fee/i, "the terms speak of one fee");
  assert.match(pub, /data-shop-fee-total/, "the Shop and gifts table is one total too");
});

test("Help How To 'Payment fees' tells the same one-total story", () => {
  const h = read("src/help/howto/invoices-getting-paid.ts");
  assert.doesNotMatch(h, /Our part and Stripe's part/);
  assert.match(h, /Free 3\.25% \+ 45¢, Standard 2\.99% \+ 40¢, Pro 2\.9% \+ 40¢, Business 2\.9% \+ 30¢/);
});
