// The public /fees page (22 Oct 2026, SCOPE_ARION_REDESIGN step 1 defect: the
// public pricing page's "See fees" opened the signed-in Fees page). No sign-in;
// the numbers only here; our fee as ours with its cap, Stripe's as Stripe's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publicFeeRows, ourFeeWords, stripeWords, allInWords } from "../src/lib/publicFees.ts";
import { FEES_PATH } from "../src/lib/signupCart.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("each plan reads its all-in rate first (pricing v12.75, 18 Nov 2026), then our part and Stripe's as Stripe's; no caps", () => {
  const S = { percent: 2.9, flat: 0.3 };
  const rows = publicFeeRows({
    payments_terms: "x", stripe_rate: "y",
    plans: [
      { tier: "lite", all_in: { percent: 3.25, flatCents: 45, stripeOnly: false, label: "3.25% + 45¢ per card payment", line: "3.25% + 45¢ per card payment" }, ia: { percent: 0.35, flat: 0.15, cap: null }, stripe: S },
      { tier: "standard", ia: { percent: 0.09, flat: 0.1, cap: null }, stripe: S },
      { tier: "pro", ia: { percent: 0, flat: 0.1, cap: null }, stripe: S },
      { tier: "business", all_in: { percent: 2.9, flatCents: 30, stripeOnly: true, label: "2.9% + 30¢ per card payment", line: "2.9% + 30¢ per card payment: Stripe's own rate, no IDA fee" }, ia: { percent: 0, flat: 0, cap: null }, stripe: S },
    ],
  });
  assert.deepEqual(rows[0], { tier: "lite", allIn: "3.25% + 45¢ per card payment", ours: "0.35% + $0.15 per payment", stripe: "2.9% + $0.30 per card payment" });
  // An older API with no all_in: worked out from the split, the same words.
  assert.equal(rows[1].allIn, "2.99% + 40¢ per card payment");
  assert.equal(rows[1].ours, "0.09% + $0.10 per payment");
  assert.equal(rows[2].allIn, "2.9% + 40¢ per card payment");
  assert.equal(rows[2].ours, "$0.10 per payment");
  assert.equal(rows[3].allIn, "2.9% + 30¢ per card payment: Stripe's own rate, no IDA fee");
  assert.equal(rows[3].ours, "None");
  assert.equal(allInWords({ ia: { percent: 0, flat: 0, cap: null }, stripe: S }), "2.9% + 30¢ per card payment");
  for (const r of rows) assert.doesNotMatch(JSON.stringify(r), /max|cap/i);
  assert.equal(ourFeeWords({ percent: 0.5, flat: 0.1, cap: 3 }), "0.5% + $0.10 per payment, max $3", "a cap would still be said, were one ever set");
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

// Pricing v12.75 (Brandon, 18 Nov 2026): both Fees pages lead with the all-in rate; no cap words.
test("both Fees pages lead with the all-in rate and carry no cap column or cap words", () => {
  const signedIn = read("src/pages/oliver/OliverFeesPage.tsx");
  const pub = read("src/pages/public/PublicFeesPage.tsx");
  for (const [name, src] of [["OliverFeesPage", signedIn], ["PublicFeesPage", pub]]) {
    assert.match(src, /Per card payment, in all/, `${name}: the all-in column`);
    assert.match(src, /data-fee-all-in/, `${name}: the all-in cell`);
    const shown = src.replace(/^\s*\/\/.*$/gm, ""); // the words on screen, not the dated comment history
    assert.doesNotMatch(shown, /Our cap per payment|capped at \{|Capped at \$\{|with its cap/, `${name}: no cap words`);
  }
  assert.match(signedIn, /\{allInWords\(r\)\}/);
  assert.match(signedIn, /\{allInWords\(mine\)\}/);
  assert.match(pub, /\{r\.allIn\}/);
  assert.match(signedIn, /There is no cap/);
  assert.match(read("src/config/serviceCatalog.ts"), /What each card payment costs in all, plan by plan/);
});
