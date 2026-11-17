// Dropdowns inside a pop-up window close when you click elsewhere (13 Nov 2026).
//
// THE DEFECT (found by Brandon on HESTIA: Fundraising > Donations > Edit, two
// lists open at once). IadmModal stops every mousedown inside its window from
// bubbling (onMouseDown stopPropagation), so a dropdown that closes on a
// BUBBLING document mousedown never hears a click inside the window. The
// window keeps that stopPropagation: a menu that opens a window and closes on
// an outside click would otherwise close, and unmount, the window it opened.
//
// WHAT IS PINNED: every dropdown that renders inside an IadmModal listens in
// the CAPTURE phase (third argument true), adding and removing alike:
//   MergeTagPicker (button picker + {{ autocomplete}}: SPARK composer and
//   template editors, the email builder, the proposal template editor),
//   ProposalTemplateEditorModal's own tag picker, InfoTip (Consulting
//   onboarding window).
// Top-bar menus (AccountMenu, DevBusinessPicker, FounderTenantPicker,
// GuidedTourLauncher) are never inside a window and are left as they are.
//
// MUTATION-TESTED: the capture flag dropped from InfoTip -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.resolve(p), "utf8");
const count = (s, re) => (s.match(re) || []).length;

test("the window still stops mousedown (why the dropdowns need capture)", () => {
  assert.match(read("src/components/IadmModal.tsx"), /onMouseDown=\{\(e\) => e\.stopPropagation\(\)\}/);
});

for (const [file, n] of [
  ["src/components/spark/MergeTagPicker.tsx", 2],
  ["src/components/consulting/ProposalTemplateEditorModal.tsx", 1],
  ["src/components/InfoTip.tsx", 1],
]) {
  test(`${path.basename(file)} closes on a click elsewhere inside a window`, () => {
    const s = read(file);
    assert.equal(count(s, /document\.addEventListener\("mousedown", onDocClick, true\);/g), n);
    assert.equal(count(s, /document\.removeEventListener\("mousedown", onDocClick, true\);/g), n);
    assert.equal(count(s, /document\.addEventListener\("mousedown", onDocClick\);/g), 0, "no bubbling listener left");
  });
}

test("clicking the InfoTip icon opens it (focus already opened it; a toggle shut it again)", () => {
  const s = read("src/components/InfoTip.tsx");
  assert.match(s, /onClick=\{\(e\) => \{ e\.preventDefault\(\); setOpen\(true\); \}\}/);
  assert.match(s, /onBlur=\{\(\) => setOpen\(false\)\}/, "leaving it still closes it");
});
