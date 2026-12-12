// Help > Tour: concept stops have no targetSelector, so the amber "isn't visible on your screen" line showed on all
// of them. The note belongs only to a stop that HAS a selector which was not found.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/components/GuidedTour.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("a step with no targetSelector never gets a rect (so the note must check the selector itself)", () => {
  assert.match(SRC, /if \(!step\.targetSelector \|\| step\.placement === "center"\) \{\s*setTargetRect\(null\);/);
});
test("the not-visible note renders only when the step has a selector that was not found", async () => {
  // 29 Nov 2026 (D-TOUR768-*): the rule moved into tourNoRingNote, and a stop's own whenMissing words now also show on a card
  // drawn with no ring (a centred stop said nothing about why). A concept stop with neither still gets no note.
  assert.match(SRC, /const note = tourNoRingNote\(step, !!targetRect, ownTarget, window\.innerWidth < 768\);/);
  const { tourNoRingNote } = await import("../src/components/GuidedTour.tsx");
  assert.equal(tourNoRingNote({ title: "x" }, false, true), null, "a concept stop: no note");
  assert.equal(tourNoRingNote({ targetSelector: "[a]", placement: "center" }, false, true), null);
  assert.equal(tourNoRingNote({ targetSelector: "[a]" }, false, false).kind, "generic", "a selector not found: the isn't-visible line");
  assert.equal(tourNoRingNote({ targetSelector: "[a]" }, true, true), null, "lit: nothing to explain");
  assert.equal(tourNoRingNote({ targetSelector: "[a]", whenMissing: "why" }, false, false).words, "why", "its own words win");
  // 7 Dec 2026 (D-CODEX-PHONE-TOUR-MENU-ROW-OFFSCREEN): a menu-row stop on a phone says where the row is.
  assert.match(tourNoRingNote({ targetSelector: "a[href='/app/services/spark_senders']" }, false, true, true).words, /under Menu/);
  assert.equal(tourNoRingNote({ targetSelector: "a[href='/app/services/spark_senders']" }, false, true, false).kind, "generic");
  assert.doesNotMatch(tourNoRingNote({ targetSelector: "[data-tour=\"x\"]" }, false, true, true).words, /under Menu/, "a page control is not a menu row");
});
