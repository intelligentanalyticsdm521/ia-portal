// test/design-getida-g5-heading-highlight.test.mjs: G5 (getida.ai design calls, Brandon 12 Nov 2026,
// "Build heading highlights first"). The approved mockup's headlines have a few words in a gradient
// ("Your business, run with AI.", "Sell IDA as your own software."); a builder heading took one color.
//   Heading > Content: "Highlight these words" and a Highlight group (Gradient or One color, first
//   color, color between, last color, angle); Style > Highlighted words styles them on their own.
// A heading without highlighted words compiles byte for byte as before.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { highlightOf } from "../src/design/widgets/basic.ts";

const H = (content, options, style) => ({ id: "hd", type: "heading", content: { text: "Your business, run with AI.", ...content }, options: { level: "h1", ...(options ?? {}) }, ...(style ? { style } : {}) });
const page = (w) => ({ schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "dark", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets: [w] }] }] });
const site = (w) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "dark", preset: "simple" }, header: [], footer: [], pages: [page(w)] });
const build = (w) => { const s = site(w); return compilePage(s.pages[0], { site: s }); };
const css = (p) => p.criticalCss + p.css;

// The mockup's .grad (walks/MOCKUP_IDA_WEBSITE_v2_2026-11-10.html line 49): 90deg, #B9F5FF, aqua, ultraviolet.
const MOCKUP = { hlFrom: "#B9F5FF", hlVia: "#22C3D6", hlTo: "#8B3DFF", hlAngle: 90 };

describe("G5: highlighted words in a heading", () => {
  test("the words are wrapped where they are, and the rest is untouched", () => {
    const p = build(H({ highlight: "run with AI." }, MOCKUP));
    assert.ok(p.html.includes('<h1 class="ds-h d-hd">Your business, <span class="ds-hl ds-hl-g">run with AI.</span></h1>'), p.html.match(/<h1[^]*?<\/h1>/)?.[0]);
  });

  test("the gradient is the mockup's, painted onto the words", () => {
    const all = css(build(H({ highlight: "run with AI." }, MOCKUP)));
    assert.ok(all.includes(".d-hd{--ds-hl:linear-gradient(90deg,#B9F5FF,#22C3D6,#8B3DFF)}"), "the heading carries its gradient");
    assert.ok(all.includes(".ds-h .ds-hl-g{background-image:var(--ds-hl);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent"), "the words show the gradient");
  });

  test("One color: the words take the first color", () => {
    const p = build(H({ highlight: "run with AI." }, { hlLook: "color", hlFrom: "@accent" }));
    assert.ok(p.html.includes('<span class="ds-hl ds-hl-c">run with AI.</span>'));
    assert.ok(css(p).includes(".d-hd{--ds-hl:var(--ds-accent)}"));
    assert.ok(css(p).includes(".ds-h .ds-hl-c{color:var(--ds-hl)}"));
  });

  test("the defaults follow the theme (action to accent, 90 degrees)", () => {
    const p = build(H({ highlight: "AI" }));
    assert.ok(css(p).includes(".d-hd{--ds-hl:linear-gradient(90deg,var(--ds-action),var(--ds-accent))}"));
  });

  test("a linked heading keeps the highlight inside its link; words are escaped", () => {
    const p = build(H({ text: "Tom & Jerry <run> fast", highlight: "<run>", link: { href: "/x/" } }));
    assert.ok(p.html.includes('<a href="/x/">Tom &amp; Jerry <span class="ds-hl ds-hl-g">&lt;run&gt;</span> fast</a>'));
  });

  test("Style > Highlighted words wins over the look", () => {
    assert.equal(WIDGETS.heading.parts.highlight.selector, ".ds-hl");
    const all = css(build(H({ highlight: "AI." }, undefined, { parts: { highlight: { fontStyle: "italic", color: "#ff0000" } } })));
    const look = all.indexOf(".ds-h .ds-hl-g{");
    const own = all.indexOf(".d-hd .ds-hl{color:#ff0000;font-style:italic}");
    assert.ok(look >= 0 && own > look, "the part's own rule comes after the look");
  });

  test("words that are not in the heading, empty words or an unsafe color: plain heading", () => {
    for (const w of [H({ highlight: "not there" }), H({ highlight: "   " }), H({ highlight: "AI" }, { hlFrom: "red;}x{" })]) {
      const p = build(w);
      assert.ok(!p.html.includes("ds-hl"), JSON.stringify(w.content));
      assert.ok(!css(p).includes("--ds-hl"));
    }
  });

  test("without a highlight the heading and its page are byte for byte as before (no option CSS)", () => {
    const p = build(H({}));
    assert.ok(p.html.includes('<h1 class="ds-h">Your business, run with AI.</h1>'));
    assert.ok(!css(p).includes("ds-hl"));
  });

  test("highlightOf finds the first place the words are", () => {
    assert.deepEqual(highlightOf({ content: { highlight: "a" }, options: { hlLook: "color", hlFrom: "#000" } }, "banana"), { at: 1, len: 1, look: "#000", cls: "ds-hl-c", edge: "#000" });
  });

  test("the published site carries it", () => {
    const out = compileSite(site(H({ highlight: "run with AI." }, MOCKUP)));
    assert.ok(out.files["index.html"].includes('<span class="ds-hl ds-hl-g">run with AI.</span>'));
  });
});

describe("G5: the controls", () => {
  test("Content has the words; the Highlight group has the look and its colors", () => {
    const d = WIDGETS.heading;
    assert.equal(d.slots.highlight.type, "text");
    for (const k of ["hlLook", "hlFrom", "hlVia", "hlTo", "hlAngle"]) assert.equal(d.options[k].section, "Highlight", k);
    assert.ok(!d.options.hlLook.modes.includes("email"), "a gradient look is not offered where an inbox cannot show it");
  });

  test("an email heading shows the words in the first color", () => {
    const doc = { ...page(H({ highlight: "run with AI." }, { hlFrom: "#8B3DFF" })), mode: "email" };
    const out = compileEmail(doc, {});
    assert.ok(out.html.includes('Your business, <span style="color:#8b3dff">run with AI.</span>'), out.html.match(/<h1[^]*?<\/h1>/)?.[0]);
  });
});
