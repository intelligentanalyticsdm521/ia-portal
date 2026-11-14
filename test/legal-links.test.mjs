// test/legal-links.test.mjs: the sign-in and sign-up screens link the Terms and Privacy Policy of the
// brand the address decides (LAUNCH_LIST_IDA_2026-11-13 item B).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IA_BRAND, IDA_BRAND } from "../src/config/brand.ts";
import { legalLinksFor, LEGAL_LINKS } from "../src/config/legalLinks.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

test("IDA's terms are on getida.ai; Intelligent Analytics' stay where its site has them", () => {
  assert.deepEqual(legalLinksFor(IDA_BRAND), { terms: "https://getida.ai/terms/", privacy: "https://getida.ai/privacy/" });
  assert.deepEqual(legalLinksFor(IA_BRAND), { terms: "https://intelligentanalyticsdm.com/terms-and-conditions/", privacy: "https://intelligentanalyticsdm.com/privacy-policy/" });
  assert.deepEqual(legalLinksFor({ marketingSiteUrl: "https://getida.ai/" }), legalLinksFor(IDA_BRAND), "a trailing slash changes nothing");
  assert.ok(LEGAL_LINKS.terms.startsWith("https://"), "this address's brand has its links");
});

test("the sign-in page and the sign-up checkout show both links, and the words are plain", () => {
  const landing = read("src/pages/LandingPage.tsx");
  assert.match(landing, /href=\{LEGAL_LINKS\.terms\}/);
  assert.match(landing, /href=\{LEGAL_LINKS\.privacy\}/);
  const signup = read("src/pages/signup/SignupPage.tsx");
  assert.match(signup, /By continuing you agree to the/);
  assert.match(signup, /href=\{LEGAL_LINKS\.terms\}[^>]*>Terms<\/a>/);
  assert.match(signup, /href=\{LEGAL_LINKS\.privacy\}[^>]*>Privacy Policy<\/a>/);
  const added = [read("src/config/legalLinks.ts"), signup.slice(signup.indexOf("By continuing you agree"), signup.indexOf("we never sell it.") + 20), landing.slice(landing.indexOf("The terms the person signs in under"))];
  for (const src of added) assert.doesNotMatch(src, /—/, "no em dash in the new words");
});
