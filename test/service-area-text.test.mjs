// test/service-area-text.test.mjs - a service area saved as plain words is never
// saved back as one field per letter (dev click 6 Nov 2026: "Des Moines metro"
// became {"0":"D","1":"e",...,"kind":"list"} in the Business Profile).
import { test } from "node:test";
import assert from "node:assert/strict";
import { areaFromText, areaText } from "../src/arion/build/buildForm.ts";

test("plain-word service area: typed towns become the list, the old words stay as the note, no letters", () => {
  const out = areaFromText("Des Moines, Ankeny", "Des Moines metro");
  assert.deepEqual(out, { note: "Des Moines metro", kind: "list", cities: ["Des Moines", "Ankeny"] });
  assert.ok(!Object.keys(out).some((k) => /^\d+$/.test(k)), "no field per letter");
});

test("plain-word service area shows in the box, and an empty box keeps the words", () => {
  assert.equal(areaText("Des Moines metro"), "Des Moines metro");
  assert.deepEqual(areaFromText("", "Des Moines metro"), { kind: "list", cities: [], note: "Des Moines metro" });
});

test("an object area is kept as before", () => {
  assert.deepEqual(areaFromText("Ames", { kind: "radius", miles: 20, center_postal_code: "50010" }), { kind: "list", miles: 20, center_postal_code: "50010", cities: ["Ames"] });
  assert.equal(areaFromText("", null), null);
});
