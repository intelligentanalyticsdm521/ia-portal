// test/website-phone-menu-styles.test.mjs: the phone menu's three styles in
// Website Studio's Menu widget (approved mockup MOCKUP_PHONE_MENUS_2026-11-15,
// Brandon, 15 Nov 2026: "yes those three options are the approved designs and
// for Intelligent Analytics I'd go with Drill-down style").
//
//   1. The Content tab's Phone menu group: Style, Opens as, Header buttons at
//      the bottom; the Style tab's phone parts; Space between.
//   2. Automatic: Drill-down with a mega menu, Accordion with drop-downs,
//      Simple for plain links; a Menu that never folds gets none.
//   3. What each style compiles to (markup, CSS pieces, the script).
//   4. On a phone (a small cascade over the page's real CSS, test/helpers/
//      miniCascade.mjs, and the page's real script in jsdom): what shows at
//      each level, Back, focus, Escape, aria-expanded, one open at a time.
//   5. The fallbacks: without the phone script, the folded list of before;
//      without any script, the top links; on a computer, none of it shows.
//   6. Opens as, the header's buttons, the Style tab's parts, the Studio's
//      preview and canvas.
//   7. Existing designs: outside the Menu every page is byte for byte as
//      before (test/fixtures/phone-menu-before-1115.json, 184 pages); in the
//      Menu, exactly the listed phone pieces change.
//   8. Space between, one arrow per menu, and drop-downs as wide as their links.
//
// Mutations that turn these red (run by hand, 15 Nov 2026):
//   - Automatic giving Accordion for a mega menu          -> 4 fail ("Drill-down with a mega menu", ...)
//   - Drill-down not moving the focus to Back             -> 2 fail ("the focus goes to Back", ...)
//   - one item open no longer hiding the others           -> 2 fail (the Drill-down levels)
//   - the phone CSS not needing the script's mark .ds-pxj -> 4 fail (the fallbacks, the computer)
//   - the plain drop-down keeping the triangle            -> 1 fails ("one arrow per menu")
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

import { normalizeSite } from "../src/design/schema.ts";
import { compileSite, compilePage } from "../src/design/compile.ts";
import { minCss, minJs } from "../src/design/html.ts";
import { blankWidget } from "../src/design/widgets/types.ts";
import { NAV_MENU, phoneStyleOf, phoneOpensOf, phoneMenuOf, PHONE_MENU_CSS } from "../src/design/widgets/site.ts";
import { MEGA_CHEVRON, MEGA_CSS } from "../src/design/widgets/megaMenu.ts";
import { TOUCH_CSS, TOUCH_JS, TOUCH_LEVELS_CSS, TOUCH_ACCORDION_CSS, TOUCH_DRILL_CSS, TOUCH_SIMPLE_CSS } from "../src/design/widgets/phoneMenuStyles.ts";
import { CHROME_CSS } from "../src/design/ui/CanvasChrome.ts";
import { kitFromBrand } from "../src/arion/build/buildForm.ts";
import { rules, specificity, cmp } from "./helpers/cssSpecificity.mjs";
import { cascadeRules, valueOf, shown } from "./helpers/miniCascade.mjs";
import { phoneMenuCases, withoutPhonePieces } from "./helpers/phoneMenuCases.mjs";
import { SERVICES, DENTAL } from "./helpers/megaMenuSamples.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/ai-build-site.json"), "utf8"));
const KIT = kitFromBrand({ colors: { primary: "#14532D", secondary: "#F59E0B", accent: "#65A30D" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: true });
const TEETH = { ...DENTAL, label: "Dental", link: { href: "/dental/" } };

/** The AI build's site, its header Menu's links changed by `items` and its options by `options`. */
function site(items, options) {
  const s = structuredClone(FIXTURE);
  for (const p of s.parts) for (const sec of p.sections) for (const c of sec.columns) for (const w of c.widgets) {
    if (w.type !== "nav-menu") continue;
    if (items) w.content.items = items(w.content.items);
    if (options) w.options = { ...(w.options ?? {}), ...options };
  }
  return normalizeSite(s);
}
const home = (s) => compileSite(s, { kit: KIT }).pages[0];
const navOf = (html) => /<nav class="ds-nav[^"]*" aria-label="Main">[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "";
const css = (p) => p.criticalCss + p.css;
const mega = (items) => [SERVICES, TEETH, ...items.slice(2)];
const plain = (items) => items.map((r) => ({ label: r.label, link: r.link }));

/**
 * The page in jsdom at a screen width, its CSS read by the small cascade and its scripts run
 * (all of them, or only those whose code passes `keep`). getComputedStyle and matchMedia answer
 * from the cascade, so the scripts see the page as a phone would.
 */
function phone(p, { width = 375, reducedMotion = false, keep = () => true, js = true } = {}) {
  const body = p.html.replace(/<link rel="stylesheet"[^>]*>/, "").replace(/<script src="[^"]*" defer><\/script>/, "").replace(/<style>[\s\S]*?<\/style>/, "");
  const d = new JSDOM(body, { runScripts: "outside-only", pretendToBeVisual: true });
  const w = d.window;
  const all = cascadeRules(css(p), { width, reducedMotion });
  w.getComputedStyle = (el) => ({ display: valueOf(all, el, "display") ?? "block", getPropertyValue: (k) => valueOf(all, el, k) ?? "" });
  w.matchMedia = (q) => { const m = /max-width:\s*(\d+)/.exec(q); return { matches: m ? width <= Number(m[1]) : false, addEventListener() {} }; };
  if (js) {
    // The page's script is one function around each part's code; run the parts kept, in order.
    const parts = [];
    for (const id of ["menu", "menu-mega", "menu-screen", "menu-touch"]) {
      const code = id === "menu" ? NAV_MENU.js.code : id === "menu-mega" ? NAV_MENU.extraJs.mega.code : id === "menu-screen" ? NAV_MENU.extraJs.screen.code : TOUCH_JS;
      if (p.js.includes(minJs(code)) && keep(id)) parts.push(code);
    }
    w.eval(`(function(){${parts.join("\n")}})();`);
  }
  const doc = w.document;
  const nav = doc.querySelector("nav.ds-nav");
  const vis = (el) => !!el && shown(all, el);
  const click = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  const key = (k) => doc.activeElement.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));
  /** Words of what shows (buttons, links, titles), in order, under `root`. */
  const txt = (e) => [...e.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : n.nodeType === 1 && vis(n) ? txt(n) : "")).join(" ");
  const words = (root, sel) => [...root.querySelectorAll(sel)].filter(vis).map((e) => txt(e).replace(/\s+/g, " ").trim());
  return { d, w, doc, nav, all, vis, click, key, words, tg: nav.querySelector(".ds-nav-tg") };
}

/* -- 1. the panel ---------------------------------------------------------- */

describe("the Menu widget's Phone menu group, its Style tab parts and Space between", () => {
  const o = NAV_MENU.options;

  test("Content tab > Phone menu: Style (Automatic, Simple, Accordion, Drill-down), Opens as, Header buttons at the bottom, in that order", () => {
    const keys = Object.entries(o).filter(([, v]) => v.section === "Phone menu").map(([k]) => k);
    assert.deepEqual(keys, ["phoneStyle", "phoneOpens", "phoneButtons"]);
    assert.equal(o.phoneStyle.label, "Style");
    assert.deepEqual(o.phoneStyle.choices.map((c) => [c.value, c.label]), [["auto", "Automatic"], ["simple", "Simple"], ["accordion", "Accordion"], ["drill", "Drill-down"]]);
    assert.equal(o.phoneStyle.default, "auto");
    assert.match(o.phoneStyle.help, /^Automatic: Drill-down when the menu has a mega menu, Accordion when it only has drop-downs, Simple for plain links\./);
    assert.equal(o.phoneOpens.label, "Opens as");
    assert.deepEqual(o.phoneOpens.choices.map((c) => [c.value, c.label]), [["auto", "Automatic"], ["screen", "Full screen"], ["panel", "Drop-down panel"]]);
    assert.equal(o.phoneOpens.default, "auto");
    assert.deepEqual([o.phoneButtons.label, o.phoneButtons.type, o.phoneButtons.default], ["Header buttons at the bottom", "bool", true]);
    for (const k of keys) assert.deepEqual(o[k].modes, ["website"], k);
  });

  test("a new Menu starts on Automatic, full screen or not as before, the header's buttons on", () => {
    const w = blankWidget(NAV_MENU, "m1");
    assert.equal(w.options.phoneStyle, "auto");
    assert.equal(w.options.phoneOpens, "auto");
    assert.equal(w.options.phoneButtons, true);
    assert.equal(w.options.space, 0);
  });

  test("Style tab: the phone menu's background, links, the groups and links one level in, and its divider lines", () => {
    const p = NAV_MENU.parts;
    assert.deepEqual(["phoneBg", "phoneLinks", "phoneInner", "phoneLines"].map((k) => [p[k].label, p[k].kind]), [
      ["Phone menu: background", "box"], ["Phone menu: links", "text"], ["Phone menu: groups and links one level in", "text"], ["Phone menu: divider lines (Color sets the lines)", "box"],
    ]);
    // Only while the menu is folded and open (never the computer's menu).
    for (const k of ["phoneBg", "phoneLinks", "phoneInner", "phoneLines"]) for (const s of p[k].selector.split(",")) assert.match(s, /^&\.ds-pxj\.ds-open[ >]/, s);
  });

  test("Space between: a number of px with its own tablet and phone value, in the Menu's own group (where the screen switch is)", () => {
    assert.deepEqual([o.space.label, o.space.type, o.space.default, o.space.min, o.space.max, o.space.responsive, o.space.section], ["Space between links (px, 0 = as the theme)", "number", 0, 0, 120, true, undefined]);
  });
});

/* -- 2. Automatic ------------------------------------------------------------ */

describe("Automatic picks the style from the links", () => {
  const w = (options) => ({ id: "m", type: "nav-menu", content: {}, options });
  const links = [{ label: "Home" }, { label: "About" }];
  const drops = [{ label: "Home" }, { label: "Services", children: [{ label: "A" }] }];
  const megas = [{ label: "Home" }, { label: "Services", opens: "two", groups: [] }, { label: "About", children: [{ label: "A" }] }];

  test("Drill-down with a mega menu, Accordion with only drop-downs, Simple for plain links (no setting reads as Automatic)", () => {
    for (const opts of [undefined, {}, { phoneStyle: "auto" }, { phoneStyle: "anything" }]) {
      assert.equal(phoneStyleOf(w(opts), megas), "drill");
      assert.equal(phoneStyleOf(w(opts), drops), "accordion");
      assert.equal(phoneStyleOf(w(opts), links), "simple");
    }
    assert.equal(phoneStyleOf(w({}), [{ label: "x", children: [] }]), "simple", "an empty list under a link is a plain link");
  });

  test("the Menu's own choice stands", () => {
    for (const s of ["simple", "accordion", "drill"]) for (const items of [links, drops, megas]) assert.equal(phoneStyleOf(w({ phoneStyle: s }), items), s);
  });

  test("compiled: the AI build's Services list gets Accordion, with mega menus Drill-down, plain links Simple; a Menu that never folds gets none", () => {
    assert.match(navOf(home(site()).html), /^<nav class="ds-nav ds-ps-a ds-pm"/);
    assert.match(navOf(home(site(mega)).html), /^<nav class="ds-nav ds-ps-d ds-mm ds-pm"/);
    assert.match(navOf(home(site(plain)).html), /^<nav class="ds-nav ds-ps-s ds-pm"/);
    const never = home(site(mega, { phoneMenu: "dropdown", breakpoint: "never" }));
    assert.match(navOf(never.html), /^<nav class="ds-nav ds-bp-never ds-mm"/);
    assert.doesNotMatch(never.html + css(never) + never.js, /ds-ps-|ds-px|ds-pxj/);
  });
});

/* -- 3. what each style compiles to --------------------------------------------- */

describe("what each style compiles to", () => {
  test("Drill-down: a mega item's row (aria-expanded, aria-controls), Back named Menu and its title at the top of its panel; each group's row (icon, name, line) and Back named after the item; its links' list; All of <group>", () => {
    const nav = navOf(home(site(mega, { phoneMenu: "button" })).html);
    assert.match(nav, /<button class="ds-mm-tg" [^>]*>[\s\S]*?<\/button><button class="ds-px-go" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p0">Services<svg class="ds-px-ch"/);
    assert.match(nav, /<div class="ds-mega ds-mega-two ds-mega-w" id="hdr-menu-4-m-p0"><div class="ds-mega-in"><div class="ds-px-hd"><button class="ds-px-bk" type="button" aria-label="Back to Menu"><svg[^>]*>[\s\S]*?<\/svg>Menu<\/button><p class="ds-px-t">Services<\/p><\/div><div class="ds-mg">/);
    assert.match(nav, /<div class="ds-mg-p ds-on" id="hdr-menu-4-m-p0-g0"><button class="ds-px-gr" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p0-g0-l"><span class="ds-mg-ic"><svg[^>]*>[\s\S]*?<\/svg><\/span><span class="ds-px-gw"><span class="ds-px-gn">Digital Presence<\/span><span class="ds-px-gl">How people find you, and what they see when they do\.<\/span><\/span><svg class="ds-px-ch"[\s\S]*?<\/svg><\/button><div class="ds-px-hd"><button class="ds-px-bk" type="button" aria-label="Back to Services">/);
    assert.match(nav, /<div class="ds-mg-ls" id="hdr-menu-4-m-p0-g0-l">[\s\S]*?<\/div><a class="ds-px-all" href="\/services\/#digital-presence">All of Digital Presence<\/a><\/div>/);
    assert.doesNotMatch(nav, /All of Digital Marketing/, "a group that goes nowhere has no All of");
    // Columns: each section's row (its icon when it has one), its links' list, All of <heading>.
    assert.match(nav, /<div class="ds-mc-c"><button class="ds-px-gr" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p1-c0-l"><span class="ds-px-gw"><span class="ds-px-gn">General Services<\/span><\/span>/);
    assert.match(nav, /<button class="ds-px-gr" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p1-c1-l"><span class="ds-mg-ic"><svg/);
    assert.match(nav, /<a class="ds-px-all" href="\/general-dentistry\/">All of General Services<\/a>/);
    // Every row names a list that is there.
    const d = new JSDOM(nav).window.document;
    for (const b of d.querySelectorAll(".ds-px-go,.ds-px-gr")) assert.ok(d.getElementById(b.getAttribute("aria-controls")), b.getAttribute("aria-controls"));
  });

  test("Accordion and Drill-down on a plain drop-down: the row that opens it, Back and the title, its links, All of <link>; the link itself stays for computers", () => {
    const nav = navOf(home(site()).html);
    assert.match(nav, /<li class="ds-px"><a href="\/services\/">Services<\/a><button class="ds-px-go" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-x1">Services<svg class="ds-px-ch"[\s\S]*?<\/svg><\/button><ul id="hdr-menu-4-m-x1"><li class="ds-px-hd"><button class="ds-px-bk" type="button" aria-label="Back to Menu">[\s\S]*?Menu<\/button><p class="ds-px-t">Services<\/p><\/li><li><a href="\/services\/deep-plant-cleaning\/">Deep Plant Cleaning<\/a><\/li>[\s\S]*?<li class="ds-px-all"><a href="\/services\/">All of Services<\/a><\/li><\/ul><\/li>/);
    assert.match(nav, /<li><a href="\/about\/">About<\/a><\/li>/, "a plain link is as before");
  });

  test("no All of row when a link under it already goes to the same page; one arrow on All of (IA About > About us, 15 Nov)", () => {
    const about = { label: "About", link: { href: "/about/" }, children: [{ label: "How we work", link: { href: "/how-we-work/" } }, { label: "About us", link: { href: "/about/" } }] };
    const nav = navOf(home(site((items) => [...items, about], { phoneStyle: "drill" })).html);
    assert.match(nav, /<p class="ds-px-t">About<\/p><\/li><li><a href="\/how-we-work\/">How we work<\/a><\/li><li><a href="\/about\/">About us<\/a><\/li><\/ul>/);
    assert.doesNotMatch(nav, /All of About/);
    assert.match(nav, /All of Services/, "a drop-down without a twin keeps its All of");
    assert.doesNotMatch(TOUCH_DRILL_CSS + TOUCH_LEVELS_CSS + TOUCH_ACCORDION_CSS, /[ ,]\.ds-px-all::after/, "the arrow is on the link only, never the row and the link both");
  });

  test("Simple adds no markup: the links as they are", () => {
    const nav = navOf(home(site(undefined, { phoneStyle: "simple" })).html);
    assert.doesNotMatch(nav, /ds-px-(go|hd|all|gr)/);
    assert.match(nav, /<li><a href="\/services\/">Services<\/a><ul><li><a href="\/services\/deep-plant-cleaning\/">/);
  });

  test("each style ships its own CSS once (after the phone menu's and the mega menu's) and the script once, last", () => {
    const cases = [["simple", [TOUCH_CSS, TOUCH_SIMPLE_CSS], [TOUCH_LEVELS_CSS, TOUCH_ACCORDION_CSS, TOUCH_DRILL_CSS]],
      ["accordion", [TOUCH_CSS, TOUCH_LEVELS_CSS, TOUCH_ACCORDION_CSS], [TOUCH_SIMPLE_CSS, TOUCH_DRILL_CSS]],
      ["drill", [TOUCH_CSS, TOUCH_LEVELS_CSS, TOUCH_DRILL_CSS], [TOUCH_SIMPLE_CSS, TOUCH_ACCORDION_CSS]]];
    for (const [s, yes, no] of cases) {
      const p = home(site(mega, { phoneStyle: s }));
      for (const c of yes) assert.equal(css(p).split(minCss(c)).length - 1, 1, s);
      for (const c of no) assert.ok(!css(p).includes(minCss(c)), s);
      assert.ok(css(p).indexOf(minCss(PHONE_MENU_CSS)) < css(p).indexOf(minCss(TOUCH_CSS)));
      assert.ok(css(p).indexOf(minCss(MEGA_CSS)) < css(p).indexOf(minCss(TOUCH_CSS)));
      assert.equal(p.js.split(minJs(TOUCH_JS)).length - 1, 1);
      assert.ok(p.js.indexOf(".ds-nav.ds-pm\")") < p.js.indexOf(minJs(TOUCH_JS)) && p.js.indexOf(".ds-nav.ds-mm") < p.js.indexOf(minJs(TOUCH_JS)), "after the Menu's, the mega menu's and the phone menu's");
    }
  });

  test("no framework: plain HTML, CSS and one small script (under 2 KB)", () => {
    assert.ok(Buffer.byteLength(minJs(TOUCH_JS)) < 2048, String(Buffer.byteLength(minJs(TOUCH_JS))));
    assert.doesNotMatch(TOUCH_JS, /import|require\(|React|innerHTML/);
  });
});

/* -- 4. on a phone --------------------------------------------------------------- */

describe("Drill-down on a phone (the IA site's choice)", () => {
  const p = home(site(mega, { phoneMenu: "button", phoneStyle: "drill", phoneOpens: "screen" }));

  test("the first screen lists the top items; a mega item opens its panel: Back, the title, its groups (icon, name, line), the bar's words and link; the focus goes to Back", () => {
    const { d, doc, nav, tg, click, words, vis } = phone(p);
    assert.ok(nav.classList.contains("ds-pxj"), "the script marks the folded menu");
    click(tg);
    assert.ok(nav.classList.contains("ds-open"));
    const ul = nav.querySelector(":scope>ul");
    assert.deepEqual(words(ul, ":scope>li>a,:scope>li>.ds-px-go"), ["Services", "Dental", "About", "Reviews", "Service area", "Blog", "Contact"]);
    assert.deepEqual(words(ul, ".ds-mega a,.ds-mega button"), [], "no group or link shows on the first screen");
    const li = ul.querySelector(".ds-mm-li");
    const go = li.querySelector(".ds-px-go");
    click(go);
    assert.equal(go.getAttribute("aria-expanded"), "true");
    assert.ok(li.classList.contains("ds-px-in"));
    const back = li.querySelector(".ds-mega-in>.ds-px-hd>.ds-px-bk");
    assert.equal(doc.activeElement, back, "the focus moves into the new level");
    assert.deepEqual(words(ul, "button,a,.ds-px-t,.ds-mega-bar>span:first-child"), ["Menu", "Services", "Digital Presence How people find you, and what they see when they do.", "Digital Marketing Leads in, followed up, and turned into customers.", "Not sure which you need? A free call sorts it out.", "See all services"]);
    assert.ok(!vis(li.querySelector(".ds-mega-bar .ds-btn")), "the header's button is at the bottom, not in the bar");
    assert.ok(vis(li.querySelector(".ds-px-gr .ds-mg-ic")), "groups show their icons");
    d.window.close();
  });

  test("a group opens its panel: Back named after its parent, title, line, its links (words and line) and All of <group>; Back returns, the focus on the row that opened it", () => {
    const { d, doc, nav, tg, click, words } = phone(p);
    click(tg);
    const ul = nav.querySelector(":scope>ul");
    const li = ul.querySelector(".ds-mm-li");
    click(li.querySelector(".ds-px-go"));
    const g0 = li.querySelector(".ds-mg-p .ds-px-gr");
    click(g0);
    assert.equal(g0.getAttribute("aria-expanded"), "true");
    const gBack = li.querySelector(".ds-mg-p>.ds-px-hd>.ds-px-bk");
    assert.equal(doc.activeElement, gBack);
    assert.deepEqual(words(ul, "button,a,p"), ["Services", "Digital Presence", "How people find you, and what they see when they do.",
      "Web Design Fast, clear sites built to bring in calls.", "SEO Local search that puts you in front of the right people.", "All of Digital Presence"]);
    click(gBack);
    assert.equal(g0.getAttribute("aria-expanded"), "false");
    assert.equal(doc.activeElement, g0, "Back puts the focus on the group's row");
    assert.ok(words(ul, ".ds-px-gr").length === 2);
    click(li.querySelector(".ds-mega-in>.ds-px-hd>.ds-px-bk"));
    assert.equal(doc.activeElement, li.querySelector(".ds-px-go"));
    assert.equal(words(ul, ":scope>li>a,:scope>li>.ds-px-go").length, 7, "back on the first screen");
    d.window.close();
  });

  test("Escape closes the menu (focus on the Menu button); opening it again starts at the first screen", () => {
    const { d, doc, nav, tg, click, key, words } = phone(p);
    click(tg);
    const li = nav.querySelector(".ds-mm-li");
    click(li.querySelector(".ds-px-go"));
    click(li.querySelector(".ds-px-gr"));
    key("Escape");
    assert.ok(!nav.classList.contains("ds-open"));
    assert.equal(doc.activeElement, tg);
    click(tg);
    assert.equal(nav.querySelectorAll(".ds-px-in").length, 0);
    assert.ok([...nav.querySelectorAll(".ds-px-go,.ds-px-gr")].every((b) => b.getAttribute("aria-expanded") === "false"));
    assert.equal(words(nav.querySelector(":scope>ul"), ":scope>li>a,:scope>li>.ds-px-go").length, 7);
    d.window.close();
  });

  test("full screen: the header's buttons pinned at the bottom (Call, then the button), the row's button gives way to Close", () => {
    const { d, nav, tg, click, vis } = phone(p);
    click(tg);
    const foot = nav.querySelector(".ds-pm-foot");
    assert.deepEqual([...foot.querySelectorAll(".ds-pm-fb>a")].map((a) => a.textContent), ["Call (319) 555-0142", "Get a free quote"]);
    assert.ok(vis(foot));
    assert.ok(!vis(nav.querySelector(".ds-pm-btn")), "open full screen, the row is the logo and Close");
    d.window.close();
  });

  test("reduced motion: no slide", () => {
    const run = (reducedMotion) => {
      const { d, nav, tg, click, all } = phone(p, { reducedMotion });
      click(tg);
      const li = nav.querySelector(".ds-mm-li");
      click(li.querySelector(".ds-px-go"));
      const v = valueOf(all, li.querySelector(".ds-mega"), "animation");
      d.window.close();
      return v;
    };
    assert.match(run(false), /^ds-px-sl /);
    assert.equal(run(true), "none");
    assert.match(TOUCH_CSS, /@media \(prefers-reduced-motion:reduce\)\{\.ds-px-ch\{transition:none\}\}/);
  });
});

describe("Accordion on a phone", () => {
  test("a mega item opens in place, one open at a time per level; groups show their icons; a group's links end with All of <group>; the item ends with its bar link", () => {
    const p = home(site(mega, { phoneStyle: "accordion" }));
    const { d, doc, nav, tg, click, words, vis } = phone(p);
    click(tg);
    const ul = nav.querySelector(":scope>ul");
    const [svc, dental] = ul.querySelectorAll(".ds-mm-li");
    const go = svc.querySelector(".ds-px-go");
    click(go);
    assert.equal(doc.activeElement === go || doc.activeElement === doc.body, true, "the focus stays on the row (what opened is right under it)");
    assert.deepEqual(words(ul, ":scope>li>a,:scope>li>.ds-px-go"), ["Services", "Dental", "About", "Reviews", "Service area", "Blog", "Contact"], "everything stays on one screen");
    assert.deepEqual(words(svc, ".ds-px-gr,.ds-mega-bl"), ["Digital Presence", "Digital Marketing", "See all services"], "groups (no line), then the bar link");
    assert.ok(vis(svc.querySelector(".ds-px-gr .ds-mg-ic")));
    assert.ok(!vis(svc.querySelector(".ds-mega-bar>span:first-child")), "not the bar's words");
    const [g0, g1] = svc.querySelectorAll(".ds-px-gr");
    click(g0);
    assert.deepEqual(words(svc, ".ds-mg-a,.ds-px-all"), ["Web Design", "SEO", "All of Digital Presence"]);
    click(g1);
    assert.deepEqual([g0.getAttribute("aria-expanded"), g1.getAttribute("aria-expanded")], ["false", "true"], "one group open at a time");
    assert.deepEqual(words(svc, ".ds-mg-a,.ds-px-all"), ["CRM Setup"]);
    click(dental.querySelector(".ds-px-go"));
    assert.equal(go.getAttribute("aria-expanded"), "false", "one item open at a time");
    assert.ok(!vis(svc.querySelector(".ds-mega")));
    assert.equal(svc.querySelectorAll(".ds-px-in").length, 0, "closing an item closes what was open in it");
    click(dental.querySelector(".ds-px-go"));
    assert.equal(dental.querySelector(".ds-px-go").getAttribute("aria-expanded"), "false", "a second tap closes it");
    d.window.close();
  });

  test("a plain drop-down (the AI build's Services): its links and All of Services under it; no Back", () => {
    const p = home(site());
    const { d, nav, tg, click, words } = phone(p);
    click(tg);
    const li = nav.querySelector("li.ds-px");
    click(li.querySelector(".ds-px-go"));
    assert.deepEqual(words(li, ":scope>ul a,:scope>ul button"), ["Deep Plant Cleaning", "Warehouse Floor Care", "Office Janitorial", "All of Services"]);
    d.window.close();
  });
});

describe("Simple on a phone", () => {
  test("big plain links: a link with a list or a mega menu under it is a link to its page; nothing opens", () => {
    const p = home(site(mega, { phoneStyle: "simple" }));
    const { d, nav, tg, click, words, all } = phone(p);
    click(tg);
    const ul = nav.querySelector(":scope>ul");
    assert.deepEqual(words(ul, "a,button"), ["Services", "Dental", "About", "Reviews", "Service area", "Blog", "Contact"]);
    assert.equal(valueOf(all, ul.querySelector(":scope>li>a"), "font-size"), "20px");
    assert.equal(valueOf(all, ul.querySelector(":scope>li>a"), "font-weight"), "800");
    d.window.close();
  });
});

/* -- 5. fallbacks ------------------------------------------------------------------- */

describe("without the phone script, without any script, and on a computer", () => {
  const p = home(site(mega, { phoneStyle: "drill" }));

  test("without the phone script the folded list of before shows: every group's name and every link", () => {
    const { d, nav, tg, click, words } = phone(p, { keep: (id) => id !== "menu-touch" });
    assert.ok(!nav.classList.contains("ds-pxj"));
    click(tg);
    assert.deepEqual(words(nav.querySelector(".ds-mm-li"), ".ds-mg-fh,.ds-mg-n"), ["Digital Presence", "Web Design", "SEO", "Digital Marketing", "CRM Setup"]);
    assert.deepEqual(words(nav, ".ds-px-go,.ds-px-gr,.ds-px-bk,.ds-px-all"), [], "none of the phone pieces");
    d.window.close();
  });

  test("without any script the top links are all there (the menu does not fold) and none of the phone pieces show", () => {
    const { d, nav, words } = phone(p, { js: false });
    assert.deepEqual(words(nav.querySelector(":scope>ul"), ":scope>li>a"), ["Services", "Dental", "About", "Reviews", "Service area", "Blog", "Contact"]);
    assert.deepEqual(words(nav, ".ds-px-go,.ds-px-gr,.ds-px-hd,.ds-px-all,.ds-px-ft"), []);
    d.window.close();
  });

  test("every rule that shows a phone piece or sets a look needs the phone script's mark (.ds-pxj); the rest only hide the phone pieces", () => {
    for (const c of [TOUCH_CSS, TOUCH_LEVELS_CSS, TOUCH_ACCORDION_CSS, TOUCH_DRILL_CSS, TOUCH_SIMPLE_CSS]) {
      for (const r of rules(c)) {
        if (r.selector.includes(".ds-pxj")) continue;
        const hides = r.decls.length === 1 && r.decls[0] === "display" && /^\.ds-nav \.ds-px-/.test(r.selector);
        assert.ok(hides || r.selector === ".ds-px-ch", r.selector);
      }
    }
  });

  test("on a computer the script does not mark the menu and no phone piece shows", () => {
    const { d, nav, words } = phone(p, { width: 1280 });
    assert.ok(!nav.classList.contains("ds-pxj"));
    assert.deepEqual(words(nav, ".ds-px-go,.ds-px-gr,.ds-px-hd,.ds-px-all,.ds-px-ft,.ds-px-bk"), []);
    d.window.close();
  });

  test("the phone pieces' hiding rule outweighs the Menu's and the mega menu's own link rules", () => {
    const hide = rules(TOUCH_CSS)[0];
    assert.equal(hide.selector, ".ds-nav .ds-px-go");
    for (const r of rules(TOUCH_CSS).filter((x) => x.decls.join() === "display" && x.selector.startsWith(".ds-nav .ds-px-"))) {
      for (const rival of [".ds-nav a:where(:not(.ds-btn))", ".ds-mega a:where(:not(.ds-btn))", ".ds-nav li ul a"]) assert.ok(cmp(specificity(r.selector), specificity(rival)) > 0, `${r.selector} over ${rival}`);
    }
  });
});

/* -- 6. Opens as, the header's buttons, the parts, the Studio ----------------------- */

describe("Opens as", () => {
  const hdr = { header: { phone: "", hours: "", cta: null, logo: null, home: { href: "/" } } };
  const w = (options, id = "m") => ({ id, type: "nav-menu", content: {}, options });

  test("Automatic keeps how each Menu opened before: full screen with Call and Menu, under the row with the header's button, the drop-down otherwise", () => {
    assert.equal(phoneOpensOf(w({ phoneMenu: "screen" }), hdr), "screen");
    assert.equal(phoneOpensOf(w({}, "hdr-menu-4"), hdr), "screen", "the AI build's header");
    assert.equal(phoneOpensOf(w({ phoneMenu: "button" }), hdr), "panel");
    assert.equal(phoneOpensOf(w({ phoneMenu: "dropdown" }), hdr), "panel");
    assert.equal(phoneOpensOf(w({ phoneOpens: "screen" }), {}), "panel", "outside a header it always drops down");
  });

  test("Full screen on a header Menu that dropped down gives it the phone row (logo, Call, Menu) and its Close; Drop-down panel drops the list under the row", () => {
    assert.equal(phoneMenuOf(w({ phoneMenu: "dropdown", phoneOpens: "screen" }), hdr), "screen");
    const full = home(site(undefined, { phoneMenu: "dropdown", phoneOpens: "screen" }));
    assert.match(navOf(full.html), /^<nav class="ds-nav ds-ps-a ds-pm"/);
    const panel = home(site(undefined, { phoneMenu: "screen", phoneOpens: "panel" }));
    assert.match(navOf(panel.html), /^<nav class="ds-nav ds-ps-a ds-pm ds-pm-d"/);
    assert.match(css(panel), /\.ds-nav\.ds-pm\.ds-pm-d\.ds-open\{position:static/);
    // The row with the header's button opens under the row as before, or full screen when set.
    assert.match(navOf(home(site(undefined, { phoneMenu: "button" })).html), /^<nav class="ds-nav ds-ps-a ds-pm ds-pm-b ds-pm-d"/);
    assert.match(navOf(home(site(undefined, { phoneMenu: "button", phoneOpens: "screen" })).html), /^<nav class="ds-nav ds-ps-a ds-pm ds-pm-b"/);
  });

  test("open under the row, the list is in the page's flow (nothing laid over the page); open full screen it is its own layer with the foot in its own row", () => {
    const p = home(site(mega, { phoneMenu: "screen", phoneOpens: "panel" }));
    const { d, nav, tg, click, all } = phone(p);
    click(tg);
    assert.equal(valueOf(all, nav, "position"), "static");
    d.window.close();
    const f = home(site(mega, { phoneMenu: "screen", phoneOpens: "screen" }));
    const x = phone(f);
    x.click(x.tg);
    assert.equal(valueOf(x.all, x.nav, "position"), "fixed");
    assert.equal(valueOf(x.all, x.nav.querySelector(".ds-pm-foot"), "grid-area"), "3/1/4/3", "the buttons in their own row under the list, never over it");
    x.d.window.close();
  });
});

describe("Header buttons at the bottom", () => {
  test("on (the default): Call, then the header's button, one row if they fit (else one under another), then the hours; the row with the header's button gets it at the bottom too", () => {
    const nav = navOf(home(site()).html);
    assert.match(nav, /<div class="ds-pm-foot"><div class="ds-pm-fb"><a class="ds-pm-tel" href="tel:3195550142">Call \(319\) 555-0142<\/a><a class="ds-pm-cta" href="\/contact\/">Get a free quote<\/a><\/div><p class="ds-pm-hrs">Mon to Fri, 8am to 5pm<\/p><\/div><\/nav>$/);
    assert.match(navOf(home(site(undefined, { phoneMenu: "button" })).html), /<div class="ds-pm-fb"><a class="ds-pm-tel"[^>]*>Call \(319\) 555-0142<\/a><a class="ds-pm-cta" href="\/contact\/">Get a free quote<\/a><\/div>/);
    assert.match(PHONE_MENU_CSS, /\.ds-nav\.ds-pm \.ds-pm-fb\{display:flex;flex-wrap:wrap;gap:10px\}\.ds-nav\.ds-pm \.ds-pm-fb>a\{flex:1 1 auto;white-space:nowrap\}/);
  });

  test("off: no buttons at the bottom (the hours stay)", () => {
    const nav = navOf(home(site(undefined, { phoneButtons: false })).html);
    assert.match(nav, /<div class="ds-pm-foot"><p class="ds-pm-hrs">Mon to Fri, 8am to 5pm<\/p><\/div><\/nav>$/);
    assert.doesNotMatch(nav, /ds-pm-fb|ds-pm-cta|ds-pm-tel/);
  });

  test("a header Menu that drops down: the buttons as the list's last row (only folded); outside a header none", () => {
    const p = home(site(undefined, { phoneMenu: "dropdown" }));
    assert.match(navOf(p.html), /<li class="ds-px-ft"><a href="tel:3195550142">Call<\/a><a class="ds-px-pri" href="\/contact\/">Get a free quote<\/a><\/li><\/ul><\/nav>$/);
    const { d, nav, tg, click, vis, all } = phone(p);
    click(tg);
    const ft = nav.querySelector(".ds-px-ft");
    assert.ok(vis(ft));
    assert.equal(valueOf(all, ft, "flex-wrap"), "wrap", "one row if they fit");
    d.window.close();
    const desk = phone(p, { width: 1280 });
    assert.ok(!desk.vis(desk.nav.querySelector(".ds-px-ft")));
    desk.d.window.close();
    const body = { schema: "ia-design", version: 1, mode: "website", id: "b", title: "B", theme: site().theme, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "m", type: "nav-menu", content: {} }] }] }] };
    assert.doesNotMatch(/<nav[\s\S]*?<\/nav>/.exec(compilePage(body, { kit: KIT }).html)[0], /ds-px-ft/);
  });
});

describe("the Style tab's phone parts win over the phone menu's own looks", () => {
  const looks = [...rules(TOUCH_SIMPLE_CSS), ...rules(TOUCH_LEVELS_CSS), ...rules(TOUCH_DRILL_CSS), ...rules(TOUCH_ACCORDION_CSS), ...rules(PHONE_MENU_CSS)]
    .filter((r) => r.decls.some((d) => ["font-size", "color", "background", "background-color"].includes(d)));

  test("each part's selector weighs at least as much as every look rule it meets, and part rules are written after them", () => {
    const items = (xs) => [SERVICES, TEETH, { label: "About", link: { href: "/about/" }, children: [{ label: "Team", link: { href: "/team/" } }] }, ...xs.slice(3)];
    const d = new JSDOM(navOf(home(site(items, { phoneStyle: "drill" })).html)).window.document;
    const nav = d.querySelector("nav");
    nav.classList.add("ds-js", "ds-pxj", "ds-open", "d-hdr-menu-4");
    for (const [k, part] of Object.entries(NAV_MENU.parts).filter(([k]) => k.startsWith("phone"))) {
      for (const raw of part.selector.split(",")) {
        const sel = `.d-hdr-menu-4${raw.trim().slice(1)}`;
        const base = sel.replace(/::after$/, "");
        const els = [...d.querySelectorAll(base)];
        assert.ok(els.length, `${k}: ${sel} meets something`);
        for (const r of looks) {
          const rb = r.selector.replace(/::after$/, "");
          if ((r.selector.endsWith("::after")) !== sel.endsWith("::after")) continue;
          if (!els.some((e) => { try { return e.matches(rb); } catch { return false; } })) continue;
          // "All of" and the bar's link keep the accent color (as a button would); a part's size still reaches them.
          if (/ds-px-all|ds-mega-bl/.test(r.selector) && !r.decls.includes("font-size")) continue;
          assert.ok(cmp(specificity(sel), specificity(r.selector)) >= 0, `${k}: ${sel} vs ${r.selector}`);
        }
      }
    }
  });

  test("compiled, a part's rule comes after the phone menu's CSS", () => {
    const s = site(mega);
    for (const p of s.parts) for (const sec of p.sections) for (const c of sec.columns) for (const w of c.widgets) if (w.type === "nav-menu") w.style = { parts: { phoneLinks: { fontSize: 18, color: "#112233" } } };
    const c = css(home(s));
    const at = c.indexOf(".d-hdr-menu-4.ds-pxj.ds-open>ul>li>a,.d-hdr-menu-4.ds-pxj.ds-open .ds-px-go{color:#112233;font-size:18px}");
    assert.ok(at > c.indexOf(minCss(TOUCH_DRILL_CSS)), "after");
  });
});

describe("the Studio: the phone preview", () => {
  const s = site(mega);
  const header = s.parts.find((p) => p.kind === "header");
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "hdr", title: "Header", theme: s.theme, sections: header.sections };
  const draw = (extras) => compilePage(doc, { site: s, kit: KIT, annotate: true, pagePath: "/", extras }).html;

  test("the link open in the panel is drawn open one level in on a phone: the menu open, that item in, its row expanded", () => {
    const nav = (h) => /<nav class="ds-nav[^"]*"[^>]*aria-label="Main">[\s\S]*?<\/nav>/.exec(h)?.[0] ?? "";
    const html = nav(draw({ megaOpen: { widgetId: "hdr-menu-4", index: 0 } }));
    assert.match(html, /^<nav class="ds-nav ds-ps-d ds-mm ds-open ds-pm"/);
    assert.match(html, /<li class="ds-mm-li ds-mm-open ds-px-in" data-ds-keep>/);
    assert.match(html, /<button class="ds-px-go" type="button" aria-expanded="true" aria-controls="hdr-menu-4-m-p0">/);
    assert.match(html, /<button class="ds-nav-tg" type="button" aria-expanded="true"/);
    assert.match(nav(draw(undefined)), /^<nav class="ds-nav ds-ps-d ds-mm ds-pm"/);
    assert.doesNotMatch(nav(draw(undefined)), /ds-open|ds-px-in/);
    // Published: never.
    assert.doesNotMatch(navOf(compileSite(s, { kit: KIT, extras: { megaOpen: { widgetId: "hdr-menu-4", index: 0 } } }).pages[0].html), /ds-px-in|class="ds-nav[^"]*ds-open|ds-px-go[^>]*aria-expanded="true"/);
  });

  test("the canvas (no scripts) marks a folded Menu the way the phone script does, and an open menu's section sits over the sections after it", async () => {
    const src = fs.readFileSync(path.join(ROOT, "src/design/ui/CanvasChrome.ts"), "utf8");
    assert.match(src, /n\.classList\.toggle\("ds-pxj", !!b && win\.getComputedStyle\(b\)\.display !== "none"\)/);
    assert.match(src, /win\.addEventListener\("resize", markFolded\)/);
    assert.ok(CHROME_CSS.includes(".ds-s:has(.ds-mm-open),.ds-s:has(.ds-nav.ds-open){z-index:25}"));
    // Its z-index beats the next section's inner box (z-index 1 in the page's own CSS), where an empty "Drop widgets here" column sits.
    assert.match(fs.readFileSync(path.join(ROOT, "src/design/compile.ts"), "utf8"), /\.ds-in\{position:relative;z-index:1;/);
  });
});

/* -- 7. existing designs --------------------------------------------------------------- */

describe("existing designs (no Phone menu setting)", () => {
  const strip = withoutPhonePieces;

  test("outside the Menu every page is byte for byte as before (HTML, CSS and script; 184 pages: the AI build with each Menu option and with mega menus, the IA sample site, the blank site, every page, post, header and footer start)", async () => {
    const before = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/phone-menu-before-1115.json"), "utf8"));
    const now = await phoneMenuCases(ROOT);
    assert.deepEqual(Object.keys(now.pages), Object.keys(before.pages));
    assert.equal(Object.keys(before.pages).length, 184);
    for (const k of Object.keys(before.pages)) for (const f of ["html", "css", "js"]) assert.equal(now.pages[k][f], before.pages[k][f], `${k} ${f}`);
  });

  test("in the Menu only the phone pieces change: the style's class, the rows, Back and titles, All of, the bottom's buttons (now Call first, and on the row with the header's button), the drop-down row; nothing else", async () => {
    const before = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/phone-menu-before-1115.json"), "utf8"));
    const now = await phoneMenuCases(ROOT);
    let changed = 0;
    for (const k of Object.keys(before.navs)) {
      assert.equal(now.navs[k].length, before.navs[k].length, k);
      now.navs[k].forEach((n, i) => {
        if (n !== before.navs[k][i]) changed++;
        assert.equal(strip(n), strip(before.navs[k][i]), `${k} menu ${i}`);
      });
    }
    assert.ok(changed >= 21, `every case's menus changed (${changed})`);
  });

  test("what Automatic gives each existing case", async () => {
    const now = await phoneMenuCases(ROOT);
    // The first Menu is the header's (the others, a footer's, keep their own).
    const style = (k) => /^<nav class="[^"]*ds-ps-([sad])/.exec(now.navs[k][0])?.[1] ?? "none";
    const got = Object.fromEntries(Object.keys(now.navs).map((k) => [k, style(k)]));
    assert.equal(got["ai-build"], "a", "the AI build's Services list: Accordion");
    for (const k of ["ai-build-mega-dropdown", "ai-build-mega-screen", "ai-build-mega-button"]) assert.equal(got[k], "d", k);
    assert.equal(got["ai-build-bpNever"], "a", "set never to fold, its full-screen phone menu still folds on phones");
    console.log("Automatic per existing case:", JSON.stringify(got));
  });
});

/* -- 8. space between, one arrow, drop-down widths ------------------------------------- */

describe("Space between (Elementor's Nav Menu)", () => {
  test("no value: no class, no rule, no CSS piece (the 1.4em gap as before)", () => {
    const p = home(site(undefined, { phoneMenu: "dropdown" }));
    assert.doesNotMatch(navOf(p.html), /ds-sp\b/);
    assert.doesNotMatch(css(p), /--ds-nav-gap/);
    assert.match(css(p), /\.ds-nav>ul\{display:flex;flex-wrap:wrap;gap:\.25em 1\.4em;/);
  });

  test("14 px: the top links' column gap, with a tablet and a phone value of its own", () => {
    const p = home(site(undefined, { phoneMenu: "dropdown", space: 14, "space@tablet": 10, "space@phone": 0 }));
    assert.match(navOf(p.html), /^<nav class="ds-nav ds-sp ds-ps-a d-hdr-menu-4"/);
    const c = css(p);
    assert.ok(c.includes(".ds-nav:where(.ds-sp)>ul{column-gap:var(--ds-nav-gap,1.4em)}"));
    assert.match(c, /\.d-hdr-menu-4\{--ds-nav-gap:14px\}/);
    assert.match(c, /@media \(max-width:1024px\)\{[^@]*\.d-hdr-menu-4\{--ds-nav-gap:10px\}/);
    assert.doesNotMatch(c, /--ds-nav-gap:0px/, "0 on a phone follows the larger screen");
    // It weighs what the Menu's own gap weighs and comes after it.
    assert.deepEqual(specificity(".ds-nav:where(.ds-sp)>ul"), specificity(".ds-nav>ul"));
    assert.ok(c.indexOf(".ds-nav:where(.ds-sp)>ul") > c.indexOf(".ds-nav>ul{"));
    const only = css(home(site(undefined, { phoneMenu: "dropdown", "space@tablet": 8 })));
    assert.ok(only.includes("var(--ds-nav-gap,1.4em)"), "a tablet value alone keeps 1.4em on computers");
  });

  test("on a computer the 14 px gap is what the top list gets", () => {
    const p = home(site(undefined, { phoneMenu: "dropdown", space: 14 }));
    const { d, nav, all } = phone(p, { width: 1428 });
    assert.equal(valueOf(all, nav.querySelector(":scope>ul"), "column-gap"), "var(--ds-nav-gap,1.4em)");
    assert.equal(valueOf(all, nav, "--ds-nav-gap"), "14px");
    d.window.close();
  });
});

describe("one arrow per menu, and drop-downs as wide as their longest link", () => {
  const withAbout = (items) => [SERVICES, { label: "About", link: { href: "/about/" }, children: [{ label: "Our commitment to nonprofits", link: { href: "/about/nonprofits/" } }] }, ...items.slice(2)];

  test("Arrow marks beside a mega menu: the plain drop-down wears the mega item's own arrow icon (not the small triangle)", () => {
    const nav = navOf(home(site(withAbout, { indicator: "chevron", phoneMenu: "dropdown" })).html);
    assert.ok(nav.includes(`About<span class="ds-sub-i" aria-hidden="true">${MEGA_CHEVRON}</span></a>`));
    assert.ok(nav.includes(`aria-label="Show the Services menu">${MEGA_CHEVRON}</button>`), "the same icon");
    assert.doesNotMatch(nav, /&#9662;|▾/);
  });

  test("without a mega menu the marks are as before (the triangle, or the plus)", () => {
    assert.match(navOf(home(site(undefined, { indicator: "chevron", phoneMenu: "dropdown" })).html), /Services<span class="ds-sub-i" aria-hidden="true">&#9662;<\/span>/);
    assert.match(navOf(home(site(withAbout, { indicator: "plus", phoneMenu: "dropdown" })).html), /About<span class="ds-sub-i" aria-hidden="true">\+<\/span>/);
  });

  test("a desktop drop-down is as wide as its longest link on one line (at most 24em), only on a page with one; folded it wraps as before", () => {
    const p = home(site(withAbout, { phoneMenu: "dropdown" }));
    const c = css(p);
    assert.ok(c.includes(".ds-nav li ul{width:max-content;max-width:min(24em,calc(100vw - 32px))}"));
    const { d, nav, all } = phone(p, { width: 1428 });
    const ul = nav.querySelector("li ul");
    assert.equal(valueOf(all, ul, "width"), "max-content");
    d.window.close();
    const small = phone(p, { width: 375 });
    assert.equal(valueOf(small.all, small.nav.querySelector("li ul"), "width"), "auto");
    small.d.window.close();
    assert.ok(!css(home(site(plain, { phoneMenu: "dropdown" }))).includes("width:max-content"), "no drop-down, no rule");
  });
});
