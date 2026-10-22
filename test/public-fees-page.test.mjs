// The public /fees page (22 Oct 2026, SCOPE_ARION_REDESIGN step 1 defect: the
// public pricing page's "See fees" opened the signed-in Fees page). No sign-in;
// the numbers only here; our fee as ours with its cap, Stripe's as Stripe's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publicFeeRows, ourFeeWords, stripeWords } from "../src/lib/publicFees.ts";
import { FEES_PATH } from "../src/lib/signupCart.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("OLIVER Payments reads 0.75% + $0.15 per payment, max $4; Stripe's processing as Stripe's", () => {
  const rows = publicFeeRows({
    payments_terms: "x", stripe_rate: "y",
    plans: [
      { tier: "lite", ia: { percent: 0.75, flat: 0.15, cap: 4 }, stripe: { percent: 2.9, flat: 0.3 } },
      { tier: "pro", ia: { percent: 0, flat: 0.15, cap: null }, stripe: { percent: 2.9, flat: 0.3 } },
      { tier: "business", ia: { percent: 0, flat: 0, cap: null }, stripe: { percent: 2.9, flat: 0.3 } },
    ],
  });
  assert.deepEqual(rows[0], { tier: "lite", ours: "0.75% + $0.15 per payment, max $4", stripe: "2.9% + $0.30 per card payment" });
  assert.equal(rows[1].ours, "$0.15 per payment");
  assert.equal(rows[2].ours, "None");
  assert.equal(ourFeeWords({ percent: 0.5, flat: 0.1, cap: 3 }), "0.5% + $0.10 per payment, max $3");
  assert.equal(stripeWords({ percent: 2.9, flat: 0.3 }), "2.9% + $0.30 per card payment");
});

test("the pricing page's See fees goes to the public page, which is a public route reading the public endpoint", () => {
  assert.equal(FEES_PATH, "/fees");
  const app = read("src/App.tsx");
  const fees = app.indexOf('<Route path="/fees" element={<PublicFeesPage />} />');
  assert.ok(fees > 0, "the route exists");
  assert.ok(fees < app.indexOf('path="/app"') || app.indexOf('path="/app"') < 0, "it sits with the public routes, outside /app");
  const page = read("src/pages/public/PublicFeesPage.tsx");
  assert.match(page, /\/public\/fees/);
  assert.doesNotMatch(page, /useOliverApi|useAccessToken|msal/i, "no sign-in on this page");
  assert.doesNotMatch(page, /tenant|credit/i);
  assert.match(read("src/pages/signup/SignupPage.tsx"), /href=\{FEES_PATH\}.*data-see-fees/);
});
