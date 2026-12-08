// Hotfix 8 Dec 2026, found on IA Game Lab's live site (gamelab.idasites.com):
//  D-STATIC-SITE-STICKY-HEADER-SEE-THROUGH: a sticky header with no "background once stuck" was transparent, so the
//    page's words ran behind the logo and the menu while scrolling. The stuck band now has the page's background.
//  D-STATIC-SITE-OUTLINE-BUTTON-ON-BAND: on a band with its own text colour (white on the Bold look's green-to-brown
//    banner) the outline "Call us" button was drawn in the brand green and could not be read; it now takes the band's colour.
import test from "node:test";
import assert from "node:assert/strict";
import { compilePage } from "../src/design/compile.ts";
import { normalizeDoc } from "../src/design/schema.ts";
import { readFileSync } from "node:fs";

const allCss = (p) => p.criticalCss + p.css;

test("a sticky header band has the page's background", () => {
  const src = readFileSync(new URL("../src/design/compile.ts", import.meta.url), "utf8");
  assert.match(src, /"\.ds-stick\{position:sticky;top:0;z-index:40;background:var\(--ds-bg\)\}"/);
});

test("outline and text-only buttons on a band with its own text colour take that colour", () => {
  const doc = {
    id: "p", title: "T", mode: "page", sections: [{
      id: "cta", style: { base: { background: "#1E5B45", color: "#FFFFFF" } },
      columns: [{ id: "c", widgets: [{ id: "b", type: "buttons", content: { items: [{ label: "Go", link: { href: "/contact/" }, variant: "primary" }, { label: "Call us", link: { href: "tel:5555550100" }, variant: "outline" }] } }] }],
    }, {
      id: "plain", columns: [{ id: "c2", widgets: [{ id: "b2", type: "buttons", content: { items: [{ label: "More", link: { href: "/about/" }, variant: "outline" }] } }] }],
    }],
  };
  const css = allCss(compilePage(normalizeDoc(doc)));
  assert.match(css, /\.d-cta \.ds-btn:where\(\.ds-outline,\.ds-ghost\)\{color:inherit;border-color:currentColor\}/);
  assert.doesNotMatch(css, /\.d-plain \.ds-btn:where/);
});
