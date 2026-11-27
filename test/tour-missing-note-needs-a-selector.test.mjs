// Help > Tour: concept stops have no targetSelector, so the amber "isn't visible on your screen" line showed on all
// of them. The note belongs only to a stop that HAS a selector which was not found.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/components/GuidedTour.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("a step with no targetSelector never gets a rect (so the note must check the selector itself)", () => {
  assert.match(SRC, /if \(!step\.targetSelector \|\| step\.placement === "center"\) \{\s*setTargetRect\(null\);/);
});
test("the not-visible note renders only when the step has a selector that was not found", () => {
  assert.match(SRC, /\{step\.targetSelector && !targetRect && !step\.whenMissing && step\.placement !== "center" && \(/);
});
