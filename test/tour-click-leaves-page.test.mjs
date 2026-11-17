// Walk 17 Nov 2026 (Consulting Self Guided stop 19 "Open a project"): clicking the
// highlighted project row opened the project, but during the 250 ms before the
// walkthrough moved on, the "go to step.route" effect saw a different address and
// navigated back to the list, so stop 20 "Open Plan" found nothing. Once the
// highlighted control is clicked, the runner never pulls the page back for that step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the click that advances a step marks it as left by click", () => {
  assert.match(src, /if \(!hit\) return;\n\s*leftByClick\.current = step;\n\s*setTimeout\(nextOrFinish, 250\);/);
});
test("the route effect does not navigate back for a step left by click", () => {
  const i = src.indexOf("// Navigate to step.route if we're not already there");
  const eff = src.slice(i, src.indexOf("}, [open, step", i));
  assert.match(eff, /if \(leftByClick\.current === step\) return;/);
  assert.ok(eff.indexOf("leftByClick.current === step") < eff.indexOf("navigate(step.route)"), "the guard runs before navigate");
});
