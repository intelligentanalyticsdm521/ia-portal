// test/ai-write-assist-modes.test.mjs — two faults found clicking Write with
// AI in Email Studio (23 Oct 2026, private Vite 5176, Summit Lawn):
//   1. the panel floated 320px wide out of the narrow inspector and was cut
//      off: Email Studio opens it "inline", in the flow, as wide as its column;
//   2. on a new Text block (placeholder "Write something your customers want
//      to read.") it started on Rewrite, and the AI's answer "I don't see an
//      email body to edit..." went INTO the email. A box with words now offers
//      Rewrite mine / Write new, and under 12 words it starts on Write new;
//      writing over words keeps "Put mine back".
//
// MUTATIONS RUN (edit -> this test -> restore):
//   M1 words >= 12 -> words >= 0 (a placeholder starts on Rewrite again) -> RED
//   M2 EmailStudio: drop align="inline" on the text assist                -> RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

test("a short box starts on Write new; Rewrite mine and Write new are both offered", () => {
  const a = strip(read("src/components/spark/AiWriteAssist.tsx"));
  assert.match(a, /\(mode \?\? \(words >= 12 \? "rewrite" : "write"\)\) === "rewrite"/);
  assert.match(a, /\[\["rewrite", "Rewrite mine"\], \["write", "Write new"\]\]/);
  // Writing over words can be undone too.
  assert.equal((a.match(/if \(has\) setPrev\(value\);/g) || []).length, 2);
});

test("Email Studio opens the panel inline, inside its narrow inspector", () => {
  const s = strip(read("src/design/ui/EmailStudio.tsx"));
  assert.match(s, /tour="email-studio-ai-subject" align="inline"/);
  assert.match(s, /tour="email-studio-ai-text" align="inline"/);
  const a = strip(read("src/components/spark/AiWriteAssist.tsx"));
  assert.match(a, /align === "inline" \? "relative w-full"/);
});
