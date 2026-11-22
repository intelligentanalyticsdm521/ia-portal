// test/property-maps-esc.test.mjs — D-PROPERTY-MAPS-ESC-CLOSES-BOX (production defect, 19 Nov 2026).
//
// The shared map (components/propertyMeasure/MeasureMap.tsx) says "Esc to stop"
// while drawing. The Property Maps box around it (MeasurePropertyDialog, an
// IadmModal) closes on Esc too, from a document keydown listener. The map
// listened on window in the bubble phase, which runs AFTER document, so one
// Esc stopped the drawing and also closed the whole box, throwing away the
// review step and its unsaved choices.
//
// Fix: the map hears keydown on window in the CAPTURE phase (before any
// document or element listener) and, while drawing, stops Esc there. When the
// map is not drawing it lets Esc through, so Esc still closes the box.
//
// Mutations that must turn this red: drop e.stopPropagation(); listen without
// the capture flag; remove the listener without the capture flag (a leak that
// keeps an old drawMode's handler alive); stop Esc when not drawing.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const MAP = read("../src/components/propertyMeasure/MeasureMap.tsx");
const MODAL = read("../src/components/IadmModal.tsx");

// The map's keydown effect, from "const onKey" to its cleanup line.
function keyEffect() {
  const start = MAP.indexOf("const onKey = (e: KeyboardEvent)");
  assert.ok(start > 0, "MeasureMap has its keydown handler");
  const end = MAP.indexOf("removeEventListener(\"keydown\"", start);
  assert.ok(end > start, "and removes it");
  return MAP.slice(start, MAP.indexOf("\n", end));
}

describe("D-PROPERTY-MAPS-ESC-CLOSES-BOX: Esc while drawing stops the drawing, never the box", () => {
  test("the box closes on Esc from a document listener (bubble), so the map must be heard before it", () => {
    assert.match(MODAL, /document\.addEventListener\("keydown", onKey\)/);
  });

  test("the map listens on window in the capture phase, and removes the same listener", () => {
    const fx = keyEffect();
    assert.match(fx, /window\.addEventListener\("keydown", onKey, true\)/, "heard before the box's own Esc");
    assert.match(fx, /window\.removeEventListener\("keydown", onKey, true\)/, "removed with the same capture flag");
  });

  test("while drawing, Esc is stopped at the map (stopPropagation) and cancels the drawing", () => {
    const fx = keyEffect();
    assert.match(fx, /if \(e\.key === "Escape"\) \{ e\.stopPropagation\(\); setDraft\(\[\]\); p\.onCancelDraw\(\); \}/);
  });

  test("when not drawing, the map returns before touching Esc, so Esc still closes the box", () => {
    const fx = keyEffect();
    const guard = fx.indexOf('if (p.drawMode === "none") return;');
    const stop = fx.indexOf("e.stopPropagation()");
    assert.ok(guard > 0 && stop > guard, "the not-drawing return comes first");
  });

  test("event order, simulated: capture on window runs first and a stopped Esc never reaches document", () => {
    // A tiny model of the DOM's order for a keydown on an element inside the box:
    // window capture -> document capture -> target -> document bubble -> window bubble.
    const calls = [];
    const listeners = { windowCapture: [], documentBubble: [], windowBubble: [] };
    const fire = () => {
      const e = { key: "Escape", stopped: false, stopPropagation() { this.stopped = true; } };
      for (const f of listeners.windowCapture) { f(e); if (e.stopped) return; }
      for (const f of listeners.documentBubble) { f(e); if (e.stopped) return; }
      for (const f of listeners.windowBubble) { f(e); if (e.stopped) return; }
    };
    const capture = /window\.addEventListener\("keydown", onKey, true\)/.test(MAP);
    const stops = /e\.key === "Escape"\) \{ e\.stopPropagation\(\)/.test(MAP);
    const mapOnKey = (e) => { if (e.key === "Escape") { if (stops) e.stopPropagation(); calls.push("drawing stopped"); } };
    (capture ? listeners.windowCapture : listeners.windowBubble).push(mapOnKey);
    listeners.documentBubble.push(() => calls.push("box closed"));
    fire();
    assert.deepEqual(calls, ["drawing stopped"]);
  });
});
