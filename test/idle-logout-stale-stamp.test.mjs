// D-IDLE-LOGOUT-STALE-STAMP (readiness audit, 22 Nov 2026): opening the Portal
// with a "last activity" stamp left from an earlier visit signed the person out
// 15 seconds later unless the mouse moved (the review pane went straight to the
// sign-out page; on a phone, reading for 15 seconds was enough).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seedStampOnOpen, IDLE_WINDOW_MS } from "../src/lib/idleStamp.ts";

const NOW = 1_800_000_000_000;

test("a stamp older than the idle window is replaced by now", () => {
  assert.equal(seedStampOnOpen(String(NOW - IDLE_WINDOW_MS - 1), NOW), NOW);
  assert.equal(seedStampOnOpen(String(NOW - 24 * 3600 * 1000), NOW), NOW);
});

test("no stamp or a broken one starts at now", () => {
  assert.equal(seedStampOnOpen(null, NOW), NOW);
  assert.equal(seedStampOnOpen("abc", NOW), NOW);
});

test("a fresh stamp from another open tab is kept (cross-tab countdown)", () => {
  assert.equal(seedStampOnOpen(String(NOW - 60_000), NOW), NOW - 60_000);
});

test("IdleLogout seeds through it when the app opens, not only when the stamp is missing", () => {
  const s = readFileSync(new URL("../src/components/IdleLogout.tsx", import.meta.url), "utf8");
  assert.match(s, /seedStampOnOpen\(localStorage\.getItem\(LS_KEY\)/);
  assert.ok(!/if \(!localStorage\.getItem\(LS_KEY\)\) \{/.test(s), "the old missing-only seed is back");
  assert.match(s, /const IDLE_MS = 90 \* 60 \* 1000/);
});
