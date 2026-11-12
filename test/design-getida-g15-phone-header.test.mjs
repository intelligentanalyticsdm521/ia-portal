// test/design-getida-g15-phone-header.test.mjs: G15 (getida.ai design calls, Brandon 12 Nov 2026,
// "Fix it first"). On a phone the getida.ai header stacked the IDA mark above "IDA AI", and Log in
// was hidden with no way to reach it from the menu.
//   1. A column's Container settings (side by side, Wrap off, Line up) beat the base .ds-col.ds-row
//      rule: before, `.d-ID{flex-wrap:nowrap}` (one class) lost to `.ds-col.ds-row{flex-wrap:wrap}`.
//   2. Section > Layout > On a phone > "Keep them in one row": the first and last columns as wide as
//      what they hold, so the logo, the menu button and Start free share one row.
//   3. Button > "Also show it in the phone menu": a header button hidden on a phone becomes a row of
//      the folded menu (dropdown and full-screen), and nowhere else.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";

const page = (sections = [{ id: "s1", columns: [{ id: "s1c", widgets: [{ id: "h", type: "heading", content: { text: "Hi" } }] }] }]) =>
  ({ schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections });

const header = (o = {}) => [{
  id: "hd", tag: "header", ...(o.section ?? {}),
  columns: [
    { id: "hlogo", flex: { direction: "row", align: "center", gap: 8, wrap: false }, widgets: [
      { id: "logo", type: "site-logo", content: { image: { src: "/m.svg", alt: "IDA" }, link: { href: "/" } } },
      { id: "name", type: "heading", content: { text: "IDA AI" }, options: { level: "p" } },
    ] },
    { id: "hnav", widgets: [{ id: "nav", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }] }, ...(o.nav ? { options: o.nav } : {}) }] },
    { id: "hbtn", widgets: [
      { id: "login", type: "button", content: { label: "Log in", link: { href: "https://portal.example/" } }, options: { variant: "ghost", ...(o.login ?? {}) }, style: { hideOn: { phone: true } } },
      { id: "start", type: "button", content: { label: "Start free", link: { href: "https://portal.example/pricing" } } },
    ] },
  ],
}];

const site = (o) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "IDA AI", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: header(o), footer: [], pages: [page()] });
const compileHome = (o) => { const s = site(o); return compilePage(s.pages[0], { site: s, pagePath: "/" }); };
const css = (p) => p.criticalCss + p.css;

describe("G15: a column's Container settings win over the side-by-side base rule", () => {
  test("Wrap off and Line up are written with two classes, after the base .ds-col.ds-row rule", () => {
    const p = compileHome();
    const all = css(p);
    const base = all.indexOf(".ds-col.ds-row{flex-direction:row;flex-wrap:wrap;align-items:center}");
    const own = all.indexOf(".ds-col.d-hlogo{flex-direction:row;flex-wrap:nowrap;align-items:center;gap:8px}");
    assert.ok(base >= 0, "the base rule is there");
    assert.ok(own > base, "the column's own Container rule weighs two classes and comes after the base rule");
    assert.ok(!/(^|[^l])\.d-hlogo\{flex-direction/.test(all), "never again a one-class rule the base rule beats");
  });

  test("a column without Container settings writes no rule (its bytes are as before)", () => {
    const p = compileHome();
    assert.ok(!css(p).includes(".d-hnav"), "the menu column has no settings, so no class and no rule");
  });
});

describe("G15: On a phone > Keep them in one row", () => {
  test("three columns: first and last as wide as what they hold, the middle one fills", () => {
    const p = compileHome({ section: { phoneLayout: "fit" } });
    assert.ok(css(p).includes(".d-hd>.ds-in{grid-template-columns:auto minmax(0,1fr) auto}"), "the phone row");
    const phone = css(p).slice(css(p).indexOf("@media (max-width:767px)"));
    assert.ok(phone.includes("grid-template-columns:auto minmax(0,1fr) auto"), "inside the phone query");
    assert.ok(!css(p).includes(".d-hd>.ds-in{grid-template-columns:1fr}"), "no longer stacked");
  });

  test("it wins over a phone count, and does not change the desktop grid", () => {
    const fit = css(compileHome({ section: { phoneLayout: "fit", perRowPhone: 3 } }));
    const plain = css(compileHome({ section: { perRowPhone: 3 } }));
    assert.ok(plain.includes(".d-hd>.ds-in{grid-template-columns:repeat(3,minmax(0,1fr))}"));
    const phoneFit = fit.slice(fit.indexOf("@media (max-width:767px)"));
    assert.ok(phoneFit.includes(".d-hd>.ds-in{grid-template-columns:auto minmax(0,1fr) auto}") && !phoneFit.includes(".d-hd>.ds-in{grid-template-columns:repeat(3"), "the phone row, not three equal shares");
    assert.ok(fit.includes(".d-hd>.ds-in{grid-template-columns:repeat(3,minmax(0,1fr))}"), "desktop: three equal columns as before");
  });

  test("two columns: the first fills, the last fits; and a section without it is unchanged", () => {
    const s = normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
      pages: [page([{ id: "two", phoneLayout: "fit", columns: [{ id: "a", widgets: [] }, { id: "b", widgets: [] }] }, { id: "old", columns: [{ id: "c", widgets: [] }, { id: "d", widgets: [] }] }])] });
    const all = css(compilePage(s.pages[0], { site: s }));
    assert.ok(all.includes(".d-two>.ds-in{grid-template-columns:minmax(0,1fr) auto}"));
    assert.ok(all.includes(".d-old>.ds-in{grid-template-columns:1fr}"), "the other section still stacks on a phone");
  });

  test("a side-by-side (flex) section with it is not stacked on a phone", () => {
    const s = normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
      pages: [page([{ id: "fx", phoneLayout: "fit", flex: { direction: "row" }, columns: [{ id: "a", widgets: [] }, { id: "b", widgets: [] }] }, { id: "fy", flex: { direction: "row" }, columns: [{ id: "c", widgets: [] }, { id: "d", widgets: [] }] }])] });
    const all = css(compilePage(s.pages[0], { site: s }));
    assert.ok(!all.includes(".d-fx>.ds-in{flex-direction:column}"), "kept in one row");
    assert.ok(all.includes(".d-fy>.ds-in{flex-direction:column}"), "the other still stacks");
  });
});

describe("G15: Button > Also show it in the phone menu", () => {
  test("the option exists on the Button, website only, off by default", () => {
    const o = WIDGETS.button.options.phoneMenu;
    assert.equal(o.type, "bool");
    assert.equal(o.default, false);
    assert.deepEqual(o.modes, ["website"]);
  });

  test("on: Log in is a row of the folded menu, shown only where the menu is folded", () => {
    const p = compileHome({ login: { phoneMenu: true } });
    assert.ok(p.html.includes('<li class="ds-nav-x"><a href="https://portal.example/">Log in</a></li></ul>'), "the last row of the menu list");
    assert.ok(!p.html.includes('<li class="ds-nav-x"><a href="https://portal.example/pricing">'), "Start free is not marked, so it is not added");
    const all = css(p);
    assert.ok(all.includes(".ds-nav>ul>.ds-nav-x{display:none}"), "hidden while the menu is a row of links");
    assert.ok(all.includes("@media (max-width:1024px){.ds-nav.ds-js:not(.ds-bp-phone,.ds-bp-never)>ul>.ds-nav-x{display:list-item}}"), "shown in the folded menu");
  });

  test("off: the menu and the page are byte for byte as before", () => {
    const off = compileHome();
    assert.ok(!off.html.includes("ds-nav-x"));
    assert.ok(!css(off).includes("ds-nav-x"), "no CSS for it either");
  });

  test("the full-screen phone menu lists it too", () => {
    const p = compileHome({ login: { phoneMenu: true }, nav: { phoneMenu: "screen" } });
    assert.ok(p.html.includes('<li class="ds-nav-x"><a href="https://portal.example/">Log in</a></li>'));
    assert.ok(css(p).includes(".ds-nav.ds-pm>ul>.ds-nav-x{display:list-item}"));
  });

  test("a button outside the header never adds a menu row", () => {
    const s = normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: header(), footer: [],
      pages: [page([{ id: "b", columns: [{ id: "bc", widgets: [{ id: "x", type: "button", content: { label: "Body button", link: { href: "/x" } }, options: { phoneMenu: true } }] }] }])] });
    const p = compilePage(s.pages[0], { site: s });
    assert.ok(!p.html.includes("Body button</a></li>"));
  });

  test("the published site (compileSite) carries it on every page", () => {
    const out = compileSite(site({ login: { phoneMenu: true }, section: { phoneLayout: "fit" } }));
    assert.ok(out.files["index.html"].includes('<li class="ds-nav-x">'));
  });
});
