// test/arion-crumb-strategy.test.mjs - walk 18 Nov 2026 (DEV :5173, Summit, Digital Presence > Insights > Digital Brand
// Strategy): ARION's bar read "ARION · ia · insights presence plan". It now reads Insights · Digital Brand Strategy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("MUTATION guard: the strategy page has its own Insights crumb from the one names table", () => {
  const src = readFileSync(new URL("../src/arion/ArionPageWrapper.tsx", import.meta.url), "utf8");
  assert.ok(src.includes("arion_ia_insights_presence_plan: { section: 'Insights', page: MANAGER_NAMES.arion.plan },"));
  assert.ok(src.includes('import { MANAGER_NAMES } from "../lib/managerNames";'));
});
