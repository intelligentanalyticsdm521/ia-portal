// D-FREESITE-LOOK-PREVIEWS-HIDE-BRAND-COLORS (8 Dec 2026): every look's preview draws the main colour on a
// button and the accent on a link, so Modern and Minimal show the brand too.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lookPreview, readableText } from "../src/arion/build/buildForm.ts";

const colors = { primary: "#14532D", secondary: "#F59E0B", accent: "#0369A1" };

for (const id of ["classic", "bold", "modern", "minimal"]) {
  test(`${id}: brand colour on a button, accent somewhere`, () => {
    const t = lookPreview(id, colors, id === "bold" ? ["#7C3AED", "#DB2777"] : []);
    const shown = JSON.stringify(t).toUpperCase();
    assert.ok(shown.includes("#14532D"), "main colour is drawn");
    if (id === "bold") assert.ok(t.bands.length >= 2 && t.button.background === "#7C3AED");
    else { assert.equal(t.button.background, "#14532D"); assert.equal(t.accent, "#0369A1"); }
    assert.notEqual(t.button.color, t.button.background);
    assert.notEqual(t.accent, t.page.background);
  });
}

test("looks keep their layout", () => {
  assert.equal(lookPreview("classic", colors, []).header.background, "#14532D");
  assert.equal(lookPreview("modern", colors, []).page.background, "#F8FAFC");
  assert.equal(lookPreview("minimal", colors, []).page.background, "#0F172A");
});

test("text on the button reads", () => {
  assert.equal(readableText("#FFEB3B"), "#111827");
  assert.equal(readableText("#14532D"), "#FFFFFF");
  assert.equal(lookPreview("modern", { primary: "#FFEB3B", secondary: null }, []).button.color, "#111827");
});

test("a missing second colour falls back to the main colour", () => {
  assert.equal(lookPreview("minimal", { primary: "#14532D", secondary: null }, []).accent, "#14532D");
});

test("the wizard draws the preview from lookPreview", () => {
  const src = readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");
  assert.match(src, /lookPreview\(l\.id, brand\.colors/);
  assert.match(src, /data-preview="button"/);
  assert.match(src, /data-preview="link"/);
});
