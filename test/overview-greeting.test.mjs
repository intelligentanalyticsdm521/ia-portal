// The Command Center greets by the viewer's clock, not a fixed "Good morning".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const { greetingFor } = await import("../src/lib/greeting.ts");
test("morning, afternoon, evening by the hour", () => {
  assert.equal(greetingFor(8), "Good morning");
  assert.equal(greetingFor(12), "Good afternoon");
  assert.equal(greetingFor(16), "Good afternoon");
  assert.equal(greetingFor(17), "Good evening");
  assert.equal(greetingFor(21), "Good evening");
});
test("the page uses the clock, no fixed Good morning", () => {
  const src = fs.readFileSync(new URL("../src/pages/OverviewPage.tsx", import.meta.url), "utf8");
  assert.ok(!/>\s*Good morning\./.test(src) && !/^\s*Good morning\./m.test(src));
  assert.match(src, /\{greetingFor\(new Date\(\)\.getHours\(\)\)\}/);
});
