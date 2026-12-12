// Rest r8 (Codex, 9 Dec 2026, search-for-grants-help layout): every result is one line, the How To mentions sit under one
// collapsible row, and no cap comes back. Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { whyShort } from "../src/lib/searchMatch.ts";
import { visibleRows } from "../src/components/GlobalSearch.tsx";

const src = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("whyShort: a partial match says which word, a whole match says where", () => {
  assert.equal(whyShort({ where: 'name, only "analytics" of what you typed', weak: true, only: ["analytics"] }), 'only "analytics"');
  assert.equal(whyShort({ where: "name", weak: false }), "name");
  assert.equal(whyShort({ where: 'description, only "a"', weak: false }), "description");
});

test("page, walkthrough and How To rows are one line: title and where side by side, no second line", () => {
  assert.equal((src.match(/data-search-line/g) || []).length, 3, "page, group and section rows");
  assert.match(src, /\{r\.why && <span [^>]*data-search-why>\{whyShort\(r\.why\)\}<\/span>\}/);
  assert.doesNotMatch(src, /Matched in \{/, "no second 'Matched in ...' line");
  assert.doesNotMatch(src, /Full walkthrough\. Matched in its name/);
  assert.doesNotMatch(src, /px-3 py-2 rounded-md flex items-center gap-3/, "rows are py-1.5, not py-2");
});

test("How To mentions sit under one collapsible 'Mentioned in N How To guides' row, closed until clicked", () => {
  assert.match(src, /data-search-mentions-toggle/);
  assert.match(src, /Mentioned in \{mentionGuides\} How To \{mentionGuides === 1 \? "guide" : "guides"\}/);
  assert.match(src, /useState\(false\);\n\s*const mentionGuides/);
  assert.match(src, /\{mentionsOpen && <div data-search-mentions>/);
  assert.match(src, /setMentionsOpen\(false\)/, "closed again for each new search");
  assert.doesNotMatch(src, /capped\("mention"/);
  assert.doesNotMatch(src, /Only mentioned in a How To/);
});

test("the results list is tall enough for the first screen, and the cap rule is unchanged (no new cap)", () => {
  assert.match(src, /max-h-\[44vh\] overflow-y-auto/);
  assert.match(src, /SEARCH_GROUP_ALL_UNTIL = 15/);
  assert.match(src, /SEARCH_GROUP_CAP = 12;/);
  assert.equal(visibleRows(12, false), 12, "website analytics: 12 partial rows, no Show more");
});
