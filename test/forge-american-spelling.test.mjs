import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/* HESTIA speaks American English. Customize and Organization Setup used the
   British spellings of "organization" and "labeled" (clicked 31 Oct, book Test 27.12).
   Whole words only: identifiers like manage_organisation are code, not words. */
const BRITISH = /\b(?:[Oo]rganisations?|[Ll]abelled|[Oo]rganised?)\b/g;

test("the HESTIA screens use American spelling", () => {
  const dir = path.join(process.cwd(), "src/pages/forge");
  const files = readdirSync(dir).filter((n) => /\.tsx?$/.test(n)).map((n) => path.join(dir, n));
  files.push(path.join(process.cwd(), "src/lib/forgeApi.ts"));
  const found = [];
  for (const f of files) {
    const hits = readFileSync(f, "utf8").match(BRITISH);
    if (hits) found.push(`${path.basename(f)}: ${[...new Set(hits)].join(", ")}`);
  }
  assert.deepEqual(found, []);
});
