// A link inside text (and inside a Tabs panel, which holds its content in .ds-t) takes the action color;
// a button there keeps its own colors. getida.ai Pricing > FORGE, 15 Nov 2026: the "Custom builds with our
// sister company" button drew dark words on its dark fill, because `.ds-t a` outranked the button's own color.
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";

test("text links take the action color; a button never does", () => {
  const css = WIDGETS.text?.css ?? Object.values(WIDGETS).map((w) => w.css || "").join("");
  assert.match(css, /\.ds-t a:not\(\.ds-btn\)\{color:var\(--ds-action\)\}/);
  assert.doesNotMatch(css, /\.ds-t a\{color/, "never a rule that reaches buttons inside text");
});

test("a compiled page with text and a button carries the button-safe rule", () => {
  const d = normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "P", theme: { skin: "dispatch", scheme: "light", preset: "classic" }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [
    { id: "x1", type: "text", content: { body: "<p>Read <a href=\"/a/\">this</a>.</p>" } },
    { id: "b1", type: "button", content: { label: "Go", link: { href: "/x/" } }, style: { base: { background: "#0C4A60", color: "#FFFFFF" } } },
  ] }] }] });
  const p = compilePage(d, { pagePath: "/" });
  const css = p.css + (p.criticalCss || "");
  assert.match(css, /\.ds-t a:not\(\.ds-btn\)\{color:var\(--ds-action\)\}/);
  assert.doesNotMatch(css, /\.ds-t a\{color/);
});
