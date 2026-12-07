// Gate D (WORK_PROCESS section 9) for the 7 Dec 2026 Who to chase rebuild and the OLIVER
// customer window it opens. The feature list is GENERATED from the old code
// (scripts/who-to-chase-parity.mjs dde99aac -> test/fixtures/who-to-chase-parity-1207.json);
// every "port" or "kept" row must still be in the new code. This blocks switching people
// over AND retiring the old per-invoice report while a row is missing; retiring it needs
// Brandon's Pass after he has walked both.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/who-to-chase-parity-1207.test.mjs
// MUTATION CHECK (run by hand): removed the Full analysis ReportButton from WhoToChasePanel -> 14 rows red;
//   removed the location-filter select from CustomerModal -> "control: location-filter" red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const parity = JSON.parse(readFileSync(path.join(ROOT, "test/fixtures/who-to-chase-parity-1207.json"), "utf8"));
const cache = new Map();
const read = (f) => {
  if (!cache.has(f)) cache.set(f, readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n"));
  return cache.get(f);
};

test("the list was generated from the old code and nothing was dropped without Brandon's yes", () => {
  assert.equal(parity.generated_by, "scripts/who-to-chase-parity.mjs");
  assert.ok(parity.rows.length >= 50, "the generated list is not shorter than the old screens");
  for (const r of parity.rows) {
    assert.ok(["port", "kept", "later", "drop"].includes(r.decision), r.feature);
    if (r.decision === "drop") assert.match(r.where, /Brandon .*\d{1,2} \w+ 2026/, `drop needs his quoted yes: ${r.feature}`);
  }
  assert.equal(parity.rows.filter((r) => r.decision === "drop").length, 0);
});

for (const r of parity.rows.filter((x) => x.decision === "port" || x.decision === "kept")) {
  test(`${r.screen}: ${r.feature} (${r.decision})`, () => {
    assert.match(read(r.file), new RegExp(r.pattern), `${r.feature} is missing from ${r.file} (${r.where})`);
  });
}
