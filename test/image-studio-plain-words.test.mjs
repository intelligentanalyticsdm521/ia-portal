// 16 Nov 2026, D-IMAGE-STUDIO-VENDOR-NAME. A customer never reads the name of the
// model vendor behind IDA. Words live in pages/myBrand/imageStudioWords.ts.
//
// MUTATIONS (each made, red here, restored):
//   M1 the policy sentence names OpenAI again             -> "no vendor" test red
//   M2 the VENDOR fall-through removed                    -> "a raw vendor error" test red
//   M3 the page's "gpt-image-1" line put back             -> "page text" test red
//   M4 the email-limit upgrade page missing from catalog  -> "upgrade page" test red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { friendlyImageError, IMAGE_GENERIC, IMAGE_POLICY, IMAGE_BUSY } from "../src/pages/myBrand/imageStudioWords.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const never = () => false;
const notConfigured = () => true;

test("a raw vendor error becomes plain words", () => {
  const r = friendlyImageError(new Error('LUMEN API 500: {"error":"internal_error","message":"OpenAI HTTP 400: billing"}'), never);
  assert.deepEqual(r, { tone: "error", message: IMAGE_GENERIC });
});

test("policy and rate-limit get their own words, with no vendor", () => {
  assert.equal(friendlyImageError(new Error("content_policy_violation"), never).message, IMAGE_POLICY);
  assert.equal(friendlyImageError(new Error("429 rate limit"), never).message, IMAGE_BUSY);
  for (const s of [IMAGE_GENERIC, IMAGE_POLICY, IMAGE_BUSY]) assert.doesNotMatch(s, /openai|anthropic|claude|gpt|gemini/i);
});

test("the not-configured answer never carries a vendor or a key name", () => {
  const r = friendlyImageError({ type: "image_studio_not_configured", message: "OPENAI-API-KEY is not present" }, notConfigured);
  assert.doesNotMatch(r.message, /openai|key/i);
  assert.equal(r.tone, "warn");
});

test("page text shows no vendor or model name to a customer", () => {
  const page = read("../src/pages/myBrand/ImageStudioPage.tsx");
  const strings = page.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  assert.doesNotMatch(strings, /OpenAI|gpt-image/);
  assert.match(page, /friendlyImageError\(err, isImageStudioNotConfiguredError\)/);
  const ab = read("../src/pages/spark/SparkAbTestsPage.tsx");
  assert.doesNotMatch(ab, /alert\([^)]*ANTHROPIC/);
  const secrets = read("../src/pages/spark/SparkSecretsPage.tsx");
  assert.doesNotMatch(secrets, /help="[^"]*OpenAI/);
});

test("the email-limit upgrade page exists in the catalog", () => {
  const cat = read("../src/config/serviceCatalog.ts");
  assert.match(cat, /key: 'spark_usage'[^\n]*route: '\/app\/services\/spark_usage'/);
});
