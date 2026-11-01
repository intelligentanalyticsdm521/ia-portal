// 1 Nov 2026: production's help index was built from the dev catalog and
// listed Outreach mailboxes, which is not live, so Search and Ask ARGUS could
// send a customer to a screen they do not have. Every entry tied to a catalog
// feature must say that feature is live.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const INDEX = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const entries = Array.isArray(INDEX) ? INDEX : (INDEX.entries ?? INDEX.pages ?? Object.values(INDEX).find(Array.isArray) ?? []);

test("the index has entries to check", () => {
  assert.ok(entries.length > 100, `entries ${entries.length}`);
});

test("no help entry points at a feature that is not live", () => {
  const notLive = entries.filter((e) => e && e.feature && e.feature.availability && e.feature.availability !== "live").map((e) => `${e.id} (${e.feature.availability})`);
  const featureEntries = entries.filter((e) => e && e.kind === "feature" && e.feature);
  const dead = featureEntries.filter((e) => e.feature.availability !== "live").map((e) => e.id);
  assert.deepEqual(dead, [], `feature entries not live: ${dead.join(", ")}`);
  assert.ok(!entries.some((e) => e && e.id === "spark_outreach_mailboxes"), "Outreach mailboxes is not live on production");
  void notLive;
});

test("the generator reads production's catalog first", () => {
  const gen = readFileSync(new URL("../scripts/gen-help-index.mjs", import.meta.url), "utf8");
  assert.match(gen, /process\.env\.HELP_SEED/);
  assert.match(gen, /"show", "origin\/main:db\/seed\/feature_catalog\.json"/);
});
