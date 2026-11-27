// test/search-profiles-cities-any-shape.test.mjs - D-SEARCH-PROFILES-CITIES-JOIN-CRASH (page-by-page
// pre-walk, third pass): CRM & Marketing > Leads > Find leads > Search profiles crashed with
// "p.cities.join is not a function" because the page called .join on cities / categories as if they were
// always arrays; the API can send a string, a JSON string or null.
// Fix: toStringList() turns any of those into a clean list and the page draws through it.
// MUTATION-TESTED: toStringList returning the value unchanged for strings -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toStringList } from "../src/lib/profileList.ts";

test("an array, a comma string, a JSON string and nothing all become a clean list", () => {
  assert.deepEqual(toStringList(["Austin", " Dallas "]), ["Austin", "Dallas"]);
  assert.deepEqual(toStringList("Austin, Dallas"), ["Austin", "Dallas"]);
  assert.deepEqual(toStringList('["Austin","Dallas"]'), ["Austin", "Dallas"]);
  assert.deepEqual(toStringList(null), []);
  assert.deepEqual(toStringList(undefined), []);
  assert.deepEqual(toStringList(""), []);
  assert.deepEqual(toStringList(42), []);
  assert.deepEqual(toStringList("[broken"), ["[broken"]);
});
test("the Search profiles page never calls .join on the raw value", () => {
  const src = readFileSync(new URL("../src/pages/spark/SparkSearchProfilesPage.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /p\.cities\.join|p\.categories\.join/);
  assert.match(src, /toStringList\(p\.cities\)/);
  assert.match(src, /toStringList\(p\.categories\)/);
});
