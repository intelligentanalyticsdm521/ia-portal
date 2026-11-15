// test/website-mega-menu.test.mjs: mega menus in Website Studio's Menu widget
// (approved mockups MOCKUP_STUDIO_MEGA_MENU_2026-11-15 and
// MOCKUP_IA_SITE_MENUS_2026-11-15, Brandon, 15 Nov 2026).
//
//   1. The schema: a link's Opens (a list of links, two panels, columns), each
//      kind's fields in the mockup's order and words, and their defaults.
//   2. Compile: two panels and columns, the bar, the width, the header's button.
//   3. The phone fold: folded, each group or section is a small heading with
//      its links under it (the CSS outweighs the open panel's own).
//   4. Keyboard and aria: the script (Enter or Space, Escape, focus and clicks
//      leaving, pointer over, touch), aria-expanded and aria-controls.
//   5. The Studio: the open link drawn open in the preview, words typed in place,
//      and the panel's fields shown only for the kind picked.
//   6. Plain menus unchanged: every plain menu compiles as on review/1111
//      (test/fixtures/plain-menus-review1111.json) but for the phone menu
//      styles' pieces (test/website-phone-menu-styles.test.mjs holds the rest
//      of every page byte for byte).
//
// Mutations that turn these red (run by hand, 15 Nov 2026; see the report).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

import { normalizeSite } from "../src/design/schema.ts";
import { compileSite, compilePage } from "../src/design/compile.ts";
import { minCss } from "../src/design/html.ts";
import { blankWidget } from "../src/design/widgets/types.ts";
import { NAV_MENU } from "../src/design/widgets/site.ts";
import { MEGA_CSS, MEGA_JS, MEGA_ITEM_SLOTS, megaKind } from "../src/design/widgets/megaMenu.ts";
import { editedPathValue } from "../src/design/ui/inlineEdit.ts";
import { itemFieldShown } from "../src/design/ui/SlotEditors.tsx";
import { kitFromBrand } from "../src/arion/build/buildForm.ts";
import { rules, specificity, cmp } from "./helpers/cssSpecificity.mjs";
import { plainMenuCases } from "./helpers/plainMenuCases.mjs";
import { withoutPhonePieces } from "./helpers/phoneMenuCases.mjs";
import { SERVICES, DENTAL } from "./helpers/megaMenuSamples.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/ai-build-site.json"), "utf8"));
const KIT = kitFromBrand({ colors: { primary: "#14532D", secondary: "#F59E0B", accent: "#65A30D" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: true });

/** The AI build's site with its header Menu's links changed by `items` and its options by `options`. */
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
const both = (items) => [SERVICES, DENTAL, ...items.slice(2)];
const css = (p) => p.criticalCss + p.css;

/* -- 1. the schema -------------------------------------------------------- */

describe("the schema: a link's Opens and each kind's fields", () => {
  const item = NAV_MENU.slots.items.item;

  test("Opens has the three choices in the mockup's order and words; a link without it is the plain list", () => {
    assert.deepEqual(Object.keys(item).slice(0, 4), ["label", "link", "opens", "children"]);
    assert.equal(item.opens.type, "choice");
    assert.equal(item.opens.default, "list");
    assert.equal(item.opens.look, "cards");
    assert.deepEqual(item.opens.choices.map((c) => [c.value, c.label, c.help]), [
      ["list", "A list of links", "The plain dropdown (today)."],
      ["two", "Mega menu: two panels", "Groups on the left; point at one and its links list on the right."],
      ["cols", "Mega menu: columns", "Sections side by side: a picture or icon, a heading, then links."],
    ]);
    assert.deepEqual(item.opens.choices.map((c) => c.chip ?? null), [null, "two panels", "columns"]);
    assert.equal(megaKind({}), "list");
    assert.equal(megaKind({ opens: "list" }), "list");
    assert.equal(megaKind({ opens: "anything" }), "list");
    assert.equal(megaKind({ opens: "two" }), "two");
    assert.equal(megaKind({ opens: "cols" }), "cols");
    // "Under it" is the plain list's own; each kind's fields show only with it.
    assert.deepEqual(item.children.when, { key: "opens", is: ["list"] });
    assert.deepEqual(item.groups.when, { key: "opens", is: ["two"] });
    assert.deepEqual(item.openOn.when, { key: "opens", is: ["two"] });
    assert.deepEqual(item.sections.when, { key: "opens", is: ["cols"] });
    assert.deepEqual(item.perRow.when, { key: "opens", is: ["cols"] });
    for (const k of ["width", "bar", "barLabel", "barLink", "barButton"]) assert.deepEqual(item[k].when, { key: "opens", is: ["two", "cols"] }, k);
  });

  test("two panels: a group's icon, name, one line, link, its links (icon or none, words, line, destination) and Title over the links", () => {
    const g = item.groups.item;
    assert.equal(item.groups.label, "Left side: groups");
    assert.equal(item.groups.addLabel, "+ Add a group");
    assert.deepEqual(Object.entries(g).map(([k, s]) => [k, s.type, s.label]), [
      ["icon", "icon", "Icon"], ["name", "text", "Name"], ["line", "text", "One line under it"], ["link", "link", "Goes to (when clicked)"],
      ["links", "list", "Right side: its links"], ["title", "choice", "Title over the links"], ["titleText", "text", "Your own words"],
    ]);
    assert.deepEqual(Object.entries(g.links.item).map(([k, s]) => [k, s.type, s.label]), [
      ["label", "text", "Words"], ["line", "text", "One line under it (optional)"], ["link", "link", "Goes to"], ["icon", "icon", "Icon (or none)"],
    ]);
    assert.equal(g.links.addLabel, "+ Add a link");
    assert.deepEqual(g.title.choices.map((c) => c.label), ["The group's name", "Your own words", "None"]);
    assert.equal(g.title.default, "name");
    assert.deepEqual(g.titleText.when, { key: "title", is: ["own"] });
    assert.equal(item.openOn.default, "hover");
    assert.deepEqual(item.openOn.choices.map((c) => c.label), ["Pointer over a group (click on touch screens)", "Click"]);
  });

  test("columns: a section's picture, icon or none, heading, heading link and links; 2 to 5 in a row, 4 to start", () => {
    const s = item.sections.item;
    assert.equal(item.sections.addLabel, "+ Add a section");
    assert.deepEqual(Object.entries(s).map(([k, x]) => [k, x.type, x.label]), [
      ["heading", "text", "Heading"], ["media", "choice", "Picture or icon"], ["image", "image", "Picture"], ["icon", "icon", "Icon"],
      ["link", "link", "Heading goes to (optional)"], ["links", "list", "Links"],
    ]);
    assert.deepEqual(s.media.choices.map((c) => c.label), ["Picture", "Icon", "None"]);
    assert.equal(s.media.default, "picture");
    assert.deepEqual(s.image.when, { key: "media", is: ["picture"] });
    assert.deepEqual(s.icon.when, { key: "media", is: ["icon"] });
    assert.deepEqual(item.perRow.choices.map((c) => c.value), ["2", "3", "4", "5"]);
    assert.equal(item.perRow.default, "4");
  });

  test("both kinds: the width (page or content), the bar (words, link words, destination) and the header's button, with the phone note", () => {
    assert.deepEqual(item.width.choices.map((c) => [c.value, c.label]), [["page", "The whole page width"], ["content", "The content width"]]);
    assert.equal(item.width.default, "page");
    assert.equal(item.width.heading, "Both kinds");
    assert.deepEqual(["bar", "barLabel", "barLink", "barButton"].map((k) => [item[k].type, item[k].label]), [
      ["text", "Bar along the bottom"], ["text", "Its link words"], ["link", "Goes to"], ["bool", "Show the header's button in the bar"],
    ]);
    assert.match(item.barButton.help, /^On a phone it opens in the phone menu one level at a time \(the Menu's Phone menu > Style\), each group with its icon and line\./);
    assert.equal(NAV_MENU.options.megaGap.default, 0);
  });

  test("a new Menu starts as before: plain links, nothing set for mega menus", () => {
    const w = blankWidget(NAV_MENU, "m1");
    assert.deepEqual(w.content.items, [{ label: "Home", link: { href: "/" } }, { label: "About", link: { href: "/about/" } }, { label: "Contact", link: { href: "/contact/" } }]);
    assert.ok(w.content.items.every((r) => megaKind(r) === "list"));
  });

  test("the panel shows each field only for the kind picked (Opens unset reads as A list of links)", () => {
    assert.equal(itemFieldShown(item.children, {}, item), true);
    assert.equal(itemFieldShown(item.groups, {}, item), false);
    assert.equal(itemFieldShown(item.groups, { opens: "two" }, item), true);
    assert.equal(itemFieldShown(item.children, { opens: "two" }, item), false);
    assert.equal(itemFieldShown(item.sections, { opens: "two" }, item), false);
    assert.equal(itemFieldShown(item.bar, { opens: "cols" }, item), true);
    assert.equal(itemFieldShown(item.bar, { opens: "list" }, item), false);
    const s = item.sections.item;
    assert.equal(itemFieldShown(s.image, {}, s), true, "a new section starts with a picture");
    assert.equal(itemFieldShown(s.icon, { media: "icon" }, s), true);
    assert.equal(itemFieldShown(s.image, { media: "none" }, s), false);
    assert.equal(itemFieldShown(item.groups.item.titleText, { title: "own" }, item.groups.item), true);
    assert.equal(itemFieldShown(item.groups.item.titleText, {}, item.groups.item), false);
    assert.strictEqual(MEGA_ITEM_SLOTS.opens, item.opens);
  });
});

/* -- 2. compile ------------------------------------------------------------ */

describe("compile: two panels", () => {
  const p = home(site(both));
  const nav = navOf(p.html);
  const li = /<li class="ds-mm-li">[\s\S]*?<\/li>(?=<li)/.exec(nav)?.[0] ?? "";

  test("the link, its button (aria-expanded, aria-controls) and the panel it controls; the Menu is marked as holding mega menus", () => {
    // (ds-ps-d: the phone menu's style, Drill-down with a mega menu; MOCKUP_PHONE_MENUS_2026-11-15)
    assert.match(nav, /^<nav class="ds-nav ds-ps-d ds-mm ds-pm" aria-label="Main">/);
    assert.match(li, /^<li class="ds-mm-li"><a href="\/services\/">Services<\/a><button class="ds-mm-tg" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p0" aria-label="Show the Services menu"><svg[^>]*aria-hidden="true">/);
    assert.match(li, /<div class="ds-mega ds-mega-two ds-mega-w" id="hdr-menu-4-m-p0"><div class="ds-mega-in"><div class="ds-px-hd">[\s\S]*?<\/div><div class="ds-mg">/);
  });

  test("groups on the left: icon tile, name, one line; the first selected; each a button that controls its links; a group's link rides along", () => {
    assert.match(li, /<div class="ds-mg-l"><button class="ds-mg-g ds-on" type="button" aria-expanded="true" aria-controls="hdr-menu-4-m-p0-g0" data-href="\/services\/#digital-presence"><span class="ds-mg-ic"><svg class="ds-ic" width="30" height="30"[^>]*>[\s\S]*?<\/svg><\/span><span class="ds-mg-gt"><span class="ds-mg-gn">Digital Presence<\/span><span class="ds-mg-gd">How people find you, and what they see when they do\.<\/span><\/span><\/button>/);
    assert.match(li, /<button class="ds-mg-g" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p0-g1">/, "a group without a link has no data-href");
  });

  test("its links on the right, one under another: icon (or none), words, the line under it; the title is the group's name (a link), your own words, or none", () => {
    // (each group also carries the phone menu's row and Back first: PX)
    const PX = '<button class="ds-px-gr"[\\s\\S]*?<\\/button><div class="ds-px-hd">[\\s\\S]*?<\\/div>';
    assert.match(li, new RegExp('<div class="ds-mg-p ds-on" id="hdr-menu-4-m-p0-g0">' + PX + '<p class="ds-mg-fh">Digital Presence<\\/p>'));
    assert.match(li, /<p class="ds-mg-fh">Digital Presence<\/p><p class="ds-mg-t"><a class="ds-mg-tl" href="\/services\/#digital-presence">Digital Presence<\/a><\/p><p class="ds-mg-d">How people find you, and what they see when they do\.<\/p><div class="ds-mg-ls" id="hdr-menu-4-m-p0-g0-l"><a class="ds-mg-a" href="\/services\/web-design\/"><span class="ds-mg-ic"><svg[^>]*>[\s\S]*?<\/svg><\/span><span class="ds-mg-w"><span class="ds-mg-n">Web Design<\/span><span class="ds-mg-s">Fast, clear sites built to bring in calls\.<\/span><\/span><\/a>/);
    assert.match(li, new RegExp('<div class="ds-mg-p" id="hdr-menu-4-m-p0-g1">' + PX + '<p class="ds-mg-fh">Digital Marketing<\\/p><p class="ds-mg-t"><span class="ds-mg-tl">Marketing that follows up<\\/span><\\/p>'));
    assert.match(li, /<a class="ds-mg-a" href="\/services\/crm\/"><span class="ds-mg-w"><span class="ds-mg-n">CRM Setup<\/span><\/span><\/a>/, "no icon, no line: neither is drawn");
    const none = navOf(home(site((items) => [{ ...SERVICES, groups: [{ ...SERVICES.groups[0], title: "none" }] }, ...items.slice(1)])).html);
    assert.doesNotMatch(none, /ds-mg-t"/);
    assert.match(none, /<p class="ds-mg-fh">Digital Presence<\/p><p class="ds-mg-d">/);
    assert.ok(!/class="ds-mg-l"[^>]*>[\s\S]*?<ul/.test(li), "no list inside the panel (the plain dropdown's rules never reach it)");
  });

  test("the bar along the bottom: words, the link words, and the header's button in its own look", () => {
    assert.match(li, /<div class="ds-mega-bar"><span>Not sure which you need\? A free call sorts it out\.<\/span><span class="ds-mega-bls"><a class="ds-mega-bl" href="\/services\/">See all services<\/a><a class="ds-btn ds-s d-[A-Za-z0-9_-]+" href="\/contact\/">Get a free quote<\/a><\/span><\/div><\/div><\/div><\/li>$/);
    const off = navOf(home(site((items) => [{ ...SERVICES, barButton: false }, ...items.slice(1)])).html);
    assert.doesNotMatch(off, /ds-mega-bar[\s\S]*ds-btn/);
    const bare = navOf(home(site((items) => [{ ...SERVICES, bar: "", barLabel: "", barButton: false }, ...items.slice(1)])).html);
    assert.doesNotMatch(bare, /ds-mega-bar/, "nothing in it: no bar");
  });

  test("Opens the right side on Click is carried for the script", () => {
    assert.match(navOf(home(site((items) => [{ ...SERVICES, openOn: "click" }, ...items.slice(1)])).html), /<div class="ds-mg" data-open="click">/);
    assert.match(nav, /<div class="ds-mg">/);
  });

  test("its CSS and script ship once, only with it; the script runs after the Menu's own and before the phone menu's", () => {
    assert.equal(css(p).split(minCss(MEGA_CSS)).length - 1, 1);
    assert.equal(p.js.split('document.querySelectorAll(".ds-nav.ds-mm")').length - 1, 1);
    assert.ok(p.js.indexOf('n.classList.add("ds-js")') < p.js.indexOf(".ds-nav.ds-mm"));
    assert.ok(p.js.indexOf(".ds-nav.ds-mm") < p.js.indexOf('document.querySelectorAll(".ds-nav.ds-pm")'));
    const plain = home(site());
    assert.ok(!css(plain).includes(minCss(MEGA_CSS)));
    assert.ok(!plain.js.includes(".ds-nav.ds-mm"));
  });

  test("how far below the menu it opens: a rule on the Menu only when set", () => {
    assert.ok(!css(p).includes("--ds-mega-gap:"));
    const gap = home(site(both, { megaGap: 12 }));
    assert.match(css(gap), /\.d-hdr-menu-4\{[^}]*--ds-mega-gap:12px/);
    assert.match(MEGA_CSS, /\.ds-mega\{[^}]*padding-top:var\(--ds-mega-gap,0px\)/);
  });
});

describe("compile: columns", () => {
  const nav = navOf(home(site(both)).html);
  const li = /<li class="ds-mm-li"><a href="\/services\/">Services<\/a><button[^>]*aria-controls="hdr-menu-4-m-p1"[\s\S]*?<\/li>/.exec(nav)?.[0] ?? "";

  test("sections side by side (3 in a row here), the content width", () => {
    assert.match(li, /<div class="ds-mega ds-mega-cols ds-mega-c" id="hdr-menu-4-m-p1"><div class="ds-mega-in"><div class="ds-px-hd">[\s\S]*?<\/div><div class="ds-mc ds-mc-3">/);
    assert.match(MEGA_CSS, /\.ds-mega\.ds-mega-c\{max-width:var\(--ds-content,1200px\);margin:0 auto\}/);
    for (const n of [2, 3, 5]) assert.ok(MEGA_CSS.includes(`.ds-mc.ds-mc-${n}{grid-template-columns:repeat(${n},minmax(0,1fr))}`));
    assert.match(navOf(home(site((items) => [{ ...DENTAL, perRow: undefined }, ...items.slice(1)])).html), /class="ds-mc ds-mc-4"/, "4 to start");
    assert.match(navOf(home(site((items) => [{ ...DENTAL, perRow: "9" }, ...items.slice(1)])).html), /class="ds-mc ds-mc-5"/, "never more than 5");
  });

  test("each section: the picture (lazy, never the page's main picture) or the icon, the heading under it (a link when it has one), then its links", () => {
    assert.match(li, /<div class="ds-mc-c"><button class="ds-px-gr"[\s\S]*?<\/button><div class="ds-px-hd">[\s\S]*?<\/div><span class="ds-mc-m"><img src="https:\/\/example\.com\/general\.png" alt="General dentistry" width="150" height="150" loading="lazy" decoding="async"><\/span><p class="ds-mc-h"><a class="ds-mc-hl" href="\/general-dentistry\/">General Services<\/a><\/p><div class="ds-mc-ls" id="hdr-menu-4-m-p1-c0-l"><a href="\/crowns-bridges-veneers\/">Crowns, Bridges, Veneers<\/a><a href="\/composite-restorations\/">Composite Restorations<\/a><\/div><a class="ds-px-all" href="\/general-dentistry\/">All of General Services<\/a><\/div>/);
    assert.match(li, /<div class="ds-px-hd">(?:(?!<div class="ds-mc-c">)[\s\S])*?<\/div><span class="ds-mc-m ds-mc-i"><svg class="ds-ic" width="40" height="40"[^>]*>[\s\S]*?<\/svg><\/span><p class="ds-mc-h"><span class="ds-mc-hl">Enhanced Services<\/span><\/p>/);
    assert.match(li, /<div class="ds-mc-c"><button class="ds-px-gr" type="button" aria-expanded="false" aria-controls="hdr-menu-4-m-p1-c2-l"><span class="ds-px-gw">(?:(?!<div class="ds-mc-c">)[\s\S])*?<\/div><p class="ds-mc-h"><span class="ds-mc-hl">Emergency<\/span><\/p>/, "None: no picture or icon");
    assert.ok(!li.includes("fetchpriority"));
  });
});

/* -- 3. the phone fold ----------------------------------------------------- */

describe("the phone fold", () => {
  const all = rules(MEGA_CSS);
  const weight = (sel) => specificity(sel);
  const find = (pred) => all.filter((r) => pred(r.selector));

  test("folded (the phone menu, a Menu folded on phones only, or on tablets and phones), the panel lists in the menu and outweighs the open panel and the closed one", () => {
    assert.match(MEGA_CSS, /@media \(max-width:767px\)\{[^@]*\.ds-nav\.ds-js\.ds-pm \.ds-mm-li>\.ds-mega\{display:block;position:static/);
    assert.match(MEGA_CSS, /@media \(max-width:767px\)\{[^@]*\.ds-nav\.ds-js\.ds-bp-phone \.ds-mm-li>\.ds-mega\{display:block;position:static/);
    assert.match(MEGA_CSS, /@media \(max-width:1024px\)\{\.ds-nav:where[^@]*\.ds-nav\.ds-js:not\(\.ds-bp-phone,\.ds-bp-never\) \.ds-mm-li>\.ds-mega\{display:block;position:static/);
    const folded = find((s) => s.endsWith(".ds-mm-li>.ds-mega") && s.startsWith(".ds-nav.ds-js")).map((r) => weight(r.selector));
    assert.equal(folded.length, 3);
    // (Without the script nothing folds, so the no-script pointer-over rule never meets these.)
    for (const rival of [".ds-mega", ".ds-mm-li.ds-mm-open>.ds-mega", ".ds-mega.ds-mega-c"]) {
      for (const f of folded) assert.ok(cmp(f, weight(rival)) > 0, `${f} over ${rival}`);
    }
  });

  test("each group or section becomes a small heading with its links under it: the side panel, the titles, icons, lines, pictures and the bar go; every group shows", () => {
    const P = ".ds-nav.ds-js.ds-pm";
    const gone = [".ds-mm-tg", ".ds-mg-l", ".ds-mg-t", ".ds-mg-d", ".ds-mg-ic", ".ds-mg-s", ".ds-mc-m", ".ds-mega-bar"];
    assert.ok(MEGA_CSS.includes(gone.map((c) => `${P} ${c}`).join(",") + "{display:none}"), "hidden when folded");
    assert.ok(MEGA_CSS.includes(`${P} .ds-mg-fh,${P} .ds-mc-h{display:block;`), "the small headings");
    assert.match(MEGA_CSS, /\.ds-nav\.ds-js\.ds-pm \.ds-mg-fh,\.ds-nav\.ds-js\.ds-pm \.ds-mc-h\{display:block;[^}]*font-size:\.75rem;font-weight:800;letter-spacing:\.06em;text-transform:uppercase;color:var\(--ds-muted\)/);
    // Every group's links show folded, over the computer's "only the selected group".
    const one = weight(".ds-nav.ds-js .ds-mg-p");
    const shown = weight(`${P} .ds-mg-p`);
    assert.ok(cmp(shown, one) > 0);
    assert.ok(MEGA_CSS.indexOf(`${P} .ds-mg-p`) > MEGA_CSS.indexOf(".ds-nav.ds-js .ds-mg-p.ds-on{display:grid}"), "and comes after the selected group's own rule");
    assert.match(MEGA_CSS, /\.ds-mg-fh\{display:none\}/, "the small heading is for the fold only");
  });

  test("folded, the Menu stands as it did (its dropdown hangs from it) and the open phone menu still fills the screen", () => {
    // Unfolded the Menu lets the panel hang from the header's band; folded it is relative again; both weigh one class, so the open phone menu's position:fixed (one class, written later) wins.
    for (const r of all.filter((x) => x.decls.includes("position") && x.selector.startsWith(".ds-nav:where("))) assert.deepEqual(weight(r.selector), [0, 1, 0], r.selector);
    const p = home(site(both));
    const c = css(p);
    assert.ok(c.indexOf(minCss(MEGA_CSS)) < c.indexOf(".ds-nav:where(.ds-pm.ds-open){position:fixed"), "the phone menu's CSS is written after");
    // The open phone menu marks a mega link like a link with a list under it.
    assert.match(MEGA_CSS, /\.ds-nav\.ds-pm\.ds-open>ul>li\.ds-mm-li>a::after\{content:"";[^}]*transform:rotate\(45deg\)\}/);
  });

  test("the phone mockup: the folded menu's markup has the group names, then the links' words, in order", () => {
    const p = home(site(both));
    const d = new JSDOM(`<style>${css(p)}</style>${p.html.replace(/<script[^>]*><\/script>/g, "")}`);
    const li = d.window.document.querySelector(".ds-mm-li");
    const words = [...li.querySelectorAll(".ds-mg-fh,.ds-mg-n")].map((e) => (e.classList.contains("ds-mg-fh") ? `# ${e.textContent}` : e.textContent));
    assert.deepEqual(words, ["# Digital Presence", "Web Design", "SEO", "# Digital Marketing", "CRM Setup"]);
    d.window.close();
  });
});

/* -- 4. keyboard, pointer and aria ----------------------------------------- */

describe("keyboard, pointer, touch and aria (the script)", () => {
  function dom(items = both) {
    const p = home(site(items, { phoneMenu: "dropdown" }));
    const html = `<style>${css(p)}</style>` + p.html.replace(/<script src="[^"]*" defer><\/script>/, "");
    const d = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true });
    const w = d.window;
    w.matchMedia = () => ({ matches: false, addEventListener() {} });
    w.eval(p.js);
    const doc = w.document;
    const nav = doc.querySelector(".ds-nav.ds-mm");
    const li = nav.querySelector(".ds-mm-li");
    const tg = li.querySelector(".ds-mm-tg");
    const state = (x = li) => ({ open: x.classList.contains("ds-mm-open"), expanded: x.querySelector(".ds-mm-tg").getAttribute("aria-expanded") });
    const key = (el, k) => el.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));
    const kbClick = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }));
    const mouseClick = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    return { d, w, doc, nav, li, tg, state, key, kbClick, mouseClick };
  }

  test("the button names the panel it controls; Enter or Space (a keyboard click) opens it, again closes it", () => {
    const { d, doc, li, tg, state, kbClick } = dom();
    assert.ok(doc.getElementById(tg.getAttribute("aria-controls")) === li.querySelector(".ds-mega"));
    assert.deepEqual(state(), { open: false, expanded: "false" });
    kbClick(tg);
    assert.deepEqual(state(), { open: true, expanded: "true" });
    kbClick(tg);
    assert.deepEqual(state(), { open: false, expanded: "false" });
    d.window.close();
  });

  test("Escape closes it and the focus goes back to its button; opening one closes the other", () => {
    const { d, doc, nav, li, tg, state, key, kbClick } = dom();
    kbClick(tg);
    li.querySelector(".ds-mg-a").focus();
    key(doc.activeElement, "Escape");
    assert.deepEqual(state(), { open: false, expanded: "false" });
    assert.equal(doc.activeElement, tg);
    const other = nav.querySelectorAll(".ds-mm-li")[1];
    kbClick(tg);
    kbClick(other.querySelector(".ds-mm-tg"));
    assert.deepEqual(state(), { open: false, expanded: "false" });
    assert.deepEqual(state(other), { open: true, expanded: "true" });
    d.window.close();
  });

  test("Tab reaches every group and link: all are buttons or links, none taken out of the tab order", () => {
    const { d, li } = dom();
    const stops = [...li.querySelectorAll(".ds-mega a, .ds-mega button")];
    assert.ok(stops.length >= 7);
    for (const el of stops) { assert.ok(["A", "BUTTON"].includes(el.tagName)); assert.equal(el.getAttribute("tabindex"), null); }
    d.window.close();
  });

  test("a group: Enter or Space shows its links (aria-expanded moves with it); a mouse click on a group without a link shows them too", () => {
    const { d, doc, li, kbClick, mouseClick } = dom();
    const [g0, g1] = li.querySelectorAll(".ds-mg-g");
    const panel = (g) => doc.getElementById(g.getAttribute("aria-controls"));
    kbClick(g1);
    assert.deepEqual([g0.getAttribute("aria-expanded"), g1.getAttribute("aria-expanded")], ["false", "true"]);
    assert.deepEqual([panel(g0).classList.contains("ds-on"), panel(g1).classList.contains("ds-on")], [false, true]);
    kbClick(g0);
    assert.equal(panel(g0).classList.contains("ds-on"), true, "Enter on a group with a link shows it, it does not leave the page");
    mouseClick(g1);
    assert.equal(panel(g1).classList.contains("ds-on"), true);
    d.window.close();
  });

  test("pointer over a link opens its panel and over a group shows its links; leaving closes it after a short pause; a click outside closes it", async () => {
    const { d, w, doc, li, state } = dom();
    li.dispatchEvent(new w.MouseEvent("mouseenter"));
    assert.deepEqual(state(), { open: true, expanded: "true" });
    const g1 = li.querySelectorAll(".ds-mg-g")[1];
    g1.dispatchEvent(new w.MouseEvent("mouseenter"));
    assert.equal(g1.getAttribute("aria-expanded"), "true");
    li.dispatchEvent(new w.MouseEvent("mouseleave"));
    assert.equal(state().open, true, "not at once");
    await new Promise((r) => setTimeout(r, 220));
    assert.deepEqual(state(), { open: false, expanded: "false" });
    li.dispatchEvent(new w.MouseEvent("mouseenter"));
    doc.body.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    assert.deepEqual(state(), { open: false, expanded: "false" });
    d.window.close();
  });

  test("Opens the right side on Click: pointer over a group does not switch it", () => {
    const { d, w, li } = dom((items) => [{ ...SERVICES, openOn: "click" }, ...items.slice(1)]);
    const g1 = li.querySelectorAll(".ds-mg-g")[1];
    g1.dispatchEvent(new w.MouseEvent("mouseenter"));
    assert.equal(g1.getAttribute("aria-expanded"), "false");
    g1.dispatchEvent(new w.MouseEvent("click", { bubbles: true, detail: 1 }));
    assert.equal(g1.getAttribute("aria-expanded"), "true");
    d.window.close();
  });

  test("touch: the first tap on the link opens the panel (it does not leave the page), pointer over does nothing, a tap on a group shows its links", () => {
    const { d, w, nav, li, state } = dom();
    const tap = (el) => {
      const e = new w.Event("pointerdown", { bubbles: true });
      Object.defineProperty(e, "pointerType", { value: "touch" });
      el.dispatchEvent(e);
      el.dispatchEvent(new w.MouseEvent("mouseenter"));
      const c = new w.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
      el.dispatchEvent(c);
      return c;
    };
    const a = li.querySelector("a");
    const first = tap(a);
    assert.equal(first.defaultPrevented, true);
    assert.deepEqual(state(), { open: true, expanded: "true" });
    // Open now, the next tap is the link's own (the script lets it through).
    const second = new w.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    let passed = null;
    nav.addEventListener("click", (e) => { passed = !e.defaultPrevented; e.preventDefault(); }, { once: true }); // jsdom cannot leave the page
    a.dispatchEvent(second);
    assert.equal(passed, true);
    const g1 = li.querySelectorAll(".ds-mg-g")[1];
    tap(g1);
    assert.equal(g1.getAttribute("aria-expanded"), "true");
    d.window.close();
  });

  test("folded (the Menu's button is showing), none of it runs: the CSS lists everything", () => {
    const { d, w, doc, li, tg, state, kbClick } = dom();
    doc.head.insertAdjacentHTML("beforeend", "<style>.ds-nav-tg{display:inline-flex !important}</style>");
    li.dispatchEvent(new w.MouseEvent("mouseenter"));
    assert.equal(state().open, false);
    kbClick(tg);
    assert.equal(state().open, true, "its button still toggles (it is hidden folded)");
    li.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(state().open, true, "Escape is the phone menu's then");
    d.window.close();
  });

  test("without the script it still opens: on pointer over and keyboard focus, every group's links shown; motion respects reduced motion", () => {
    assert.ok(MEGA_CSS.includes(".ds-nav:not(.ds-js) .ds-mm-li:hover>.ds-mega,.ds-nav:not(.ds-js) .ds-mm-li:focus-within>.ds-mega,.ds-mm-li.ds-mm-open>.ds-mega{display:block}"));
    assert.ok(MEGA_CSS.includes(".ds-nav.ds-js .ds-mg-p{display:none}.ds-nav.ds-js .ds-mg-p.ds-on{display:grid}"), "only with the script does one group show at a time");
    assert.match(MEGA_CSS, /@media \(prefers-reduced-motion:reduce\)\{\.ds-mm-open>\.ds-mega\{animation:none\}\.ds-mm-tg \.ds-ic\{transition:none\}\}/);
    assert.match(MEGA_JS, /e\.key==="Escape"/);
    assert.match(MEGA_JS, /focusout/);
  });
});

/* -- 5. the Studio ------------------------------------------------------- */

describe("the Studio: the open link drawn open, words typed in place", () => {
  const s = site(both);
  const header = s.parts.find((p) => p.kind === "header");
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "hdr", title: "Header", theme: s.theme, sections: header.sections };
  const draw = (extras) => compilePage(doc, { site: s, kit: KIT, annotate: true, pagePath: "/", extras }).html;

  test("the link open in the panel is drawn open (and kept open) on the canvas, its words marked for typing in place", () => {
    const html = draw({ megaOpen: { widgetId: "hdr-menu-4", index: 0 } });
    // (ds-px-in: drawn one level in on a phone too, phone menu styles)
    assert.match(html, /<li class="ds-mm-li ds-mm-open ds-px-in" data-ds-keep><a href="\/services\/">Services<\/a><button class="ds-mm-tg" type="button" aria-expanded="true"/);
    assert.match(html, /<span class="ds-mg-gn" data-ds-edit="items\.0\.groups\.0\.name">Digital Presence<\/span>/);
    assert.match(html, /<span class="ds-mg-n" data-ds-edit="items\.0\.groups\.0\.links\.1\.label">SEO<\/span>/);
    assert.match(html, /<span class="ds-mg-tl" data-ds-edit="items\.0\.groups\.1\.titleText">Marketing that follows up<\/span>/);
    assert.match(html, /<a class="ds-mega-bl" href="\/services\/" data-ds-edit="items\.0\.barLabel">See all services<\/a>/);
    assert.match(html, /<span class="ds-mc-hl" data-ds-edit="items\.1\.sections\.1\.heading">Enhanced Services<\/span>/);
    assert.doesNotMatch(html, /<li class="ds-mm-li ds-mm-open"[^>]*><a href="\/services\/">Services<\/a><button[^>]*aria-controls="hdr-menu-4-m-p1"/, "only that one");
    assert.doesNotMatch(draw({ megaOpen: { widgetId: "another", index: 0 } }), /class="ds-mm-li ds-mm-open"/);
    assert.doesNotMatch(draw(undefined), /class="ds-mm-li ds-mm-open"/);
  });

  test("a published page never carries the preview's marks", () => {
    const p = home(s);
    assert.doesNotMatch(p.html, /data-ds-edit=|data-ds-keep|class="ds-mm-li ds-mm-open"/);
    // The extras only reach the preview.
    const pub = compileSite(s, { kit: KIT, extras: { megaOpen: { widgetId: "hdr-menu-4", index: 0 } } }).pages[0];
    assert.doesNotMatch(pub.html, /class="ds-mm-li ds-mm-open"|data-ds-keep/);
  });

  test("typed words go back to the slot at their path; any other path changes nothing", () => {
    const w = { id: "m", type: "nav-menu", content: { items: structuredClone([SERVICES, DENTAL]) } };
    const r = editedPathValue(w, "items.0.groups.1.links.0.label", "  CRM   set up ");
    assert.equal(r.slot, "items");
    assert.equal(r.value[0].groups[1].links[0].label, "CRM set up");
    assert.equal(w.content.items[0].groups[1].links[0].label, "CRM Setup", "the widget itself is not changed");
    assert.equal(r.value[1], w.content.items[1]);
    assert.equal(editedPathValue(w, "items.0.bar", "New words").value[0].bar, "New words");
    assert.equal(editedPathValue(w, "items.0.titleText", "x").value[0].titleText, "x", "a field not set yet");
    assert.equal(editedPathValue(w, "items.9.label", "x"), null);
    assert.equal(editedPathValue(w, "items.0.groups", "x"), null, "a list is not words");
    assert.equal(editedPathValue(w, "items.0.link", "x"), null, "a link is not words");
    assert.equal(editedPathValue(w, "items.__proto__.x", "x"), null);
    assert.equal(editedPathValue(w, "items", "x"), null);
  });
});

/* -- 6. plain menus unchanged ---------------------------------------------- */

describe("plain menus unchanged", () => {
  test("every plain menu (the AI build's header with each Menu option, the IA sample site, every header template) compiles as on review/1111 but for the phone menu styles' pieces", async () => {
    const before = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/plain-menus-review1111.json"), "utf8"));
    const now = await plainMenuCases(ROOT);
    assert.deepEqual(Object.keys(now.pages), Object.keys(before.pages));
    assert.ok(Object.keys(before.pages).length >= 100);
    // The rest of every page (outside the Menu) is held byte for byte by test/website-phone-menu-styles.test.mjs.
    for (const k of Object.keys(before.navs)) assert.deepEqual(now.navs[k].map(withoutPhonePieces), before.navs[k].map(withoutPhonePieces), `the menus on ${k}`);
  });
});
