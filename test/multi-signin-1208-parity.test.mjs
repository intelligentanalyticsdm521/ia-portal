// Gate D (WORK_PROCESS section 9) for several sign-ins (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08): every
// sign-in and sign-out feature the Portal had before 8 Dec 2026, read from the code before the change, and where
// it is now. Each row is PORT (kept as it was), or CHANGED BY THE APPROVED MOCKUP (its decision named). Nothing
// is dropped. This file fails if one goes missing.
//
//  #  feature (before)                                                         now
//  1  Account menu Sign out (HeaderBar -> useAccessToken.logout -> hardLogout)  PORT, worded "Sign out of this sign-in" (3A)
//  2  Account menu header: name, then the email                                PORT, email under "Signed in as"
//  3  hardLogout: no account chooser (id_token_hint + logout_hint), stale       PORT for both sign-outs; clears one account
//     interaction flags cleared, open Ask IDA chats forgotten, back to this     (3A, 5A) or every one (Sign out of all)
//     address, the address's own authority
//  4  Idle auto-logout: 90 min, 60 s warning, Stay signed in, Sign out now,    PORT; signs out the active sign-in only (5A)
//     cross-tab stamp, stale stamp replaced on open
//  5  Account Settings, Sign-in tab, Sign out (logoutRedirect for the account) PORT, unchanged
//  6  Gate sign-in screen: Sign in / Create your account (welcome)             PORT (+ the email filled in for signin=1)
//  7  Welcome link, nobody signed in: create-account once per email per tab    PORT
//  8  Welcome link for another email: silent switch or create (5 Dec hotfix)   CHANGED BY 4A: the link screen asks first
//  9  Business-address hand-off signs in once                                  PORT
// 10  Access error: Clear & Retry wipes msal.* and reloads; Retry; Switch Biz  PORT
// 11  login() heals a stuck interaction_in_progress and retries once           PORT (Add another sign-in heals it too)
// 12  getToken: silent, else acquireTokenRedirect                              PORT, for the ACTIVE sign-in (was the first)
// 13  The active sign-in survives a load; a redirect's account becomes active  PORT (+ the next most recent after a sign-out)
// 14  MSAL redirect recovery (hash_empty, no_cached_authority, timeout)        PORT
// 15  After the session check, back to the website setup (return_to)          PORT
// 16  Setup page: Create my sign-in, asks every few seconds and on focus       PORT (+ the plain line, Sign in instead)
// 17  OLIVER/SPARK/STELLA after payment: loginRedirect with the email          PORT, unchanged
// 18  VITE_DEV_AUTH stand-in account                                           PORT
// 19  MSAL cache in localStorage                                               PORT (decision 1A)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const pca = read("src/auth/pca.ts");
const hook = read("src/auth/useAccessToken.ts");
const menu = read("src/components/AccountMenu.tsx");
const header = read("src/components/HeaderBar.tsx");
const idle = read("src/components/IdleLogout.tsx");
const gate = read("src/app/AppGate.tsx");
const settings = read("src/pages/settings/PersonalSettings.tsx");
const first = read("src/arion/build/SignInFirst.tsx");
const flow = read("src/pages/signup/OnboardingFlow.tsx");

test("1-2 the account menu still signs out and still says who is signed in", () => {
  assert.match(header, /onSignOut=\{\(\) => logout\(\)\}/);
  assert.match(menu, /onClick=\{\(\) => \{\s*close\(\);\s*onSignOut\(\);\s*\}\}/);
  assert.match(menu, /Sign out of this sign-in/);
  assert.match(menu, /<div className="text-sm font-semibold text-gray-900">\{userLabel\}<\/div>/);
  assert.match(menu, /\{signIns\?\.email \|\| userEmail\}/);
});

test("3 hardLogout keeps every piece: no chooser, flags, open chats, this address, the address's authority", () => {
  assert.match(pca, /if \(idToken\) params\.set\('id_token_hint', idToken\);/);
  assert.match(pca, /if \(loginHint\) params\.set\('logout_hint', loginHint\);/);
  assert.match(pca, /params\.set\('post_logout_redirect_uri', window\.location\.origin\);/);
  assert.match(pca, /const authority = brandAuth\.authority;/);
  assert.match(pca, /clearStaleInteractionFlags\(\);\n\s+\/\/ 19 Nov 2026[^\n]*\n\s+\{ const st = browserStores\(\); forgetOpenChats\(st\.session, st\.local\); \}/);
  assert.match(pca, /const idToken = await resolveRawIdToken\(instance, account\);[\s\S]*clearCache/, "the id token is read before the cache is cleared");
});

test("4 the idle auto-logout keeps its window, warning and buttons", () => {
  assert.match(idle, /const IDLE_MS = 90 \* 60 \* 1000;/);
  assert.match(idle, /const WARN_MS = 60 \* 1000;/);
  assert.match(idle, /Stay signed in/);
  assert.match(idle, /Sign out now/);
  assert.match(idle, /const LS_KEY = "iadm\.lastActivityAt";/);
  assert.match(idle, /seedStampOnOpen\(localStorage\.getItem\(LS_KEY\), t, IDLE_MS\)/);
});

test("5 Account Settings' Sign-in tab Sign out is unchanged", () => {
  assert.match(settings, /void instance\.logoutRedirect\(\{ account: account \?\? undefined \}\);/);
});

test("6-11 the gate keeps every sign-in path", () => {
  assert.match(gate, /\{isWelcome \? 'Create your account' : 'Sign in'\}/);
  assert.match(gate, /const guardKey = `welcome_create_redirect:\$\{String\(hint \|\| ''\)\.toLowerCase\(\)\}`;/);
  assert.match(gate, /login\(\{ create: true, loginHint: hint \}\);/);
  assert.match(gate, /if \(!takeHandoffSignIn\(\)\) return;\n\s+login\(\);/);
  assert.match(gate, /Clear &amp; Retry/);
  assert.match(gate, /if \(k && \/\^msal\\\.\/i\.test\(k\)\) toRemove\.push\(k\);/);
  assert.match(gate, /Switch Business/);
  assert.match(hook, /if \(err instanceof BrowserAuthError && err\.errorCode === 'interaction_in_progress'\) \{\s*clearStaleInteractionFlags\(\);\s*return instance\.loginRedirect\(req\);/);
});

test("8 the silent switch was replaced by the link screen (decision 4A), not dropped", () => {
  assert.match(gate, /<SignInLinkScreen/);
  assert.match(gate, /switchSignIn\(msal, known, null\)/, "an email already here is still switched to, after the tap");
});

test("12-14 tokens, the active sign-in and redirect recovery", () => {
  assert.match(hook, /await instance\.acquireTokenRedirect\(\{\s*account: activeAccount,/);
  assert.match(pca, /if \(accountFromResult\) \{\s*msal\.setActiveAccount\(accountFromResult\);/);
  assert.match(pca, /if \(current && existing\.some\(\(a\) => a\.homeAccountId === current\.homeAccountId\)\) return;/);
  assert.match(pca, /const isHashEmpty = err instanceof BrowserAuthError && err\.errorCode === 'hash_empty_error';/);
  assert.match(pca, /const isNoCachedAuth = /);
  assert.match(pca, /logAuthEvent\('init\.redirect_timeout'/);
});

test("15-16 the way back to the setup page, and the setup page's own behaviour", () => {
  assert.match(gate, /window\.location\.replace\(backToSetup\);/);
  assert.match(first, /'Create my sign-in'/);
  assert.match(first, /window\.addEventListener\('focus', onFocus\);/);
  assert.match(first, /const timer = setInterval\(/);
  assert.match(first, /We also emailed this link to \{email\}/);
});

test("17-19 the after-payment sign-in, dev auth and the localStorage cache", () => {
  assert.match(flow, /await pca\.loginRedirect\(\{\s*scopes: authScopes,\s*(prompt: 'login',\s*)?loginHint: email,/);
  assert.match(hook, /DEV_AUTH \? \(DEV_TOKEN_RESULT\.account as unknown as AccountInfo\)/);
  assert.match(pca, /cacheLocation: 'localStorage',/);
});
