// 8 Dec 2026 (Brandon, Life IQ sign-up in a browser already signed in as IA Game Lab): after the Life IQ password the
// portal came back still as Game Lab, every time ("loops me back to this page"). Cause: useAccessToken and
// useActiveAccount used accounts[0], the FIRST sign-in in the browser, never the one just signed in with. They now use
// MSAL's active account (the sign-in the redirect just made active), else the first.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { signedInAccount } from "../src/auth/useAccessToken.ts";

const one = { homeAccountId: "a.t", username: "owner+one@example.com" };
const two = { homeAccountId: "b.t", username: "owner+two@example.com" };

test("the active sign-in wins over the first one", () => {
  assert.equal(signedInAccount({ getActiveAccount: () => two }, [one, two]), two);
});

test("no active sign-in, or one no longer in the cache: the first one", () => {
  assert.equal(signedInAccount({ getActiveAccount: () => null }, [one, two]), one);
  assert.equal(signedInAccount({ getActiveAccount: () => ({ homeAccountId: "gone.t" }) }, [one, two]), one);
  assert.equal(signedInAccount({ getActiveAccount: () => null }, []), undefined);
});

test("both hooks read the active sign-in, never accounts[0] directly", () => {
  const src = readFileSync(new URL("../src/auth/useAccessToken.ts", import.meta.url), "utf8");
  assert.match(src, /const first = signedInAccount\(instance, accounts\) as AccountInfo;/);
  assert.match(src, /const firstAccount = signedInAccount\(instance, accounts\);/);
  assert.doesNotMatch(src, /const first(Account)? = accounts\[0\];/);
});
