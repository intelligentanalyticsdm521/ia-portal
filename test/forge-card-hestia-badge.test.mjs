// test/forge-card-hestia-badge.test.mjs - Plan & Pricing's FORGE card says Active (or Ending) while HESTIA is
// live (16 Nov 2026). Seen on dev after a HESTIA Standard sign-up: the badge said "Not subscribed" beside
// "HESTIA Standard is on your plan", because the card looked for a 'forge' subscription row and HESTIA's row is
// 'forge_hestia'. Only the badge reads it; the card's buttons are unchanged.
//
// Mutation-checked by hand: the hestiaLive branch taken out -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/settings/TenantSettings.tsx", import.meta.url), "utf8");

test("the FORGE card's badge reads a live HESTIA subscription", () => {
  assert.match(src, /const hestiaLive = p\.key === "forge" \? subByProduct\.get\("forge_hestia"\) : undefined;/);
  assert.match(src, /: hestiaLive \? \(hestiaLive\.cancel_at_period_end \? "ending" : "active"\) : "never";/);
});
