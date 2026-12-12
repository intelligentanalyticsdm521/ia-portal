// D-PROD-SIGNIN-HASH-EMPTY (12 Dec 2026): a hidden-iframe renewal that comes back with an empty hash must be
// recovered with one interactive token redirect, not by two reloads and a "stuck" screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  isIframeFailure, msalErrorCode, takeRedirectTurn, REDIRECT_GUARD_WINDOW_MS,
} from "../src/auth/silentFallback.ts";

test("hash_empty_error and monitor_window_timeout count as iframe failures, by code", () => {
  assert.equal(isIframeFailure({ errorCode: "hash_empty_error" }), true);
  assert.equal(isIframeFailure({ errorCode: "monitor_window_timeout" }), true);
  assert.equal(isIframeFailure({ errorCode: "invalid_grant" }), false);
  assert.equal(isIframeFailure(new Error("network down")), false);
  assert.equal(isIframeFailure(null), false);
});

test("matched by code or message, not instanceof (a second msal copy cannot defeat it)", () => {
  const foreign = new Error("hash_empty_error: Hash value cannot be processed because it is empty.");
  foreign.name = "BrowserAuthError";
  assert.equal(msalErrorCode(foreign), "hash_empty_error");
  assert.equal(isIframeFailure(foreign), true);
});

test("the redirect turn is given once a minute, never in a loop", () => {
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(takeRedirectTurn(store, 1_000_000), true);
  assert.equal(takeRedirectTurn(store, 1_000_000 + 5_000), false);
  assert.equal(takeRedirectTurn(store, 1_000_000 + REDIRECT_GUARD_WINDOW_MS + 1), true);
  const denied = { getItem() { throw new Error("denied"); }, setItem() {} };
  assert.equal(takeRedirectTurn(denied), false);
});

test("getToken redirects on an iframe failure (wired, guarded)", () => {
  const src = readFileSync(new URL("../src/auth/useAccessToken.ts", import.meta.url), "utf8");
  assert.match(src, /isIframeFailure\(err\) && takeRedirectTurn\(sessionStorage\)/);
  assert.match(src, /acquireTokenRedirect/);
});
