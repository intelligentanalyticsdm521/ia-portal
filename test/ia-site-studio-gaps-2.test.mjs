// test/ia-site-studio-gaps-2.test.mjs: Website Studio gaps between the new Intelligent Analytics
// website and Brandon's approved mockup (14 Nov 2026, knowledge-base/projects/BUILD_IA_SITE_2026-11-13.md
// S5 to S8). Each block fails on the code before the fix.
//   1. Buttons: a Button in a side-by-side Container is as wide as its words (it was stretched to an
//      equal share), and a button wider than its words (Width: Full) centers them (they sat on the left).
//   2. Links: an Icon list's links take the list's words (no underline unless its Words style sets one);
//      a widget or part whose Style > Decoration is set passes it to the links inside it.
//   3. Cards: an Icon box with a Link is clickable all over (the title's link covers the box).
//   4. Phone header: "On a phone" > "One row with the header's button and Menu" puts the header's
//      button (its own look) in the phone row in place of Call; Call moves to the open menu's foot.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";

const THEME = { skin: "signal", scheme: "light", preset: "simple" };
const page = (widgets) => ({ schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: THEME, sections: [{ id: "s1", columns: [{ id: "s1c", widgets }] }] });
const header = (navOptions, buttonStyle) => [{
  id: "hd", tag: "header",
  columns: [
    { id: "hlogo", widgets: [{ id: "logo", type: "site-logo", content: { image: { src: "/m.svg", alt: "IA" }, link: { href: "/" } }, style: { phone: { maxWidth: 168, maxWidthUnit: "px" } } }] },
    { id: "hnav", widgets: [
      { id: "nav", type: "nav-menu", content: { items: [{ label: "Services", link: { href: "/services/" } }] }, options: navOptions },
      { id: "ph", type: "phone-hours", content: { phone: "515-200-2100", hours: "", email: "" } },
      { id: "book", type: "button", content: { label: "Book a call", link: { href: "https://book.example.com" } }, options: { size: "s" }, style: buttonStyle ?? { base: { background: "#EF6C33", color: "#0B1C24" } } },
    ] },
  ],
}];
const compileHome = (widgets, navOptions = { phoneMenu: "screen" }, buttonStyle) => {
  const s = normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "Intelligent Analytics", theme: THEME, header: header(navOptions, buttonStyle), footer: [], pages: [page(widgets)] });
  const p = compilePage(s.pages[0], { site: s, pagePath: "/" });
  return { html: p.html, css: p.criticalCss + p.css };
};
const btn = (id, label, extra = {}) => ({ id, type: "button", content: { label, link: { href: "/x/" } }, ...extra });

describe("1. button widths (mockup .btns: each button as wide as its words; full width centers them)", () => {
  test("a Button in a side-by-side Container keeps its own width, not an equal share", () => {
    const { css } = compileHome([{ id: "box", type: "group", content: {}, options: { direction: "row" }, children: [btn("b1", "Book a call"), btn("b2", "See what we do", { options: { variant: "outline" } })] }]);
    assert.ok(css.includes(".ds-box.ds-row>*{flex:1 1 0"), "other widgets in a row still share it");
    const own = css.indexOf(".ds-box.ds-row>.ds-btn{flex:0 1 auto");
    assert.ok(own > css.indexOf(".ds-box.ds-row>*{flex:1 1 0"), "the button rule comes after the share rule and weighs as much");
  });

  test("a button wider than its words (Width: Full) centers them", () => {
    const { css } = compileHome([btn("b1", "Book a call", { style: { phone: { widthMode: "full" } } })]);
    assert.match(css, /\.ds-btn\{display:inline-flex;align-items:center;justify-content:center;/);
  });
});

describe("5. widths and heights the widgets already set (second pass, 15 Nov 2026)", () => {
  test("Width: Custom or Inline keeps that width in a side-by-side Container", () => {
    const dot = { id: "dot", type: "text", content: { body: "<p>1</p>" }, style: { base: { width: 32, widthMode: "custom" } } };
    const words = { id: "words", type: "text", content: { body: "<p>What's working</p>" } };
    const { css } = compileHome([{ id: "row", type: "group", content: {}, options: { direction: "row" }, children: [dot, words] }]);
    assert.ok(css.includes(".ds-box.ds-row>.d-dot{flex:0 0 auto;min-width:0}"));
    assert.ok(!css.includes(".ds-box.ds-row>.d-words"), "a widget with no width set still shares the row (its bytes are as before)");
  });

  test("a linked Icon box (a card) fills its column, so a stretched row of cards is one height", () => {
    const { css } = compileHome([{ id: "ib", type: "icon-box", content: { icon: "star", title: "A", body: "<p>b</p>", link: { href: "/a/" } } }]);
    assert.ok(css.includes(":where(.ds-col,.ds-box)>.ds-ib-link{flex-grow:1}"));
  });
});

describe("2. link underlines follow the style (mockup: no underline except the footer's getida.ai line)", () => {
  test("an Icon list's links take the list's words: color and decoration", () => {
    const { css } = compileHome([{ id: "il", type: "icon-list", content: { items: [{ text: "About", link: { href: "/about/" } }] } }]);
    assert.ok(css.includes(".ds-il a{color:inherit;text-decoration:inherit}"));
  });

  test("its Words style can underline them again", () => {
    const { css } = compileHome([{ id: "il", type: "icon-list", content: { items: [{ text: "Visit getida.ai", link: { href: "https://getida.ai/" } }] }, style: { parts: { text: { textDecoration: "underline" } } } }]);
    assert.ok(css.includes(".d-il li>span{text-decoration:underline}"), "the part's own rule");
  });

  test("a Text widget with Style > Decoration: None passes it to its links", () => {
    const { css } = compileHome([{ id: "tx", type: "text", content: { body: "<p>Home / <a href=\"/b/\">Build</a></p>" }, style: { base: { textDecoration: "none" } } }]);
    assert.ok(css.includes(".d-tx a{text-decoration:inherit}"));
  });

  test("a part's Decoration reaches its links too (an FAQ answer's link)", () => {
    const { css } = compileHome([{ id: "fq", type: "accordion", content: { items: [{ title: "Q", body: "<p>See <a href=\"/pricing/\">Pricing</a></p>" }] }, style: { parts: { content: { textDecoration: "none" } } } }]);
    assert.ok(css.includes(".d-fq .ds-t a{text-decoration:inherit}"));
  });

  test("a Text widget with no Decoration set keeps its bytes (links underlined as before)", () => {
    const { css } = compileHome([{ id: "tx", type: "text", content: { body: "<p><a href=\"/b/\">Build</a></p>" }, style: { base: { color: "#123456" } } }]);
    assert.ok(!css.includes(".d-tx a{"), "no link rule");
  });
});

describe("3. an Icon box with a Link is clickable all over (mockup .tile)", () => {
  const ibox = (link) => ({ id: "ib", type: "icon-box", content: { icon: "star", title: "Automations", body: "<p>The repeat work.</p>", ...(link ? { link: { href: "/services/automations/" } } : {}) } });

  test("with a Link: the title's link covers the whole box", () => {
    const { html, css } = compileHome([ibox(true)]);
    assert.match(html, /<div class="ds-ib ds-ib-link"><svg[^]*<h3><a href="\/services\/automations\/">Automations<\/a><\/h3>/);
    assert.ok(css.includes(".ds-ib-link{position:relative}"));
    assert.ok(css.includes(".ds-ib-link h3>a::after{content:\"\";position:absolute;inset:0"), "the stretched link");
  });

  test("without a Link: no class, no rule (its bytes are as before)", () => {
    const { html, css } = compileHome([ibox(false)]);
    assert.ok(!html.includes("ds-ib-link"));
    assert.ok(!css.includes(".ds-ib-link"));
  });

  test("the editor offers nothing new: the Link slot is the Icon box's own", () => {
    const def = WIDGETS["icon-box"];
    assert.deepEqual(Object.keys(def.slots), ["icon", "title", "body", "link"]);
  });
});

describe("4. the phone header row: the header's button in place of Call (mockup .hdr-cta-sm)", () => {
  test("'One row with the header's button and Menu' draws the button, in its own look, and no Call icon", () => {
    const { html, css } = compileHome([], { phoneMenu: "button" });
    const nav = html.slice(html.indexOf("<nav"), html.indexOf("</nav>"));
    assert.match(nav, /<a class="ds-pm-brand[^"]*"[^]*<a class="ds-btn ds-s d-book ds-pm-btn" href="https:\/\/book\.example\.com">Book a call<\/a><button class="ds-nav-tg"/);
    assert.ok(!nav.includes("ds-pm-call"), "no Call icon in the row");
    assert.ok(nav.includes('<a class="ds-pm-tel" href="tel:5152002100">Call 515-200-2100</a>'), "Call is in the open menu's foot");
    // Phone menu > Header buttons at the bottom (on; MOCKUP_PHONE_MENUS_2026-11-15): Call, then the button, at the bottom of the open menu.
    assert.ok(nav.includes('<div class="ds-pm-fb"><a class="ds-pm-tel" href="tel:5152002100">Call 515-200-2100</a><a class="ds-pm-cta" href="https://book.example.com">Book a call</a></div>'), "the header's buttons at the bottom");
    assert.ok(css.includes(".d-book{"), "the header button's own look applies to it");
    assert.ok(css.includes(".ds-nav.ds-pm.ds-pm-b .ds-pm-btn{display:inline-flex"), "shown in the phone row");
    // Open, the list drops under the row in the page's flow (the mockup), not a full-screen layer
    // (Phone menu > Opens as: Automatic reads as Drop-down panel here, .ds-pm-d).
    assert.match(nav, /^<nav class="ds-nav[^"]* ds-pm ds-pm-b ds-pm-d"/);
    assert.ok(css.includes(".ds-nav.ds-pm.ds-pm-d.ds-open{position:static;inset:auto;display:flex;flex-wrap:wrap"), "open: in the flow");
    assert.ok(css.includes(".ds-s:has(.ds-pm-d.ds-open){position:relative}"), "the header stops sticking while the list is open");
    const full = css.indexOf(".ds-nav:where(.ds-pm.ds-open){"), drop = css.indexOf(".ds-nav:where(.ds-pm.ds-pm-d.ds-open){");
    assert.ok(full >= 0 && drop > full, "its looks (one class, as the full-screen layer's) come after the layer's, so they win");
    assert.ok(css.includes("html.ds-pm-on:has(.ds-pm-d){overflow:visible}"), "the page behind is not locked");
    // The row's logo carries the header Site logo's class, so its Style (a phone width) applies.
    assert.match(nav, /<a class="ds-pm-brand d-logo" href="\/">/);
    assert.ok(css.includes(".ds-nav.ds-pm.ds-pm-b{flex:1 1 auto;min-width:0}.ds-nav.ds-pm.ds-pm-b .ds-pm-brand{margin:0 auto 0 0}"), "the logo keeps the left edge whatever margin its Style sets");
    assert.ok(css.includes(".ds-nav a:where(:not(.ds-btn)){color:inherit;text-decoration:none;font-weight:500;padding:.4em 0;display:inline-block}"), "the Menu's link rule (same weight) never reaches a button, so its colors and padding stay its own");
  });

  test("a header button hidden on a phone does not lend its class (it would hide the row's button)", () => {
    const { html } = compileHome([], { phoneMenu: "button" }, { base: { background: "#EF6C33" }, hideOn: { phone: true } });
    assert.match(html, /<a class="ds-btn ds-s ds-pm-btn" href="https:\/\/book\.example\.com">Book a call<\/a>/);
  });

  test("'One row with Call and Menu' is as before: Call icon, the button in the foot", () => {
    const { html, css } = compileHome([], { phoneMenu: "screen" });
    const nav = html.slice(html.indexOf("<nav"), html.indexOf("</nav>"));
    assert.ok(nav.includes('<a class="ds-pm-brand" href="/">'), "its logo lends no class (its bytes are as before)");
    assert.ok(nav.includes('class="ds-pm-call"'));
    assert.ok(nav.includes('<a class="ds-pm-cta" href="https://book.example.com">Book a call</a>'));
    assert.ok(!nav.includes("ds-pm-btn") && !css.includes("ds-pm-btn"), "nothing of the button row ships");
  });

  test("the choice sits in the Menu's own 'On a phone' list", () => {
    const def = WIDGETS["nav-menu"];
    assert.deepEqual(def.options.phoneMenu.choices.map((c) => c.value), ["dropdown", "screen", "button"]);
  });
});
