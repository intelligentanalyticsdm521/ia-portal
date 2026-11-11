// test/stella-raspberry.test.mjs: STELLA's color (Brandon LOCKED 10 Nov 2026 on the IDA
// brand page): Raspberry #C2367F, Rose #E0457B for fills only (never text), Petal
// #FCE8F2 as its light surface. Product colors are brand-independent, so STELLA is
// Raspberry on both addresses. Before this the Portal still drew STELLA in Indigo #4C5BD4.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRODUCT_COLORS, STELLA_ROSE, STELLA_PETAL, productColor, railGroupColor, textOnColor } from "../src/config/productTheme.ts";
import { chartPalette, chartPrimary, paletteMatchesTheme } from "../src/config/chartPalette.ts";
import { brandColorFor } from "../src/config/brand.ts";
import * as stella from "../src/pages/stella/stellaTheme.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function luminance(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function srcFiles(rel = "src") {
  const out = [];
  const abs = path.join(ROOT, rel);
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const r = `${rel}/${e.name}`;
    if (e.isDirectory()) out.push(...srcFiles(r));
    else if (/\.(ts|tsx|css)$/.test(e.name)) out.push(r);
  }
  return out;
}
/** Lines of code (not comments) that hold `re`. */
function codeHits(re, files) {
  const hits = [];
  for (const f of files) {
    fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line)) return;
      if (re.test(line)) hits.push(`${f}:${i + 1}`);
    });
  }
  return hits;
}

describe("STELLA is Raspberry", () => {
  test("the product color, its Rose and its Petal", () => {
    assert.equal(PRODUCT_COLORS.stella, "#C2367F");
    assert.equal(productColor("stella"), "#C2367F");
    assert.equal(railGroupColor("stella"), "#C2367F", "Help's group dot");
    assert.equal(STELLA_ROSE, "#E0457B");
    assert.equal(STELLA_PETAL, "#FCE8F2");
  });
  test("STELLA's own pages use the same values (stellaTheme.ts, a leaf module, is the twin)", () => {
    assert.equal(stella.STELLA_RASPBERRY, PRODUCT_COLORS.stella);
    assert.equal(stella.STELLA_ROSE, STELLA_ROSE);
    assert.equal(stella.STELLA_PETAL, STELLA_PETAL);
    assert.equal(stella.STELLA_INDIGO, undefined, "the Indigo name is gone");
    assert.equal(stella.STELLA_LAVENDER, undefined, "the Lavender name is gone");
  });
  test("charts: Raspberry first, Rose second, eight different colors", () => {
    const c = chartPalette("stella");
    assert.equal(chartPrimary("stella"), "#C2367F");
    assert.equal(c[1], "#E0457B");
    assert.equal(new Set(c).size, 8);
    assert.ok(paletteMatchesTheme("stella"));
    assert.ok(!c.includes("#4C5BD4") && !c.includes("#9DA5E7") && !c.includes("#354094"), "no Indigo shade left");
  });
  test("the same on both addresses: neither brand recolors STELLA", () => {
    for (const key of ["ia", "ida"]) {
      const recolor = brandColorFor(key);
      for (const hex of ["#C2367F", "#E0457B", "#FCE8F2"]) assert.equal(recolor(hex).toUpperCase(), hex, `${key} recolors ${hex}`);
      assert.equal(chartPalette("stella")[0], "#C2367F", key);
    }
  });
  test("contrast: white on Raspberry passes; STELLA's ink reads on Petal; Rose is never text", () => {
    assert.ok(contrast("#FFFFFF", PRODUCT_COLORS.stella) >= 4.5, `white on Raspberry is ${contrast("#FFFFFF", PRODUCT_COLORS.stella).toFixed(2)}`);
    assert.equal(textOnColor(PRODUCT_COLORS.stella), "white");
    assert.ok(contrast(stella.STELLA_INK, STELLA_PETAL) >= 7, "STELLA's ink on Petal");
    assert.ok(contrast(PRODUCT_COLORS.stella, stella.STELLA_TINT) >= 4.5, "Raspberry words on a selected row");
    const roseText = codeHits(/color:\s*(STELLA_ROSE|["']#E0457B["'])|text-\[#E0457B\]/i, srcFiles());
    assert.deepEqual(roseText, [], "Rose used as a text color");
  });
  test("no Indigo or Lavender left in Portal code (comments may name the old values)", () => {
    const files = srcFiles();
    assert.deepEqual(codeHits(/#4C5BD4/i, files), [], "STELLA Indigo #4C5BD4");
    const stellaFiles = files.filter((f) => f.startsWith("src/pages/stella/"));
    assert.deepEqual(codeHits(/#(E8E9FA|EEF0FB|FAFBFF|C7CBF0)\b/i, stellaFiles), [], "Indigo tints inside STELLA");
  });
});
