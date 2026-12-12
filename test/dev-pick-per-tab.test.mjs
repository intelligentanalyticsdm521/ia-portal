// DEV ONLY (20 Nov 2026): the green Dev business picker was shared across browser tabs. A tab without its own pick
// built x-dev-tenant from AppState's persisted business (localStorage iadm.portal.activeTenantId), which every other
// tab's AppGate rewrites on each boot, so it followed whichever tab switched last and agents' and Brandon's walks kept
// landing on the wrong business. FIX: the first time a tab without its own pick names a business, that business (the
// shared value, or the env pin) becomes the tab's own pick (the per-tab key both pickers already write,
// lib/actAsSession.ts), so a switch in another tab never moves it. DEV builds only: lib/devAuth.ts does it under
// DEV_AUTH (inlined at build time, false in production); AppGate and the production sign-in path are unchanged.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { devTabDefault, resolveDevTenantId } from "../src/lib/devBusinesses.ts";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

const FOUNDER = "11111111-2222-4333-8444-555555555555";
const SUMMIT = "a0000001-0000-0000-0000-000000000001";
const BLUEBIRD = "b0000002-0000-0000-0000-000000000002";
const ENV_PIN = SUMMIT;

test("a tab with no pick of its own keeps the shared business it opened on", () => {
  assert.equal(devTabDefault({ activeTenantId: BLUEBIRD, envPin: ENV_PIN }, FOUNDER), BLUEBIRD);
  assert.equal(devTabDefault({ activeTenantId: BLUEBIRD.toUpperCase(), envPin: ENV_PIN }, FOUNDER), BLUEBIRD, "lower-cased");
});

test("with nothing shared, the env pin is the tab's first business", () => {
  assert.equal(devTabDefault({ activeTenantId: null, envPin: ENV_PIN }, FOUNDER), ENV_PIN);
});

test("a tab that already has its own pick is never re-pinned", () => {
  assert.equal(devTabDefault({ actAsTenantId: SUMMIT, activeTenantId: BLUEBIRD, envPin: ENV_PIN }, FOUNDER), null);
});

test("an emergency act-as or a Consultant Workspace tab is not pinned (they name their own business)", () => {
  assert.equal(devTabDefault({ emergencyTarget: BLUEBIRD, activeTenantId: SUMMIT, envPin: ENV_PIN }, FOUNDER), null);
  assert.equal(devTabDefault({ consultantTarget: BLUEBIRD, activeTenantId: SUMMIT, envPin: ENV_PIN }, FOUNDER), null);
});

test("the founder business is never made a tab's pick", () => {
  assert.equal(devTabDefault({ activeTenantId: FOUNDER, envPin: FOUNDER }, FOUNDER), null);
  assert.equal(devTabDefault({ activeTenantId: FOUNDER, envPin: ENV_PIN }, FOUNDER), ENV_PIN, "falls to the env pin");
  assert.equal(devTabDefault({ activeTenantId: "not-a-guid", envPin: "" }, FOUNDER), null);
});

test("two tabs: once pinned, another tab's switch (the shared value) does not move this tab", () => {
  // tab A opened while the shared value was Summit: pinned to Summit
  const tabA = { actAsTenantId: null };
  tabA.actAsTenantId = devTabDefault({ activeTenantId: SUMMIT, envPin: ENV_PIN }, FOUNDER);
  // tab B switches to Bluebird; AppGate in B rewrites the shared value
  const shared = BLUEBIRD;
  assert.equal(resolveDevTenantId({ actAsTenantId: tabA.actAsTenantId, activeTenantId: shared, envPin: ENV_PIN }, FOUNDER), SUMMIT);
});

test("lib/devAuth.ts pins the tab through the one per-tab key, only under the build-time dev flag", () => {
  const src = read("src/lib/devAuth.ts");
  assert.match(src, /import \{ getActAsTenantId, setActAsTenantId \} from "\.\/actAsSession";/);
  assert.match(src, /const keep = DEV_AUTH \? devTabDefault\(inputs, FOUNDER_TENANT\) : null;\s*\n\s*if \(keep\) \{\s*setActAsTenantId\(keep\);\s*inputs\.actAsTenantId = keep;\s*\}/);
  assert.match(src, /export const DEV_AUTH = import\.meta\.env\.VITE_DEV_AUTH === '1';/, "the flag folds at build time");
});

test("the production sign-in path does not know about it", () => {
  const gate = read("src/app/AppGate.tsx");
  assert.equal(/devTabDefault|devBusinesses/.test(gate), false);
});
