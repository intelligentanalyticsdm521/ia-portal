// Several sign-ins (different emails) in one browser: approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08 (Brandon,
// 8 Dec 2026: "yeah the mockup is approved it's fine"), every Decisions row on its recommended choice:
//   1A localStorage (as before)   2A up to 5, the one unused longest drops   3A Sign out = this sign-in only
//   4A a link for another email always asks first   5A idle auto-logout signs out only the active sign-in
// The pure helpers (auth/signIns.ts, arion/build/signInLink.ts) and the wiring in pca.ts, useAccessToken.ts,
// IdleLogout.tsx, HeaderBar.tsx and AppGate.tsx.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SIGNINS_KEY, MAX_SIGNINS, readUses, writeUses, markUsed, withBusiness, forget,
  nextSignIn, signInsToDrop, otherSignIns, signedInAccount,
} from "../src/auth/signIns.ts";
import { linkScreenFor, withoutLinkParams, signInInsteadLinkFor } from "../src/arion/build/signInLink.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function memStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };

test("last use per sign-in is kept in localStorage and never throws", () => {
  const s = memStore();
  assert.deepEqual(readUses(s), {});
  writeUses(markUsed({}, "a", 10, "Your Business One"), s);
  assert.deepEqual(readUses(s), { a: { at: 10, business: "Your Business One" } });
  assert.equal(JSON.parse(s.m.get(SIGNINS_KEY)).a.at, 10);
  assert.deepEqual(readUses(throwing), {}, "blocked storage reads as nothing");
  assert.doesNotThrow(() => writeUses({ a: { at: 1 } }, throwing));
  s.setItem(SIGNINS_KEY, "not json");
  assert.deepEqual(readUses(s), {});
  writeUses({}, s);
  assert.equal(s.getItem(SIGNINS_KEY), null, "nothing left: the key goes");
});

test("markUsed keeps the business it knew; withBusiness names it without moving the last use; forget drops it", () => {
  let u = markUsed({}, "a", 10, "Your Business One");
  u = markUsed(u, "a", 20);
  assert.deepEqual(u.a, { at: 20, business: "Your Business One" });
  u = withBusiness(u, "a", "Your Business Two", 99);
  assert.deepEqual(u.a, { at: 20, business: "Your Business Two" });
  assert.deepEqual(withBusiness({}, "b", "Your Business Three", 5).b, { at: 5, business: "Your Business Three" });
  assert.equal(withBusiness(u, "a", "", 5), u, "no name: unchanged");
  assert.deepEqual(forget(u, "a"), {});
});

test("at most 5 sign-ins: the ones unused the longest drop, never the active one (decision 2A)", () => {
  assert.equal(MAX_SIGNINS, 5);
  const ids = ["a", "b", "c", "d", "e", "f"];
  const uses = { a: { at: 1 }, b: { at: 6 }, c: { at: 5 }, d: { at: 4 }, e: { at: 3 }, f: { at: 2 } };
  assert.deepEqual(signInsToDrop(ids, uses, "b"), ["a"]);
  assert.deepEqual(signInsToDrop(ids, uses, "a"), ["f"], "the active sign-in stays even when it is the oldest");
  assert.deepEqual(signInsToDrop(["a", "b", "c", "d", "e"], uses, "a"), [], "five is fine");
  assert.deepEqual(signInsToDrop([...ids, "g"], uses, "b"), ["a", "g"], "never used here counts as the oldest");
});

test("after signing out of one, the most recently used of the others becomes active", () => {
  const uses = { a: { at: 1 }, b: { at: 9 }, c: { at: 5 } };
  assert.equal(nextSignIn(["a", "b", "c"], uses), "b");
  assert.equal(nextSignIn(["a", "b", "c"], uses, "b"), "c");
  assert.equal(nextSignIn([], uses), null, "none left: signed out");
});

test("the Switch sign-in rows: every other sign-in, most recent first, with its business when known", () => {
  const accounts = [{ id: "a", email: "owner+one@example.com" }, { id: "b", email: "owner+two@example.com" }, { id: "c", email: "owner+three@example.com" }];
  const uses = { b: { at: 2, business: "Your Business Two" }, c: { at: 7 } };
  assert.deepEqual(otherSignIns(accounts, "a", uses), [
    { id: "c", email: "owner+three@example.com" },
    { id: "b", email: "owner+two@example.com", business: "Your Business Two" },
  ]);
  assert.deepEqual(otherSignIns([accounts[0]], "a", uses), [], "one sign-in: no rows");
});

test("the Portal fetches as the ACTIVE sign-in, not the first one in the list", () => {
  const accounts = [{ homeAccountId: "a" }, { homeAccountId: "b" }];
  assert.equal(signedInAccount({ getActiveAccount: () => ({ homeAccountId: "b" }) }, accounts).homeAccountId, "b");
  assert.equal(signedInAccount({ getActiveAccount: () => ({ homeAccountId: "gone" }) }, accounts).homeAccountId, "a");
  assert.equal(signedInAccount({ getActiveAccount: () => null }, accounts).homeAccountId, "a");
  assert.equal(signedInAccount({ getActiveAccount: () => { throw new Error("x"); } }, []), undefined);
  const hook = read("src/auth/useAccessToken.ts");
  assert.match(hook, /const first = signedInAccount\(instance, accounts\) as AccountInfo;/);
  assert.match(hook, /const firstAccount = signedInAccount\(instance, accounts\);/);
});

const no = () => false;
const q = (o) => `?${new URLSearchParams(o).toString()}`;
test("a link for another email asks first (decision 4A): create, sign in, or welcome back", () => {
  const base = { signedInEmail: "owner+one@example.com", knownEmails: ["owner+one@example.com"], handled: no, triedCreate: no };
  const welcome = q({ welcome: "1", prefill_email: "Owner+Two@Example.com", return_to: "/pricing/onboarding?session_id=free_x" });
  assert.deepEqual(linkScreenFor({ ...base, search: welcome }), { kind: "create", email: "owner+two@example.com" });
  assert.deepEqual(linkScreenFor({ ...base, search: welcome, knownEmails: ["owner+one@example.com", "owner+two@example.com"] }), { kind: "signin", email: "owner+two@example.com" }, "already in this browser");
  assert.deepEqual(linkScreenFor({ ...base, search: welcome, triedCreate: (e) => e === "owner+two@example.com" }), { kind: "signin", email: "owner+two@example.com" }, "a create was tried and did not make it: Microsoft says it exists");
  assert.deepEqual(linkScreenFor({ ...base, search: q({ signin: "1", prefill_email: "owner+two@example.com" }) }), { kind: "signin", email: "owner+two@example.com" });
  assert.deepEqual(linkScreenFor({ ...base, search: q({ welcome: "1", prefill_email: "owner+one@example.com" }) }), { kind: "same", email: "owner+one@example.com" });
  assert.equal(linkScreenFor({ ...base, search: q({ welcome: "1", prefill_email: "owner+one@example.com" }), handled: () => true }), null, "just made or chosen in this tab: no Welcome back");
  assert.equal(linkScreenFor({ ...base, search: q({ signin: "1", prefill_email: "owner+one@example.com" }) }), null);
  assert.equal(linkScreenFor({ ...base, search: "?return_to=x" }), null);
  assert.equal(linkScreenFor({ ...base, search: welcome, signedInEmail: "" }), null, "nobody signed in: the redirect path");
});

test("Stay as X drops the link's email from the address; Sign in instead is Microsoft's sign-in back to the setup", () => {
  assert.equal(withoutLinkParams("?welcome=1&prefill_email=a%40b.c&return_to=%2Fx&tab=2"), "?tab=2");
  assert.equal(withoutLinkParams("?signin=1&prefill_email=a%40b.c"), "");
  const href = signInInsteadLinkFor("owner+two@example.com", "free_abc");
  const p = new URL(href, "http://x").searchParams;
  assert.equal(p.get("signin"), "1");
  assert.equal(p.get("welcome"), null, "never the create-account page");
  assert.equal(p.get("prefill_email"), "owner+two@example.com");
  assert.equal(p.get("return_to"), "/pricing/onboarding?session_id=free_abc");
});

test("sign out of this sign-in clears only that account; Sign out of all clears every one (decision 3A)", () => {
  const pca = read("src/auth/pca.ts");
  assert.match(pca, /opts: \{ only\?: 'active' \} = \{\}/);
  assert.match(pca, /if \(onlyActive && account\) \{\s*try \{ await instance\.clearCache\?\.\(\{ account \}\); \}/);
  assert.match(pca, /\} else \{\s*try \{ await instance\.clearCache\?\.\(\); \}/);
  const hook = read("src/auth/useAccessToken.ts");
  assert.match(hook, /return hardLogout\(instance, \{ only: 'active' \}\);/, "plain Sign out = this sign-in");
  assert.match(hook, /const logoutAll = useCallback\(\(\) => hardLogout\(instance\), \[instance\]\);/);
});

test("idle auto-logout signs out only the active sign-in (decision 5A)", () => {
  const idle = read("src/components/IdleLogout.tsx");
  assert.match(idle, /hardLogout\(instance, \{ only: 'active' \}\);/);
  assert.doesNotMatch(idle, /hardLogout\(instance\);/);
});

test("every load marks the active sign-in used and keeps at most 5; switch and add are wired", () => {
  const pca = read("src/auth/pca.ts");
  assert.match(pca, /chooseActiveAccount\(msal, result\);\s*await keepRecentSignIns\(msal\);/);
  assert.match(pca, /for \(const id of signInsToDrop\(all\.map\(\(a\) => a\.homeAccountId\), uses, active\?\.homeAccountId\)\)/);
  assert.match(pca, /await msal\.clearCache\(\{ account \}\)/);
  assert.match(pca, /const nextId = nextSignIn\(existing\.map\(\(a\) => a\.homeAccountId\), readUses\(\)\);/);
  assert.match(pca, /export function switchSignIn\([\s\S]{0,300}instance\.setActiveAccount\(account\);/);
  assert.match(pca, /export async function addSignIn[\s\S]{0,200}prompt: 'login' as const/);
  const header = read("src/components/HeaderBar.tsx");
  assert.match(header, /<AccountMenu userLabel=\{userLabel\} userEmail=\{userEmail\} onSignOut=\{\(\) => logout\(\)\} signIns=\{signIns\} \/>/);
});

test("a link for another email draws the link screen and never bootstraps first (AppGate)", () => {
  const gate = read("src/app/AppGate.tsx");
  assert.match(gate, /if \(linkScreenKey\) return;/);
  assert.match(gate, /\}, \[isAuthenticated, activeAccount, retryTick, linkScreenKey\]\);/);
  assert.match(gate, /if \(linkScreen\.kind === 'create'\) \{\s*setFlag\(`welcome_create_redirect:\$\{email\}`\);\s*login\(\{ create: true, loginHint: email \}\);/);
  assert.match(gate, /else login\(\{ loginHint: email, prompt: 'login' \}\);/);
  assert.match(gate, /window\.history\.replaceState\(window\.history\.state, '', `\$\{window\.location\.pathname\}\$\{withoutLinkParams\(window\.location\.search\)\}/);
  // Merged onto review/1117 (8 Dec 2026): the welcome=1 flow keeps its production switch to a known sign-in (once per
  // email per tab); the link screen is only for the setup page's signin=1 link, so exactly ONE silent switch remains.
  assert.equal((gate.match(/msal\.setActiveAccount\(known\);/g) || []).length, 1, "one silent switch: the welcome=1 production flow");
  assert.match(gate, /q\.get\('signin'\) === '1' && q\.get\('welcome'\) !== '1'/, "the link screen is for signin=1 links only");
});
