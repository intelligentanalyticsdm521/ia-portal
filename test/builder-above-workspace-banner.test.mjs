// test/builder-above-workspace-banner.test.mjs — a full-bleed editor (the
// proposal builder, every builder) sits above the amber "Working in" strip.
//
// D-BUILDER-UNDER-WORKSPACE-BANNER (2 Nov 2026): in a client workspace the
// strip (ConsultantModeBanner, sticky, z 60) covered the proposal builder's top
// bar because IadmModal opened at z-50, so Menu, Send and Measure the property
// could not be clicked.
//
// Mutation check: put the full-bleed branch back to `null` and the first test
// goes red; raise the banner above 70 and the second goes red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), "src", p), "utf8");

function bannerZ() {
  const m = read("components/consulting/ConsultantModeBanner.tsx").match(/zIndex:\s*(\d+)/);
  assert.ok(m, "the banner states its zIndex");
  return Number(m[1]);
}

test("a full-bleed IadmModal opens above the workspace strip", () => {
  const src = read("components/IadmModal.tsx");
  const m = src.match(/dims\.fullBleed \? \{ zIndex: (\d+) \} : \{ zIndex: MODAL_OVER_ASK_IDA_Z \}/);
  assert.ok(m, "a full-bleed modal sets its own zIndex when no z is passed");
  assert.ok(Number(m[1]) > bannerZ(), `full-bleed z ${m[1]} must be above the banner's ${bannerZ()}`);
});

test("the workspace strip stays below the full-bleed editor and above ordinary pages", () => {
  const z = bannerZ();
  assert.ok(z < 70, "the strip may not climb over the editor");
  assert.ok(z > 50, "the strip still sits above ordinary z-50 overlays on a page");
});
