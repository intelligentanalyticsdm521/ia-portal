// 9 Dec 2026: on a phone the WordPress-style Posts/Pages table must scroll inside its own box (main clips x).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("phone: the wpp table scrolls sideways in its own box", () => {
  const css = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 640px\) \{ \.arion-page \.wpp-table \{ display: block; max-width: 100%; overflow-x: auto; \}/);
});
