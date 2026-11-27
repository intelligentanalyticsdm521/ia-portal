// test/tour-target-hidden-under-header.test.mjs - D-TOUR-HIGHLIGHT-ON-HEADER-WHEN-TARGET-IS-UNDER-IT
// (stage-1 page-by-page pre-walk, 27 Nov 2026): Invoicing & Administration > Insights > Tour, stop 18
// "Year and Quarter" lit the app's top bar. The page scrolls inside <main> (its top is 72 px, under the
// header); the Year / Quarter row sat at 33-75 px, clipped by <main>, and the tour only asked
// "top >= 0 and bottom <= window height - 20", so it never scrolled the row back into view.
//
// Fix: the tour asks tourTargetOffScreen(), which also counts the visible box of the element's nearest
// scrolling parent. MUTATION-TESTED: the scrolling parent's top edge ignored -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tourTargetOffScreen } from "../src/lib/tourTarget.ts";

const rect = (top, bottom) => ({ top, bottom });

test("a target clipped by the top of its scrolling parent is off screen (the stop-18 numbers)", () => {
  assert.equal(tourTargetOffScreen(rect(33, 75), rect(72, 768), 768), true);
});
test("a target fully inside the window and its scrolling parent is on screen", () => {
  assert.equal(tourTargetOffScreen(rect(120, 162), rect(72, 768), 768), false);
  assert.equal(tourTargetOffScreen(rect(10, 40), null, 768), false, "no scrolling parent: the window alone decides");
});
test("a target below the scrolling parent's bottom edge, or the window's, is off screen", () => {
  assert.equal(tourTargetOffScreen(rect(580, 640), rect(72, 600), 768), true, "under a short panel's bottom edge");
  assert.equal(tourTargetOffScreen(rect(700, 760), null, 768), true, "the old window rule still holds (20 px margin)");
  assert.equal(tourTargetOffScreen(rect(-5, 30), null, 768), true);
});
test("the tour uses the one rule in both places it decides to scroll", () => {
  const src = readFileSync(new URL("../src/components/GuidedTour.tsx", import.meta.url), "utf8");
  assert.equal((src.match(/tourTargetOffScreen\(/g) || []).length, 2, "first measure and the follow timer");
  assert.doesNotMatch(src, /initialRect\.top >= 0 && initialRect\.bottom <= window\.innerHeight - 20/);
  assert.doesNotMatch(src, /r\.top < 0 \|\| r\.bottom > window\.innerHeight - 20/);
});
test("Self Guided uses the same rule (a step's target clipped inside a window is scrolled to)", () => {
  // Billing Self Guided steps 7 and 8 drew their box under the Create a proposal window (pre-walk 27 Nov 2026).
  const src = readFileSync(new URL("../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx", import.meta.url), "utf8");
  assert.match(src, /tourTargetOffScreen\(rect, scrollParentBox\(el\), window\.innerHeight\)/);
  assert.doesNotMatch(src, /rect\.top >= 0 && rect\.bottom <= window\.innerHeight - 20/);
});
