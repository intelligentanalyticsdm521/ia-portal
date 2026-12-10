// test/insights-updates-preference.test.mjs
//
// The "Insights updates" switch (Brandon, 10 Dec 2026): per person PER
// BUSINESS, on until the person turns it off. Same key and default as
// platform-api lib/userPreferences.js (its test/insights-updates-preference
// pins the server side); LUMEN's one insights email reads the stored row.
// No screen yet: the switch's place in Settings waits on the mockup
// (C:\dev\claude code\reviews\insights-digest-email-mockup.html).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BUSINESS_PREFERENCE_DEFAULTS,
  BUSINESS_PREFERENCE_KEYS,
  PREFERENCE_KEYS,
  resolveBusinessPreference,
  sanitiseBusinessPreferences,
} from "../src/lib/userPreferences.ts";

const KEY = "notifications.insightsUpdates";

test("the same four business keys as platform-api", () => {
  assert.deepEqual([...BUSINESS_PREFERENCE_KEYS].sort(), [
    "home.getStarted.doneSteps", "home.getStarted.hidden", "home.nextStepStrip.hidden", KEY,
  ]);
  assert.ok(!PREFERENCE_KEYS.includes(KEY));
});

test("on by default; the server's false wins; only a boolean is kept", () => {
  assert.equal(BUSINESS_PREFERENCE_DEFAULTS[KEY], true);
  assert.equal(resolveBusinessPreference(KEY, null, null), true);
  assert.equal(resolveBusinessPreference(KEY, { [KEY]: false }, null), false);
  assert.deepEqual(sanitiseBusinessPreferences({ [KEY]: "off" }), {});
  assert.deepEqual(sanitiseBusinessPreferences({ [KEY]: false }), { [KEY]: false });
});
