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

test("the welcome step decides only after MSAL has started, from the cached sign-ins", () => {
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  assert.match(gate, /if \(inProgress !== InteractionStatus\.None\) return;/);
  assert.match(gate, /const active = signedInAccount\(msal, accounts\) \?\? null;/);
  assert.match(gate, /welcome_create_redirect:\$\{String\(hint \|\| ''\)\.toLowerCase\(\)\}/);
  assert.match(gate, /if \(welcomeEmailForOther\(window\.location\.search, accountEmail\(activeAccount\)\)\) return;/);
  // Several sign-ins merge (8 Dec 2026): the branch's link screen is only for the setup page's signin=1 link.
  assert.match(gate, /if \(linkScreenKey\) return;/, "no bootstrap while the link screen is up");
  assert.match(gate, /if \(linkScreen\) \{\s*return \(\s*<SignInLinkScreen/);
  assert.match(gate, /q\.get\('signin'\) === '1' && q\.get\('welcome'\) !== '1'/, "a welcome link keeps the production flow");
});

test("the active sign-in survives a page load; Sign in as Y (already here) makes it the active one", () => {
  const pca = readFileSync(new URL("../src/auth/pca.ts", import.meta.url), "utf8");
  assert.match(pca, /const current = msal\.getActiveAccount\(\);\n  if \(current && existing\.some\(\(a\) => a\.homeAccountId === current\.homeAccountId\)\) return;/);
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  // Approved mockup (decision 4A): a link for an email already signed in here ASKS first; Continue as Y switches (no password).
  assert.doesNotMatch(gate, /welcome_switch:/, "no silent switch on a welcome link");
  assert.match(gate, /data-welcome-known/);
  assert.match(gate, /onClick=\{\(\) => switchSignIn\(msal, knownOther, null\)\}/);
  assert.ok(gate.indexOf("data-welcome-known") < gate.indexOf(">Session not established<"), "the question comes before the dead end");
});

test("signed in as someone else: a choice screen (Sign in as / Continue as), never 'Session not established' or a silent create", () => {
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  assert.match(gate, /if \(isAuthenticated && welcomeForOther\) \{\n    const current = accountEmail\(activeAccount\);/);
  assert.ok(gate.indexOf("data-welcome-other") < gate.indexOf(">Session not established<"), "the choice comes before the dead end");
  assert.match(gate, /login\(\{ signInAs: true, loginHint: welcomeForOther \}\)/);
  assert.match(gate, /never an automatic jump to create-account\.\n      return;/);
  const tok = readFileSync(new URL("../src/auth/useAccessToken.ts", import.meta.url), "utf8");
  assert.match(tok, /if \(opts\?\.signInAs && loginHint\) \{[\s\S]{0,200}req\.prompt = 'login';\n      req\.loginHint = loginHint;/);
});
