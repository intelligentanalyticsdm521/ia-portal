// test/design-ambient-ia-quiet-effects.test.mjs: Intelligent Analytics' quiet effects as Website Studio settings
// anyone can use (15 Nov 2026). Brandon, on MOCKUP_IA_SUBTLE_EFFECTS_2026-11-15 (artifact 3jwaH2GtGcg1wwuzUT5qBL v4):
// "ahhh ok this is super super super subtle and I really like it like this. 1,2,4,5,6. I like the button sheen."
//
//   1 Moving light       Advanced > Motion effects > Ambient effect > Moving light (the section's Glows on a blurred layer)
//   2 Underline draws in Content > Highlight > Underline draws in (once, when the page opens)
//   4 Steps glow in turn Ambient effect > Ring, with Start after (s) 0, 1.5, 3, 4.5 on the numbers
//   5 Button sheen       Ambient effect > Sheen
//   6 Cards lift         Style > Hover (exists): tested here only for the mockup's values
//
// Every value below is the mockup's own CSS (Subtle is the approved look). Existing designs' bytes:
// test/design-output-pinned.test.mjs.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { ambientCss, ambientParts, AMBIENT_KEYFRAMES, hoverCss } from "../src/design/tokens.ts";
import { effectCosts } from "../src/design/effects.ts";
import { ambientPick } from "../src/design/ambientEffects.ts";
import * as ops from "../src/design/editOps.ts";

const RM = "@media (prefers-reduced-motion:no-preference){";
const doc = (sections) => normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "T", theme: { skin: "signal", scheme: "light", preset: "classic" }, sections });
const cssOf = (d) => { const p = compilePage(d, { pagePath: "/" }); return p.criticalCss + p.css; };
const htmlOf = (d) => compilePage(d, { pagePath: "/" }).html;

// The mockup's hero lights (.hero .glow) and the call box's orange light, as Style > Background > Glows.
const HERO = {
  gradient: { from: "#FFFFFF", to: "#F7F4F1", angle: 180 },
  glows: [
    { color: "rgba(171,223,241,.85)", x: 22, y: 38, width: 460, height: 320, fade: 68 },
    { color: "rgba(12,74,96,.22)", x: 40, y: 60, width: 420, height: 300, fade: 70 },
    { color: "rgba(239,108,51,.32)", x: 52, y: 88, width: 360, height: 260, fade: 70 },
  ],
};
const MOCKUP_HERO_LIGHT = "radial-gradient(460px 320px at 22% 38%,rgba(171,223,241,.85),transparent 68%),radial-gradient(420px 300px at 40% 60%,rgba(12,74,96,.22),transparent 70%),radial-gradient(360px 260px at 52% 88%,rgba(239,108,51,.32),transparent 70%)";

describe("1. Moving light: the section's Glows, softened, drift behind what it holds", () => {
  test("Subtle is the mockup: blur 8px on a layer inset -15%, 10 s ease-in-out infinite alternate, the same three lights", () => {
    const r = ambientCss(".d-hero", { base: HERO, ambient: { name: "light", strength: "subtle" } });
    assert.equal(r.keyframe, "am-light");
    assert.equal(r.css, `${RM}.d-hero{position:relative;isolation:isolate;overflow:hidden;overflow:clip;background-image:linear-gradient(180deg,#FFFFFF,#F7F4F1)}`
      + `.d-hero::before{content:"";position:absolute;inset:-15%;z-index:-1;pointer-events:none;filter:blur(8px);background:${MOCKUP_HERO_LIGHT};animation:ds-am-light 10s ease-in-out infinite alternate}}`);
    assert.equal(AMBIENT_KEYFRAMES["am-light"], "@keyframes ds-am-light{0%{transform:translate(-12%,-6%) scale(1)}50%{transform:translate(8%,4%) scale(1.08)}100%{transform:translate(16%,-8%) scale(1)}}");
    assert.equal(ambientParts({ base: HERO, ambient: { name: "light", strength: "bold" } }).anim, "ds-am-light 6s ease-in-out infinite alternate", "Bold is quicker");
  });

  test("the glows leave the element's own background while it plays (the gradient stays); with no gradient, none", () => {
    const p = ambientParts({ base: { background: "#0C4A60", glows: [{ color: "rgba(239,108,51,.40)", x: 93, y: 87, width: 320, height: 240, fade: 70 }] }, ambient: { name: "light" } });
    assert.ok(p.decls.includes("background-image:none"));
    assert.match(p.layer.decls.at(-1), /^background:radial-gradient\(320px 240px at 93% 87%,rgba\(239,108,51,\.40\),transparent 70%\)$/);
  });

  test("nothing to play without Glows; its own position is kept", () => {
    assert.equal(ambientParts({ base: { gradient: HERO.gradient }, ambient: { name: "light" } }), null);
    assert.equal(ambientCss(".d-x", { base: { background: "#fff" }, ambient: { name: "light" } }), null);
    assert.equal(ambientParts({ base: { ...HERO, position: "sticky" }, ambient: { name: "light" } }).decls.includes("position:relative"), false);
  });

  test("on a page: inside the reduced-motion guard, keyframes once, the section's own glows still written for reduced motion", () => {
    const css = cssOf(doc([{ id: "hero", style: { base: HERO, ambient: { name: "light", strength: "subtle" } }, columns: [{ id: "c1", widgets: [{ id: "h", type: "heading", content: { text: "Hi" } }] }] }]));
    assert.ok(css.includes(`${RM}.d-hero{position:relative;`), "the light is behind the guard");
    assert.equal(css.split("@keyframes ds-am-light").length - 1, 1);
    assert.match(css, /\.d-hero\{[^}]*background-image:radial-gradient\(460px 320px at 22% 38%/, "still the glows for people who ask for less motion");
  });
});

describe("4. Ring, with Start after (s): the steps glow in turn", () => {
  test("Subtle is the mockup: a 2px ring at 45% of the color, 4px outside, 6 s ease-out; its keyframes as the mockup", () => {
    const r = ambientCss(".d-n1", { base: { background: "#EEF4F6", radius: 999 }, ambient: { name: "ring", strength: "subtle", color: "#EF6C33" } });
    assert.equal(r.css, `${RM}.d-n1{position:relative}.d-n1::after{content:"";position:absolute;inset:-4px;border-radius:inherit;border:2px solid color-mix(in srgb,#EF6C33 45%,transparent);opacity:0;pointer-events:none;animation:ds-am-ring 6s ease-out infinite}}`);
    assert.equal(AMBIENT_KEYFRAMES["am-ring"], "@keyframes ds-am-ring{0%{opacity:.9;transform:scale(.85)}35%{opacity:0;transform:scale(1.35)}100%{opacity:0}}");
  });

  test("Start after (s) 0, 1.5, 3, 4.5: the mockup's delays on steps 1 to 4", () => {
    const anims = [undefined, 1.5, 3, 4.5].map((delay) => ambientParts({ ambient: { name: "ring", color: "#EF6C33", ...(delay ? { delay } : {}) } }).anim);
    assert.deepEqual(anims, ["ds-am-ring 6s ease-out infinite", "ds-am-ring 6s ease-out 1.5s infinite", "ds-am-ring 6s ease-out 3s infinite", "ds-am-ring 6s ease-out 4.5s infinite"]);
    assert.equal(ambientParts({ base: { boxShadow: { x: 0, y: 2, blur: 8, color: "#000" } }, ambient: { name: "glow", delay: 2 } }).anim, "ds-am-glow-subtle 8s ease-in-out 2s infinite", "any effect can start after");
    assert.equal(ambientParts({ ambient: { name: "float", delay: 99 } }).anim, "ds-am-float-subtle 10s ease-in-out 30s infinite", "at most 30 s");
    assert.equal(ambientParts({ ambient: { name: "float", delay: 0 } }).anim, "ds-am-float-subtle 10s ease-in-out infinite", "0 writes nothing");
  });

  test("its color: the one picked, else its Border color, else the action color; Bold is a stronger ring", () => {
    assert.match(ambientParts({ base: { border: { width: 1, color: "#0C4A60" } }, ambient: { name: "ring" } }).layer.decls.join(";"), /#0C4A60 45%/);
    assert.match(ambientParts({ ambient: { name: "ring" } }).layer.decls.join(";"), /var\(--ds-action\) 45%/);
    assert.match(ambientParts({ ambient: { name: "ring", strength: "bold" } }).layer.decls.join(";"), /border:3px solid color-mix\(in srgb,var\(--ds-action\) 70%,transparent\)/);
  });
});

describe("5. Sheen: a light sweeps across a button now and then", () => {
  test("Subtle is the mockup: 40% wide, rgba(255,255,255,.45), 7 s ease-in-out, holds for 70% then sweeps -60% to 130%", () => {
    const r = ambientCss(".d-b", { base: { background: "#EF6C33" }, ambient: { name: "sheen", strength: "subtle" } });
    assert.equal(r.css, `${RM}.d-b{position:relative;overflow:hidden}.d-b::after{content:"";position:absolute;top:0;bottom:0;left:0;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:translateX(-150%);pointer-events:none;animation:ds-am-sheen 7s ease-in-out infinite}}`);
    // translateX is a share of the band's own width (40%): -150% of 40% is the mockup's left:-60%, 325% of 40% its 130%.
    assert.equal(AMBIENT_KEYFRAMES["am-sheen"], "@keyframes ds-am-sheen{0%,70%{transform:translateX(-150%)}100%{transform:translateX(325%)}}");
    assert.equal(Math.round(0.4 * -1.5 * 100) / 100, -0.6);
    assert.equal(Math.round(0.4 * 3.25 * 100) / 100, 1.3);
  });

  test("the button keeps its size: the band is out of the flow and is clipped to the button", () => {
    const p = ambientParts({ base: { background: "#EF6C33" }, ambient: { name: "sheen" } });
    assert.deepEqual(p.decls, ["position:relative", "overflow:hidden"]);
    for (const d of p.decls) assert.equal(/width|height|padding|margin|display|border/.test(d), false, d);
  });

  test("an entrance effect on the same button is written as always (the sheen plays on its own layer)", () => {
    const r = ambientCss(".d-b", { base: { background: "#EF6C33" }, animation: { name: "rise", trigger: "load", duration: 600 }, ambient: { name: "sheen" } });
    assert.ok(r.css.endsWith("@media (prefers-reduced-motion:no-preference){.d-b{animation:ds-rise 600ms ease-out 0ms both}}"));
  });
});

describe("the three layered effects on a page", () => {
  test("they cost no load time, never move the layout, and do not repaint (transform and opacity on their own layer)", () => {
    const d = doc([{ id: "s1", style: { base: HERO, ambient: { name: "light" } }, columns: [{ id: "c1", widgets: [
      { id: "n1", type: "text", content: { body: "<p>1</p>" }, style: { ambient: { name: "ring", color: "#EF6C33", delay: 1.5 } } },
      { id: "b1", type: "button", content: { label: "Book a call" }, style: { base: { background: "#EF6C33" }, ambient: { name: "sheen" } } },
    ] }] }]);
    const costs = effectCosts(d, compilePage(d, { pagePath: "/" })).filter((c) => c.ambient);
    assert.deepEqual(costs.map((c) => [c.id, c.repaints, c.lcpMs, c.shift]), [["s1", false, 0, false], ["n1", false, 0, false], ["b1", false, 0, false]]);
    assert.match(costs[0].what, /Moving light \(subtle\)/);
    const css = cssOf(d);
    for (const k of ["am-light", "am-ring", "am-sheen"]) assert.equal(css.split(`@keyframes ds-${k}{`).length - 1, 1, k);
  });

  test("setAmbient stores Start after and the Ring color only when set; a new pick keeps them", () => {
    const site = { schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [], pages: [doc([{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "n1", type: "text", content: { body: "<p>1</p>" } }] }] }])] };
    let s = ops.setAmbient(site, 0, "n1", { name: "ring", strength: "subtle", delay: 1.5, color: "#EF6C33" });
    assert.deepEqual(s.pages[0].sections[0].columns[0].widgets[0].style.ambient, { name: "ring", strength: "subtle", delay: 1.5, color: "#EF6C33" });
    s = ops.setAmbient(s, 0, "n1", { name: "ring", strength: "subtle", delay: undefined, color: undefined });
    assert.deepEqual(s.pages[0].sections[0].columns[0].widgets[0].style.ambient, { name: "ring", strength: "subtle" }, "cleared fields leave nothing behind");
    assert.deepEqual(ambientPick("sheen", { name: "ring", strength: "bold", delay: 3, color: "#EF6C33" }), { name: "sheen", strength: "bold", delay: 3, color: "#EF6C33" });
  });

  test("the panel: Start after (s) and Ring color sit under Strength in Motion effects", () => {
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    const motion = src.slice(src.indexOf('<Group title="Motion effects"'), src.indexOf('<Group title="Attributes"'));
    assert.ok(motion.indexOf("Strength") < motion.indexOf("Start after (s)"));
    assert.match(motion, /\{ambientFields\(ambient\)\.delay && <div data-testid="ds-ambient-delay"><NumberIn label="Start after \(s\)"/);
    // The label is a Ring's color or a Glow pulse's ring (15 Nov 2026): design/ambientEffects.ts ambientColorLabel.
    assert.match(motion, /\{ambientFields\(ambient\)\.color && <div data-testid="ds-ambient-color"><ColorPick label=\{ambientColorLabel\(ambient!\.name\)\}/);
  });
});

describe("2. Heading > Highlight > Underline draws in", () => {
  const head = (options) => ({ id: "h1", type: "heading", content: { text: "Build your business with Intelligent Analytics.", highlight: "Intelligent Analytics." }, options: { level: "h1", ...options } });
  const page = (options) => doc([{ id: "s1", columns: [{ id: "c1", widgets: [head(options)] }] }]);

  test("Two colors: a 3px line in the last color under the last word, from the left, 1.1 s after .5 s, the mockup's curve, once", () => {
    const d = page({ hlLook: "split", hlFrom: "#0C4A60", hlTo: "#EF6C33", hlLine: "own", hlDraw: true });
    const html = htmlOf(d), css = cssOf(d);
    assert.match(html, /<span class="ds-hl ds-hl-c ds-hl-s ds-hl-own ds-hl-d">Intelligent <span class="ds-hl-l">Analytics\.<\/span><\/span>/);
    assert.ok(css.includes(`${RM}.ds-h .ds-hl-d .ds-hl-l{position:relative}.ds-h .ds-hl-d .ds-hl-l::after{content:"";position:absolute;left:0;right:6%;bottom:-2px;height:3px;border-radius:2px;background:var(--ds-hl);transform:scaleX(0);transform-origin:left;pointer-events:none;animation:ds-hl-draw 1.1s .5s cubic-bezier(.2,.7,.2,1) forwards}.ds-h .ds-hl-d.ds-hl-s .ds-hl-l::after{background:var(--ds-hl2)}.ds-h .ds-hl-d.ds-hl-g .ds-hl-l{background-image:var(--ds-hl);-webkit-background-clip:text;background-clip:text;-webkit-box-decoration-break:clone;box-decoration-break:clone}@keyframes ds-hl-draw{to{transform:scaleX(1)}}}`));
    assert.match(css, /--ds-hl2:#EF6C33/);
  });

  test("other looks: the line goes under all the highlighted words, in their color or gradient", () => {
    const html = htmlOf(page({ hlLook: "color", hlFrom: "#0C4A60", hlDraw: true }));
    assert.match(html, /<span class="ds-hl ds-hl-c ds-hl-d"><span class="ds-hl-l">Intelligent Analytics\.<\/span><\/span>/);
    // Gradient: the placed span is left out of its parent's text clip (the words vanished, clicked headless 15 Nov), so it paints them itself.
    const g = page({ hlLook: "gradient", hlFrom: "#22C3D6", hlTo: "#8B3DFF", hlDraw: true });
    assert.match(htmlOf(g), /<span class="ds-hl ds-hl-g ds-hl-d"><span class="ds-hl-l">Intelligent Analytics\.<\/span><\/span>/);
    assert.ok(cssOf(g).includes(".ds-h .ds-hl-d.ds-hl-g .ds-hl-l{background-image:var(--ds-hl);-webkit-background-clip:text;background-clip:text;"));
  });

  test("off (the default): the heading's bytes as before, and no draw CSS", () => {
    const off = page({ hlLook: "split", hlFrom: "#0C4A60", hlTo: "#EF6C33" });
    assert.equal(htmlOf(off).includes("ds-hl-d"), false);
    assert.equal(cssOf(off).includes("ds-hl-draw"), false);
    assert.equal(htmlOf(page({ hlLook: "color", hlFrom: "#0C4A60", hlDraw: false })).includes("ds-hl-l"), false);
  });
});

describe("6. Cards lift on hover: Style > Hover with the mockup's values", () => {
  test("a service tile rises 8px, its shadow deepens and its line turns Core Blue, over .25 s, only where there is a pointer", () => {
    const h = hoverCss(".d-t", { hover: { transform: { y: -8 }, boxShadow: { x: 0, y: 18, blur: 36, spread: 0, color: "rgba(11,28,36,.14)" }, border: { width: 1, color: "#0C4A60" } }, transition: 250 });
    assert.equal(h.base, ".d-t{transition:all 250ms ease}");
    assert.equal(h.raw, "@media (hover:hover){.d-t:hover{border:1px solid #0C4A60;box-shadow:0px 18px 36px 0px rgba(11,28,36,.14);transform:translate(0px,-8px)}}");
  });
});
