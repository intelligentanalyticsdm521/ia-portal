// test/design-getida-g7-radial-backgrounds.test.mjs: G7 (getida.ai design calls, Brandon 12 Nov 2026,
// "Build radial backgrounds first"). The approved mockup's dark bands have radial purple and aqua
// glows over Midnight; the builder had one straight two-color gradient per section.
//   Style > Background > Gradient type Linear | Radial (center across/down), an optional color
//   between, and Glows (up to 4 soft round lights over the color or gradient, first on top).
// Older designs: a two-color linear gradient compiles byte for byte as before.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { declarations, glowLayer, gradientLayer } from "../src/design/tokens.ts";

const page = (style) => ({ schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "dark", preset: "simple" },
  sections: [{ id: "band", style: { base: style }, columns: [{ id: "c", widgets: [{ id: "h", type: "heading", content: { text: "Hi" } }] }] }] });
const site = (style) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "dark", preset: "simple" }, header: [], footer: [], pages: [page(style)] });
const css = (style) => { const s = site(style); const p = compilePage(s.pages[0], { site: s }); return p.criticalCss + p.css; };

// The mockup's .dark band (walks/MOCKUP_IDA_WEBSITE_v2_2026-11-10.html line 48).
const MOCKUP_DARK = {
  background: "#0F1630",
  glows: [
    { color: "rgba(139,61,255,.34)", x: 82, y: 18, width: 900, height: 460, fade: 62 },
    { color: "rgba(34,195,214,.16)", x: 10, y: 95, width: 700, height: 400, fade: 60 },
  ],
};

describe("G7: an older two-color gradient keeps its bytes", () => {
  test("linear, two colors, no type: exactly the rule it always was", () => {
    assert.deepEqual(declarations({ gradient: { from: "#111111", to: "#222222", angle: 210 } }), ["background-image:linear-gradient(210deg,#111111,#222222)"]);
    assert.deepEqual(declarations({ gradient: { from: "@action", to: "@brand-accent" } }), ["background-image:linear-gradient(180deg,var(--ds-action),var(--ds-brand-accent))"]);
  });
  test("no gradient and no glows: no background-image at all", () => {
    assert.ok(!declarations({ background: "#000" }).some((d) => d.startsWith("background-image")));
    assert.ok(!declarations({ background: "#000", glows: [] }).some((d) => d.startsWith("background-image")));
  });
});

describe("G7: radial gradients", () => {
  test("radial from a center point, with a color between", () => {
    assert.equal(gradientLayer({ type: "radial", from: "#8B3DFF", via: "#22C3D6", to: "#0F1630", at: { x: 82, y: 18 } }), "radial-gradient(circle at 82% 18%,#8B3DFF,#22C3D6,#0F1630)");
    assert.equal(gradientLayer({ type: "radial", from: "#fff", to: "#000" }), "radial-gradient(circle at 50% 50%,#fff,#000)", "centered by default");
  });
  test("linear with a color between (the mockup's three-stop gradient)", () => {
    assert.equal(gradientLayer({ from: "#B9F5FF", via: "#22C3D6", to: "#8B3DFF", angle: 90 }), "linear-gradient(90deg,#B9F5FF,#22C3D6,#8B3DFF)");
  });
  test("an unsafe color writes nothing", () => {
    assert.equal(gradientLayer({ type: "radial", from: "red;}body{x:y", to: "#000" }), "");
    assert.equal(glowLayer({ color: "url(x)", x: 1, y: 1, width: 10 }), "");
  });
});

describe("G7: glows over the background", () => {
  test("the mockup's dark band, layer for layer", () => {
    assert.deepEqual(declarations(MOCKUP_DARK), [
      "background-color:#0F1630",
      "background-image:radial-gradient(900px 460px at 82% 18%,rgba(139,61,255,.34),transparent 62%),radial-gradient(700px 400px at 10% 95%,rgba(34,195,214,.16),transparent 60%)",
    ]);
  });
  test("glows sit over a gradient: one background-image, glows first", () => {
    const d = declarations({ glows: [{ color: "#fff", x: 50, y: 0, width: 300 }], gradient: { from: "#000", to: "#111", angle: 90 } });
    assert.deepEqual(d.filter((x) => x.startsWith("background-image")), ["background-image:radial-gradient(300px 300px at 50% 0%,#fff,transparent 60%),linear-gradient(90deg,#000,#111)"]);
  });
  test("strength mixes the color with clear; a theme color works", () => {
    assert.equal(glowLayer({ color: "@action", x: 20, y: 30, width: 800, height: 400, fade: 70, strength: 35 }), "radial-gradient(800px 400px at 20% 30%,color-mix(in srgb,var(--ds-action) 35%,transparent),transparent 70%)");
  });
  test("numbers are kept in range and at most 4 glows are drawn", () => {
    assert.equal(glowLayer({ color: "#fff", x: 140, y: -5, width: 1, fade: 300 }), "radial-gradient(20px 20px at 100% 0%,#fff,transparent 100%)");
    const five = Array.from({ length: 5 }, (_, i) => ({ color: "#fff", x: i, y: 0, width: 100 }));
    assert.equal(declarations({ glows: five })[0].split("radial-gradient(").length - 1, 4);
  });
  test("a section with glows publishes them (the page's CSS)", () => {
    const all = css(MOCKUP_DARK);
    assert.ok(all.includes("radial-gradient(900px 460px at 82% 18%,rgba(139,61,255,.34),transparent 62%),radial-gradient(700px 400px at 10% 95%"));
    const out = compileSite(site(MOCKUP_DARK));
    assert.ok(out.files["index.html"].includes("radial-gradient(900px 460px at 82% 18%"), "in the published file");
  });
});

test("G7: the right panel offers Linear/Radial, a color between, and Glows", () => {
  const src = fs.readFileSync(new URL("../src/design/ui/StyleControls.tsx", import.meta.url), "utf8");
  for (const s of ['"Gradient type"', '"Linear"', '"Radial"', "Gradient: color between (optional)", "Center across (%)", "+ Add a glow", "Remove glow", "Fades out by (%)", "Strength (%)"]) assert.ok(src.includes(s), s);
});
