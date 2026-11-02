// test/design-canvas-handle-after-move.test.mjs — D-CANVAS-HANDLE-AFTER-MOVE
// (Brandon's walk step 16, 2 Nov 2026, verbatim: "I moved it and then I tried
// to stretch it and it did nothing, then I moved it back by dragging it and
// now when I try and select it it highlights over it's previous location so
// it's buggy.").
//
// The cause: a handle's drag listened on the Portal's window while the design
// is an iframe under the handles; past the handle the pointer's moves and its
// release went to the iframe, so the stretch did nothing and the drag never
// ended. Its listeners kept the frame from BEFORE the next move and put the
// outline (and on a later release, the widget) back on the old place.
//
// These tests drive canvasDrag.ts (the functions CanvasStage calls) and
// editOps.setFrame (what the builder's onMove and onFrame commit) with a plain
// EventTarget standing in for the window. Unit tests and pins; not a walk.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · overlayFrame drawing any draft for the widget (no "made from its current frame" check) → "after a move the outline sits on the widget" fails
//   · handleDrags.begin not ending the drag before it                                         → "a lost drag never comes back" fails
//   · the drag not ending on pointercancel / lostpointercapture                                → "a cancelled drag keeps nothing" fails
//   · CanvasStage reading the frame from the render's doc instead of the latest               → the wiring pin fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { frameIn, handleDrags, overlayFrame } from "../src/design/canvasDrag.ts";
import { setFrame } from "../src/design/editOps.ts";
import { socialSample } from "../src/design/samples/canvas.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/** The window, as far as a drag hears it. */
function pointer() {
  const t = new EventTarget();
  const fire = (type, x, y = 0) => { const e = new Event(type); e.clientX = x; e.clientY = y; t.dispatchEvent(e); };
  return { t, fire };
}

/** What the builder does on a move (DesignBuilder onMove): the widget's frame plus the move. */
const move = (site, id, dx, dy) => { const f = frameIn(site.pages[0], id); return setFrame(site, 0, id, { x: f.x + dx, y: f.y + dy }); };

describe("move, then stretch", () => {
  test("move a widget, then drag its right-middle handle: it stretches from where it now is", () => {
    let site = socialSample("Briarwood");
    const id = "title";
    const before = frameIn(site.pages[0], id);
    site = move(site, id, 120, -40);
    const moved = frameIn(site.pages[0], id);
    assert.deepEqual([moved.x, moved.y], [before.x + 120, before.y - 40]);

    const drags = handleDrags();
    const { t, fire } = pointer();
    const drafts = [];
    let kept = null;
    // The stage reads the frame NOW (the latest design) when the handle goes down.
    drags.begin({ source: t, id, frame: frameIn(site.pages[0], id), handle: "e", x: 500, y: 300, scale: 0.5, onDraft: (d) => drafts.push(d), onDone: (p) => { kept = p; } });
    fire("pointermove", 550, 300);
    fire("pointerup", 560, 300);
    assert.ok(kept, "the stretch is kept");
    site = setFrame(site, 0, id, kept); // what onFrame commits
    const after = frameIn(site.pages[0], id);
    assert.equal(after.w, moved.w + 120, "60 screen px at half scale = 120 canvas px wider");
    assert.deepEqual([after.x, after.y, after.h], [moved.x, moved.y, moved.h], "it stays where it was moved to");
    assert.equal(drafts.at(-1), null, "the outline goes back to the widget");
    assert.equal(drags.active(), false);
  });

  test("after a move the outline and handles sit on the widget's frame, even with a draft left from before", () => {
    let site = socialSample("Briarwood");
    const id = "title";
    const f0 = frameIn(site.pages[0], id);
    // A draft made from the frame before the move (what the stuck listener kept producing).
    const stale = { id, f: { ...f0, w: f0.w + 50 }, from: f0, guides: { x: [], y: [] } };
    assert.deepEqual(overlayFrame(site.pages[0], id, stale), stale.f, "while it is the current frame, the draft shows");
    site = move(site, id, -200, 90);
    assert.deepEqual(overlayFrame(site.pages[0], id, stale), frameIn(site.pages[0], id), "after the move the outline is on the widget");
    site = move(site, id, 200, -90); // moved back
    const back = frameIn(site.pages[0], id);
    assert.deepEqual(overlayFrame(site.pages[0], id, null), back);
    assert.deepEqual(overlayFrame(site.pages[0], "nope", null), null);
  });
});

describe("a lost drag never comes back", () => {
  test("a stretch whose release went elsewhere ends when the next drag or move starts, and keeps nothing", () => {
    let site = socialSample("Briarwood");
    const id = "title";
    const drags = handleDrags();
    const { t, fire } = pointer();
    const drafts = [];
    const kept = [];
    const opts = (frame) => ({ source: t, id, frame, handle: "e", x: 500, y: 300, scale: 1, onDraft: (d) => drafts.push(d), onDone: (p) => kept.push(p) });
    drags.begin(opts(frameIn(site.pages[0], id)));
    fire("pointermove", 540, 300);   // it started...
    // ...and the release went to the iframe: no pointerup here. Then the widget is moved (the stage ends any open drag).
    drags.endAll();
    site = move(site, id, 300, 0);
    const now = frameIn(site.pages[0], id);
    fire("pointermove", 900, 300);   // the pointer over the Portal later
    fire("pointerup", 900, 300);     // and a release
    assert.deepEqual(kept, [], "the lost stretch is never kept");
    assert.deepEqual(frameIn(site.pages[0], id), now, "the widget stays where it was moved");
    assert.equal(drafts.at(-1), null, "no outline is left on the old place");
    assert.equal(drafts.filter(Boolean).every((d) => d.from.x !== now.x), true);

    // A new handle drag also ends one still open.
    const first = drags.begin(opts(now));
    fire("pointermove", 520, 300);
    drags.begin({ ...opts(frameIn(site.pages[0], id)), handle: "s" });
    fire("pointerup", 540, 360);
    assert.equal(kept.length, 1, "only the second drag is kept");
    assert.deepEqual(Object.keys(kept[0]).sort(), ["h", "w", "x", "y"]);
    assert.equal(kept[0].h, now.h + 60);
    assert.equal(kept[0].w, now.w, "the first drag's stretch is not in it");
    first.end(true); // ending it again does nothing
    assert.equal(kept.length, 1);
  });

  test("a cancelled drag keeps nothing (pointercancel, lost capture)", () => {
    const site = socialSample("Briarwood");
    for (const how of ["pointercancel", "lostpointercapture"]) {
      const drags = handleDrags();
      const { t, fire } = pointer();
      const kept = [];
      drags.begin({ source: t, id: "title", frame: frameIn(site.pages[0], "title"), handle: "e", x: 0, y: 0, scale: 1, onDraft: () => {}, onDone: (p) => kept.push(p) });
      fire("pointermove", 80);
      fire(how, 80);
      fire("pointerup", 200);
      assert.deepEqual(kept, [], how);
      assert.equal(drags.active(), false, how);
    }
  });

  test("turning works the same way", () => {
    const site = socialSample("Briarwood");
    const f = frameIn(site.pages[0], "title");
    const drags = handleDrags();
    const { t, fire } = pointer();
    let kept = null;
    const mid = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
    drags.begin({ source: t, id: "title", frame: f, handle: "rotate", x: mid.x, y: f.y - 30, scale: 1, toCanvas: (x, y) => ({ x, y }), onDraft: () => {}, onDone: (p) => { kept = p; } });
    fire("pointerup", mid.x + 200, mid.y); // pointer to the right of the middle: a quarter turn
    assert.deepEqual(kept, { rotate: 90 });
  });
});

describe("the stage uses it", () => {
  test("CanvasStage: one drag at a time, the frame read from the latest design, the iframe set aside while a handle drags, the outline from overlayFrame", () => {
    const src = read("src/design/ui/CanvasParts.tsx");
    assert.match(src, /const drags = useRef\(handleDrags\(\)\)\.current;/);
    assert.match(src, /const f0 = frameIn\(live\.current\.doc, one\);/);
    assert.match(src, /el\.setPointerCapture\(e\.pointerId\)/);
    assert.match(src, /pointerEvents: handleDragging \? "none" : undefined/);
    assert.match(src, /const f = overlayFrame\(doc, one, draft\);/);
    assert.match(src, /drags\.endAll\(\);\n\s*if \(e\.shiftKey && onSelectMore\)/, "a move ends any open handle drag");
    assert.match(src, /if \(\(e\.buttons & 1\) === 0\) \{ finishMove\(e\); return; \}/, "a move let go outside the design ends");
    assert.match(src, /L\.onMove\(g\.ids\[0\]/, "the move commits through the latest callback");
    assert.doesNotMatch(src, /window\.addEventListener\("pointermove"/, "no drag listens on the window by itself any more");
  });
});
