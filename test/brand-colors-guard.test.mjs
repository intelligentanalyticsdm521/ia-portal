// test/brand-colors-guard.test.mjs: brand by host, part 2 (Brandon, 10 Nov 2026).
//
// "portal.intelligentanalyticsdm.com must look exactly as today; portal.getida.ai
// is IDA (Midnight replaces IA blue, Ultraviolet replaces IA orange)."
// lib/brandChrome.ts recolors the app's stylesheets (index.css and every
// Tailwind class, bg-[#EF6C33] included), but a color written in page code
// (an inline style, a chart series, an SVG fill, <style> text) never reaches a
// stylesheet, so it stayed IA orange / IA blue on getida.ai. Page code wraps
// those in brandColor() (src/config/brand.ts): the identity for IA, IDA's
// colors on the IDA address.
//
// This guard fails on a NEW hard-coded IA platform color (IA Action Orange
// #EF6C33, IA Core Blue #0C4A60, their hover / 80% / Mid / focus shades, and
// IA orange / blue written as rgb()) in Portal page code that is not inside
// brandColor(...). What may stay is in test/fixtures/brand-colors-allowlist.json
// with its exact count and its class:
//   b = a business's own content default (its brand kit, its website / email /
//       document designs, its proposal or card shown to its customer, a value
//       it saves), or Intelligent Analytics the agency (consulting)
//   c = not chrome on screen: the IA palette tokens themselves, developer
//       console styling
// Platform chrome (class a) is never allowlisted: wrap it in brandColor().
// Product colors (ARION, SPARK, OLIVER, STELLA, FORGE, ARGUS) are not IA
// colors and are not counted. Comments and JSX text are not counted.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript");

const BRAND_FILE = "src/config/brand.ts";
const ALLOWLIST = "test/fixtures/brand-colors-allowlist.json";
const HEX = ["EF6C33", "0C4A60", "D75A25", "D85F2A", "D85A25", "D95E2B", "D95D27", "0A3D50", "083747", "3D6E80", "A8CDD8", "ABDFF1"];
const COLOR = new RegExp(`#(?:${HEX.join("|")})(?![0-9a-f]{1}(?:[^0-9a-f]|$)|[0-9a-f]{3}\\b)|rgba?\\(\\s*(?:239\\s*,?\\s*108\\s*,?\\s*51|12\\s*,?\\s*74\\s*,?\\s*96)\\b`, "gi");
// Tailwind arbitrary values live in the built stylesheet, which brandChrome recolors.
const TAILWIND_ARBITRARY = /\[[^\]\s]*\]/g;

/** Unwrapped IA platform colors in one file's string literals. */
export function countUnwrapped(text, file = "x.tsx") {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let n = 0;
  const wrapped = (node) => {
    for (let p = node.parent; p; p = p.parent) {
      if (ts.isCallExpression(p) && p.expression.getText(sf) === "brandColor") return true;
    }
    return false;
  };
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) {
      const p = node.parent;
      const notAValue = ts.isLiteralTypeNode(p) || ts.isImportDeclaration(p) || ts.isExportDeclaration(p)
        || (ts.isPropertyAssignment(p) && p.name === node);
      const hits = (node.getText(sf).replace(TAILWIND_ARBITRARY, "").match(COLOR) || []).length;
      if (hits && !notAValue && !wrapped(node)) n += hits;
      if (hits) return; // a template's own expressions are part of it
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return n;
}

export function scanPortal(root = ROOT) {
  const found = {};
  const visit = (rel) => {
    const abs = path.join(root, rel);
    const st = fs.statSync(abs);
    if (st.isDirectory()) {
      for (const e of fs.readdirSync(abs)) visit(`${rel}/${e}`);
      return;
    }
    if (!/\.(ts|tsx)$/.test(rel) || /\.d\.ts$/.test(rel) || rel === BRAND_FILE) return;
    const text = fs.readFileSync(abs, "utf8");
    if (!new RegExp(COLOR.source, "i").test(text)) return;
    const n = countUnwrapped(text, rel);
    if (n) found[rel] = n;
  };
  visit("src");
  return found;
}

export function compareToAllowlist(found, allow) {
  const problems = [];
  for (const [file, n] of Object.entries(found)) {
    const a = allow[file];
    if (!a) problems.push(`${file}: ${n} hard-coded IA platform color(s): wrap chrome in brandColor() (src/config/brand.ts)`);
    else if (n > a.count) problems.push(`${file}: ${n} IA colors, allowlist says ${a.count}: wrap the new one in brandColor()`);
    else if (n < a.count) problems.push(`${file}: ${n} IA colors, allowlist says ${a.count}: lower the count in ${ALLOWLIST}`);
  }
  for (const file of Object.keys(allow)) {
    if (!found[file]) problems.push(`${file}: listed in ${ALLOWLIST} but has none: remove the entry`);
  }
  return problems;
}

test("no hard-coded IA platform color in Portal page code outside brandColor() and the allowlist", () => {
  const allow = JSON.parse(fs.readFileSync(path.join(ROOT, ALLOWLIST), "utf8"));
  assert.deepEqual(compareToAllowlist(scanPortal(), allow), []);
});

test("every allowlist entry is class b or c with a reason (platform chrome is never allowlisted)", () => {
  const allow = JSON.parse(fs.readFileSync(path.join(ROOT, ALLOWLIST), "utf8"));
  for (const [file, a] of Object.entries(allow)) {
    assert.ok(Number.isInteger(a.count) && a.count > 0, `${file}: count`);
    assert.match(a.class, /^[bc]$/, `${file}: class b or c`);
    assert.ok(String(a.why || "").trim().length > 0, `${file}: why`);
  }
});

test("the counter: plain, rgb and shade forms count; brandColor(), Tailwind [..], comments, types and JSX text do not", () => {
  assert.equal(countUnwrapped('const a = "#EF6C33"; const b = { color: "#0c4a60" };'), 2);
  assert.equal(countUnwrapped("const a = 'rgba(239,108,51,0.1)'; const b = 'rgb(12 74 96 / .5)';"), 2);
  assert.equal(countUnwrapped('const h = "#D75A25"; const m = "#3D6E80";'), 2);
  assert.equal(countUnwrapped('const a = "1px solid #EF6C33";'), 1, "inside a longer value");
  assert.equal(countUnwrapped("const css = `.x { color: #0C4A60; background: #EF6C33; }`;"), 2, "<style> text");
  assert.equal(countUnwrapped('const a = brandColor("#EF6C33"); const c = brandColor(`2px solid ${on ? "#0C4A60" : "#fff"}`);'), 0);
  assert.equal(countUnwrapped('const k = "rounded bg-[#EF6C33] hover:bg-[#d75a25]";'), 0, "Tailwind: the stylesheet recolor owns it");
  assert.equal(countUnwrapped('// "#EF6C33"\n/* #0C4A60 */\ntype T = "#EF6C33";\nconst m = { "#EF6C33": 1 };'), 0);
  assert.equal(countUnwrapped('const e = <p>Our orange is #EF6C33</p>;', "x.tsx"), 0, "JSX text");
  assert.equal(countUnwrapped('const e = <svg fill="#EF6C33" />;', "x.tsx"), 1, "a JSX attribute counts");
  assert.equal(countUnwrapped('const p = ["#2D9CDB", "#E64A28", "#FEC82C", "#C2367F", "#27AE7A", "#97CC04", "#EF6C3E", "#0C4A6F"];'), 0, "product colors and look-alikes do not count");
});

test("the comparison fails a new file, a higher count, a lower count and a stale entry", () => {
  const allow = { "a.ts": { count: 2 }, "gone.ts": { count: 1 } };
  assert.deepEqual(compareToAllowlist({ "a.ts": 2, "gone.ts": 1 }, allow), []);
  assert.equal(compareToAllowlist({ "a.ts": 2, "gone.ts": 1, "new.ts": 1 }, allow).length, 1);
  assert.equal(compareToAllowlist({ "a.ts": 3, "gone.ts": 1 }, allow).length, 1);
  assert.equal(compareToAllowlist({ "a.ts": 1, "gone.ts": 1 }, allow).length, 1);
  assert.equal(compareToAllowlist({ "a.ts": 2 }, allow).length, 1);
});
