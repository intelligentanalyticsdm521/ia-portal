// test/carousel-arrows-beside-words.test.mjs - pre-walk 26 Nov 2026: the Carousel's and the Posts
// carousel's arrows sat over the first/last card's words on a phone, and a one-card carousel still
// drew two arrows. Arrows now sit in a gutter beside the cards at phone width, and a carousel with
// one slide has no arrows (there is nothing to turn to).
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeSite } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";

const THEME = { skin: "signal", scheme: "light", preset: "simple" };
const page = (widgets, mode = "website") => ({ schema: "ia-design", version: 1, mode, id: "p", title: "Page", theme: THEME, sections: [{ id: "s", columns: [{ id: "c", widgets }] }] });
const build = (widgets, mode = "website") => { const s = normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "Summit Lawn", theme: THEME, header: [], footer: [], pages: [page(widgets, mode)] }); return compilePage(s.pages[0], { site: s }); };
const cssOf = (p) => p.criticalCss + p.css;
const card = (t) => ({ title: t, excerpt: "Words.", link: { href: "/x/" } });
const PC = (n) => ({ id: "pc", type: "posts-carousel", content: { posts: Array.from({ length: n }, (_, i) => card("Post " + (i + 1))), source: "latest" }, options: { arrows: true } });
const OLD = (n) => ({ id: "car", type: "carousel", content: { slides: Array.from({ length: n }, (_, i) => ({ title: "Slide " + (i + 1), body: "Words." })) }, options: { arrows: true } });

for (const [name, mk] of [["Posts carousel", PC], ["Carousel", OLD]]) {
  test(`${name}: one card or slide draws no arrows`, () => {
    assert.ok(!build([mk(1)]).html.includes("ds-car-nav"));
  });
  test(`${name}: two or more keep their arrows`, () => {
    assert.ok(build([mk(2)]).html.includes('class="ds-car-nav ds-car-prev"'));
  });
  test(`${name}: with arrows the wrapper reserves a gutter at phone width, so arrows sit beside the words`, () => {
    const p = build([mk(3)]);
    assert.match(p.html, /class="ds-carw[^"]*\bds-navs\b/);
    assert.match(cssOf(p), /@media \(max-width:767px\)\{[^}]*\.ds-carw\.ds-navs\{padding-inline:3em\}/);
  });
}
test("without arrows there is no gutter class", () => {
  const w = { ...PC(3), options: { arrows: false, dots: true } };
  assert.ok(!/ds-navs/.test(build([w]).html.replace(/<style[^]*?<\/style>/g, "")));
});
