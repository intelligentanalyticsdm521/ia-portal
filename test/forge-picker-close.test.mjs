// A HESTIA search box's list closes when you click or tab anywhere else,
// also inside a form window (13 Nov 2026).
//
// THE DEFECT (Brandon, Fundraising > Donations > Wren Mergetest > Edit): the
// Campaign list stayed open after clicking Toward pledge, so two lists were
// open at once. The form window (IadmModal) stops every mousedown inside it
// from bubbling, and the picker listened in the bubbling phase on document,
// so it never heard a click on another box.
//
// WHAT IS PINNED: the picker listens for mousedown AND focusin in the capture
// phase (third argument true), and removes both the same way.
//
// MUTATION-TESTED: capture flag dropped from the mousedown listener -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const src = readFileSync(path.resolve("src/pages/forge/ForgeEntityPicker.tsx"), "utf8");

test("the list closes on a click elsewhere, even inside a form window", () => {
  assert.match(src, /document\.addEventListener\('mousedown', away, true\);/);
  assert.match(src, /document\.removeEventListener\('mousedown', away, true\);/);
});

test("the list closes when Tab moves to another box", () => {
  assert.match(src, /document\.addEventListener\('focusin', away, true\);/);
  assert.match(src, /document\.removeEventListener\('focusin', away, true\);/);
});

test("why capture is needed: the form window stops mousedown inside it", () => {
  const modal = readFileSync(path.resolve("src/components/IadmModal.tsx"), "utf8");
  assert.match(modal, /onMouseDown=\{\(e\) => e\.stopPropagation\(\)\}/,
    "if the window stops doing this, the capture listener is still correct");
});
