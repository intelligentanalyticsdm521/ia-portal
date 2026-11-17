// Walk 17 Nov 2026 (Help > Take a tour > Consulting > Self Guided: Consulting for
// agencies, stop 3 "Group by Person"): an "input" stop on a dropdown said "Type
// your answer, then press Next". A dropdown stop says "Pick one, then press Next".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const SRC = readFileSync(new URL("../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx", import.meta.url), "utf8");
const m = SRC.match(/export function isPickTarget\(selector: string \| undefined, root: ParentNode = document\): boolean \{([\s\S]*?)\n\}/);
assert.ok(m, "isPickTarget is in the runner");
// The body uses findTourTarget(selector, root): give it the plain querySelector it wraps.
const isPickTarget = new Function("selector", "root", "findTourTarget", m[1]);
const find = (sel, root) => root.querySelector(sel);

const doc = new JSDOM(`<div data-tour="work-group"><label>Group by <select><option>None</option><option value="person">Person</option></select></label></div>
<select data-tour="bare"><option>a</option></select><input data-tour="name"><div data-tour="mixed"><input><select></select></div>`).window.document;

test("a box holding a dropdown is a pick", () => assert.equal(isPickTarget('[data-tour="work-group"]', doc, find), true));
test("a dropdown itself is a pick", () => assert.equal(isPickTarget('[data-tour="bare"]', doc, find), true));
test("a text box is typed", () => assert.equal(isPickTarget('[data-tour="name"]', doc, find), false));
test("a box with a text box stays typed", () => assert.equal(isPickTarget('[data-tour="mixed"]', doc, find), false));
test("the input stop's words use it", () => {
  assert.match(SRC, /case "input": return isPickTarget\(step\.targetSelector\) \? "Pick one, then press Next" : "Type your answer, then press Next";/);
});
