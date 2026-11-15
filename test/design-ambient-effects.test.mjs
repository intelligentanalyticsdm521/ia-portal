// test/design-ambient-effects.test.mjs: Motion effects > Ambient effect (15 Nov 2026). Brandon, on
// getida.ai's mockup: "that cool shimmer effect, lets incorporate that in more places or different
// effects", and for a quiet-confidence site "not as bold and braggy". Five continuous effects, CSS
// only, each Subtle or Bold, stored in the shared StyleSet as `ambient: { name, strength }`.
//
// Covers: the CSS each effect writes, the reduced-motion guard, keyframes only when used, nothing
// that moves the layout, the entrance effect kept, the speed readout, the edit op, the panel's
// rules (Strength only once an effect is chosen), and that the other compilers leave it alone.
// Existing designs' bytes: test/design-output-pinned.test.mjs.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { ambientCss, ambientParts, AMBIENT_KEYFRAMES, AMBIENT_LAYERED, AMBIENT_NAMES } from "../src/design/tokens.ts";
import { effectCosts } from "../src/design/effects.ts";
import { AMBIENT_EFFECTS, AMBIENT_STRENGTHS, ambientFields, ambientHelp, ambientPick } from "../src/design/ambientEffects.ts";
import * as ops from "../src/design/editOps.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { compileCanvas } from "../src/design/canvas.ts";
import { flyerSample } from "../src/design/samples/canvas.ts";

const doc = (widgets, extra = {}) => normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "T", theme: { skin: "signal", scheme: "dark", preset: "simple" }, sections: [{ id: "s1", columns: [{ id: "c1", widgets }] }], ...extra });
const cssOf = (d) => { const p = compilePage(d, { pagePath: "/" }); return p.criticalCss + p.css; };

// The looks each effect plays on: a getida.ai headline, a pricing card, a dark band.
const HEADLINE = { color: "#fff", textGradient: { from: "#22C3D6", to: "#8B3DFF", angle: 90 } };
const CARD = { background: "#0F1630", radius: 16, border: { width: 1, color: "#8B3DFF" }, boxShadow: { x: 0, y: 6, blur: 22, color: "rgba(139,61,255,.45)" } };
const BAND = { background: "#0F1630", glows: [{ color: "#8B3DFF", x: 82, y: 18, width: 900, height: 460, strength: 34 }], gradient: { from: "#0F1630", to: "#0B1020", angle: 135 } };
const w = (id, base, ambient, more = {}) => ({ id, type: "heading", content: { text: "AI on every one." }, style: { base, ambient, ...more } });

/** The CSS with every `@media (prefers-reduced-motion:no-preference){...}` block taken out (balanced braces). */
function outsideNoPreference(css) {
  const open = "@media (prefers-reduced-motion:no-preference){";
  let out = "", i = 0;
  while (i < css.length) {
    const at = css.indexOf(open, i);
    if (at < 0) { out += css.slice(i); break; }
    out += css.slice(i, at);
    let depth = 1, j = at + open.length;
    while (j < css.length && depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
    i = j;
  }
  return out;
}
const withoutKeyframes = (css) => css.replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");

describe("the CSS each effect writes", () => {
  test("shimmer on words with a Text gradient: getida.ai's sliding headline gradient, bold with lighter ends", () => {
    const bold = ambientCss(".d-x", { base: HEADLINE, ambient: { name: "shimmer", strength: "bold" } });
    assert.equal(bold.keyframe, "am-sweep");
    assert.equal(bold.css, "@media (prefers-reduced-motion:no-preference){.d-x{background-image:linear-gradient(90deg,color-mix(in srgb,#22C3D6 40%,#fff),#22C3D6,#8B3DFF,color-mix(in srgb,#8B3DFF 40%,#fff),color-mix(in srgb,#22C3D6 40%,#fff));background-size:200% 100%;animation:ds-am-sweep 9s linear infinite}}");
    const subtle = ambientCss(".d-x", { base: HEADLINE, ambient: { name: "shimmer", strength: "subtle" } });
    assert.equal(subtle.css, "@media (prefers-reduced-motion:no-preference){.d-x{background-image:linear-gradient(90deg,#22C3D6,#8B3DFF,#22C3D6);background-size:200% 100%;animation:ds-am-sweep 16s linear infinite}}");
    // The words stay cut out of the gradient (the element's own rule), so the shimmer is the words.
    const css = cssOf(doc([w("hx", HEADLINE, { name: "shimmer", strength: "bold" })]));
    assert.match(css, /\.d-hx\{[^}]*background-clip:text/);
    assert.ok(css.includes(AMBIENT_KEYFRAMES["am-sweep"]));
  });

  test("shimmer on a box: a band of light over its own background, its glows and gradient kept underneath", () => {
    const p = ambientParts({ base: BAND, ambient: { name: "shimmer", strength: "bold" } });
    assert.equal(p.decls[0], "background-image:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.35) 50%,transparent 65%),radial-gradient(900px 460px at 82% 18%,color-mix(in srgb,#8B3DFF 34%,transparent),transparent 60%),linear-gradient(135deg,#0F1630,#0B1020)");
    assert.equal(p.decls[1], "background-size:200% 100%,100% 100%,100% 100%", "only the band moves: the other layers fill the box");
    assert.equal(p.anim, "ds-am-sweep 6s linear infinite");
    assert.match(ambientParts({ base: { background: "#fff" }, ambient: { name: "shimmer" } }).decls[0], /rgba\(255,255,255,\.14\)/, "subtle is fainter");
    assert.equal(ambientParts({ base: { background: "#fff" }, ambient: { name: "shimmer" } }).anim, "ds-am-sweep 11s linear infinite", "and slower");
  });

  test("glow pulse: the glow breathes in the box shadow's color, else the first glow's, else the brand color", () => {
    const bold = ambientParts({ base: CARD, ambient: { name: "glow", strength: "bold" } });
    assert.deepEqual(bold.decls, ["--ds-am-glow:color-mix(in srgb,rgba(139,61,255,.45) 60%,transparent)"]);
    assert.equal(bold.anim, "ds-am-glow-bold 5.5s ease-in-out infinite");
    assert.match(ambientParts({ base: BAND, ambient: { name: "glow" } }).decls[0], /#8B3DFF 35%/);
    assert.match(ambientParts({ ambient: { name: "glow" } }).decls[0], /var\(--ds-primary\) 35%/);
    assert.equal(ambientParts({ ambient: { name: "glow" } }).anim, "ds-am-glow-subtle 8s ease-in-out infinite");
    assert.equal(AMBIENT_KEYFRAMES["am-glow-bold"], "@keyframes ds-am-glow-bold{50%{box-shadow:0 0 34px 6px var(--ds-am-glow)}}");
    assert.equal(AMBIENT_KEYFRAMES["am-glow-subtle"], "@keyframes ds-am-glow-subtle{50%{box-shadow:0 0 18px 1px var(--ds-am-glow)}}");
  });

  test("float: the mockup's 10px over 7s bold, 4px over 10s subtle, moved with translate (adds to its own Transform)", () => {
    assert.equal(ambientParts({ ambient: { name: "float", strength: "bold" } }).anim, "ds-am-float-bold 7s ease-in-out infinite");
    assert.equal(ambientParts({ ambient: { name: "float" } }).anim, "ds-am-float-subtle 10s ease-in-out infinite");
    assert.equal(AMBIENT_KEYFRAMES["am-float-bold"], "@keyframes ds-am-float-bold{0%,100%{translate:0 0}50%{translate:0 -10px}}");
    assert.equal(AMBIENT_KEYFRAMES["am-float-subtle"], "@keyframes ds-am-float-subtle{0%,100%{translate:0 0}50%{translate:0 -4px}}");
    const css = cssOf(doc([w("hf", { transform: { rotate: 3 } }, { name: "float", strength: "bold" })]));
    assert.match(css, /\.d-hf\{[^}]*transform:rotate\(3deg\)/, "its own Transform is still written");
    assert.match(css, /\.d-hf\{animation:ds-am-float-bold 7s ease-in-out infinite\}/);
  });

  test("gradient drift: the background gradient and glows slowly wander; nothing when there is no gradient", () => {
    assert.deepEqual(ambientParts({ base: BAND, ambient: { name: "drift", strength: "bold" } }), { decls: ["background-size:200% 200%"], anim: "ds-am-drift 18s ease-in-out infinite alternate", keyframe: "am-drift" });
    assert.deepEqual(ambientParts({ base: BAND, ambient: { name: "drift" } }).decls, ["background-size:140% 140%"]);
    assert.equal(ambientParts({ base: BAND, ambient: { name: "drift" } }).anim, "ds-am-drift 32s ease-in-out infinite alternate");
    assert.ok(ambientParts({ base: HEADLINE, ambient: { name: "drift" } }), "a Text gradient drifts too");
    assert.equal(ambientParts({ base: { background: "#fff" }, ambient: { name: "drift" } }), null);
    assert.equal(ambientCss(".d-x", { base: { background: "#fff" }, ambient: { name: "drift" } }), null);
  });

  test("border shine: a light runs along the border over its color; the fill is painted inside the border", () => {
    const p = ambientParts({ base: CARD, ambient: { name: "shine", strength: "bold" } });
    assert.deepEqual(p.decls, [
      "border-color:transparent",
      "background-image:linear-gradient(#0F1630,#0F1630),linear-gradient(100deg,transparent 40%,rgba(255,255,255,.9) 50%,transparent 60%),linear-gradient(#8B3DFF,#8B3DFF)",
      "background-origin:padding-box,border-box,border-box",
      "background-clip:padding-box,border-box,border-box",
      "background-size:100% 100%,200% 100%,100% 100%",
    ]);
    assert.equal(p.anim, "ds-am-sweep 4s linear infinite");
    assert.match(ambientParts({ base: CARD, ambient: { name: "shine" } }).decls[1], /rgba\(255,255,255,\.45\)/);
    assert.equal(ambientParts({ base: CARD, ambient: { name: "shine" } }).anim, "ds-am-sweep 8s linear infinite");
    // Nothing to run along, or nothing to paint inside: nothing written (never a fill it did not have).
    assert.equal(ambientParts({ base: { background: "#fff" }, ambient: { name: "shine" } }), null, "no border");
    assert.equal(ambientParts({ base: { border: { width: 1, color: "#000" } }, ambient: { name: "shine" } }), null, "no fill");
    assert.equal(ambientParts({ base: { ...CARD, border: { width: 2, color: "#000", style: "dashed" } }, ambient: { name: "shine" } }), null, "not solid");
  });

  test("an unknown name writes nothing", () => {
    assert.equal(ambientCss(".d-x", { base: CARD, ambient: { name: "sparkle" } }), null);
    assert.equal(cssOf(doc([w("hu", CARD, { name: "sparkle" })])).includes("ds-am-"), false);
  });
});

describe("motion rules", () => {
  // Aurora (15 Nov 2026) plays on a section or a column, never a widget: test/design-getida-bold-effects.test.mjs.
  const ALL = AMBIENT_NAMES.filter((n) => n !== "aurora").flatMap((name) => ["subtle", "bold"].map((strength) => ({ name, strength })));
  const looks = { shimmer: HEADLINE, glow: CARD, float: CARD, drift: BAND, shine: CARD, light: BAND, ring: CARD, sheen: CARD };

  test("every effect, both strengths, plays only without reduced motion", () => {
    const widgets = ALL.map((a, i) => w(`a${i}`, looks[a.name], a));
    widgets.push(w("box", BAND, { name: "shimmer", strength: "bold" }));
    const css = cssOf(doc(widgets));
    const outside = withoutKeyframes(outsideNoPreference(css));
    assert.equal(/ds-am-|--ds-am-glow|background-size:200%|background-size:140%|border-color:transparent/.test(outside), false, "nothing of an ambient effect outside the no-preference block");
    for (let i = 0; i < ALL.length; i++) assert.match(css, new RegExp(`@media \\(prefers-reduced-motion:no-preference\\)\\{\\.d-a${i}\\{`), `a${i} is inside the guard`);
  });

  test("never moves the layout: only paint properties and translate, in the rules and in the keyframes", () => {
    const LAYOUT = /(^|[;{])\s*(width|height|min-|max-|margin|padding|top|left|right|bottom|inset|display|position|flex|grid|font-size|line-height|border-width|border:|border-(top|right|bottom|left)|transform)\s*:/;
    for (const a of ALL) {
      const r = ambientCss(".d-x", { base: looks[a.name], ambient: a });
      assert.ok(r, `${a.name} ${a.strength} writes CSS on its look`);
      if (AMBIENT_LAYERED.has(a.name)) {
        // Moving light, Ring, Sheen (15 Nov 2026): the element only gets a place for its layer (position:relative, no
        // offsets, so it does not move) and a clip; the layer is out of the flow (position:absolute), so nothing moves.
        const p = ambientParts({ base: looks[a.name], ambient: a });
        for (const d of p.decls) assert.ok(/^(position:relative|isolation:isolate|overflow:(hidden|clip)|background-image:.*)$/.test(d), `${a.name}: the element gets ${d}`);
        assert.ok(p.layer.decls.includes("position:absolute") && p.layer.decls.includes("pointer-events:none"), `${a.name}: the layer is out of the flow and never takes a click`);
        continue;
      }
      assert.equal(LAYOUT.test(r.css), false, `${a.name} ${a.strength}: ${r.css}`);
    }
    for (const [k, kf] of Object.entries(AMBIENT_KEYFRAMES)) {
      // The Spinning gradient border's shared look (15 Nov 2026) is more than keyframes: its own test checks it.
      if (k === "hv-spin") continue;
      const props = [...kf.matchAll(/[{;]([a-z-]+):/g)].map((m) => m[1]);
      const layered = ["am-light", "am-ring", "am-sheen", "am-aurora"].includes(k);
      for (const p of props) assert.ok((layered ? ["transform", "opacity"] : ["translate", "box-shadow", "background-position"]).includes(p), `${k} animates ${p}`);
    }
  });

  test("keyframes are written only when used, once each, and only the ones used", () => {
    assert.equal(cssOf(doc([w("h", HEADLINE, undefined)])).includes("ds-am-"), false, "no ambient effect, no ambient CSS");
    const css = cssOf(doc([w("f1", CARD, { name: "float" }), w("f2", CARD, { name: "float" })]));
    assert.equal(css.split("@keyframes ds-am-float-subtle").length - 1, 1, "once for two floats");
    for (const k of Object.keys(AMBIENT_KEYFRAMES)) if (k !== "am-float-subtle") assert.equal(css.includes(`@keyframes ds-${k}{`), false, `${k} not written`);
    const both = cssOf(doc([w("g", CARD, { name: "glow", strength: "bold" }), w("d", BAND, { name: "drift" })]));
    assert.ok(both.includes("@keyframes ds-am-drift{") && both.includes("@keyframes ds-am-glow-bold{"));
    assert.equal(both.includes("ds-am-glow-subtle"), false);
  });

  test("with an entrance effect: one animation list, the entrance first, so neither cancels the other", () => {
    const load = ambientCss(".d-x", { base: CARD, animation: { name: "rise", trigger: "load", duration: 600, delay: 200 }, ambient: { name: "float", strength: "bold" } });
    assert.equal(load.css, "@media (prefers-reduced-motion:no-preference){.d-x{animation:ds-rise 600ms ease-out 200ms both,ds-am-float-bold 7s ease-in-out infinite}}");
    const scroll = ambientCss(".d-x", { base: CARD, animation: { name: "fade", trigger: "scroll", duration: 1000 }, ambient: { name: "glow" } });
    assert.equal(scroll.css, "@media (prefers-reduced-motion:no-preference){.d-x{--ds-am-glow:color-mix(in srgb,rgba(139,61,255,.45) 35%,transparent);animation:ds-am-glow-subtle 8s ease-in-out infinite}@supports (animation-timeline:view()){.d-x{animation:ds-fade linear both,ds-am-glow-subtle 8s ease-in-out infinite;animation-timeline:view(),auto;animation-range:entry 0% cover 50%,normal}}}");
    const css = cssOf(doc([w("e", CARD, { name: "float" }, { animation: { name: "rise", trigger: "load" } })]));
    assert.ok(css.includes("@keyframes ds-rise{") && css.includes("@keyframes ds-am-float-subtle{"), "both keyframes written");
    assert.equal((css.match(/\.d-e\{animation:/g) || []).length, 1, "one animation rule for the element");
  });
});

describe("the speed readout", () => {
  test("an ambient effect costs a few hundred bytes, no first-paint wait, no shift; all but Float repaint", () => {
    const d = doc([w("s", HEADLINE, { name: "shimmer", strength: "bold" }), w("f", CARD, { name: "float" }), w("n", { background: "#fff" }, { name: "drift" })]);
    const costs = effectCosts(d, compilePage(d, { pagePath: "/" })).filter((c) => c.ambient);
    assert.deepEqual(costs.map((c) => c.id), ["s", "f"], "drift with nothing to play on costs nothing");
    for (const c of costs) {
      assert.equal(c.lcpMs, 0);
      assert.equal(c.shift, false);
      assert.ok(c.bytes > 0 && c.bytes < 1024, `${c.id}: ${c.bytes} bytes`);
      assert.match(c.advice, /less motion/);
    }
    assert.equal(costs[0].repaints, true);
    assert.match(costs[0].advice, /repaints while it plays/);
    assert.equal(costs[1].repaints, false);
    assert.match(costs[0].what, /Shimmer \(bold\)/);
  });
});

describe("the stored value and the panel", () => {
  const site = () => ({ schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [], pages: [doc([{ id: "h1", type: "heading", content: { text: "Hi" } }])] });

  test("setAmbient stores { name, strength } in the shared StyleSet and clears it", () => {
    let s = ops.setAmbient(site(), 0, "h1", { name: "shimmer", strength: "bold" });
    assert.deepEqual(s.pages[0].sections[0].columns[0].widgets[0].style, { ambient: { name: "shimmer", strength: "bold" } });
    s = ops.setAmbient(s, 0, "h1", { name: "glow" });
    assert.deepEqual(s.pages[0].sections[0].columns[0].widgets[0].style.ambient, { name: "glow", strength: "subtle" }, "strength is always written");
    s = ops.setAmbient(s, 0, "s1", { name: "drift", strength: "subtle" });
    assert.deepEqual(s.pages[0].sections[0].style.ambient, { name: "drift", strength: "subtle" }, "a section too");
    s = ops.setAmbient(s, 0, "h1", undefined);
    assert.equal(s.pages[0].sections[0].columns[0].widgets[0].style, undefined, "None leaves no empty style behind");
  });

  test("None plus the eight, each with one short plain help line", () => {
    assert.deepEqual(AMBIENT_EFFECTS.map(([v, t]) => [v, t]), [["", "None"], ["shimmer", "Shimmer"], ["sheen", "Sheen"], ["glow", "Glow pulse"], ["ring", "Ring"], ["float", "Float"], ["drift", "Gradient drift"], ["light", "Moving light"], ["shine", "Border shine"], ["aurora", "Aurora"]]);
    assert.deepEqual(AMBIENT_EFFECTS.slice(1).map(([v]) => v), [...AMBIENT_NAMES]);
    assert.deepEqual(AMBIENT_STRENGTHS.map(([v]) => v), ["subtle", "bold"]);
    for (const [v, t, help] of AMBIENT_EFFECTS) {
      const words = `${t} ${help}`;
      assert.equal(/—|–/.test(words), false, `${v}: no em or en dashes`);
      assert.equal(/tenant|colour|behaviour/i.test(words), false, `${v}: plain American words`);
      if (v) assert.ok(help.length > 0 && help.length <= 80 && !help.includes("\n"), `${v}: one short line`);
    }
    assert.equal(ambientHelp(""), "");
    assert.match(ambientHelp("shine"), /border/);
  });

  test("Strength shows only once an effect is chosen", () => {
    const off = { strength: false, delay: false, color: false, colors: false, dim: false };
    assert.deepEqual(ambientFields(undefined), off);
    assert.deepEqual(ambientFields({ name: "sparkle" }), off);
    // Glow pulse takes a ring color and Aurora its colors and dim (15 Nov 2026).
    for (const n of AMBIENT_NAMES) assert.deepEqual(ambientFields({ name: n }), { strength: true, delay: n !== "aurora", color: n === "ring" || n === "glow", colors: n === "aurora", dim: n === "aurora" }, n);
    assert.equal(ambientPick("", { name: "glow", strength: "bold" }), undefined, "None clears it");
    assert.deepEqual(ambientPick("float", undefined), { name: "float", strength: "subtle" }, "a first pick starts Subtle");
    assert.deepEqual(ambientPick("float", { name: "glow", strength: "bold" }), { name: "float", strength: "bold" }, "a change keeps Bold");
  });

  test("the panel: Ambient effect sits in Motion effects after the entrance effect, Strength behind the rule", () => {
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    const motion = src.indexOf('<Group title="Motion effects"');
    const end = src.indexOf('<Group title="Attributes"', motion);
    assert.ok(motion > 0 && end > motion);
    const group = src.slice(motion, end);
    assert.ok(group.indexOf("Entrance effect") < group.indexOf("Ambient effect"), "after the entrance effect");
    assert.match(group, /\{ambientFields\(ambient\)\.strength && \(\s*<label style=\{label\}>Strength/, "Strength only once an effect is chosen");
    assert.match(group, /AMBIENT_EFFECTS\.map/);
    assert.match(group, /setAmbient\(site, page, selected!, ambientPick\(e\.target\.value, ambient\)\)/);
  });
});

describe("the other compilers", () => {
  test("Email shows it still and says so", () => {
    const e = compileEmail(normalizeDoc({ schema: "ia-design", version: 1, mode: "email", id: "e", title: "E", sections: [{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "h1", type: "heading", content: { text: "Hi" }, style: { ambient: { name: "shimmer", strength: "bold" } } }] }] }] }));
    assert.equal(JSON.stringify(e).includes("ds-am-"), false);
    assert.ok(e.notes.some((n) => /Effects do not play in email/.test(n.detail ?? n.message ?? JSON.stringify(n))));
  });

  test("Canvas Studio and Media Studio pictures are still pictures: an ambient effect changes nothing in them", () => {
    const s = flyerSample("Briarwood");
    const d = s.pages[0];
    const before = compileCanvas(d).svg;
    const withAmbient = { ...d, sections: d.sections.map((sec) => ({ ...sec, columns: sec.columns.map((c) => ({ ...c, widgets: c.widgets.map((x) => ({ ...x, style: { ...(x.style ?? {}), ambient: { name: "float", strength: "bold" } } })) })) })) };
    assert.equal(compileCanvas(withAmbient).svg, before);
  });
});
