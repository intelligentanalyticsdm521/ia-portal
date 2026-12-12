// Pricing / sign-up (app.getida.ai/pricing) sells IDA AI products only. Brandon, 15 Nov 2026:
// "the pricing page for app.getida.ai/pricing has IA Consulting that isn't a product we sell".
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PICKER_ORDER, PICKER_JOBS } from "../src/lib/pricingPicker.ts";
const src = fs.readFileSync(new URL("../src/pages/signup/SignupPage.tsx", import.meta.url), "utf8");
// 8 Dec 2026: the platform cards became the job picker (lib/pricingPicker.ts PICKER_ORDER); the rule holds there.
test("no IA Consulting card on the sign-up page", () => {
  assert.doesNotMatch(JSON.stringify(PICKER_JOBS), /consulting|IA Consulting/i, "MUTATION guard: no consulting job");
  assert.doesNotMatch(src, /key: 'consulting'|name: 'IA Consulting'/, "no consulting card on the page");
  for (const k of ["arion", "spark", "oliver", "stella"]) assert.ok(PICKER_ORDER.includes(k), k);
});
