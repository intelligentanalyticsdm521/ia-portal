// The Help dropdown stays on screen (dev click 9 Nov 2026 at 800px: Help sits further right at
// tablet / small-laptop widths and the 34rem panel ran off the right edge, the Self Guided card cut).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { helpPanelShift } from "../src/components/HelpMenuPanel.tsx";

test("fits: no shift (a wide screen, Help by the left rail)", () => {
  assert.equal(helpPanelShift(180, 724, 1440), 0);
});

test("runs off the right: moves left just enough to keep an 8px margin", () => {
  // 800px pane: the panel opened at 457 and ran to 1001.
  assert.equal(helpPanelShift(457, 1001, 800), 209);
});

test("never moves past the left margin, even when the screen is narrower than the panel", () => {
  assert.equal(helpPanelShift(100, 644, 400), 92);
});

test("the panel applies the shift to its left edge", () => {
  const src = readFileSync(new URL("../src/components/HelpMenuPanel.tsx", import.meta.url), "utf8");
  assert.match(src, /ref=\{keepOnScreen\}/);
  assert.match(src, /const shift = helpPanelShift\(r\.left, r\.right, window\.innerWidth\);/);
  assert.match(src, /if \(shift\) el\.style\.left = `\$\{-shift\}px`;/);
});
