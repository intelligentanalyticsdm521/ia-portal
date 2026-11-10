// test/brand-colors-ia-unchanged.test.mjs: brand by host, part 2 (Brandon, 10 Nov 2026).
// "portal.intelligentanalyticsdm.com must look and behave EXACTLY as today."
// Every IA platform color in page code is now brandColor("<the old value>").
// This pins that, for IA, brandColor hands back the old value byte for byte
// (so every inline style, chart color and SVG fill computes exactly as
// before), and that for IDA none of IA's orange / blue family is left.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { brandColorFor, brandKeyForHost, themeForKey, IA_THEME, IDA_THEME, IDA_COLORS } from "../src/config/brand.ts";
import { PRODUCT_COLORS } from "../src/config/productTheme.ts";

const PRODUCT_COLORS_GUARD = [...new Set(Object.entries(PRODUCT_COLORS).filter(([k]) => k !== "consulting").map(([, v]) => v.toUpperCase()))];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript");
const IA_FAMILY = /#(?:EF6C33|0C4A60|D75A25|D85F2A|D85A25|D95E2B|D95D27|0A3D50|083747|3D6E80|A8CDD8|ABDFF1)(?![0-9a-f])|rgba?\(\s*(?:239\s*,?\s*108\s*,?\s*51|12\s*,?\s*74\s*,?\s*96)\b/i;

/** Every literal handed to brandColor(...) in src, with its file and line. */
function wrappedLiterals() {
  const out = [];
  const walk = (rel) => {
    const abs = path.join(ROOT, rel);
    if (fs.statSync(abs).isDirectory()) { for (const e of fs.readdirSync(abs)) walk(`${rel}/${e}`); return; }
    if (!/\.(ts|tsx)$/.test(rel) || /\.d\.ts$/.test(rel)) return;
    const text = fs.readFileSync(abs, "utf8");
    if (!text.includes("brandColor(")) return;
    const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (n) => {
      if (ts.isCallExpression(n) && n.expression.getText(sf) === "brandColor" && n.arguments.length === 1) {
        const a = n.arguments[0];
        let value = null;
        if (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) value = a.text;
        else if (ts.isTemplateExpression(a)) value = a.head.text + a.templateSpans.map((s) => "${…}" + s.literal.text).join("");
        if (value !== null) out.push({ file: rel, line: sf.getLineAndCharacterOfPosition(a.getStart(sf)).line + 1, value });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  };
  walk("src");
  return out;
}

const LITERALS = wrappedLiterals();

test("the IA address is the IA brand, and the IA theme maps no color at all", () => {
  assert.equal(brandKeyForHost("portal.intelligentanalyticsdm.com"), "ia");
  assert.equal(brandKeyForHost("localhost"), "ia", "dev and any unlisted host with no setting");
  assert.deepEqual({ ...IA_THEME.colorMap }, {});
  assert.equal(themeForKey("ia"), IA_THEME);
});

test("IA: every wrapped page-code color comes back byte for byte as it was written", () => {
  assert.ok(LITERALS.length >= 300, `found ${LITERALS.length} wrapped colors`);
  const ia = brandColorFor("ia");
  for (const { file, line, value } of LITERALS) assert.equal(ia(value), value, `${file}:${line}`);
  for (const v of ["#EF6C33", "#ef6c33", "#EF6C3318", "rgba(239,108,51,0.08)", "rgb(12 74 96 / .5)", "1px solid #0C4A60"]) assert.equal(ia(v), v);
});

test("IDA: no wrapped page-code color keeps IA orange or IA blue", () => {
  const ida = brandColorFor("ida");
  for (const { file, line, value } of LITERALS) {
    assert.doesNotMatch(ida(value), IA_FAMILY, `${file}:${line} ${value} -> ${ida(value)}`);
  }
  assert.equal(ida("#EF6C33"), IDA_COLORS.ultraviolet);
  assert.equal(ida("#0C4A60"), IDA_COLORS.midnight);
  assert.equal(ida("#EF6C3355"), `${IDA_COLORS.ultraviolet}55`, "alpha kept");
  assert.equal(ida("rgba(12,74,96,0.8)"), "rgba(15,22,48,0.8)");
  assert.equal(ida("linear-gradient(135deg, #1A3A4A 0%, #0C4A60 100%)"), `linear-gradient(135deg, #1A3A4A 0%, ${IDA_COLORS.midnight} 100%)`);
});

test("product colors are never remapped, on either brand", () => {
  for (const key of ["ia", "ida"]) {
    const c = brandColorFor(key);
    for (const hex of PRODUCT_COLORS_GUARD) assert.equal(c(hex), hex, `${key} ${hex}`);
  }
  for (const from of Object.keys(IDA_THEME.colorMap)) assert.ok(!PRODUCT_COLORS_GUARD.includes(from.toUpperCase()), `${from} is a product color`);
});
