// 8 Dec 2026 (Brandon, signing up Life IQ in a browser signed in as IA Game Lab): "I'm stuck here" on
// "First, create your sign-in". The welcome link opened the portal as the signed-in Game Lab person and the setup
// page waited for a Life IQ sign-in that was never made. A welcome link for another email opens create-account.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { welcomeEmailForOther, accountEmail } from "../src/arion/build/signInLink.ts";

test("a welcome link for another email is spotted; the same email or no welcome is not", () => {
  const q = (e) => `?welcome=1&prefill_email=${encodeURIComponent(e)}&return_to=%2Fpricing%2Fonboarding%3Fsession_id%3Dfree_x`;
  assert.equal(welcomeEmailForOther(q("owner+two@example.com"), "owner+one@example.com"), "owner+two@example.com");
  assert.equal(welcomeEmailForOther(q("Owner+One@Example.com"), "owner+one@example.com"), null);
  assert.equal(welcomeEmailForOther("?return_to=x", "owner+one@example.com"), null);
  assert.equal(welcomeEmailForOther(q("owner+two@example.com"), ""), null, "nobody signed in: the normal welcome path");
});

test("the signed-in email comes from the account's username, else its email claims", () => {
  assert.equal(accountEmail({ username: "Owner@Example.com" }), "owner@example.com");
  assert.equal(accountEmail({ username: "", idTokenClaims: { emails: ["a@example.com"] } }), "a@example.com");
  assert.equal(accountEmail(null), "");
});

// Several sign-ins (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08, decision 4A, built 8 Dec 2026): the silent
// create/switch below was replaced by the link screen that ASKS first (test/multi-signin-1208.test.mjs covers it).
test("a link for another email never bootstraps as the other person; it asks first (link screen)", () => {
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  assert.match(gate, /welcome_create_redirect:\$\{String\(hint \|\| ''\)\.toLowerCase\(\)\}/, "nobody signed in: create-account once per email per tab");
  assert.match(gate, /if \(linkScreenKey\) return;/, "no bootstrap while the link screen is up");
  assert.match(gate, /if \(linkScreen\) \{\s*return \(\s*<SignInLinkScreen/);
  assert.doesNotMatch(gate, /if \(isAuthenticated && !welcomeForOther\) return;/, "no silent create for another email");
});

test("the active sign-in survives a page load; Sign in as Y (already here) makes it the active one", () => {
  const pca = readFileSync(new URL("../src/auth/pca.ts", import.meta.url), "utf8");
  assert.match(pca, /const current = msal\.getActiveAccount\(\);\n  if \(current && existing\.some\(\(a\) => a\.homeAccountId === current\.homeAccountId\)\) return;/);
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  assert.match(gate, /const known = msal\.getAllAccounts\(\)\.find\(\(a\) => accountEmail\(a\) === email\);\n\s+if \(known\) switchSignIn\(msal, known, null\);/);
});
