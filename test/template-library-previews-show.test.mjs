// The studio template picker showed no pictures (2 Nov 2026, clicked on the
// dev copy): inside the picker's modal each card's picture box shrank to 1px
// (a flex child with overflow hidden) and the grid squeezed every row to fit
// the modal. Brandon's approved design is the real preview in the background.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("the template picture box never shrinks and the grid rows keep their full height", () => {
  const s = readFileSync(new URL("../src/builder/TemplateLibrary.tsx", import.meta.url), "utf8");
  assert.match(s, /\.tl-thumb \{[^}]*flex-shrink: 0;/);
  assert.match(s, /\.tl-grid \{[^}]*grid-auto-rows: max-content;/);
});
