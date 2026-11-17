// test/design-canvas-size.test.mjs — This design > Size, changeable any time
// (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 4): the
// New Canvas / New Media sizes plus Custom; a new size asks "Keep things where
// they are | Fit things to the new size"; Undo puts it back (one change, and
// the design before is left as it was).
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · "keep" scaling the pieces too                     → "Keep leaves every piece where it was" fails
//   · "fit" not centering (dx, dy dropped)               → "Fit scales and centers" fails
//   · the size field committing without asking how       → "the field asks how, then commits once" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chosenSize, matchSize, resizeDesign } from "../src/design/canvasSizes.ts";
import { socialSample, logoSample } from "../src/design/samples/canvas.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const widgets = (site) => site.pages[0].sections[0].columns[0].widgets;

describe("This design > Size", () => {
  test("a design saved under an older size name is still that size", () => {
    assert.equal(matchSize("designhub", socialSample("B").pages[0].size).id, "square");
    assert.equal(matchSize("logo", logoSample("B").pages[0].size).id, "primary");
    assert.equal(matchSize("designhub", { width: 700, height: 300, unit: "px" }), null, "anything else is Custom");
  });

  test("Keep leaves every piece where it was; only the page changes", () => {
    const before = socialSample("B");
    const snapshot = JSON.stringify(before);
    const after = resizeDesign(before, 0, chosenSize("designhub", "story"), "keep");
    assert.deepEqual(after.pages[0].size, { name: "story", width: 1080, height: 1920, unit: "px" });
    assert.deepEqual(widgets(after).map((w) => w.frame), widgets(before).map((w) => w.frame));
    assert.equal(JSON.stringify(before), snapshot, "the design before is untouched, so Undo puts it back");
  });

  test("Fit scales and centers every piece, and its type", () => {
    const before = socialSample("B");
    const story = resizeDesign(before, 0, chosenSize("designhub", "story"), "fit");
    // 1080 x 1080 into 1080 x 1920: same scale, moved down by (1920 - 1080) / 2.
    const t0 = widgets(before).find((w) => w.id === "title"), t1 = widgets(story).find((w) => w.id === "title");
    assert.equal(t1.frame.x, t0.frame.x);
    assert.equal(t1.frame.y, t0.frame.y + 420);
    const x = resizeDesign(before, 0, chosenSize("designhub", "linkedin"), "fit");
    // 1080 x 1080 into 1200 x 627: scaled by 627 / 1080 and centered across.
    const k = 627 / 1080;
    const t2 = widgets(x).find((w) => w.id === "title");
    assert.equal(t2.frame.w, Math.round(t0.frame.w * k));
    assert.equal(t2.frame.x, Math.round(t0.frame.x * k + (1200 - 1080 * k) / 2));
    assert.equal(t2.style.base.fontSize, Math.round(t0.style.base.fontSize * k));
  });

  test("the field asks how, then commits once (one Undo step)", () => {
    const f = read("src/design/ui/CanvasSizeField.tsx");
    assert.match(f, /if \(named\?\.id !== id\) setAsking\(next\);/);
    assert.match(f, /const apply = \(how: ResizeHow\) => \{ if \(asking\) onChange\(resizeDesign\(site, page, asking, how\)\); setAsking\(null\); \};/);
    assert.match(f, />Keep things where they are</);
    assert.match(f, />Fit things to the new size</);
    assert.match(f, /<option value=\{CUSTOM_SIZE\}>Custom…<\/option>/);
    assert.match(f, /sizesFor\(mode\)\.map/);
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /\{\(mode === "designhub" \|\| mode === "logo"\) && <CanvasSizeField mode=\{mode\} site=\{site\} page=\{page\} onChange=\{commit\} \/>\}/);
    assert.match(b, /\{\(isPage \|\| mode === "social"\) && MODES\[mode\]\.sizes && doc && \(/, "one Size for Canvas and Media Studio, under This design");
  });
});
