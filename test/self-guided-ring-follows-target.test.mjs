// test/self-guided-ring-follows-target.test.mjs - page-by-page pre-walk, third pass (27 Nov 2026).
// Three things seen while running Invoices, Workers, Pay estimate, Insights and Booking Self Guided:
//
// 1. D-SELF-GUIDED-RING-STAYS-AFTER-TARGET-IS-GONE: a step that ends with "press Cancel" (or "close it
//    with the X") kept its lit ring where the closed window's target USED to be, so a random strip of the
//    page (an invoice row, the left menu) was lit until Finish. The follow timer skipped a missing target
//    instead of dropping the ring.
// 2. D-SELF-GUIDED-RING-SPILLS-OVER-WINDOW-HEADER: a target taller than the window body it scrolls in
//    (Pay estimate > Adjust, both columns) drew its ring over the window's title bar and its Save / Cancel row.
// 3. D-BOOKING-SELF-GUIDED-STEP-4-POINTS-AT-NOTHING: Booking step 4 (Your own calendar) came AFTER the step
//    that closes the editor, and Calendar sync is inside the editor, so it always said "I can't find that
//    control on this screen". Workers step 4 and Pay estimate step 4 said "press Cancel" while lighting
//    Home address / the whole left column.
//
// MUTATION-TESTED: ringAfterTick returning prev when the target is gone -> test 1 red; clipToScroller
// returning the target unclipped -> test 2 red; booking steps back in the old order -> test 4 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ringAfterTick, clipToScroller, RING_GONE_TICKS } from "../src/lib/tourTarget.ts";
import { OLIVER_PAGES } from "../src/journeys/content/oliverPages.ts";

const box = (top, left, width, height) => ({ top, left, width, height, bottom: top + height, right: left + width });

test("the ring is dropped once its target has been gone for RING_GONE_TICKS follow ticks, not before", () => {
  const prev = box(380, 70, 650, 26);
  let s = { rect: prev, misses: 0 };
  for (let i = 1; i < RING_GONE_TICKS; i++) {
    s = ringAfterTick(s, null);
    assert.equal(s.rect, prev, "one missed tick is a re-render, the ring stays");
  }
  s = ringAfterTick(s, null);
  assert.equal(s.rect, null, "gone for good: no ring over whatever is there now");
  const back = box(100, 100, 50, 20);
  s = ringAfterTick(s, back);
  assert.deepEqual(s, { rect: back, misses: 0 }, "a target that comes back is lit again");
});
test("a ring is cut to the visible box of the window body it scrolls in", () => {
  // Pay estimate > Adjust: the left column 60..760 inside a body that shows 160..660.
  const cut = clipToScroller(box(60, 80, 580, 700), { top: 160, bottom: 660 });
  assert.equal(cut.top, 160);
  assert.equal(cut.bottom, 660);
  assert.equal(cut.height, 500);
  assert.equal(cut.left, 80);
  assert.equal(cut.width, 580);
  const whole = box(200, 80, 580, 100);
  assert.deepEqual(clipToScroller(whole, { top: 160, bottom: 660 }), whole, "a target that fits is left alone");
  assert.deepEqual(clipToScroller(whole, null), whole, "no scrolling parent: left alone");
  const out = box(700, 80, 580, 100);
  assert.deepEqual(clipToScroller(out, { top: 160, bottom: 660 }), out, "fully scrolled out: left for the scroll-to rule");
});
test("Self Guided measures through the one clipped measure and drops a ring whose target is gone", () => {
  const src = readFileSync(new URL("../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx", import.meta.url), "utf8");
  assert.match(src, /ringAfterTick\(/);
  assert.match(src, /clipToScroller\(/);
  assert.doesNotMatch(src, /setTargetRect\(el\.getBoundingClientRect\(\)\)/, "no unclipped measure left");
});
test("Booking Self Guided: the editor's Calendar sync link before the editor closes on Cancel, then the page's Calendar sync window (PBP-6, 28 Nov 2026)", () => {
  const steps = OLIVER_PAGES.oliver_booking.doIt;
  const link = steps.findIndex((s) => s.targetSelector.includes("oliver-booking-editor-calendar-link"));
  const close = steps.findIndex((s) => s.targetSelector.includes("oliver-booking-close"));
  const open = steps.findIndex((s) => s.targetSelector.includes("oliver-booking-calendar-sync-open"));
  const card = steps.findIndex((s) => s.targetSelector === '[data-tour="oliver-booking-calendar-sync"]');
  assert.ok(link > 0 && close > link, "the editor's link comes before the step that closes the editor");
  assert.ok(open > close && card > open, "then the page's Calendar sync button and its window");
  assert.equal(card, steps.length - 1, "the window's card is last");
  assert.match(steps[card].body, /Finish/);
  assert.doesNotMatch(steps[close].body, /Finish/);
  assert.doesNotMatch(steps[link].body, /Finish/);
});
test("the steps that say press Cancel light the Cancel button", () => {
  const last = (k) => OLIVER_PAGES[k].doIt[OLIVER_PAGES[k].doIt.length - 1];
  // Workers has Self Guided steps only where the worker drawer's Home address and Qualifications are built.
  if (OLIVER_PAGES.oliver_workers.doIt?.length) assert.match(last("oliver_workers").targetSelector, /oliver-worker-cancel/);
  assert.match(last("oliver_pay_estimate").targetSelector, /pay-estimate-cancel/);
  const workers = readFileSync(new URL("../src/pages/oliver/OliverWorkersPage.tsx", import.meta.url), "utf8");
  const pay = readFileSync(new URL("../src/pages/oliver/OliverPayEstimatePage.tsx", import.meta.url), "utf8");
  assert.match(workers, /data-tour="oliver-worker-cancel"/);
  assert.match(pay, /data-tour="pay-estimate-cancel"/);
});
