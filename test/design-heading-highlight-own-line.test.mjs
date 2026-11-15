// test/design-heading-highlight-own-line.test.mjs: Heading > Highlight: line = "On its own line (one line on a computer)"
// (Brandon 15 Nov 2026: "The tools to grow it." and "Intelligent Analytics." on a separate line that stays on one line,
// "a sleeker design"). The default (In the sentence) compiles byte for byte as before.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";

const H = (content, options) => ({ id: "hd", type: "heading", content: { text: "Your business, run with AI.", ...content }, options: { level: "h1", ...(options ?? {}) } });
const page = (w) => ({ schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "dark", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets: [w] }] }] });
const site = (w) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "dark", preset: "simple" }, header: [], footer: [], pages: [page(w)] });
const build = (w) => { const s = site(w); return compilePage(s.pages[0], { site: s }); };
const css = (p) => p.criticalCss + p.css;
const MOCKUP = { hlFrom: "#B9F5FF", hlVia: "#22C3D6", hlTo: "#8B3DFF", hlAngle: 90 };

describe("Highlight on its own line", () => {
  test("own: the highlight is a block, one line on a computer, wrapping allowed below 1025 px", () => {
    const p = build(H({ text: "The tools to run your business. The tools to grow it.", highlight: "The tools to grow it." }, { ...MOCKUP, hlLine: "own" }));
    assert.ok(p.html.includes('<span class="ds-hl ds-hl-g ds-hl-own">The tools to grow it.</span>'), p.html.match(/<h1[^]*?<\/h1>/)?.[0]);
    assert.ok(css(p).includes(".ds-h .ds-hl-own{display:block}@media (min-width:1025px){.ds-h .ds-hl-own{white-space:nowrap}}"));
  });
  test("default (In the sentence) and no highlight: unchanged, no own-line CSS", () => {
    const a = build(H({ highlight: "run with AI." }, MOCKUP));
    const b = build(H({ highlight: "run with AI." }, { ...MOCKUP, hlLine: "inline" }));
    assert.equal(a.html, b.html);
    assert.equal(css(a), css(b));
    assert.ok(!css(a).includes("ds-hl-own"));
    const c = build(H({}, { hlLine: "own" }));
    assert.ok(!c.html.includes("ds-hl-own") && !css(c).includes("ds-hl-own"), "no highlight, nothing to put on its own line");
  });
});

describe("Highlight look: Two colors (a two-color wordmark)", () => {
  test("the words in the first color, the last word in the last color (Brandon 15 Nov: Intelligent in blue, Analytics in orange)", () => {
    const p = build(H({ text: "Build your business with Intelligent Analytics.", highlight: "Intelligent Analytics." }, { hlLook: "split", hlFrom: "#0C4A60", hlTo: "#EF6C33", hlLine: "own" }));
    assert.ok(p.html.includes('<span class="ds-hl ds-hl-c ds-hl-s ds-hl-own">Intelligent <span class="ds-hl-l">Analytics.</span></span>'), p.html.match(/<h1[^]*?<\/h1>/)?.[0]);
    const all = css(p);
    assert.ok(all.includes("--ds-hl:#0C4A60") && all.includes("--ds-hl2:#EF6C33"));
    assert.ok(all.includes(".ds-h .ds-hl-s .ds-hl-l{color:var(--ds-hl2)}"));
  });
  test("other looks never write the split CSS", () => {
    assert.ok(!css(build(H({ highlight: "run with AI." }, MOCKUP))).includes("ds-hl2"));
    assert.ok(!css(build(H({ highlight: "run with AI." }, { hlLook: "color", hlFrom: "#0C4A60" }))).includes("ds-hl2"));
  });
});
