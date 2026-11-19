// test/design-studio-undo-and-scroll.test.mjs
//
// D-DOC-STUDIO-UNDO-DOES-NOTHING and D-DOC-STUDIO-SCROLL-JUMPS (18 Nov 2026).
//
// Brandon, in Document Studio on a real proposal: "ctrl + z also does nothing"
// and "whenever I am working inside a widget and I do anything the screen goes
// to top of the document studio and then sometimes scrolls itself down and
// sometimes forces me to scroll down."
//
// Causes: (1) keys.ts gave EVERY key pressed in a select, number or text box
// to the box, and a select or a number box has no undo of its own, so Ctrl+Z
// in the settings panel did nothing; (2) each edit handed the canvas iframe a
// new `srcdoc` (a navigation): the page painted at the top and was scrolled
// back only after it loaded, clamped when its pictures had not laid out.
//
// Fail-first: on origin/main 29c8ad61 the keys cases return null and the
// canvas test finds no rewriteCanvas (and the source still passes srcDoc).
// Mutation-checked: dropping the `inUndoScope` branch in keyAction, or the
// `w.scrollTo(x, y)` in rewriteCanvas, turns the matching test red.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { keyAction, inUndoScope, UNDO_SCOPE_ATTR } from "../src/design/ui/keys.ts";
import { rewriteCanvas, CANVAS_READY_ATTR } from "../src/design/ui/canvasWrite.ts";

/** A box inside (or outside) the settings panel. */
const box = (tagName, inPanel, extra = {}) => ({ tagName, ...extra, closest: (s) => (inPanel && s === `[${UNDO_SCOPE_ATTR}]` ? {} : null) });

describe("Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y in the settings panel are the builder's Undo and Redo", () => {
  for (const [what, el] of [
    ["a select (Weight, Level, Capitals)", box("SELECT", true)],
    ["a number box (Size)", box("INPUT", true, { type: "number" })],
    ["a text box (Words)", box("INPUT", true, { type: "text" })],
    ["a long text box", box("TEXTAREA", true)],
  ]) {
    test(what, () => {
      assert.equal(keyAction({ key: "z", ctrlKey: true, target: el }), "undo");
      assert.equal(keyAction({ key: "Z", ctrlKey: true, shiftKey: true, target: el }), "redo");
      assert.equal(keyAction({ key: "y", ctrlKey: true, target: el }), "redo");
      assert.equal(keyAction({ key: "z", metaKey: true, target: el }), "undo", "Cmd on a Mac");
    });
  }

  test("the panel's other keys still belong to the box (Backspace deletes a letter, not the widget)", () => {
    assert.equal(keyAction({ key: "Backspace", target: box("INPUT", true, { type: "text" }) }), null);
    assert.equal(keyAction({ key: "c", ctrlKey: true, target: box("INPUT", true, { type: "text" }) }), null);
    assert.equal(keyAction({ key: "v", ctrlKey: true, target: box("TEXTAREA", true) }), null);
  });

  test("words being typed ON the page keep the browser's own undo until they are put in", () => {
    const words = box("H2", true, { isContentEditable: true });
    assert.equal(inUndoScope(words), false);
    assert.equal(keyAction({ key: "z", ctrlKey: true, target: words }), null);
  });

  test("a box outside the panel (Search widgets, a dialog) is not the document's undo", () => {
    assert.equal(keyAction({ key: "z", ctrlKey: true, target: box("INPUT", false, { type: "text" }) }), null);
  });

  test("the canvas and the panel's buttons were already the builder's (unchanged)", () => {
    assert.equal(keyAction({ key: "z", ctrlKey: true, target: { tagName: "BODY" } }), "undo");
    assert.equal(keyAction({ key: "z", ctrlKey: true, shiftKey: true, target: { tagName: "BUTTON" } }), "redo");
  });

  test("the settings panel is the undo scope in the builder", () => {
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.match(src, /aria-label="Settings"[\s\S]{0,200}\[UNDO_SCOPE_ATTR\]/, "the Settings aside carries data-ds-undo");
  });
});

/* A stand-in canvas frame: a page that records what was done to it. */
function fakeFrame({ y = 4000, ready = "complete" } = {}) {
  const calls = [];
  const listeners = [];
  const win = {
    scrollX: 0, scrollY: y,
    scrollTo(x, yy) { calls.push(["scrollTo", x, yy]); this.scrollY = yy; },
    addEventListener(ev) { listeners.push(["win", ev]); },
    setTimeout() { return 0; },
  };
  const doc = {
    readyState: ready, body: {},
    open() { calls.push(["open"]); win.scrollY = 0; },
    write(html) { calls.push(["write", html]); },
    close() { calls.push(["close"]); },
    addEventListener(ev) { listeners.push(["doc", ev]); },
  };
  return { frame: { contentDocument: doc, contentWindow: win }, calls, win, listeners };
}

describe("an edit keeps the canvas where it was (no reload, no jump to the top)", () => {
  test("the new page is written into the same frame and scrolled back in the same task", () => {
    const { frame, calls, win } = fakeFrame({ y: 4000 });
    assert.equal(rewriteCanvas(frame, "<html>v2</html>"), true);
    assert.deepEqual(calls.map((c) => c[0]), ["open", "write", "close", "scrollTo"]);
    assert.equal(win.scrollY, 4000, "scrollTop is unchanged after a panel edit");
  });

  test("the place the builder remembered wins over the frame's own (a page that had clamped)", () => {
    const { frame, win } = fakeFrame({ y: 120 });
    rewriteCanvas(frame, "<html>v3</html>", 4000);
    assert.equal(win.scrollY, 4000);
  });

  test("the place is held while pictures finish loading, until the person scrolls", () => {
    const { frame, listeners } = fakeFrame({ y: 4000 });
    rewriteCanvas(frame, "<html>v4</html>");
    assert.ok(listeners.some(([on, ev]) => on === "doc" && ev === "load"), "a picture's load puts the place back");
    assert.ok(listeners.some(([on, ev]) => on === "doc" && ev === "wheel"), "the person's own scroll ends the hold");
  });

  test("no finished page yet: nothing is written (the builder loads it by srcdoc)", () => {
    const { frame, calls } = fakeFrame({ ready: "loading" });
    assert.equal(rewriteCanvas(frame, "<html/>"), false);
    assert.equal(calls.length, 0);
    assert.equal(rewriteCanvas(null, "<html/>"), false);
  });

  test("the builder's iframe is loaded once and written in place after", () => {
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.ok(!/srcDoc=\{srcDoc\}/.test(src), "the canvas iframe no longer takes every edit as a new srcdoc");
    assert.match(src, /srcDoc=\{frameSrc\}/);
    assert.match(src, /rewriteCanvas\(frame\.current, srcDoc, scrollY\.current\)/);
    assert.ok(src.includes("CANVAS_READY_ATTR"), "a written page is wired once");
    assert.equal(typeof CANVAS_READY_ATTR, "string");
  });
});
