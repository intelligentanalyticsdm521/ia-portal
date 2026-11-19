// test/plan-chat-skip-button.test.mjs - walk 18 Nov 2026 (DEV :5173, Summit, CRM & Marketing > Insights > Growth Strategy >
// Talk it through with IDA): Skip sent "Skip this one." and IDA asked what it meant; question 3 showed two Skip buttons.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skipAnswer } from "../src/components/argus/do/ArgusDoParts.tsx";

test("MUTATION guard: Skip names the question it skips, in the words LUMEN reads", () => {
  assert.equal(skipAnswer("What should ARION do on your website?"), 'Skip this question: "What should ARION do on your website?"');
});

test("MUTATION guard: the question card sends skipAnswer and drops a Skip answer chip", () => {
  const src = readFileSync(new URL("../src/components/argus/do/ArgusDoParts.tsx", import.meta.url), "utf8");
  assert.ok(src.includes("onClick={() => onAsk(skipAnswer(p.question))}"), "Skip sends skipAnswer");
  // A question with its own Skip button drops a Skip chip; one without (IDA asking about a crew line in a client
  // business, 17 Nov 2026: "Skip the line") keeps it, or that answer would be gone.
  assert.ok(src.includes(String.raw`p.chips.filter((c) => !p.skip || !/^skip\b/i.test(c.trim())).map`), "the Skip chip filter");
  assert.ok(!src.includes('onAsk("Skip this one.")'), "the old words are gone");
});
