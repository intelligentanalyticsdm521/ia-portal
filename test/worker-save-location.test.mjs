// test/worker-save-location.test.mjs - D-WORKER-SAVE-LOCATION-RAW (8 Dec 2026, Codex): Team > Workers > a person > Save on a
// business with more than one location and a worker with none showed the raw "OLIVER API 400: {...}". The form now says
// what to pick before it sends, and any save error is shown in words (apiErrorMessage).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const s = fs.readFileSync(new URL("../src/pages/oliver/OliverWorkersPage.tsx", import.meta.url), "utf8");

test("no location on a multi-location business: plain words, nothing sent", () => {
  assert.match(s, /if \(multi && !locationIds\.length\) \{ setErr\(`Pick at least one location /);
});

test("a save error is shown in words, never the raw API text", () => {
  assert.match(s, /else setErr\(apiErrorMessage\(e\) \|\| "That was not saved\. Please try again\."\);/);
  assert.doesNotMatch(s, /else setErr\(\(e as Error\)\.message\);/);
});
