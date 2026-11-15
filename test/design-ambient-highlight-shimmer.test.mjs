// Shimmer on a heading's gradient Highlight (getida.ai v4 "AI on every one", Brandon 15 Nov 2026): a glint
// sweeps through the highlighted words; the box band never plays on a heading that has a Highlight.
import test from "node:test";
import assert from "node:assert/strict";
import { ambientCss } from "../src/design/tokens.ts";

test("shimmer without a Text gradient: the highlight gets the glint, the box band skips elements with a highlight", () => {
  const r = ambientCss(".d-h1", { base: {}, ambient: { name: "shimmer", strength: "bold" } });
  assert.ok(r);
  assert.match(r.css, /^@media \(prefers-reduced-motion:no-preference\)\{/);
  assert.match(r.css, /\.d-h1 \.ds-hl-g\{background-image:linear-gradient\(100deg,transparent 40%,rgba\(255,255,255,\.6\) 50%,transparent 60%\),var\(--ds-hl\);background-size:200% 100%,100% 100%;animation:ds-am-sweep 9s linear infinite\}/);
  assert.match(r.css, /\.d-h1:not\(:has\(\.ds-hl-g\)\)\{background-image:/, "the box band only where there is no highlight");
  const s = ambientCss(".d-h1", { base: {}, ambient: { name: "shimmer", strength: "subtle" } });
  assert.match(s.css, /rgba\(255,255,255,\.3\) 50%.*ds-am-sweep 16s/);
});

test("shimmer with a Text gradient and every other effect: unchanged (no highlight rule)", () => {
  const tg = ambientCss(".x", { base: { textGradient: { from: "#22C3D6", to: "#8B3DFF", angle: 90 } }, ambient: { name: "shimmer", strength: "bold" } });
  assert.doesNotMatch(tg.css, /ds-hl-g/);
  for (const name of ["glow", "float"]) assert.doesNotMatch(ambientCss(".x", { base: {}, ambient: { name, strength: "bold" } }).css, /ds-hl-g/, name);
});
