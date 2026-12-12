// test/signup-prompt-login.test.mjs: sign-up redirect to Microsoft (8 Dec 2026,
// PLAN_SIGNIN_BRANDING step A3). After a plan is bought, the sign-up page sends
// the buyer to Microsoft with prompt=login and the email they typed as the hint,
// so a browser already signed in as someone else never shows "Pick an account".
// The Create account links (welcome links, Create account buttons) keep
// prompt=create in useAccessToken.login().
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flow = fs.readFileSync(path.join(ROOT, "src/pages/signup/OnboardingFlow.tsx"), "utf8");
const auth = fs.readFileSync(path.join(ROOT, "src/auth/useAccessToken.ts"), "utf8");

function signupRedirectCall() {
  const m = flow.match(/await pca\.loginRedirect\(\{([\s\S]*?)\}\);/);
  assert.ok(m, "the sign-up page still sends the buyer to Microsoft with loginRedirect");
  return m[1];
}

test("the sign-up redirect sends prompt=login", () => {
  assert.match(signupRedirectCall(), /prompt: 'login',/);
});

test("the sign-up redirect sends the email the buyer typed as the login hint", () => {
  assert.match(signupRedirectCall(), /loginHint: email,/);
});

test("the hint is sent once (MSAL turns loginHint into login_hint; no duplicate extra parameter)", () => {
  const call = signupRedirectCall();
  assert.doesNotMatch(call, /extraQueryParameters/);
  assert.doesNotMatch(call, /login_hint/);
});

test("the sign-up redirect keeps the API scopes", () => {
  assert.match(signupRedirectCall(), /scopes: authScopes,/);
});

test("only one loginRedirect on the sign-up page, and none of it asks to create or pick", () => {
  assert.equal((flow.match(/loginRedirect\(/g) || []).length, 1);
  assert.doesNotMatch(signupRedirectCall(), /prompt: '(create|select_account|consent|none)'/);
});

test("Create account and welcome links still use prompt=create with the hint (useAccessToken.login)", () => {
  assert.match(auth, /const wantCreate = opts\?\.create \?\? \(params\.get\('welcome'\) === '1'\);/);
  assert.match(auth, /\} else if \(wantCreate\) \{\n\s+req\.prompt = 'create';\n\s+if \(loginHint\) req\.loginHint = loginHint;\n\s+\}/);
  // 9 Dec 2026 (Sign in as / several sign-ins, 8 Dec, approved): prompt=login is allowed ONLY on the explicit
  // signInAs branch (with a hint), never on the plain Sign in or the create path.
  assert.match(auth, /if \(opts\?\.signInAs && loginHint\) \{[^}]*req\.prompt = 'login';/);
  assert.equal((auth.match(/prompt = 'login'/g) || []).length, 1);
});

test("plain Sign in still sends no prompt (only the create path sets one)", () => {
  // 9 Dec 2026: three prompt sites now, each on an explicit path: signInAs (login), create (create), and an
  // opts.prompt passed with a hint for an existing sign-in. A bare login() with no options sets none.
  assert.equal((auth.match(/req\.prompt = /g) || []).length, 3);
  assert.match(auth, /const req: Parameters<typeof instance\.loginRedirect>\[0\] = \{ scopes: authScopes \};/);
  assert.match(auth, /\} else if \(opts\?\.loginHint\) \{[^}]*if \(opts\.prompt\) req\.prompt = opts\.prompt;/);
});
