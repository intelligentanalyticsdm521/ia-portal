// Ask IDA, 8 Dec 2026 (pass 3 open item): the card said "Rewritten" / "New version" while the article's words had not
// changed. Now the words' mark is kept at Send, and a rewrite that comes back with the same words says so.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bodyMark, rewriteOutcome, SAME_WORDS_LINE } from "../src/lib/contentState.ts";

test("bodyMark ignores spacing and changes with the words", () => {
  assert.equal(bodyMark("Snow mold  shows\nup in spring."), bodyMark("Snow mold shows up in spring."));
  assert.notEqual(bodyMark("Snow mold shows up in spring."), bodyMark("Snow mold shows up in April."));
  assert.equal(bodyMark(null), bodyMark(""));
});

test("rewriteOutcome: same words = same, new words = changed, no mark = unknown", () => {
  const before = "First draft. Brandon's Take: TBD.";
  const m = bodyMark(before);
  assert.equal(rewriteOutcome(m, before), "same");
  assert.equal(rewriteOutcome(m, "Rewritten draft. Brandon's Take: we aerate in fall."), "changed");
  assert.equal(rewriteOutcome(undefined, before), "unknown");
  assert.match(SAME_WORDS_LINE, /same words/);
  assert.doesNotMatch(SAME_WORDS_LINE, /Rewritten/);
});

test("the card keeps the mark at Send and never says Rewritten / New version on the same words", () => {
  const card = readFileSync(new URL("../src/components/argus/knowledge/ContentActionCard.tsx", import.meta.url), "utf8");
  assert.match(card, /const markNow = bodyMark\(i\.draft_body\);\s*\n\s*await api\.answer\(/, "mark taken before the send");
  assert.match(card, /rewriteOutcome\(marks\[i\.item_id\], i\.draft_body\) === "same"\s*\n?\s*\? <p className="text-\[11px\] text-amber-800" data-content-same-words>/);
  assert.match(card, /=== "same" \? "Unchanged" : OWNER_WORDS\.newVersion/);
});
