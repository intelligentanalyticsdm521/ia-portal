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

// D-IDLE-LOGOUT-OPEN-NOT-ACTIVITY (UAT, 12 Dec 2026): opening the app 80 minutes after the last
// activity kept the old stamp, so the person was signed out 10 minutes later while reading.
test("opening the app is activity: a stamp younger than the window becomes now", () => {
  assert.equal(seedStampOnOpen(String(NOW - 80 * 60_000), NOW), NOW);
  assert.equal(seedStampOnOpen(String(NOW - IDLE_WINDOW_MS + 1), NOW), NOW);
  assert.equal(seedStampOnOpen(String(NOW - 60_000), NOW), NOW);
});

test("a stamp a moment ahead (another tab wrote it) is kept; one far in the future is replaced", () => {
  assert.equal(seedStampOnOpen(String(NOW + 2_000), NOW), NOW + 2_000);
  assert.equal(seedStampOnOpen(String(NOW + 24 * 3600 * 1000), NOW), NOW);
  assert.equal(seedStampOnOpen(String(NOW + 5 * 60_000), NOW), NOW + 5 * 60_000);
  assert.equal(seedStampOnOpen(String(NOW + 5 * 60_000 + 1), NOW), NOW);
});

test("IdleLogout seeds through it when the app opens, not only when the stamp is missing", () => {
  const s = readFileSync(new URL("../src/components/IdleLogout.tsx", import.meta.url), "utf8");
  assert.match(s, /seedStampOnOpen\(localStorage\.getItem\(LS_KEY\)/);
  assert.ok(!/if \(!localStorage\.getItem\(LS_KEY\)\) \{/.test(s), "the old missing-only seed is back");
  assert.match(s, /const IDLE_MS = 90 \* 60 \* 1000/);
});
