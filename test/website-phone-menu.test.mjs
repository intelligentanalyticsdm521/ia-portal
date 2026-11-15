// test/website-phone-menu.test.mjs: the phone header and menu for AI-built
// websites (Brandon approved the mockup "Phone menu for AI-built websites" on
// 6 Nov 2026: "Approved." Call icon kept in the header; the header stays at
// the top while scrolling on phones, 56px).
//
//   1. The AI build's Main header (made before the option existed: the
//      fixture) draws the phone menu: logo or name, Call, Menu; the open
//      menu's links, button, "Call <phone>" and hours.
//   2. Computers and tablets do not change: a header without it compiles
//      byte for byte as before; with it, the only markup added is the phone
//      pieces and the only CSS outside the phone query hides them.
//   3. Where it applies: only a Menu in a header; the owner's own choice
//      stands; a hand-made header keeps the drop-down unless it is chosen.
//   4. The CSS is the mockup's numbers; the script opens, closes (Close,
//      Escape, a link, focus leaving), locks the page behind, returns focus.
//
// Mutations that turn these red (run by hand, 6 Nov 2026; see the report):
//   - phoneMenuOf without the AI header fallback      -> "the AI build's Main header" fails
//   - phoneMenuOf ignoring "only in a header"           -> "only a Menu in a header" fails
//   - the hide rule back to one class (.ds-pm-brand)    -> "the hiding rule outweighs" fails
//   - compile not handing the header to a header copy   -> "Website Studio on the header" fails
//   - an explicit "dropdown" read as "screen"           -> "the owner's own choice" fails
//   - the script without focusout / without the lock     -> "the script" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

import { normalizeSite } from "../src/design/schema.ts";
import { compileSite, compilePage } from "../src/design/compile.ts";
import { minCss } from "../src/design/html.ts";
import { siteParts, workingCopy } from "../src/design/siteParts.ts";
import { PHONE_MENU_CSS, phoneMenuOf, headerFactsOf } from "../src/design/widgets/site.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { kitFromBrand } from "../src/arion/build/buildForm.ts";
import { rules, specificity, cmp } from "./helpers/cssSpecificity.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/ai-build-site.json"), "utf8"));
const BRAND = { colors: { primary: "#14532D", secondary: "#F59E0B", accent: "#65A30D" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: true };
const KIT = kitFromBrand(BRAND);

/** A copy of the AI build's site; `fix` changes its Main header's widgets. */
function site(fix) {
  const s = structuredClone(FIXTURE);
  if (fix) for (const p of s.parts) if (p.kind === "header") for (const sec of p.sections) for (const c of sec.columns) c.widgets = c.widgets.map((w) => fix(w) ?? w).filter((w) => w !== null && w.__drop !== true);
  return normalizeSite(s);
}
const home = (s, kit = KIT) => compileSite(s, { kit }).pages[0];
const css = (p) => p.criticalCss + p.css;
const navOf = (html) => /<nav class="ds-nav[^"]*" aria-label="Main">.*?<\/nav>/s.exec(html)?.[0] ?? "";
const dropdown = (w) => (w.type === "nav-menu" ? { ...w, options: { ...(w.options ?? {}), phoneMenu: "dropdown" } } : w);

/* -- 1. the AI build's header ------------------------------------------- */

describe("the AI build's Main header on a phone", () => {
  test("the AI build's Main header (made before the option existed) draws the phone menu: name, Call, Menu, and the open menu's button, Call and hours", () => {
    const p = home(site());
    const nav = navOf(p.html);
    // (ds-ps-a: the phone menu's style, Accordion for the Services list; MOCKUP_PHONE_MENUS_2026-11-15)
    assert.match(nav, /^<nav class="ds-nav ds-ps-a ds-pm" aria-label="Main">/);
    // Closed: the name (no logo in the Brand kit) in a link home, not the underlined Site logo link.
    assert.match(nav, /<a class="ds-pm-brand" href="\/"><span>Cedar Ridge<\/span><\/a>/);
    assert.match(nav, /<a class="ds-pm-call" href="tel:3195550142" aria-label="Call \(319\) 555-0142"><svg/);
    assert.match(nav, /<button class="ds-nav-tg" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m" aria-label="Menu"><svg[^>]*>.*?<\/svg><span class="ds-pm-x"><svg/);
    assert.match(nav, /<ul id="hdr-menu-4-m">/, "Menu controls the list");
    // The site's real menu, its service pages under Services.
    assert.match(nav, /<li class="ds-px"><a href="\/services\/">Services<\/a><button class="ds-px-go"[\s\S]*?<\/button><ul id="hdr-menu-4-m-x1"><li class="ds-px-hd">[\s\S]*?<\/li><li><a href="\/services\/deep-plant-cleaning\/">Deep Plant Cleaning<\/a>/);
    // Open: Call and the header's own button (Phone menu > Header buttons at the bottom: one row if they fit), then the hours.
    assert.match(nav, /<div class="ds-pm-foot"><div class="ds-pm-fb"><a class="ds-pm-tel" href="tel:3195550142">Call \(319\) 555-0142<\/a><a class="ds-pm-cta" href="\/contact\/">Get a free quote<\/a><\/div><p class="ds-pm-hrs">Mon to Fri, 8am to 5pm<\/p><\/div><\/nav>$/);
    // Its CSS once, and its script after the Menu's own.
    assert.equal(css(p).split(minCss(PHONE_MENU_CSS)).length - 1, 1);
    assert.match(p.js, /\.ds-nav\.ds-pm/);
    assert.ok(p.js.indexOf('n.classList.add("ds-js")') < p.js.indexOf(".ds-nav.ds-pm"), "the Menu's script runs first");
    // Every page of the site has it.
    for (const pg of compileSite(site(), { kit: KIT }).pages) assert.match(pg.html, /class="ds-nav ds-ps-a ds-pm"/, pg.path);
  });

  test("a logo in the Brand kit shows instead of the name; the header's own Site logo picture wins", () => {
    const withKit = navOf(home(site(), { ...KIT, logo_url: "https://cdn.example/logo.png" }).html);
    assert.match(withKit, /<a class="ds-pm-brand" href="\/"><img src="https:\/\/cdn\.example\/logo\.png" alt="Cedar Ridge" height="36" loading="eager" decoding="async"><\/a>/);
    assert.doesNotMatch(withKit, /ds-pm-brand" href="\/"><span>/);
    const own = navOf(home(site((w) => (w.type === "site-logo" ? { ...w, content: { ...w.content, image: { src: "https://cdn.example/own.png", alt: "Cedar Ridge logo", width: 200, height: 50 } } } : null)), { ...KIT, logo_url: "https://cdn.example/logo.png" }).html);
    assert.match(own, /<a class="ds-pm-brand" href="\/"><img src="https:\/\/cdn\.example\/own\.png" alt="Cedar Ridge logo" width="200" height="50"/);
  });

  test("no phone: no Call button and no Call line; no button: no button line; nothing at all: no bottom area", () => {
    const noPhone = navOf(home(site((w) => (w.type === "phone-hours" ? { ...w, content: { ...w.content, phone: "" } } : null))).html);
    assert.doesNotMatch(noPhone, /ds-pm-call|ds-pm-tel|tel:/);
    assert.match(noPhone, /<p class="ds-pm-hrs">Mon to Fri, 8am to 5pm<\/p>/);
    const bare = navOf(home(site((w) => (w.type === "phone-hours" || w.type === "button" ? { __drop: true } : null))).html);
    assert.doesNotMatch(bare, /ds-pm-call|ds-pm-cta|ds-pm-foot/);
    assert.match(bare, /class="ds-nav ds-ps-a ds-pm"/, "still the one-row header with the menu");
  });

  test("headerFactsOf reads the first phone / hours, the first button and the Site logo, inside boxes too", () => {
    const f = headerFactsOf([{ id: "s", columns: [{ id: "c", widgets: [
      { id: "box", type: "box", content: {}, children: [{ id: "ph", type: "phone-hours", content: { phone: " (515) 555-0100 ", hours: "Daily" } }] },
      { id: "b1", type: "button", content: { label: "Book now", link: { href: "/book/" } } },
      { id: "b2", type: "button", content: { label: "Second", link: { href: "/x/" } } },
      { id: "l", type: "site-logo", content: { link: { href: "/home/" } } },
    ] }] }]);
    assert.deepEqual(f, { phone: "(515) 555-0100", hours: "Daily", cta: { label: "Book now", link: { href: "/book/" }, id: "b1" }, logo: null, home: { href: "/home/" }, logoId: "l" });
  });
});

/* -- 2. computers and tablets do not change ------------------------------ */

describe("computers and tablets keep today's header", () => {
  test("the phone pieces taken out, the header's markup is exactly the drop-down header's; the CSS is the drop-down page's plus the phone menu's", () => {
    const now = home(site());
    const before = home(site(dropdown));
    const strip = (h) => h.replace(/<style>.*?<\/style>/s, "").replace(/<link rel="stylesheet"[^>]*>|<script src="[^"]*" defer><\/script>/g, "")
      .replace(/<a class="ds-pm-brand".*?<\/a>/, "").replace(/<a class="ds-pm-call".*?<\/a>/, "").replace(/<span class="ds-pm-x">.*?<\/span>/, "")
      .replace(/<div class="ds-pm-foot">.*?<\/div><\/nav>/, "</nav>").replace(' class="ds-nav ds-ps-a ds-pm"', ' class="ds-nav ds-ps-a"')
      // The drop-down Menu's own bottom row of the header's buttons (phone menu styles).
      .replace(/<li class="ds-px-ft">.*?<\/li><\/ul>/, "</ul>");
    assert.equal(strip(now.html), strip(before.html));
    assert.equal(now.criticalCss.replace(minCss(PHONE_MENU_CSS), ""), before.criticalCss);
    assert.equal(now.css, before.css);
  });

  test("outside the phone query the phone menu's CSS only hides its own new pieces", () => {
    const outside = PHONE_MENU_CSS.slice(0, PHONE_MENU_CSS.indexOf("@media"));
    assert.equal(outside, ".ds-nav .ds-pm-brand,.ds-nav .ds-pm-call,.ds-nav .ds-pm-foot,.ds-nav .ds-pm-x{display:none}");
    assert.ok(PHONE_MENU_CSS.endsWith("}}"), "everything else is inside the one query");
    assert.equal(PHONE_MENU_CSS.split("@media").length - 1, 1);
    assert.match(PHONE_MENU_CSS, /@media \(max-width:767px\)\{/);
  });

  test("the hiding rule outweighs the Menu's own link rule (.ds-nav a{display:inline-block}), so the pieces stay hidden on computers", () => {
    const menuLink = specificity(".ds-nav a");
    for (const r of rules(PHONE_MENU_CSS.slice(0, PHONE_MENU_CSS.indexOf("@media")))) assert.ok(cmp(specificity(r.selector), menuLink) > 0, r.selector);
  });

  test("a site without it compiles byte for byte as before: a drop-down Menu draws exactly the old markup", () => {
    const p = home(site(dropdown));
    assert.match(navOf(p.html), /^<nav class="ds-nav ds-ps-a" aria-label="Main"><button class="ds-nav-tg" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m" aria-label="Menu"><svg[^>]*><path[^>]*><\/svg><\/button><ul id="hdr-menu-4-m">/);
    assert.doesNotMatch(p.html + css(p) + p.js, /ds-pm/);
  });
});

/* -- 3. where it applies -------------------------------------------------- */

describe("where it applies", () => {
  const items = [{ label: "Home", link: { href: "/" } }];
  test("only a Menu in a header: the same Menu in a page's body keeps the drop-down", () => {
    assert.equal(phoneMenuOf({ id: "hdr-menu-4", type: "nav-menu", content: {} }, {}), "dropdown");
    assert.equal(phoneMenuOf({ id: "m", type: "nav-menu", content: {}, options: { phoneMenu: "screen" } }, {}), "dropdown");
    const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "P", theme: FIXTURE.theme, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "m", type: "nav-menu", content: { items }, options: { phoneMenu: "screen" } }] }] }] };
    assert.doesNotMatch(compilePage(doc, { kit: KIT }).html, /ds-pm/);
  });

  test("the owner's own choice stands: the AI header set to the drop-down keeps it; any header set to the full screen gets it", () => {
    const facts = { header: headerFactsOf([]) };
    assert.equal(phoneMenuOf({ id: "hdr-menu-4", type: "nav-menu", content: {}, options: { phoneMenu: "dropdown" } }, facts), "dropdown");
    assert.equal(phoneMenuOf({ id: "hdr-menu-4", type: "nav-menu", content: {} }, facts), "screen");
    // A hand-made header (Studio ids w1, w2, ...): the drop-down unless chosen.
    assert.equal(phoneMenuOf({ id: "w5", type: "nav-menu", content: {} }, facts), "dropdown");
    assert.equal(phoneMenuOf({ id: "w5", type: "nav-menu", content: {}, options: { phoneMenu: "screen" } }, facts), "screen");
    assert.doesNotMatch(home(site((w) => (w.type === "nav-menu" ? { ...w, id: "w5" } : null))).html, /ds-pm/);
    assert.match(home(site((w) => (w.type === "nav-menu" ? { ...w, id: "w5", options: { phoneMenu: "screen" } } : null))).html, /class="ds-nav ds-ps-a ds-pm"/);
  });

  test("with the full-screen menu, Fold into a button: Never folds on phones (tablets and computers keep the row)", () => {
    const nav = navOf(home(site((w) => (w.type === "nav-menu" ? { ...w, options: { ...(w.options ?? {}), breakpoint: "never", phoneMenu: "screen" } } : null))).html);
    assert.match(nav, /class="ds-nav ds-bp-phone ds-ps-a ds-pm"/);
  });

  test("Website Studio on the header (its working copy) draws the phone menu too, so the phone preview shows it", () => {
    const s = site();
    const main = siteParts(s).find((p) => p.kind === "header");
    const copy = workingCopy(s, main);
    const p = compilePage({ ...copy.pages[0], theme: s.theme }, { site: copy, kit: KIT, annotate: true, around: { before: [], after: s.pages[0].sections } });
    assert.match(p.html, /class="ds-nav ds-ps-a ds-pm"/);
    assert.match(p.html, /aria-label="Call \(319\) 555-0142"/);
    // Its CSS hides the header's other sections inside the Studio's page too.
    assert.ok(css(p).includes("main:has(>.ds-s .ds-pm)>.ds-s:not(:has(.ds-pm)){display:none}"));
  });

  test("the option's words: plain, American, no em dashes", () => {
    const o = WIDGETS["nav-menu"].options.phoneMenu;
    assert.equal(o.default, "dropdown");
    for (const t of [o.label, ...o.choices.map((c) => c.label)]) assert.doesNotMatch(t, /—|tenant/i, t);
  });
});

/* -- 4. the look and the script ------------------------------------------ */

describe("the mockup's look", () => {
  const phone = minCss(PHONE_MENU_CSS);
  test("closed: one 56px row at the top (55px and a 1px line), 40px buttons with 10px corners and a light border; the name bold in the brand color, not underlined", () => {
    assert.ok(phone.includes(".ds-s:has(.ds-pm){position:sticky;top:0;z-index:40;padding:0 12px;background:var(--ds-surface);color:var(--ds-text);border-bottom:1px solid var(--ds-border)}"));
    assert.ok(phone.includes(".ds-nav:where(.ds-pm){display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-height:55px}"));
    assert.match(phone, /\.ds-nav\.ds-pm \.ds-pm-call,\.ds-nav\.ds-pm\.ds-js \.ds-nav-tg\{display:inline-flex;[^}]*width:40px;height:40px;[^}]*border:1px solid var\(--ds-border\);border-radius:10px/);
    assert.match(phone, /\.ds-nav\.ds-pm \.ds-pm-brand\{[^}]*color:var\(--ds-action\);[^}]*font-weight:800;[^}]*text-decoration:none\}/);
    // The top bar and the rest of the header are hidden on a phone; a Cart stays.
    assert.ok(phone.includes(":has(>.ds-s .ds-pm)>header.ds-s:not(:has(.ds-pm))"));
    assert.ok(phone.includes(".ds-s:has(.ds-pm)>.ds-in>.ds-col:not(:has(.ds-pm,.ds-cart-btn)){display:none}"));
  });

  test("open: the whole screen, a 56px top row, big rows (16px, semibold, 13px 18px), service pages under their link 30px in, the button full width in the brand color, Call outlined, the hours small and grey", () => {
    assert.match(phone, /\.ds-nav:where\(\.ds-pm\.ds-open\)\{position:fixed;inset:0;[^}]*grid-template-rows:56px minmax\(0,1fr\) auto/);
    assert.ok(phone.includes(".ds-nav.ds-pm.ds-open>ul>li>a{display:flex;align-items:center;justify-content:space-between;padding:13px 18px;font-size:16px;font-weight:600;border-bottom:1px solid var(--ds-border)}"));
    assert.match(phone, /\.ds-nav\.ds-pm\.ds-open li ul\{[^}]*padding:0 0 6px 30px/);
    assert.match(phone, /\.ds-nav\.ds-pm \.ds-pm-cta\{display:block;[^}]*background:var\(--ds-action\);color:var\(--ds-on-action\)/);
    assert.match(phone, /\.ds-nav\.ds-pm \.ds-pm-tel\{display:block;[^}]*border:1px solid var\(--ds-border\)/);
    assert.match(phone, /\.ds-nav\.ds-pm \.ds-pm-hrs\{margin:0;font-size:12px;color:var\(--ds-muted\)/);
    assert.ok(phone.includes("html.ds-pm-on{overflow:hidden}"));
  });
});

describe("the script", () => {
  function dom(matches = true) {
    const p = home(site());
    const html = p.html.replace(/<script src="[^"]*" defer><\/script>/, "");
    const d = new JSDOM(html, { runScripts: "outside-only" });
    const w = d.window;
    w.matchMedia = () => ({ matches, addEventListener() {} });
    w.eval(p.js);
    const doc = w.document;
    const nav = doc.querySelector(".ds-nav.ds-pm");
    const btn = nav.querySelector(".ds-nav-tg");
    const state = () => ({ open: nav.classList.contains("ds-open"), expanded: btn.getAttribute("aria-expanded"), lock: doc.documentElement.classList.contains("ds-pm-on") });
    return { d, w, doc, nav, btn, state };
  }

  test("Menu opens it (aria-expanded, the page behind stops scrolling); Close (the same button) shuts it", () => {
    const { d, btn, state } = dom();
    btn.click();
    assert.deepEqual(state(), { open: true, expanded: "true", lock: true });
    btn.click();
    assert.deepEqual(state(), { open: false, expanded: "false", lock: false });
    d.window.close();
  });

  test("Escape shuts it and the focus goes back to the Menu button", () => {
    const { d, w, doc, btn, state } = dom();
    btn.click();
    doc.querySelector(".ds-pm-cta").focus();
    doc.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.deepEqual(state(), { open: false, expanded: "false", lock: false });
    assert.equal(doc.activeElement, btn);
    d.window.close();
  });

  test("a tap on a link in it shuts it; the focus leaving it shuts it (nothing is trapped)", () => {
    const { d, w, doc, nav, btn, state } = dom();
    btn.click();
    const link = nav.querySelector('ul a[href="/about/"]');
    link.addEventListener("click", (e) => e.preventDefault());
    link.click();
    assert.deepEqual(state(), { open: false, expanded: "false", lock: false });
    btn.click();
    const outside = doc.querySelector("main a, main button");
    nav.dispatchEvent(new w.FocusEvent("focusout", { bubbles: true, relatedTarget: outside }));
    assert.deepEqual(state(), { open: false, expanded: "false", lock: false });
    d.window.close();
  });

  test("on a tablet or computer the page behind is never locked (the drop-down as before)", () => {
    const { d, btn, state } = dom(false);
    btn.click();
    assert.deepEqual(state(), { open: true, expanded: "true", lock: false });
    d.window.close();
  });
});
