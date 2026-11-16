// test/team-access-dev-token.test.mjs - Settings > Team Members (PlatformTeamAccess) gets its token through
// lib/msalToken.ts acquireApiToken, never a raw instance.acquireTokenSilent (16 Nov 2026).
//
// Found clicking HESTIA's staff users on dev: under VITE_DEV_AUTH=1 there is no MSAL session, the raw call threw
// before any request, and Team access said "Error loading users." on every dev business, so the invite (and the
// HESTIA staff limit's sentence) could not be clicked locally. In production acquireApiToken is the same MSAL call.
//
// Mutation-checked by hand: one call put back to instance.acquireTokenSilent -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/settings/PlatformTeamAccess.tsx", import.meta.url), "utf8");

test("Team access asks acquireApiToken for every call (list, invite, role, products), never a raw acquireTokenSilent", () => {
  assert.doesNotMatch(src, /\.acquireTokenSilent\(/);
  assert.equal((src.match(/await acquireApiToken\(instance, account!\)/g) || []).length, 4);
  assert.match(src, /import \{ acquireApiToken \} from "\.\.\/\.\.\/lib\/msalToken";/);
});
