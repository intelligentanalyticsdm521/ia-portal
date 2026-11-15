// test/design-getida-bold-effects.test.mjs: getida.ai's bold effects as Website Studio settings (Brandon approved
// 15 Nov 2026: "yeah lets go with your recommendation ... everything else for your recommendation is approved. Then the
// other pages not the home page just get a subtler version of this"). The approved mockup is
// knowledge-base walks/MOCKUP_GETIDA_BOLD_EFFECTS_2026-11-15.html; its CSS and timing are pinned here:
//   1  Ambient effect > Aurora (section or column; Subtle or Bold; two or three colors; dim behind the words)
//   2  Image > Signal paths (lights travel the lines into a center point that flares and sends a ring)
//   3  Entrance effect > Word by word (a Heading), and Heading > Highlight > Words draw in
//   4  the Ask IDA example widget (typed in turn, its space held, marked as a sample)
//   5  Ambient effect > Glow pulse with a Ring color (Start free; no magnetic lean)
//   10 Style > Hover > Spinning gradient border
// Every moving part plays only without reduced motion; the hover parts only where a mouse can hover.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { normalizeDoc, normalizeSite } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { ambientCss, AMBIENT_KEYFRAMES, auroraColors, hoverCss, solid, wordsTiming, KEYFRAMES } from "../src/design/tokens.ts";
import { ambientFields, ambientPick, auroraColorPick, AMBIENT_EFFECTS } from "../src/design/ambientEffects.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { MODES } from "../src/design/modes.ts";
import * as ops from "../src/design/editOps.ts";

const doc = (sections) => normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "P", theme: { skin: "dispatch", scheme: "light", preset: "classic" }, sections });
const one = (widgets, sectionStyle, colStyle) => doc([{ id: "s1", ...(sectionStyle ? { style: sectionStyle } : {}), columns: [{ id: "c1", ...(colStyle ? { style: colStyle } : {}), widgets }] }]);
const out = (d) => { const p = compilePage(d, { pagePath: "/" }); return { html: p.html, css: p.criticalCss + p.css, js: p.js }; };
/** Everything outside the no-preference blocks (and outside keyframes): what a visitor who asked for less motion gets. */
function outsideMotion(css) {
  let o = "", i = 0;
  const key = "@media (prefers-reduced-motion:no-preference){";
  while (i < css.length) {
    const at = css.indexOf(key, i);
    if (at < 0) { o += css.slice(i); break; }
    o += css.slice(i, at);
    let depth = 0, j = at + key.length - 1;
    for (; j < css.length; j++) { if (css[j] === "{") depth++; else if (css[j] === "}" && --depth === 0) break; }
    i = j + 1;
  }
  return o.replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
}
const UV = "#8B3DFF", AQUA = "#22C3D6", LILAC = "#C9A4FF", ICE = "#B9F5FF";

describe("1. Ambient effect > Aurora", () => {
  const AU = (strength, extra = {}) => ({ base: { background: "#0F1630" }, ambient: { name: "aurora", strength, colors: [UV, AQUA, LILAC], ...extra } });

  test("Bold is the mockup: three shapes where it drew them, 62/34/30% strong, 9/11/8 s alternating, blurred 46 px, on a layer -30% -20% around the box, dim on the words' side", () => {
    const r = ambientCss(".d-s", AU("bold"), "section");
    assert.ok(r.css.includes(".d-s>.ds-au{position:absolute;inset:-30% -20%;z-index:0;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.3) 0,rgba(0,0,0,.3) 52%,#000 68%)"));
    assert.ok(r.css.includes(".d-s>.ds-au i{position:absolute;border-radius:50%;filter:blur(46px)}"));
    assert.ok(r.css.includes(".d-s>.ds-au i:nth-child(1){width:62%;height:70%;left:32%;top:4%;background:radial-gradient(closest-side,color-mix(in srgb,#8B3DFF 62%,transparent),transparent)}"));
    assert.ok(r.css.includes("i:nth-child(2){width:52%;height:58%;left:4%;top:42%;background:radial-gradient(closest-side,color-mix(in srgb,#22C3D6 34%,transparent)"));
    assert.ok(r.css.includes("i:nth-child(3){width:46%;height:52%;left:50%;top:44%;background:radial-gradient(closest-side,color-mix(in srgb,#C9A4FF 30%,transparent)"));
    assert.match(r.css, /@media \(prefers-reduced-motion:no-preference\)\{\.d-s>\.ds-au i:nth-child\(1\)\{animation:ds-am-au1 9s ease-in-out infinite alternate\}.*ds-am-au2 11s.*ds-am-au3 8s/);
    assert.equal(r.keyframe, "am-aurora");
    assert.ok(AMBIENT_KEYFRAMES["am-aurora"].includes("@keyframes ds-am-au1{0%{transform:translate(0,0) scale(1)}50%{transform:translate(-34%,22%) scale(1.15)}100%{transform:translate(-10%,40%) scale(.92)}}"));
  });

  test("Subtle is dimmer and slower; two colors give the third shape the first; none set: the Brand kit's", () => {
    const r = ambientCss(".d-s", AU("subtle"), "section").css;
    assert.ok(r.includes("#8B3DFF 40%") && r.includes("#22C3D6 22%") && r.includes("#C9A4FF 20%"));
    assert.ok(r.includes("ds-am-au1 14s") && r.includes("ds-am-au2 17s") && r.includes("ds-am-au3 12s"));
    assert.deepEqual(auroraColors({ name: "aurora", colors: [UV, AQUA] }), [UV, AQUA, UV]);
    assert.deepEqual(auroraColors({ name: "aurora" }), ["var(--ds-primary)", "var(--ds-accent)", "var(--ds-action)"]);
  });

  test("Dim behind the words: left (the default), right, or all over", () => {
    assert.ok(ambientCss(".d-s", AU("bold", { dim: "right" }), "section").css.includes("linear-gradient(270deg,rgba(0,0,0,.3)"));
    assert.ok(ambientCss(".d-s", AU("bold", { dim: "even" }), "section").css.includes("pointer-events:none;opacity:.45}"));
  });

  test("on a section: its layer of light first, over the background, under what it holds; once a page for its keyframes", () => {
    const d = doc([{ id: "s1", style: AU("bold"), columns: [{ id: "c1", widgets: [{ id: "h", type: "heading", content: { text: "Hi" } }] }] }, { id: "s2", style: AU("subtle"), columns: [{ id: "c2", widgets: [] }] }]);
    const { html, css } = out(d);
    assert.match(html, /<section class="ds-s d-s1"><div class="ds-au" aria-hidden="true"><i><\/i><i><\/i><i><\/i><\/div><div class="ds-in">/);
    assert.ok(css.includes(".d-s1{position:relative;isolation:isolate;overflow:hidden;overflow:clip}"));
    // Once in the first screen's CSS and once in the file for the rest, as every effect's keyframes are.
    const p = compilePage(d, { pagePath: "/" });
    assert.equal(p.criticalCss.split("@keyframes ds-am-au1").length - 1, 1, "keyframes once above the fold");
    assert.equal(p.css.split("@keyframes ds-am-au1").length - 1, 1, "and once below it");
  });

  test("on a column it sits behind what the column holds; on a widget it is not drawn (and the panel says it is not playing)", () => {
    const { html, css } = out(one([{ id: "h", type: "heading", content: { text: "Hi" } }], undefined, AU("bold")));
    assert.match(html, /<div class="ds-col d-c1"><div class="ds-au"/);
    assert.ok(css.includes(".d-c1{position:relative;isolation:isolate;overflow:hidden;overflow:clip}.d-c1>.ds-au{position:absolute;inset:-30% -20%;z-index:-1"));
    assert.equal(ambientCss(".d-w", AU("bold")), null, "a widget: nothing");
    const w = out(one([{ id: "h", type: "heading", content: { text: "Hi" }, style: AU("bold") }]));
    assert.equal(w.html.includes("ds-au"), false);
    assert.equal(w.css.includes("ds-am-au"), false);
  });

  test("reduced motion: the light is there, it does not move", () => {
    const { css } = out(doc([{ id: "s1", style: AU("bold"), columns: [{ id: "c1", widgets: [] }] }]));
    const still = outsideMotion(css);
    assert.ok(still.includes("filter:blur(46px)"), "the light shows");
    assert.equal(/animation/.test(still), false, "nothing plays outside the guard");
  });

  test("the panel: Aurora's colors and Dim behind the words; no Start after; a pick keeps its colors", () => {
    assert.deepEqual(ambientFields({ name: "aurora" }), { strength: true, delay: false, color: false, colors: true, dim: true });
    assert.ok(AMBIENT_EFFECTS.some(([v, t]) => v === "aurora" && t === "Aurora"));
    assert.deepEqual(ambientPick("aurora", { name: "glow", strength: "bold", colors: [UV], dim: "right" }), { name: "aurora", strength: "bold", colors: [UV], dim: "right" });
    assert.deepEqual(auroraColorPick({ name: "aurora", strength: "bold", colors: [UV, AQUA] }, 1, undefined), { name: "aurora", strength: "bold", colors: [UV] });
    const site = normalizeSite({ schema: "ia-design-site", version: 1, id: "x", name: "x", pages: [doc([{ id: "s1", columns: [{ id: "c1", widgets: [] }] }])] });
    const s = ops.setAmbient(site, 0, "s1", { name: "aurora", strength: "bold", colors: [UV, AQUA, LILAC], dim: "even" });
    assert.deepEqual(s.pages[0].sections[0].style.ambient, { name: "aurora", strength: "bold", colors: [UV, AQUA, LILAC], dim: "even" });
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.ok(src.includes('data-testid="ds-ambient-colors"') && src.includes('data-testid="ds-ambient-dim"'));
  });
});

describe("2. Image > Signal paths", () => {
  // The mockup's six lines on its 900 px logo, in % (design.mjs SIGNALS does the same).
  const SIG = [[450, 192, 450, 327, "#4FC3F7", 0], [656, 293, 537, 369, "#FF5A2E", 0.25], [656, 559, 537, 482, "#FFC21A", 0.1], [450, 653, 450, 526, "#FF3FA4", 0.3], [244, 558, 364, 482, "#25E39A", 0.15], [244, 292, 364, 369, "#C6F21A", 0.05]];
  const pc = (v) => Math.round((v / 9) * 1000) / 1000;
  const signals = SIG.map(([x0, y0, x1, y1, color, delay]) => ({ x0: pc(x0), y0: pc(y0), x1: pc(x1), y1: pc(y1), color, ...(delay ? { delay } : {}) }));
  const img = (content, options) => ({ id: "logo", type: "image", content: { image: { src: "https://x.test/logo.webp", alt: "IDA AI logo", width: 900, height: 900 }, ...content }, ...(options ? { options } : {}) });

  test("the lights travel the mockup's lines (its own coordinates) into the core at 450, 425, every 3.2 s", () => {
    const { html, css } = out(one([img({ signals }, { sigX: 50, sigY: 47.222, sigFlare: ICE, sigGlow: UV })]));
    assert.ok(html.includes('<span class="ds-sig"><img'));
    assert.ok(html.includes('<svg viewBox="0 0 900 900" aria-hidden="true" focusable="false" style="--cx:450px;--cy:425px">'));
    assert.ok(html.includes('<g class="ds-pl" style="--x0:450px;--y0:192px;--x1:450px;--y1:327px"><circle r="30" fill="#4FC3F7" filter="url(#slogob)"/><circle r="12" fill="#fff"/></g>'));
    assert.ok(html.includes('style="--x0:656px;--y0:293px;--x1:537px;--y1:369px;animation-delay:-0.3s"') || html.includes('style="--x0:656px;--y0:293px;--x1:537px;--y1:369px;animation-delay:-0.2s"') || html.includes("--x0:656px;--y0:293px;--x1:537px;--y1:369px;animation-delay:-.25s") || html.includes("--x0:656px;--y0:293px;--x1:537px;--y1:369px;animation-delay:-0.25s"));
    assert.ok(html.includes('<circle class="ds-core" cx="450" cy="425" r="118" fill="url(#slogoc)" opacity="0"/>'));
    assert.ok(html.includes('<circle class="ds-wave" cx="450" cy="425" r="100" fill="none" stroke="#B9F5FF" stroke-width="5" opacity="0"/>'));
    assert.ok(html.includes('<stop offset=".35" stop-color="#B9F5FF" stop-opacity=".9"/><stop offset=".7" stop-color="#8B3DFF" stop-opacity=".45"/>'));
    assert.ok(css.includes("@keyframes ds-pl{0%{transform:translate(var(--x0),var(--y0)) scale(.6);opacity:0}10%{opacity:1;transform:translate(var(--x0),var(--y0)) scale(1)}46%{transform:translate(var(--x1),var(--y1)) scale(1);opacity:1}56%{transform:translate(var(--cx),var(--cy)) scale(.4);opacity:0}"));
    assert.ok(css.includes(".ds-sig .ds-pl{animation:ds-pl var(--ds-sig-t,3.2s) cubic-bezier(.45,0,.75,1) infinite}"));
    assert.ok(css.includes("@keyframes ds-core{0%,44%{opacity:0;transform:scale(.7)}54%{opacity:1;transform:scale(1.12)}80%,100%{opacity:0;transform:scale(1)}}"));
    assert.ok(css.includes("@keyframes ds-wave{0%,52%{opacity:0;transform:scale(1)}56%{opacity:.95}100%{opacity:0;transform:scale(3.4)}}"));
  });

  test("reduced motion: nothing is drawn over the picture; no lines: no SVG and no CSS (older pictures keep their bytes)", () => {
    const { css } = out(one([img({ signals })]));
    assert.ok(outsideMotion(css).includes(".ds-sig>svg{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0}"));
    const plain = out(one([img({})]));
    assert.equal(plain.html.includes("ds-sig"), false);
    assert.equal(plain.css.includes("ds-pl"), false);
  });

  test("the Content tab lists the lines; the options sit under Signal paths", () => {
    const d = WIDGETS.image;
    assert.equal(d.slots.signals.type, "list");
    assert.deepEqual(Object.keys(d.slots.signals.item), ["x0", "y0", "x1", "y1", "color", "delay"]);
    for (const k of ["sigX", "sigY", "sigEvery", "sigFlare", "sigGlow"]) assert.equal(d.options[k].section, "Signal paths", k);
  });
});

describe("3. Word by word, and Highlight > Words draw in", () => {
  const HERO = { level: "h1", hlLook: "gradient", hlFrom: ICE, hlVia: AQUA, hlTo: UV, hlLine: "own", hlWipe: true };
  const head = (style, options = HERO) => ({ id: "h1", type: "heading", content: { text: "The tools to run your business. The tools to grow it.", highlight: "The tools to grow it." }, options, style });
  const WORDS = { animation: { name: "words", trigger: "load", duration: 600 }, ambient: { name: "shimmer", strength: "bold" } };

  test("each word before the highlight rises in turn, the mockup's 0.7 s a word, 110 ms apart; the gradient words draw in at 0.75 s", () => {
    assert.deepEqual(wordsTiming({ name: "words", duration: 600 }), { dur: 700, step: 110, delay: 0 });
    const { html, css } = out(one([head(WORDS)]));
    assert.ok(html.includes('<span class="ds-w" style="--i:0">The</span> <span class="ds-w" style="--i:1">tools</span>'));
    assert.ok(html.includes('<span class="ds-w" style="--i:5">business.</span> <span class="ds-hl-wp ds-hl-own ds-hl-wi"><span class="ds-hl ds-hl-g">The tools to grow it.</span></span>'));
    assert.ok(css.includes(".d-h1 .ds-w{display:inline-block;animation:ds-words 700ms cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--i) * 110ms)}"));
    assert.ok(css.includes(KEYFRAMES.words) && KEYFRAMES.words === "@keyframes ds-words{from{opacity:0;transform:translateY(.45em);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}");
    assert.ok(css.includes("--ds-hl-e:#B9F5FF;--ds-hl-wd:750ms"), "the edge in the first color, after the six words");
    assert.ok(css.includes(".ds-h .ds-hl-wi{position:relative;animation:ds-hl-wipe 1.1s cubic-bezier(.6,0,.2,1) var(--ds-hl-wd,.5s) both}"));
    assert.ok(css.includes("@keyframes ds-hl-wipe{from{clip-path:inset(-10% 100% -10% 0)}to{clip-path:inset(-10% 0 -10% 0)}}"));
    assert.ok(css.includes("box-shadow:0 0 18px 6px color-mix(in srgb,var(--ds-hl-e) 80%,transparent)"));
    assert.ok(css.includes("@keyframes ds-hl-edge{from{left:0;opacity:1}90%{opacity:1}to{left:calc(100% - 4px);opacity:0}}"));
    // The shimmer stays on the gradient words (its own span), the entrance on the words: neither cancels the other.
    assert.ok(css.includes(".d-h1 .ds-hl-g{background-image:linear-gradient(100deg,transparent 40%,rgba(255,255,255,.6) 50%"));
  });

  test("Words draw in alone: 0.5 s after the page opens, as Underline draws in; Word by word alone: the highlight comes last, as one", () => {
    const alone = out(one([head(undefined)]));
    assert.ok(alone.css.includes("--ds-hl-e:#B9F5FF}") && !alone.css.includes("--ds-hl-wd:"));
    assert.equal(alone.html.includes("ds-w\""), false);
    const words = out(one([head({ animation: { name: "words", trigger: "load" } }, { ...HERO, hlWipe: false })]));
    assert.ok(words.html.includes('<span class="ds-hl-wp ds-hl-own ds-wh" style="--i:6"><span class="ds-hl ds-hl-g">'));
    assert.ok(words.css.includes(".d-h1 .ds-wh{animation:ds-words 700ms"));
  });

  test("reduced motion: plain words, all there", () => {
    const { css } = out(one([head(WORDS)]));
    const still = outsideMotion(css);
    assert.equal(/ds-words|ds-hl-wipe|ds-hl-edge|inline-block/.test(still), false);
  });

  test("older headings keep their bytes; Word by word is a Heading's, and its panel plays it on load", () => {
    const plain = { id: "h1", type: "heading", content: { text: "The tools to grow it.", highlight: "grow it." }, options: { hlLook: "gradient" } };
    assert.ok(out(one([plain])).html.includes('<h2 class="ds-h d-h1">The tools to <span class="ds-hl ds-hl-g">grow it.</span></h2>'));
    assert.equal(WIDGETS.heading.options.hlWipe.section, "Highlight");
    assert.equal(WIDGETS.heading.options.hlWipe.label, "Words draw in (once, when the page opens)");
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.ok(src.includes('WORD_BY_WORD: [string, string] = ["words", "Word by word (a heading)"]'));
    assert.ok(src.includes('trigger: e.target.value === "words" ? "load"'));
  });
});

describe("4. The Ask IDA example", () => {
  const ax = (extra = {}) => ({ id: "ax", type: "ask-example", content: { ...extra } });

  test("the question, the answer, its Used line and its buttons; each typed line over a hidden copy that holds its space", () => {
    const { html, js } = out(one([ax()]));
    assert.ok(html.includes('<div class="ds-ax-typ" aria-hidden="true"><div class="ds-ax-me ds-ax-ghost">Who owes me money?</div><div class="ds-ax-me" data-q>Who owes me money?</div></div>'));
    assert.ok(html.includes('<span class="ds-ax-ghost">Three customers owe you $4,180.'));
    assert.ok(html.includes('<div class="ds-ax-src" data-u aria-hidden="true"><b>Used:</b><span>Invoices › Unpaid</span><span>&middot;</span><span>Customers › Billy Joe</span></div>'));
    assert.ok(html.includes('<div class="ds-ax-allow" data-b aria-hidden="true"><span class="ds-ax-k">Allow once</span><span>Change something</span><span>No</span></div>'));
    assert.ok(html.includes('<span class="ds-ax-sr">Example. Question: Who owes me money? Answer: Three customers'), "screen readers get it once, whole");
    // The mockup's timing: 0.5 s, 55 ms a letter, 0.9 s thinking, 24 ms a letter, Used at 0.25 s, the buttons at 0.8 s, again after 6.5 s.
    for (const t of ["type(q,Q,55", "type(a,A,24", "},900)", "},250)", "},800)", "},500)", "pause=Number(x.getAttribute(\"data-pause\"))||6500"]) assert.ok(js.includes(t.replace(/\s/g, "")) || js.includes(t), t);
    assert.ok(js.includes("prefers-reduced-motion: reduce"), "reduced motion: the whole example, still");
  });

  test("always marked as a sample, even with its words cleared", () => {
    assert.ok(out(one([ax()])).html.includes('<span class="ds-ax-chip ds-ax-smp">Sample business</span>'));
    assert.ok(out(one([ax({ sample: "" })])).html.includes('<span class="ds-ax-chip ds-ax-smp">Sample business</span>'), "cleared: its default");
    assert.ok(out(one([ax({ sample: "  " })])).html.includes('<span class="ds-ax-chip ds-ax-smp">Sample</span>'), "blank: still a sample");
  });

  test("nothing moves: the Used line and buttons fade (opacity only); the only motion is inside the guard", () => {
    const { css } = out(one([ax()]));
    assert.ok(css.includes(".ds-ax-hide{opacity:0}"));
    assert.equal(/ds-ax-blink|ds-ax-th\s/.test(outsideMotion(css)), false);
  });

  test("Website Studio offers it under General", () => {
    assert.equal(WIDGETS["ask-example"].label, "Ask IDA example");
    assert.equal(WIDGETS["ask-example"].group, "General");
    assert.ok(MODES.website.widgets.includes("ask-example"));
  });
});

describe("5. Glow pulse with a Ring color (Start free)", () => {
  const BTN = { background: UV, boxShadow: { x: 0, y: 6, blur: 22, spread: 0, color: "rgba(139,61,255,.45)" } };

  test("Bold is the mockup's glowp: 0 0 34px 8px Ultraviolet at .75 and a 5 px Aqua ring at .35, every 2.6 s", () => {
    const r = ambientCss(".d-b", { base: BTN, ambient: { name: "glow", strength: "bold", color: AQUA } });
    assert.equal(r.css, "@media (prefers-reduced-motion:no-preference){.d-b{--ds-am-glow:color-mix(in srgb,rgb(139,61,255) 75%,transparent);--ds-am-ring:color-mix(in srgb,#22C3D6 35%,transparent);animation:ds-am-glow-ring-bold 2.6s ease-in-out infinite}}");
    assert.equal(AMBIENT_KEYFRAMES["am-glow-ring-bold"], "@keyframes ds-am-glow-ring-bold{50%{box-shadow:0 0 34px 8px var(--ds-am-glow),0 0 0 5px var(--ds-am-ring)}}");
    assert.ok(/4\.2s/.test(ambientCss(".d-b", { base: BTN, ambient: { name: "glow", color: AQUA } }).css), "Subtle: softer and slower");
  });

  test("without a ring color it is the Glow pulse it always was (its bytes)", () => {
    assert.equal(ambientCss(".d-b", { base: BTN, ambient: { name: "glow", strength: "bold" } }).css, "@media (prefers-reduced-motion:no-preference){.d-b{--ds-am-glow:color-mix(in srgb,rgba(139,61,255,.45) 60%,transparent);animation:ds-am-glow-bold 5.5s ease-in-out infinite}}");
    assert.equal(solid("rgba(139,61,255,.45)"), "rgb(139,61,255)");
    assert.equal(solid("#8B3DFF80"), "#8B3DFF");
  });

  test("no magnetic lean was built (Brandon: the button 'jumps all around')", () => {
    const tokens = readFileSync(new URL("../src/design/tokens.ts", import.meta.url), "utf8");
    assert.equal(/magnetic/i.test(tokens), false);
    assert.equal(/magnetic/i.test(JSON.stringify(WIDGETS.button.options)), false);
  });
});

describe("10. Style > Hover > Spinning gradient border", () => {
  const CARD = { background: "#FFFFFF", border: { width: 1, color: "#E2E6F0" }, radius: 16, boxShadow: { x: 0, y: 4, blur: 0, spread: 0, color: "#2D9CDB", inset: true } };

  test("the mockup's border: a conic gradient of its own color, Ultraviolet, Aqua and Ice, 2.5 px, turning every 2.6 s, shown on hover with its color's shadow", () => {
    const d = one([], undefined, { base: CARD, hover: { transform: { y: -4 } }, transition: 200, hoverSpin: { colors: [UV, AQUA, ICE] } });
    const { html, css } = out(d);
    assert.match(html, /<div class="ds-col d-c1 ds-spin">/);
    assert.ok(css.includes(".d-c1{--ds-spin:#2D9CDB,#8B3DFF,#22C3D6,#B9F5FF,#2D9CDB;position:relative}"));
    assert.ok(css.includes("@media (hover:hover) and (pointer:fine){.d-c1:hover{box-shadow:inset 0px 4px 0px 0px #2D9CDB,0 16px 40px color-mix(in srgb,#2D9CDB 35%,transparent)}}"), "the card keeps its colored top line under the glow");
    assert.ok(css.includes('.ds-spin::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:2.5px;background:conic-gradient(from var(--ds-a),var(--ds-spin))'));
    assert.ok(css.includes("@media (prefers-reduced-motion:no-preference){.ds-spin::after{animation:ds-hv-spin 2.6s linear infinite}@keyframes ds-hv-spin{to{--ds-a:360deg}}}"));
    assert.ok(css.includes("@media (hover:hover) and (pointer:fine){.ds-spin:hover::after{opacity:1}}"));
    assert.ok(css.includes('@property --ds-a{syntax:"<angle>";inherits:false;initial-value:0deg}'));
  });

  test("its shared look once a page however many cards; no colors set: the Brand kit's", () => {
    const d = doc([{ id: "s1", columns: ["a", "b", "c"].map((id) => ({ id, style: { base: CARD, hoverSpin: {} }, widgets: [] })) }]);
    const { css } = out(d);
    assert.equal(css.split("@property --ds-a").length - 1, 1);
    assert.ok(css.includes("--ds-spin:#2D9CDB,var(--ds-primary),var(--ds-accent),#2D9CDB"));
    assert.equal(hoverCss(".x", { base: CARD }).keyframe, undefined, "not set: nothing");
  });

  test("the panel and the stored value", () => {
    const site = normalizeSite({ schema: "ia-design-site", version: 1, id: "x", name: "x", pages: [doc([{ id: "s1", columns: [{ id: "c1", widgets: [] }] }])] });
    let s = ops.setStyleMeta(site, 0, "c1", { hoverSpin: { colors: [UV, "", ""] } });
    assert.deepEqual(s.pages[0].sections[0].columns[0].style.hoverSpin, { colors: [UV] });
    s = ops.setStyleMeta(s, 0, "c1", { hoverSpin: null });
    assert.equal(s.pages[0].sections[0].columns[0].style, undefined);
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.ok(src.includes('<Group title="Spinning gradient border" testId="ds-hover-spin">'));
  });
});
