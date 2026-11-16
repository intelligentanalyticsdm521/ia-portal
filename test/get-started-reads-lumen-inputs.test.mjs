// Command Center > Get started (dev click 9 Nov 2026): every Command Center load 404'd on oliver-api
// GET /api/v1/ia-insights/inputs?product=oliver (that route lives in LUMEN), and both the SPARK and
// OLIVER branches read `.data` off a reply that has no { data } wrapper, so "Create your first job",
// "Send your first campaign" and the rest could never tick, whatever the business had done.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/command/GetStartedCard.tsx", import.meta.url), "utf8");

test("OLIVER's inputs are read from LUMEN (the spark client), never oliver-api", () => {
  // 15 Nov 2026 (Command Center load review): the light answer first, the inputs bundle as the
  // fallback; both through the spark (LUMEN) client.
  assert.match(src, /await spark\s*\.get<[^>]*>\(`\/api\/v1\/ia-insights\/setup-signals\?products=\$\{products\}&days=365`\)/);
  assert.match(src, /spark\.get<any>\("\/api\/v1\/ia-insights\/inputs\?product=oliver&days=365"\)/);
  assert.doesNotMatch(src, /await oliver\s*\.get/);
  assert.match(src, /if \(hasOliver && spark\.ready\)/);
});

test("both branches take the bundle with or without a { data } wrapper", () => {
  // 15 Nov 2026: the fallback reads the bundle through sparkSignalsFromInputs / oliverSignalsFromInputs.
  assert.match(src, /sparkSignalsFromInputs\(sp\?\.data \?\? sp \?\? null\)/);
  assert.match(src, /oliverSignalsFromInputs\(ol\?\.data \?\? ol \?\? null\)/);
  assert.doesNotMatch(src, /\?\.data \|\| null/);
});

test("'first' steps look back a year (the route's longest), not 30 days", () => {
  assert.match(src, /inputs\?product=spark&days=365/);
  assert.match(src, /inputs\?product=oliver&days=365/);
  assert.doesNotMatch(src, /inputs\?product=(spark|oliver)&days=30"/);
});
