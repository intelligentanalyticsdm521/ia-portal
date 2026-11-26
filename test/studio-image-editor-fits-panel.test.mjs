// Pre-walk 26 Nov 2026 (Studio offered-widgets walk, Product cards): the card's open row in the right panel ran 42px past the
// panel edge (aside scrollWidth 326 > 284) because the Width and Height boxes of the picture editor could not shrink in their row.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("the picture editor's Width and Height boxes can shrink inside a narrow panel", () => {
  const src = fs.readFileSync(new URL("../src/design/ui/SlotEditors.tsx", import.meta.url), "utf8");
  const w = /aria-label="Width in pixels"/.exec(src), h = /aria-label="Height in pixels"/.exec(src);
  assert.ok(w && h);
  for (const [name, at] of [["Width", w.index], ["Height", h.index]]) {
    const line = src.slice(src.lastIndexOf("<input", at), at);
    assert.match(line, /minWidth: 0/, `${name} box has minWidth 0`);
  }
});

test("a panel section's grid column can shrink to the panel (Author box ran 24px past it: a select's own width held the column open)", () => {
  const src = fs.readFileSync(new URL("../src/design/ui/StyleControls.tsx", import.meta.url), "utf8");
  assert.match(src, /display: "grid", gridTemplateColumns: "minmax\(0, 1fr\)", gap: 10, padding: "4px 0 8px"/);
});
