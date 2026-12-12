// Brandon's Lead Gen tour, 1 Nov 2026: Step 3 (Your Call list) and Step 4
// (Your first leads run) lit the Cold Emails card, because their own Lead
// Journey box renders a moment after the page. A stop that only finds a
// fallback target must keep looking for its own target before settling.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/components/GuidedTour.tsx", import.meta.url), "utf8");

test("a stop that found only a fallback keeps polling for its own target", () => {
  const m = SRC.match(/if \(!isFirstChoice\(step\.targetSelector, el\) && arrivedOnPage && elapsed < \(stepRouteChanged \? FALLBACK_GRACE_AFTER_ROUTE_MS : FALLBACK_GRACE_MS\)\) \{\s*raf = window\.setTimeout\(measure, \d+\);\s*return;\s*\}/);
  assert.ok(m, "the fallback grace check is in measure()");
  const at = SRC.indexOf(m[0]);
  assert.ok(at < SRC.indexOf("settle(el.getBoundingClientRect(), performance.now());"), "it runs before the rect is captured (29 Nov 2026: the card waits for the target to settle)");
});

test("the grace period is long enough for the Senders boxes and short enough not to stall", () => {
  const ms = Number(SRC.match(/export const FALLBACK_GRACE_MS = (\d+);/)?.[1]);
  assert.ok(ms >= 1000 && ms <= 3000, `FALLBACK_GRACE_MS ${ms}`);
});

test("a stop that opened another page waits longer for its own box (Step 4 after the Call list)", () => {
  const ms = Number(SRC.match(/export const FALLBACK_GRACE_AFTER_ROUTE_MS = (\d+);/)?.[1]);
  assert.ok(ms >= 3000 && ms <= 6000, `FALLBACK_GRACE_AFTER_ROUTE_MS ${ms}`);
});

test("the highlight follows its target while the page is still laying out", () => {
  assert.match(SRC, /new ResizeObserver\(onResize\)/, "re-measures when the page changes size");
  assert.match(SRC, /setInterval\(followTick, \d+\)/, "re-checks for the first seconds");
  assert.match(SRC, /if \(mayScroll && \(off \|\| offSide\) && followScrolls < 3\) \{ followScrolls \+= 1; el\.scrollIntoView/, "brings a pushed-off target back into view, a few times at most");
  assert.match(SRC, /layoutObserver\?\.disconnect\(\)/, "cleans up");
});

test("only a stop that just arrived on its page waits; a same-page stop lights its fallback at once (Lead Gen walk 2 Nov 2026: steps 8-9 froze, Back seemed dead)", () => {
  assert.match(SRC, /isFirstChoice\(step\.targetSelector, el\) && arrivedOnPage && elapsed </);
  assert.match(SRC, /const stepRouteChanged = !prevStep \|\| \(prevStep\.route \?\? null\) !== \(step\.route \?\? null\);/);
  assert.match(SRC, /if \(open\) \{ firstShownRef\.current = true;/);
});
