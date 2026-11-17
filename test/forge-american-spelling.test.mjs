import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/* HESTIA speaks American English. Customize and Organization Setup used the
   British spellings of "organization" and "labeled" (clicked 31 Oct, book Test 27.12).
   Whole words only: identifiers like manage_organisation are code, not words. */
const BRITISH = /\b(?:[Oo]rganisations?|[Ll]abelled|[Oo]rganised?)\b/g;

const forgeFiles = () => {
  const dir = path.join(process.cwd(), "src/pages/forge");
  return readdirSync(dir).filter((n) => /\.tsx?$/.test(n)).map((n) => path.join(dir, n));
};

test("the HESTIA screens use American spelling", () => {
  const files = [...forgeFiles(), path.join(process.cwd(), "src/lib/forgeApi.ts")];
  const found = [];
  for (const f of files) {
    const hits = readFileSync(f, "utf8").match(BRITISH);
    if (hits) found.push(`${path.basename(f)}: ${[...new Set(hits)].join(", ")}`);
  }
  assert.deepEqual(found, []);
});

/* ...and American date order: "January 1 to December 31, 2026", never
   "1 January to 31 December 2026" (the Overview tile, clicked 31 Oct, Test 28.3). */
const DAY_FIRST = /\b\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)\b/g;

test("the HESTIA screens write a date month first", () => {
  const found = [];
  for (const f of forgeFiles()) {
    const hits = readFileSync(f, "utf8").match(DAY_FIRST);
    if (hits) found.push(`${path.basename(f)}: ${[...new Set(hits)].join(", ")}`);
  }
  assert.deepEqual(found, []);
});
