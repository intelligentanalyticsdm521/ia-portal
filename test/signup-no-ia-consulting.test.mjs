// Pricing / sign-up (app.getida.ai/pricing) sells IDA AI products only. Brandon, 15 Nov 2026:
// "the pricing page for app.getida.ai/pricing has IA Consulting that isn't a product we sell".
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const src = fs.readFileSync(new URL("../src/pages/signup/SignupPage.tsx", import.meta.url), "utf8");
test("no IA Consulting card on the sign-up page", () => {
  const cards = src.slice(src.indexOf("const PLATFORM_CARDS"), src.indexOf("];", src.indexOf("const PLATFORM_CARDS")));
  assert.doesNotMatch(cards, /key: 'consulting'|name: 'IA Consulting'/, "MUTATION guard: the consulting card is gone");
  for (const k of ["arion", "spark", "oliver", "stella"]) assert.match(cards, new RegExp(`key: '${k}'`), k);
});
