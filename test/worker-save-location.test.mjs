// test/worker-save-location.test.mjs - D-WORKER-SAVE-LOCATION-RAW (8 Dec 2026, Codex): Team > Workers > a person > Save on a
// business with more than one location and a worker with none showed the raw "OLIVER API 400: {...}". None ticked now means the
// default location (as the field says) and nothing is sent; any save error is shown in words (apiErrorMessage).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const s = fs.readFileSync(new URL("../src/pages/oliver/OliverWorkersPage.tsx", import.meta.url), "utf8");

test("no location ticked keeps the default location: location_ids is not sent", () => {
  assert.equal((s.match(/\.\.\.\(multi && locationIds\.length \? \{ location_ids: locationIds \} : \{\}\),/g) || []).length, 2);
  assert.doesNotMatch(s, /\.\.\.\(multi \? \{ location_ids: locationIds \} : \{\}\),/);
  assert.match(s, /Leave all off to keep them on the default location/);
});

test("a save error is shown in words, never the raw API text", () => {
  assert.match(s, /else setErr\(apiErrorMessage\(e\) \|\| "That was not saved\. Please try again\."\);/);
  assert.doesNotMatch(s, /else setErr\(\(e as Error\)\.message\);/);
});
