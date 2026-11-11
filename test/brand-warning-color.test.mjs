// test/brand-warning-color.test.mjs: the warning amber (Brandon, 10 Nov 2026 23:55Z,
// PLAN_IDA_WORK_2026-11-10 T4: "go with your recommendation ... keep it brand focused").
// One amber for "needs attention" on BOTH addresses, separate from either brand's colors:
//   * every role passes its WCAG 2.1 contrast (text AA 4.5:1, non-text 3:1, dark words on the fill)
//   * index.css (--iadm-warning*) and tailwind.config.js (iadm-warning*) carry the same values as
//     src/config/brand.ts WARNING_COLORS
//   * the IDA page chrome (src/lib/brandChrome.ts) never remaps it: an app stylesheet rule in amber
//     stays amber on getida.ai, while IA orange beside it still turns Ultraviolet
//   * GUARD: no warning amber is typed anywhere else in src (page code reads WARNING_COLORS, a class
//     reads iadm-warning*), so the amber has one home.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
import { WARNING_COLORS, WARNING_CSS_VARS, IDA_COLORS, IDA_THEME, IA_THEME, brandColorFor } from "../src/config/brand.ts";
import { applyBrandChrome } from "../src/lib/brandChrome.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));

const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.replace("#", ""), 16); return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const r2 = (a, b) => Math.round(ratio(a, b) * 100) / 100;
const WHITE = "#FFFFFF";
const rgbOf = (hex) => { const n = parseInt(hex.replace("#", ""), 16); return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`; };

test("the values chosen", () => {
  assert.deepEqual({ ...WARNING_COLORS }, { fill: "#F2A93B", mark: "#C47A00", text: "#9A5B00", strong: "#7A4500", tint: "#FEF4E2" });
});

test("contrast, each role for its use (WCAG 2.1)", () => {
  const { fill, mark, text, strong, tint } = WARNING_COLORS;
  // fill: dark words on it, and amber on the dark rail
  assert.equal(r2(IDA_COLORS.midnight, fill), 8.93);
  assert.equal(r2(IDA_COLORS.ink, fill), 9.48);
  assert.ok(ratio(fill, IDA_COLORS.midnight) >= 4.5, "amber on Midnight reads as text");
  assert.ok(ratio(fill, WHITE) < 3, "the fill is never text or a lone mark on white (that is what mark / text are for)");
  // mark: dots, bars, slices, borders on white: the 3:1 non-text minimum
  assert.equal(r2(mark, WHITE), 3.43);
  // text: words on white and on the tint, AA; white words on it, AA
  assert.equal(r2(text, WHITE), 5.43);
  assert.ok(ratio(text, tint) >= 4.5, `text on the tint ${r2(text, tint)}`);
  // strong: Major focus, AAA on white
  assert.equal(r2(strong, WHITE), 7.84);
  assert.ok(ratio(strong, tint) >= 7, `strong on the tint ${r2(strong, tint)}`);
  // IA orange it replaces, for the record: 3.06:1 on white (below AA for words)
  assert.equal(r2("#EF6C33", WHITE), 3.06);
});

test("index.css and tailwind.config.js carry the same amber", () => {
  const css = fs.readFileSync(path.join(ROOT, "src/styles/index.css"), "utf8");
  const roles = { "--iadm-warning": "fill", "--iadm-warning-mark": "mark", "--iadm-warning-text": "text", "--iadm-warning-strong": "strong", "--iadm-warning-tint": "tint" };
  for (const [name, role] of Object.entries(roles)) {
    assert.equal(WARNING_CSS_VARS[name], rgbOf(WARNING_COLORS[role]), name);
    assert.match(css, new RegExp(`${name}: ${WARNING_CSS_VARS[name]};`), `${name} in :root`);
  }
  const tw = require(path.join(ROOT, "tailwind.config.js"));
  const iadm = (tw.default || tw).theme.extend.colors.iadm;
  assert.deepEqual(
    { fill: iadm.warning, mark: iadm.warningMark, text: iadm.warningText, strong: iadm.warningStrong, tint: iadm.warningTint },
    Object.fromEntries(Object.entries(WARNING_COLORS).map(([k, v]) => [k, v.toLowerCase()])),
  );
});

test("brand chrome: IDA never remaps the amber; IA changes nothing", () => {
  for (const theme of [IA_THEME, IDA_THEME]) {
    for (const name of Object.keys(WARNING_CSS_VARS)) assert.ok(!(name in theme.cssVars), `${name} is the same on both brands`);
  }
  for (const key of ["ia", "ida"]) for (const v of Object.values(WARNING_COLORS)) assert.equal(brandColorFor(key)(v), v);
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url: "https://portal.getida.ai/app/overview" });
  const doc = dom.window.document;
  const app = doc.createElement("style");
  app.setAttribute("data-vite-dev-id", "src/styles/index.css");
  app.textContent = `.warn { color: ${WARNING_COLORS.text}; background-color: ${WARNING_COLORS.tint}; } .btn { background-color: #EF6C33; }`;
  doc.head.appendChild(app);
  applyBrandChrome(doc, "ida", IDA_THEME);
  const style = (i, p) => app.sheet.cssRules[i].style.getPropertyValue(p);
  const ch = (v) => (/^#/.test(v) ? rgbOf(v).split(" ").join(",") : (v.match(/\d+/g) || []).slice(0, 3).join(","));
  assert.equal(ch(style(0, "color")), "154,91,0", "warning words stay amber on getida.ai");
  assert.equal(ch(style(0, "background-color")), "254,244,226");
  assert.equal(ch(style(1, "background-color")), "139,61,255", "IA orange beside it still turns Ultraviolet");
});

test("GUARD: the warning amber is typed only in brand.ts, index.css and tailwind.config.js", () => {
  const HEXES = Object.values(WARNING_COLORS).map((v) => v.replace("#", ""));
  const re = new RegExp(`#(?:${HEXES.join("|")})(?![0-9a-f])`, "i");
  const hits = [];
  const walk = (rel) => {
    const abs = path.join(ROOT, rel);
    if (fs.statSync(abs).isDirectory()) { for (const e of fs.readdirSync(abs)) walk(`${rel}/${e}`); return; }
    if (!/\.(ts|tsx|css)$/.test(rel) || rel === "src/config/brand.ts") return;
    const text = fs.readFileSync(abs, "utf8");
    const lines = text.split(/\r?\n/);
    lines.forEach((l, i) => { if (re.test(l) && !(rel === "src/styles/index.css" && /--iadm-warning/.test(l))) hits.push(`${rel}:${i + 1}`); });
  };
  walk("src");
  assert.deepEqual(hits, [], "use WARNING_COLORS (page code) or the iadm-warning* classes / --iadm-warning* variables");
});
