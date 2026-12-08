// test/render-kit-fonts.test.mjs - D-RENDER-FONT-FALLBACK (7 Dec 2026): the render page loads the kit's fonts before it
// measures or draws, from files that ship with the Portal (the render server has no brand fonts installed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { KIT_FONT_FILES, kitFamilies } from "../src/render/kitFonts.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("every bundled family has every file on disk and each one is a WOFF", () => {
  for (const [family, files] of Object.entries(KIT_FONT_FILES)) {
    assert.ok(files.length, family);
    for (const [, url] of files) {
      const path = new URL(`../public${url}`, import.meta.url);
      assert.ok(existsSync(path), `${family}: ${url}`);
      assert.equal(readFileSync(path).subarray(0, 4).toString("latin1"), "wOFF", url);
    }
  }
});

test("the kit's heading and body names (a stack counts by its first name) pick the bundled families", () => {
  assert.deepEqual(kitFamilies({ fonts: { heading: "Inter", body: "Open Sans" } }), ["Inter", "Open Sans"]);
  assert.deepEqual(kitFamilies({ fonts: { heading: "'Bebas Neue', Impact, sans-serif", body: "bebas neue" } }), ["Bebas Neue"]);
  assert.deepEqual(kitFamilies({ fonts: { heading: "Comic Sans MS", body: "Georgia" } }), []);
});

test("every render kind loads the kit's fonts before it measures or draws", () => {
  const src = read("src/render/socialRender.ts");
  assert.equal((src.match(/await loadKitFonts\(kit\);/g) || []).length, 3);
  for (const fn of ["async function infoRender", "async function tldrRender", "export async function idaSocialRender"]) {
    const body = src.slice(src.indexOf(fn));
    assert.ok(body.indexOf("await loadKitFonts(kit)") < body.indexOf("browserMeasure()"), fn);
  }
});
