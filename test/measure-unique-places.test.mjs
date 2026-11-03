// test/measure-unique-places.test.mjs — Measure lists each address match once.
// Mutation check: return `list` unchanged from uniquePlaces and this goes red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { uniquePlaces } from "../src/lib/propertyMeasure/places.ts";

test("the same label in the same county shows once, first kept, order kept", () => {
  const mall = { label: "Merle Hay Mall, 3800 Merle Hay Road, Des Moines, IA 50310", county: "Polk County", state: "Iowa" };
  const list = [
    { ...mall, lat: 1 }, { ...mall, lat: 2 }, { ...mall, label: mall.label.toUpperCase(), lat: 3 },
    { label: "Ross, 3800 Merle Hay Road, Des Moines, IA 50310", county: "Polk County", state: "Iowa", lat: 4 },
    { label: "Old Chicago, 3800 Merle Hay Road, Des Moines, IA 50310", county: "Polk County", state: "Iowa", lat: 5 },
  ];
  const out = uniquePlaces(list);
  assert.deepEqual(out.map((p) => p.lat), [1, 4, 5]);
});

test("the same label in another county is a different place", () => {
  const out = uniquePlaces([{ label: "100 Main St", county: "Polk County", state: "Iowa" }, { label: "100 Main St", county: "Story County", state: "Iowa" }]);
  assert.equal(out.length, 2);
});

test("the dialog lists the unique places", () => {
  // The one body the box and the Map a property page both draw (3 Nov 2026).
  const src = readFileSync(path.join(process.cwd(), "src/components/propertyMeasure/MeasureWorkspace.tsx"), "utf8");
  assert.match(src, /const list = uniquePlaces\(rows<Place>\(r\)\);/);
});
