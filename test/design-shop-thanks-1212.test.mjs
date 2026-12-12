// Review 12 Dec 2026 (booking and shop review): the shop page says "Your order is in" only when the shop
// confirms the Checkout session's order, and a product with no picture shows no blank square.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/design/widgets/shop.ts", import.meta.url), "utf8");

test("the thank-you needs the Checkout session and the shop's own answer (paid or pending)", () => {
  assert.match(src, /order-status\?session_id=/);
  assert.match(src, /st!=="paid"&&st!=="pending"/);
  // the bare address no longer clears the cart or shows the thanks
  assert.doesNotMatch(src, /if\(\/\[\?&\]order=thanks\/\.test\(location\.search\)\)\{var ks/);
});

test("a product with no picture hides its picture box (display:block used to beat the hidden attribute)", () => {
  assert.match(src, /\.ds-shop-pic\[hidden\]\{display:none\}/);
});
