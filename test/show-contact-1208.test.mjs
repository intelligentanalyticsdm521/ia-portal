// Brandon 8 Dec 2026: "Show my phone number / email on my website" tick boxes in the website builder's business step.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyBusiness } from "../src/arion/build/buildForm.ts";

const wiz = readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");
const howto = readFileSync(new URL("../src/help/howto/ai-website-build.ts", import.meta.url), "utf8");

test("a new business does not print its phone and email by default (Brandon 8 Dec)", () => {
  const b = emptyBusiness();
  assert.equal(b.showPhone, false);
  assert.equal(b.showEmail, false);
});

test("step A has both tick boxes, a missing value (old draft) shows as ticked, a new business starts unticked, and the friendly email line", () => {
  assert.match(wiz, /checked=\{business\.showPhone !== false\} onChange=\{\(e\) => setB\(\{ showPhone: e\.target\.checked \}\)\}/);
  assert.match(wiz, /checked=\{business\.showEmail !== false\} onChange=\{\(e\) => setB\(\{ showEmail: e\.target\.checked \}\)\}/);
  assert.match(wiz, /Show my phone number on my website/);
  assert.match(wiz, /Show my email on my website/);
  assert.match(wiz, /Your contact form sends messages to this email\./);
  // the friendly line is not inside the ticked condition
  assert.doesNotMatch(wiz, /showEmail[^\n]*\n[^\n]*&& <span/);
});

test("the How To mentions the tick boxes", () => {
  assert.match(howto, /Show my phone number on my website/);
  assert.match(howto, /Show my email on my website/);
});
