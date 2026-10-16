// Counts read as words (SEO run 1 copy pass, 16 Oct 2026): "1 error", "2 errors".
// SOURCE-PINNED: the Site Audit plugin card uses pluralOf for its three counts.
// MUTATION (made once, red, restored): pluralOf always answering the plural -> "one is singular".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pluralOf, countWords } from "../src/lib/plural.ts";

test("one is singular, anything else plural", () => {
  assert.equal(pluralOf(1, "error", "errors"), "error");
  assert.equal(pluralOf(0, "error", "errors"), "errors");
  assert.equal(pluralOf(2, "warning", "warnings"), "warnings");
  assert.equal(countWords(1, "notice", "notices"), "1 notice");
  assert.equal(countWords(3, "notice", "notices"), "3 notices");
});

test("the Site Audit plugin card reads its counts through pluralOf", () => {
  const src = readFileSync(path.join(process.cwd(), "src/arion/pages/seo/SeoSiteAudit.tsx"), "utf8");
  assert.ok(src.includes("{pluralOf(p.counts.error, 'error', 'errors')}"));
  assert.ok(src.includes("{pluralOf(p.counts.warning, 'warning', 'warnings')}"));
  assert.ok(src.includes("{pluralOf(p.counts.notice, 'notice', 'notices')}"));
  assert.ok(!src.includes("</strong> errors</span>"), "no bare plural label is left");
});
