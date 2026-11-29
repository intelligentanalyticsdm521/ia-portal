// test/canvas-parity-1116-tutorials.test.mjs — Gate B for the Canvas parity
// build (16 Nov 2026): Canvas Studio's Tour, Self Guided and How To teach the
// new widgets and page settings, and nothing points at the not-yet box any more.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARION_PAGES } from "../src/journeys/content/arionPages.ts";
import { TOPIC as POSTS } from "../src/help/howto/creative-studio-posts.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

describe("Canvas Studio's tutorials teach the new tools", () => {
  const t = ARION_PAGES.my_brand_templates;
  test("Tour: the intro names the new widgets and the page's settings; the not-yet stop is gone", () => {
    for (const w of ["Line", "Graphic", "Table", "Text combination", "Review card", "Product card", "Countdown", "Mockup", "Drawing", "Template", "Your designs", "Copy into other sizes", "Layouts", "Styles", "Guides", "Page notes", "Download settings", "Present"]) assert.ok(`${t.body} ${t.more ?? ""}`.includes(w), w); // 28 Nov 2026 (PBP-40): the Tour's card is short; the rest is the How To's (more)
    assert.ok(!(t.onPage ?? []).some((s) => /canvas-not-yet/.test(s.targetSelector ?? "")));
  });
  test("Self Guided: it points at the widgets and the page's settings inside the canvas, and changes nothing", () => {
    const sel = (t.doIt ?? []).map((s) => s.targetSelector);
    assert.ok(sel.indexOf('[data-tour="ds-widgets"]') > sel.indexOf('[data-tour="ds-account-state"]'));
    assert.ok(sel.indexOf('[data-tour="ds-canvas-page-panel"]') > sel.indexOf('[data-tour="ds-widgets"]'));
    for (const s of (t.doIt ?? []).filter((x) => /ds-widgets|ds-canvas-page-panel/.test(x.targetSelector))) assert.equal(s.advance, "next");
    assert.match(read("src/design/ui/CanvasPagePanel.tsx"), /data-tour="ds-canvas-page-panel"/);
  });
  // 17 Nov 2026 round 2 (one home per job): the one "everything else in Canvas Studio" section was split into single-job
  // sections, each opening Canvas Studio. The intent is the same: every new tool is walked, by its name on the screen.
  test("How To: the Canvas Studio sections walk every new tool, by its name on the screen", () => {
    assert.ok(!POSTS.sections.some((s) => /everything else in Canvas Studio/.test(s.heading)), "the grab-bag is gone");
    const secs = POSTS.sections.filter((s) => s.open?.route === "/app/services/my_brand_templates");
    assert.ok(secs.length >= 10, `the single-job Canvas sections (${secs.length})`);
    const all = secs.flatMap((s) => s.steps || []).join(" ");
    for (const w of ["B, I, U and S", "More shapes", "Ask IDA to rewrite", "Text combination", "Filters", "Frame and corners", "Shadow", "Pattern", "Flip left to right", "Line", "Graphic", "Table", "Paste from a spreadsheet", "Merge cells", "Review card", "Product card", "Countdown", "Mockup", "Drawing", "Template", "Your designs", "Tidy up", "Copy the look", "Photo or pattern behind it", "Copy into other sizes", "Layouts for this page", "Styles", "Guides", "Page notes", "Download settings", "Present full screen", "This design's colors", "Fix contrast"]) assert.ok(all.includes(w), w);
    assert.doesNotMatch(JSON.stringify(POSTS), /does not draw yet \(pattern fills/);
    assert.doesNotMatch(all, /[–—]|\bCanva\b|credits|tenant/);
  });
  test("the help index was rebuilt from the code", () => {
    assert.match(read("src/help/helpIndex.json"), /add a table to a flyer/);
  });
});
