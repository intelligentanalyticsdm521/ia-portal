// Brandon's Lead Gen walk 2 Nov 2026: Your Call list and Your first leads run
// lit closed rows, because the stop that opened Senders said its target before
// the Lead Journey box had loaded. The running stop is remembered, and the box
// opens that row once its steps are on the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const TT = readFileSync(new URL("../src/lib/tourTarget.ts", import.meta.url), "utf8");
const BOX = readFileSync(new URL("../src/components/spark/LeadJourneyWalkthrough.tsx", import.meta.url), "utf8");
const TOUR = readFileSync(new URL("../src/components/GuidedTour.tsx", import.meta.url), "utf8");
const RUN = readFileSync(new URL("../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx", import.meta.url), "utf8");

test("announcing a stop remembers it, and it can be cleared", () => {
  assert.match(TT, /export function announceTourTarget\([^)]*\): boolean \{\n  currentSelector = selector \|\| null;/);
  assert.match(TT, /export function currentTourTarget\(\): string \| null \{ return currentSelector; \}/);
  assert.match(TT, /export function clearTourTarget\(\): void \{ currentSelector = null; sayStop\(null\); \}/); // 29 Nov 2026: and says so (a menu opened for a stop folds away)
});

test("the Lead Journey box opens the running stop's row once its steps load", () => {
  assert.match(BOX, /if \(!stepsReady\) return;\n    const sel = currentTourTarget\(\);\n    const key = tourStepFor\(sel \?\? ""\);\n    if \(!key \|\| !sel\) return;\n    setOpenStep\(key\);/);
  assert.match(BOX, /findTourTarget\(sel\)\?\.scrollIntoView\(/, "brings the stop into view");
  assert.match(BOX, /window\.dispatchEvent\(new Event\("resize"\)\)/, "has the tour measure again");
});

test("a finished, closed or unmounted tour or Self Guided forgets its stop", () => {
  assert.match(TOUR, /const finish = \(how: "finish" \| "skip" = "finish"\) => \{\n    clearTourTarget\(\);/);
  assert.match(TOUR, /useEffect\(\(\) => \{ if \(!open\) clearTourTarget\(\); return \(\) => clearTourTarget\(\); \}, \[open\]\);/);
  assert.match(RUN, /useEffect\(\(\) => \(\) => clearTourTarget\(\), \[\]\);/);
});
