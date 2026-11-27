// Calendar window: day boxes were wider than the weekday header (1fr columns grow to their nowrap chips), so dates
// sat under the wrong weekday and the grid scrolled sideways. Both grids use minmax(0, 1fr) and the cell has minWidth 0.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/components/oliver/customer/CalendarModal.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("no plain repeat(7, 1fr) remains in the calendar modal", () => {
  assert.doesNotMatch(SRC, /repeat\(7,\s*1fr\)/);
});
test("the weekday header grid and the day grid both use minmax(0, 1fr)", () => {
  const n = (SRC.match(/gridTemplateColumns:\s*"repeat\(7, minmax\(0, 1fr\)\)"/g) || []).length;
  assert.equal(n, 2);
});
test("the day cell can shrink so chip ellipsis works", () => {
  assert.match(SRC, /minHeight: 92,\s*minWidth: 0,/);
});
