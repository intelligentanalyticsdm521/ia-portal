// Ask IDA, 8 Dec 2026, clicked on IA's production chat after pass 3: (1) an empty IDA bubble stood under the owner-words
// card (the turn's last parts draw nothing); (2) the piece's questions showed without their question marks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { questionWords } from "../src/lib/ownerWords.ts";

test("questionWords gives a stored question its question mark back, and leaves the rest as written", () => {
  assert.equal(questionWords("1. What's one quiet or small win from this year that actually felt like real progress to you"), "What's one quiet or small win from this year that actually felt like real progress to you?");
  assert.equal(questionWords("Is there a specific moment or week this year that sums it up"), "Is there a specific moment or week this year that sums it up?");
  assert.equal(questionWords("Looking back at the year as a whole, what word or short phrase would you use to describe how it went"), "Looking back at the year as a whole, what word or short phrase would you use to describe how it went?");
  assert.equal(questionWords("Rake early, then mow short"), "Rake early, then mow short");
  assert.equal(questionWords("How did it go?"), "How did it go?");
  assert.equal(questionWords("Name one customer you helped."), "Name one customer you helped.");
  assert.equal(questionWords("Your favourite tool"), "Your favourite tool");
  assert.equal(questionWords(""), "");
});

test("a part that draws nothing never makes a bubble", () => {
  const src = readFileSync(new URL("../src/components/argus/do/ArgusDoParts.tsx", import.meta.url), "utf8");
  assert.match(src, /export function bubbleDraws\(p: Part\): boolean/);
  assert.match(src, /case "text": return String\(p\.text \|\| ""\)\.trim\(\)\.length > 0;/);
  assert.match(src, /case "sources": return lookedAtOfParts\(\[p\]\)\.length > 0;/);
  assert.match(src, /default: return false;/);
  assert.match(src, /if \(!card && !bubbleDraws\(p\)\) return;\n\s+const last = groups\[groups\.length - 1\];/);
});
