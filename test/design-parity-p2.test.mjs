// test/design-parity-p2.test.mjs — the Design Studio parity build, P2 list
// (spec DESIGN_STUDIO_PARITY_SPEC_2026-11-01, build list items 20-28 and
// multi-select). Unit tests of the compilers, the edit operations and the
// pure UI tables. They are not a walk: nothing here clicks the builder.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { blankWidget } from "../src/design/widgets/types.ts";
import { rules, specificity, cmp, subject } from "./helpers/cssSpecificity.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const one = (w, mode = "website") => normalizeDoc({ schema: "ia-design", version: 1, mode, id: "p", title: "P", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets: Array.isArray(w) ? w : [w] }] }] });
const page = (w) => compilePage(one(w));
const css = (p) => p.criticalCss + p.css;
const W = (type, id, extra = {}) => ({ ...blankWidget(WIDGETS[type], id), ...extra, options: { ...blankWidget(WIDGETS[type], id).options, ...(extra.options ?? {}) } });

describe("item 20: Style parts and options for Gallery, Carousel, Accordion, Tabs, Menu, Testimonial, Icon box, Image box, Price table, Form, Social icons", () => {
  const TYPES = ["gallery", "carousel", "accordion", "tabs", "nav-menu", "testimonial", "icon-box", "image-box", "price-table", "form", "social-icons"];

  test("each has Style parts, every part is words, a picture, an icon or a box, and every part reaches the page", () => {
    for (const t of TYPES) {
      const def = WIDGETS[t];
      assert.ok(def.parts && Object.keys(def.parts).length >= 2, `${t} has parts`);
      for (const [k, p] of Object.entries(def.parts)) {
        assert.ok(["text", "picture", "icon", "box"].includes(p.kind ?? "text"), `${t}.${k} kind`);
        const w = W(t, "w1", { style: { parts: { [k]: { color: "#123456" } } } });
        const c = css(page(w));
        const want = p.selector.split(",").map((x) => x.trim()).map((x) => (x.startsWith("&") ? `.d-w1${x.slice(1)}` : x.startsWith(">") ? `.d-w1${x}` : `.d-w1 ${x}`)).join(",");
        assert.ok(c.includes(`${want}{color:#123456}`), `${t}.${k}: ${want}`);
      }
    }
  });

  test("option CSS is written once, only on a page that uses it; a default widget adds no bytes (older designs keep theirs)", () => {
    const plain = page(W("accordion", "a1"));
    assert.doesNotMatch(css(plain), /ds-chev/);
    const two = page([W("accordion", "a1", { options: { icon: "chevron" } }), W("accordion", "a2", { options: { icon: "chevron" } })]);
    assert.equal(css(two).split(".ds-acc:where(.ds-chev) summary::after{content:''").length - 1, 1);
    // The same widget with no options at all (an older design) draws as it always did: each question opens on its own.
    const old = { id: "a1", type: "accordion", content: {} };
    assert.equal(page(old).html, page(W("accordion", "a1", { options: { oneOpen: false } })).html);
    assert.doesNotMatch(page(old).html, /<details name=/);
  });

  test("Accordion: one open at a time (the browser's own), first one open, arrow or no icon, icon on the left, FAQ markup", () => {
    const p = page(W("accordion", "a1", { options: { oneOpen: true, openFirst: true, icon: "chevron", iconSide: "left", faq: true }, content: { items: [{ title: "Q <1>", body: "<p>A &amp; B</p>" }, { title: "Q2", body: "<p>C</p>" }] } }));
    assert.equal((p.html.match(/<details name="acc-a1"/g) || []).length, 2);
    assert.match(p.html, /<details name="acc-a1" open><summary>Q &lt;1&gt;/);
    assert.match(p.html, /class="ds-acc ds-chev ds-icl/);
    const ld = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(p.html);
    assert.ok(ld, "FAQ markup");
    assert.doesNotMatch(ld[1], /</, "nothing in it can close the script early");
    const faq = JSON.parse(ld[1]);
    assert.equal(faq["@type"], "FAQPage");
    assert.equal(faq.mainEntity[0].name, "Q <1>");
    assert.equal(faq.mainEntity[0].acceptedAnswer.text, "A & B");
    const none = page(W("accordion", "a1", { options: { icon: "none", iconSide: "left" } }));
    assert.match(none.html, /class="ds-acc ds-noic"/, "no icon: the side does not matter");
  });

  test("Accordion parts: the open title and its icon have their own look", () => {
    const c = css(page(W("accordion", "a1", { style: { parts: { titleOpen: { background: "#eeeeee" }, iconOpen: { color: "#ff0000" } } } })));
    assert.ok(c.includes(".d-a1 details[open]>summary{background-color:#eeeeee}"));
    assert.ok(c.includes(".d-a1 details[open]>summary::after{color:#ff0000}"));
  });

  test("Tabs: titles line up center, end or fill the row; beside the panel on wider screens; the selected title has its own look", () => {
    const p = page(W("tabs", "t1", { options: { align: "stretch", layout: "side" }, style: { parts: { tabActive: { color: "#ffffff", background: "#000000" } } } }));
    assert.match(p.html, /class="ds-tabs ds-tj-stretch ds-side d-t1"/);
    assert.match(p.html, /aria-orientation="vertical"/);
    assert.ok(css(p).includes(".ds-tabs:where(.ds-tj-stretch) [role=tab]{flex:1 1 0}"));
    assert.match(css(p), /@media \(min-width:768px\)\{\.ds-tabs:where\(\.ds-side\.ds-js\)\{display:grid/);
    assert.ok(css(p).includes(".d-t1 [role=tab][aria-selected=true]{color:#ffffff;background-color:#000000}"));
  });

  test("Gallery: shape, spacing, phone columns, captions and the large view with the one before and after", () => {
    const img = (n) => ({ image: { src: `/p${n}.jpg`, alt: `P${n}`, width: 800, height: 600 }, caption: `Cap ${n}` });
    const p = page(W("gallery", "g1", { options: { ratio: "16/9", gap: 4, phoneColumns: 1, captions: true, lightbox: true, columns: 8 }, content: { images: [img(1), img(2), img(3)] } }));
    assert.match(p.html, /class="ds-gal ds-gr ds-gg ds-gp d-g1"/);
    assert.ok(css(p).includes(".d-g1{--ds-gal-cols:8;--ds-gal-r:16/9;--ds-gal-g:4px;--ds-gal-pc:1}"));
    assert.match(p.html, /<figure><a href="#lb-g1-1" aria-label="See the picture large"><img[^>]*src="\/p1\.jpg"[^>]*><\/a><figcaption>Cap 1<\/figcaption><\/figure>/);
    assert.match(p.html, /id="lb-g1-1" role="dialog"[^>]*><a class="ds-lbx" href="#_" aria-label="Close">&times;<\/a><a class="ds-lbp" href="#lb-g1-3"[^>]*>&lsaquo;<\/a><a class="ds-lbn" href="#lb-g1-2"/);
    assert.match(css(p), /\.ds-gal \.ds-lb:target\{display:grid\}/);
    assert.equal(p.js, "", "the large view needs no script");
    const plain = page(W("gallery", "g1", { content: { images: [img(1)] } }));
    assert.doesNotMatch(plain.html, /<figure|ds-lb/);
  });

  test("Carousel: arrows, dots and turning by itself ship a small script only then; without them the swipe row is as before", () => {
    const slide = (n) => ({ image: { src: `/s${n}.jpg`, alt: "", width: 800, height: 600 }, title: `S${n}` });
    const plain = page(W("carousel", "k1", { content: { slides: [slide(1), slide(2)] } }));
    assert.match(plain.html, /<ul class="ds-car" aria-label="Carousel" tabindex="0"><li><img/);
    assert.equal(plain.js, "");
    const p = page(W("carousel", "k1", { options: { arrows: true, dots: true, autoplay: 5, gap: 24 }, content: { slides: [slide(1), slide(2)] } }));
    assert.match(p.html, /<div class="ds-carw ds-navs d-k1" data-auto="5" role="region" aria-roledescription="carousel" aria-label="Carousel"><ul class="ds-car ds-cg" tabindex="0"><li id="k1-s1">/);
    assert.match(p.html, /<button class="ds-car-nav ds-car-prev" type="button" aria-label="Previous slide">/);
    assert.match(p.html, /<ol class="ds-car-dots"><li><a href="#k1-s1" aria-label="Slide 1" aria-current="true">/);
    assert.match(p.js, /ds-carw/);
    assert.match(p.js, /prefers-reduced-motion/, "turning by itself stops for people who ask for less motion");
    assert.ok(css(p).includes(".ds-carw:not(.ds-js) .ds-car-nav"), "no script: no arrows that do nothing");
  });

  test("Menu: pointer, a mark on links that open a list, fold into a button on phones only or never", () => {
    const items = [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/s/" }, children: [{ label: "A", link: { href: "/a/" } }] }];
    const p = page(W("nav-menu", "m1", { options: { pointer: "underline", indicator: "chevron", breakpoint: "phone" }, content: { items } }));
    // (and the phone menu's style after them: Accordion, a link with a list under it; MOCKUP_PHONE_MENUS_2026-11-15)
    assert.match(p.html, /class="ds-nav ds-pt-line ds-pt-underline ds-bp-phone ds-ps-a"/);
    assert.match(p.html, />Services<span class="ds-sub-i" aria-hidden="true">&#9662;<\/span><\/a><button class="ds-px-go"[^>]*>Services<svg[\s\S]*?<\/button><ul id="m1-m-x1">/);
    assert.doesNotMatch(p.html, />Home<span/, "only a link with a list under it is marked");
    assert.match(css(p), /@media \(min-width:768px\) and \(max-width:1024px\)\{\.ds-nav:where\(\.ds-bp-phone\)\.ds-js \.ds-nav-tg\{display:none\}/);
    const never = page(W("nav-menu", "m1", { options: { breakpoint: "never" }, content: { items } }));
    assert.match(css(never), /@media \(max-width:1024px\)\{\.ds-nav:where\(\.ds-bp-never\)/);
    const plain = page(W("nav-menu", "m1", { content: { items } }));
    assert.match(plain.html, /<nav class="ds-nav ds-ps-a" aria-label="Main">/);
    assert.doesNotMatch(never.html, /<nav class="ds-nav[^"]*ds-ps-/, "a Menu that never folds has no phone menu style");
  });

  test("Form: labels off (the words move into the box, a screen reader still hears them), full-width or placed button, row gap, field and button looks", () => {
    const p = page(W("form", "f1", { options: { labels: false, buttonWidth: "full", rowGap: 20 }, style: { parts: { fields: { background: "#fafafa" }, buttonHover: { background: "#000000" } } } }));
    assert.match(p.html, /class="ds-form ds-nolab ds-bfull d-f1"/);
    assert.match(p.html, /<input type="text" id="f1-name" name="name" required autocomplete="name" placeholder="Name">/);
    assert.match(p.html, /<span>Name <span class="ds-req"/, "the label stays in the page for screen readers");
    assert.ok(css(p).includes(".d-f1{gap:20px}"));
    assert.ok(css(p).includes(".d-f1 input:not([type=checkbox]):not([type=radio]),.d-f1 textarea,.d-f1 select{background-color:#fafafa}"));
    assert.ok(css(p).includes(".d-f1 button:hover{background-color:#000000}"));
    const center = page(W("form", "f1", { options: { buttonAlign: "center" } }));
    assert.match(center.html, /class="ds-form ds-bc"/);
  });

  test("Social icons: shape, size, spacing, each network's own colors; icons have their own look and hover", () => {
    const p = page(W("social-icons", "so", { options: { shape: "square", size: 50, gap: 4, colors: "official", iconSize: 24 } }));
    assert.match(p.html, /class="ds-soc ds-sh ds-sz ds-sg ds-official d-so"/);
    assert.match(p.html, /<a class="ds-n-facebook" href="#"[^>]*><svg class="ds-ic" width="24"/);
    assert.ok(css(p).includes(".d-so{--ds-soc-r:0;--ds-soc-s:50px;--ds-soc-g:4px}"));
    assert.ok(css(p).includes(".ds-soc:where(.ds-official) a:where(.ds-n-facebook){background:#1877F2;color:#fff}"));
    const plain = page(W("social-icons", "so"));
    assert.match(plain.html, /<ul class="ds-soc"><li><a href="#"/);
  });

  test("Testimonial alignment and photo above; Icon box icon on the right, in the middle, its hover color; Image box picture beside, plain look", () => {
    assert.match(page(W("testimonial", "q", { options: { align: "center", photoPos: "top" } })).html, /class="ds-quote ds-qc ds-qt"/);
    const ib = page(W("icon-box", "ib", { options: { layout: "right", vAlign: "middle" }, style: { parts: { iconHover: { color: "#ff0000" } } } }));
    assert.match(ib.html, /class="ds-ib ds-right ds-mid d-ib"/);
    assert.ok(css(ib).includes(".d-ib:hover>.ds-ic{color:#ff0000}"));
    const card = page(W("image-box", "ix", { options: { position: "left", pictureWidth: 30, card: false } }));
    assert.match(card.html, /class="ds-card ds-pl ds-plain d-ix"/);
    assert.ok(css(card).includes(".d-ix{--ds-ibw:30%}"));
  });

  test("Price table: a line under the name, a crossed-out was price, a line under the button", () => {
    const p = page(W("price-table", "pt", { content: { ...blankWidget(WIDGETS["price-table"], "pt").content, subtitle: "For small teams", was: "$149", note: "Cancel any time" } }));
    assert.match(p.html, /<h3>Standard<\/h3><p class="ds-sub">For small teams<\/p><div class="ds-amt"><s class="ds-was">\$149<\/s>\$99<small>/);
    assert.match(p.html, /<\/a><p class="ds-note">Cancel any time<\/p><\/div>/);
  });

  test("a part's icon size sets width and height; a picture part takes a border, opacity and filters", () => {
    const c = css(page(W("icon-box", "ib", { style: { parts: { icon: { width: 60, height: 60, transform: { rotate: 15 } } } } })));
    assert.ok(c.includes(".d-ib .ds-ic{width:60px;max-width:100%;transform:rotate(15deg);height:60px}"));
    const g = css(page(W("gallery", "g", { style: { parts: { picture: { border: { width: 2, color: "#000000" }, opacity: 0.8, filter: { grayscale: 100 } } } } })));
    assert.ok(g.includes(".d-g img{border:2px solid #000000;opacity:0.8;filter:grayscale(100%)}"));
  });

  test("new options and parts of a widget that also lives in email or on a canvas show only where the page compiler honors them", () => {
    for (const t of ["icon-box", "image-box", "social-icons", "testimonial", "gallery"]) {
      const def = WIDGETS[t];
      const all = { ...def.options, ...def.parts };
      for (const [k, o] of Object.entries(all)) {
        if (!o.modes) continue;
        assert.deepEqual([...o.modes].sort(), ["document", "website"], `${t}.${k}`);
      }
    }
    const src = read("src/design/ui/DesignBuilder.tsx");
    // 11 Nov 2026: the same mode guard, now beside the studio's tools (design/tools.ts) and an option's `when`.
    // 16 Nov 2026 (Media Studio): an option under Style or Advanced (o.tab) leaves the Content tab; the same guards.
    assert.match(src, /Object\.entries\(def\.options\)\.filter\(\(\[, o\]\) => !o\.tab && \(!o\.modes \|\| o\.modes\.includes\(mode\)\) && toolOn\(studioId, o\.tool\) && optionShown\(w, def, o\)\)/);
    assert.match(src, /Object\.entries\(def\.parts\)\.filter\(\(\[, part\]\) => !part\.modes \|\| part\.modes\.includes\(mode\)\)/);
  });

  test("the Style tab offers each part kind its own controls (words, picture, icon, box)", () => {
    const src = read("src/design/ui/StyleControls.tsx");
    const body = src.slice(src.indexOf("export function PartFields"), src.indexOf("const DIRS:"));
    assert.match(body, /kind === "icon"[\s\S]*Size \(px\)[\s\S]*Turn \(degrees\)/);
    assert.match(body, /kind === "picture"[\s\S]*Height \(px\)[\s\S]*<BorderFields[\s\S]*<EffectsFields st=\{st\} set=\{set\} filters \/>/);
    assert.match(body, /kind === "box"[\s\S]*<BackgroundFields[\s\S]*<SidesIn label="Padding"[\s\S]*<BorderFields st=\{st\} set=\{set\} \/>/);
    assert.match(body, /<Typography st=\{st\} set=\{set\} fonts=\{fonts\} \/>/, "words get the full typography");
  });

  // The item 7 guard, for option CSS too: no option rule on the widget's own box out-weighs its Style tab.
  const STYLE = /^(color|background|background-color|background-image|font|font-family|font-size|font-weight|line-height|letter-spacing|text-transform|text-align|padding(-\w+)?|margin(-\w+)?|border(-[\w-]+)?|box-shadow|max-width|min-height|gap|font-style|text-decoration|width|z-index|align-self|justify-self|opacity|filter|text-shadow|word-spacing|transform)$/;
  function offenders() {
    const out = [];
    for (const d of Object.values(WIDGETS)) {
      for (const [key, extra] of Object.entries(d.extraCss ?? {})) {
        const main = (/^\.([\w-]+)/.exec(d.css) ?? [])[1];
        if (!main) continue;
        const own = new RegExp(`\\.${main}(?![\\w-])`);
        for (const r of rules(extra)) {
          if (/:(hover|focus|focus-visible|active|checked|target)|::/.test(r.selector)) continue;
          if (!own.test(subject(r.selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, (x) => x.replace(/[\s>]/g, ""))))) continue;
          const sp = specificity(r.selector);
          if (cmp(sp, [0, 1, 0]) <= 0) continue;
          const hits = r.decls.filter((p) => STYLE.test(p));
          if (hits.length) out.push(`${d.type}.${key}: ${r.selector} (${sp.join(",")}) ${hits.join(" ")}`);
        }
      }
    }
    return out;
  }
  test("no option CSS on a widget's own box out-weighs its Style tab (guard)", () => {
    assert.deepEqual(offenders(), []);
  });
  test("the option CSS guard sees an offender when one is planted (mutation check)", () => {
    const real = WIDGETS.tabs.extraCss.side;
    try {
      WIDGETS.tabs.extraCss.side = real.replace(".ds-tabs:where(.ds-side.ds-js){", ".ds-tabs:where(.ds-side).ds-js{");
      assert.ok(offenders().some((x) => x.includes("tabs.side")));
    } finally { WIDGETS.tabs.extraCss.side = real; }
  });
});

import * as ms from "../src/design/multiSelect.ts";
import { findInSite } from "../src/design/editOps.ts";
import { normalizeSite } from "../src/design/schema.ts";
import { compileCanvas } from "../src/design/canvas.ts";
import { zoomStep, canvasLayerRows, framesOf } from "../src/design/ui/CanvasParts.tsx";

const F = (x, y, w = 100, h = 50, extra = {}) => ({ x, y, w, h, ...extra });
function canvasSite(widgets) {
  return normalizeSite({
    schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
    pages: [{ schema: "ia-design", version: 1, mode: "designhub", id: "p", title: "P", size: { width: 1000, height: 800, unit: "px" }, theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "col", widgets }] }] }],
  });
}
const shape = (id, frame) => ({ id, type: "heading", content: { text: id }, frame });

describe("multi-select (canvas and page): Shift-click, a drag box, move, align, spread out, delete, duplicate, group, lock", () => {
  test("Shift-click adds and takes away; the first stays the one the panel shows", () => {
    assert.deepEqual(ms.toggleInSelection(["a"], "b"), ["a", "b"]);
    assert.deepEqual(ms.toggleInSelection(["a", "b"], "a"), ["b"]);
  });

  test("a drag box picks what it touches, in either direction, and leaves hidden ones out", () => {
    const items = [{ id: "a", frame: F(0, 0) }, { id: "b", frame: F(300, 300) }, { id: "c", frame: F(120, 10, 50, 50, { hidden: true }) }];
    assert.deepEqual(ms.boxHits(items, ms.boxFrom(400, 400, 50, 20)), ["a", "b"]);
    assert.deepEqual(ms.boxHits(items, ms.boxFrom(110, 0, 200, 100)), []);
  });

  test("align to each other: left edges, middles, bottoms; a locked one stays", () => {
    const items = [{ id: "a", frame: F(10, 0, 100) }, { id: "b", frame: F(50, 100, 40) }, { id: "c", frame: F(200, 50, 20, 20, { lock: true }) }];
    assert.deepEqual(ms.alignFrames(items, "left"), { b: { x: 10, y: 100 } });
    assert.deepEqual(ms.alignFrames(items, "center"), { a: { x: 65, y: 0 }, b: { x: 95, y: 100 } });
    assert.deepEqual(ms.alignFrames(items, "bottom"), { a: { x: 10, y: 100 } });
  });

  test("spread out evenly: equal gaps, the first and last stay; fewer than three changes nothing", () => {
    const items = [{ id: "a", frame: F(0, 0, 100) }, { id: "b", frame: F(150, 0, 100) }, { id: "c", frame: F(500, 0, 100) }];
    assert.deepEqual(ms.distributeFrames(items, "across"), { b: { x: 250 } });
    assert.deepEqual(ms.distributeFrames(items.slice(0, 2), "across"), {});
  });

  test("moving the group moves each by the same step; a locked one does not move (guard)", () => {
    const items = [{ id: "a", frame: F(0, 0) }, { id: "b", frame: F(10, 10, 10, 10, { lock: true }) }];
    assert.deepEqual(ms.moveFrames(items, 5, -3), { a: { x: 5, y: -3 } });
  });

  test("on the site: delete many is one step (Undo puts them all back), duplicate many, a Container and what is in it count once", () => {
    const s = canvasSite([shape("a", F(0, 0)), shape("b", F(200, 0)), shape("c", F(400, 0))]);
    const d = ms.deleteMany(s, 0, ["a", "c"]);
    assert.equal(d.count, 2);
    assert.equal(findInSite(d.site, 0, "a"), null);
    assert.ok(findInSite(d.site, 0, "b"));
    assert.ok(findInSite(s, 0, "a"), "the site before is untouched, so one Undo brings both back");
    const dup = ms.duplicateMany(s, 0, ["a", "b"]);
    assert.equal(dup.ids.length, 2);
    const box = normalizeSite({ ...s, pages: [{ ...s.pages[0], mode: "website", sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "box", type: "group", content: {}, children: [{ id: "in", type: "heading", content: { text: "x" } }] }] }] }] }] });
    assert.equal(ms.deleteMany(box, 0, ["box", "in"]).count, 1, "the widget inside went with its Container");
  });

  test("group: a click on one selects them all; ungroup clears it and leaves no key behind", () => {
    let s = canvasSite([shape("a", F(0, 0)), shape("b", F(200, 0)), shape("c", F(400, 0))]);
    s = ms.groupFrames(s, 0, ["a", "b"], "g-a");
    assert.deepEqual(ms.groupOf(framesOf(s.pages[0]), "b"), ["a", "b"]);
    assert.deepEqual(ms.groupOf(framesOf(s.pages[0]), "c"), ["c"]);
    s = ms.groupFrames(s, 0, ["a", "b"], null);
    assert.equal("group" in findInSite(s, 0, "a").widget.frame, false);
  });

  test("page: Align sets each one's Align self in one step", () => {
    const s = normalizeSite({ schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
      pages: [{ schema: "ia-design", version: 1, mode: "website", id: "p", title: "P", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "b1", type: "button", content: {} }, { id: "b2", type: "button", content: {} }] }] }] }] });
    const n = ms.setStyleMany(s, 0, ["b1", "b2"], "base", { alignSelf: "center" });
    for (const id of ["b1", "b2"]) assert.equal(findInSite(n, 0, id).widget.style.base.alignSelf, "center");
  });

  test("hidden is left out of the downloads and faint in the editor; lock and hide are on the panel and the layers list", () => {
    const doc = canvasSite([shape("a", F(0, 0, 100, 50, { hidden: true })), shape("b", F(200, 0))]).pages[0];
    assert.doesNotMatch(compileCanvas(doc).svg, />a</);
    assert.match(compileCanvas(doc, { annotate: true }).svg, /opacity="0\.25" data-ds-id="a"/);
    const rows = canvasLayerRows(doc);
    assert.deepEqual(rows.map((r) => r.id), ["b", "a"], "front first");
    assert.equal(rows[1].hidden, true);
    const src = read("src/design/ui/CanvasParts.tsx");
    for (const id of ["ds-frame-lock", "ds-frame-hidden", "ds-canvas-layers", "ds-multi-panel", "ds-multi-align", "ds-multi-spread", "ds-multi-group", "ds-canvas-band", "ds-canvas-locked"]) assert.match(src, new RegExp(id), id);
  });

  test("the stage: Shift-click adds, an empty part starts a drag box, a member of the selection drags them all, a locked one has no handles", () => {
    const src = read("src/design/ui/CanvasParts.tsx");
    assert.match(src, /if \(e\.shiftKey && onSelectMore\) \{ onSelectMore\(id\)/);
    assert.match(src, /bandStart\.current = \{ x: e\.clientX - L\.off/);
    assert.match(src, /L\.selection\.length > 1 && L\.selection\.includes\(id\) \? L\.selection : groupOf\(items, id\)/);
    assert.match(src, /if \(f\.lock\) \{/);
    const chrome = read("src/design/ui/CanvasChrome.ts");
    assert.match(chrome, /if \(w && e\.shiftKey && api\.onSelectMore\) \{ api\.onSelectMore\(w\); return; \}/);
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /case "delete": if \(multi\.length > 1\) \{ e\.preventDefault\(\); doDeleteMany\(\); \}/);
    assert.match(b, /<MultiPanel count=\{multi\.length\}/);
    assert.match(b, /\{hit && multi\.length < 2 && /);
  });

  test("zoom steps in and out from any size; Fit and 100% are buttons; Ctrl and the wheel zoom", () => {
    assert.equal(zoomStep(0.6, 1), 0.75);
    assert.equal(zoomStep(0.6, -1), 0.5);
    assert.equal(zoomStep(3, 1), 3);
    assert.equal(zoomStep(0.25, -1), 0.25);
    const src = read("src/design/ui/CanvasParts.tsx");
    for (const id of ["ds-zoom-in", "ds-zoom-out", "ds-zoom-fit", "ds-zoom-100", "ds-zoom-level"]) assert.match(src, new RegExp(id));
    assert.match(src, /if \(!e\.ctrlKey && !e\.metaKey\) return;/);
  });
});

import { wrapMeasured, wrapLines } from "../src/design/canvas.ts";

describe("item 22: canvas words break where the real font does", () => {
  const tenPx = (t) => t.length * 10;
  test("lines fit the box by measured width; words stay whole; a long word gets its own line", () => {
    assert.deepEqual(wrapMeasured("aa bb cc", 50, tenPx), ["aa bb", "cc"]);
    assert.deepEqual(wrapMeasured("aa bb cc", 49, tenPx), ["aa", "bb", "cc"]);
    assert.deepEqual(wrapMeasured("abcdefghij x", 30, tenPx), ["abcdefghij", "x"]);
    assert.deepEqual(wrapMeasured("one\ntwo", 500, tenPx), ["one", "two"]);
  });

  const doc = (style = {}) => canvasSite([{ id: "t", type: "heading", content: { text: "Spring cleaning special this week" }, style: { base: { fontSize: 40, ...style } }, frame: F(0, 0, 400, 200) }]).pages[0];
  const lines = (svg) => (svg.match(/<tspan/g) || []).length;

  test("a narrow real font fits more on a line than the estimate; a wide one fewer", () => {
    const est = lines(compileCanvas(doc()).svg);
    const narrow = (t, f) => t.length * f.size * 0.3;
    const wide = (t, f) => t.length * f.size * 0.9;
    assert.ok(lines(compileCanvas(doc(), { measure: narrow }).svg) < est, "narrow font: fewer lines");
    assert.ok(lines(compileCanvas(doc(), { measure: wide }).svg) > est, "wide font: more lines");
  });

  test("letter spacing counts after every letter, and capitals are measured as capitals (guard)", () => {
    const seen = [];
    const m = (t, f) => { seen.push(t); return t.length * f.size * 0.3; };
    const plain = lines(compileCanvas(doc(), { measure: m }).svg);
    const spaced = lines(compileCanvas(doc({ letterSpacing: 20 }), { measure: m }).svg);
    assert.ok(spaced > plain, "letter spacing widens each line");
    seen.length = 0;
    compileCanvas(doc({ textTransform: "uppercase" }), { measure: m });
    assert.ok(seen.every((t) => t === t.toUpperCase()));
  });

  test("the measure gets the real font: family, size and weight", () => {
    const got = [];
    compileCanvas(doc({ fontWeight: 600 }), { measure: (t, f) => { got.push(f); return 1; } });
    assert.equal(got[0].size, 40);
    assert.equal(got[0].weight, 600);
    assert.ok(got[0].family.length > 0);
  });

  test("with no measure (the server, the tests) the estimate stays: the same bytes as before", () => {
    assert.deepEqual(wrapLines("Spring cleaning special this week", 40, 400), ["Spring cleaning", "special this week"]);
    assert.equal(compileCanvas(doc()).svg, compileCanvas(doc(), {}).svg);
  });

  test("the builder, its downloads and the logo versions hand in the browser's measuring, and re-wrap when fonts load", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    // 16 Nov 2026 (Canvas parity): the stage also hands in the clock (a Countdown's numbers).
    assert.match(parts, /compileCanvas\(doc, \{ kit, annotate: true, measure: browserMeasure\(\), now: Date\.now\(\) \}\), \[doc, kit, fontsLoaded\]/);
    // 2 Nov 2026: a fifth, the file Save to Media Library keeps (the same compile as the downloads).
    // Every drawing of the design hands in the measuring: stage, PNG/JPG, PDF, SVG, Save to Media Library, and (16 Nov 2026) Present and the page grid.
    assert.equal((parts.match(/measure: browserMeasure\(\)/g) || []).length, 7, "stage, PNG/JPG, PDF, SVG, Save to Media Library, Present, page grid");
    assert.equal((parts.match(/compileCanvas\(/g) || []).length, 7);
    assert.match(parts, /logoVersions\(doc, kit, browserMeasure\(\)\)/);
    // 11 Nov 2026: the post builder's Use in this post (SocialPostDoor is gone).
    assert.match(read("src/design/ui/PostPictureStudio.tsx"), /measure: browserMeasure\(\)/);
    assert.match(read("src/design/ui/textMeasure.ts"), /fonts\.addEventListener\?\.\("loadingdone", bump\)/);
  });
});

import { animationCss, declarations as decl27, KEYFRAMES } from "../src/design/tokens.ts";

describe("item 27: motion (more entrance effects, speed, delay, sticky)", () => {
  test("ten entrance effects, every one with its keyframes; the panel lists them all", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    const list = /export const ENTRANCE_EFFECTS[^=]*= (\[.*\]);/.exec(src)[1];
    const names = [...list.matchAll(/\["([a-z-]*)", "/g)].map((m) => m[1]).filter(Boolean);
    assert.equal(names.length, 10);
    for (const n of names) assert.ok(KEYFRAMES[n], n);
  });
  test("speed and delay on load; speed on scroll is how far in it has arrived; an older effect keeps its bytes", () => {
    assert.match(animationCss(".x", { name: "bounce", duration: 300, delay: 200, trigger: "load" }), /animation:ds-bounce 300ms ease-out 200ms both/);
    assert.match(animationCss(".x", { name: "fade", duration: 1000, trigger: "scroll" }), /cover 50%/);
    assert.match(animationCss(".x", { name: "fade", duration: 600, trigger: "scroll" }), /cover 30%/);
    assert.match(animationCss(".x", { name: "fade", trigger: "scroll" }), /animation-range:entry 0% cover 30%/);
    assert.match(animationCss(".x", { name: "flip", trigger: "load" }), /^@media \(prefers-reduced-motion:no-preference\)/);
  });
  test("sticky: stays at the top (with its distance), above what passes under it; the panel offers it on sections", () => {
    assert.deepEqual(decl27({ position: "sticky" }), ["position:sticky", "top:0px", "z-index:50"]);
    assert.deepEqual(decl27({ position: "sticky", offset: { top: 12 }, zIndex: 5 }), ["position:sticky", "top:12px", "z-index:5"]);
    assert.deepEqual(decl27({ position: "relative" }), ["position:relative"], "relative keeps its bytes");
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /data-testid="ds-motion-speed"[\s\S]*Delay \(ms\)/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /testId="ds-adv-sticky"[\s\S]*Stay at the top of the screen while the page scrolls/);
  });
});

import * as pg from "../src/design/pagesOps.ts";
import { pagePathOf, compileSite } from "../src/design/compile.ts";

describe("item 25: the Pages manager and the search checklist", () => {
  const menu = { id: "m", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }, { label: "About", link: { href: "/about/" } }, { label: "Prices", link: { href: "/prices/" } }] } };
  const p = (id, title, slug, widgets = []) => ({ schema: "ia-design", version: 1, mode: "website", id, title, meta: slug === undefined ? undefined : { slug }, theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: `${id}-s`, columns: [{ id: `${id}-c`, widgets }] }] });
  const base = () => normalizeSite({ schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" },
    header: [{ id: "hd", columns: [{ id: "hd-c", widgets: [menu] }] }], footer: [],
    pages: [p("home", "Home"), p("about", "About", "about", [{ id: "btn", type: "button", content: { label: "Read", link: { href: "/about/" } } }]), p("prices", "Prices", "prices")] });
  const hrefs = (s) => JSON.stringify(s).match(/"href":"[^"]*"/g);

  test("renaming a page moves its address, and the menu and every button follow (guard)", () => {
    const s = pg.renamePage(base(), 1, "Our story");
    assert.equal(s.pages[1].title, "Our story");
    assert.equal(pagePathOf(s.pages[1], 1), "/our-story/");
    assert.ok(hrefs(s).includes('"href":"/our-story/"'));
    assert.ok(!hrefs(s).includes('"href":"/about/"'), "nothing still points at the old address");
    assert.equal(findInSite(s, 1, "btn").widget.content.link.href, "/our-story/");
    const files = Object.keys(compileSite(s).files);
    assert.ok(files.some((f) => f.startsWith("our-story/")), "the published page moved");
    assert.equal(pg.renamePage(base(), 0, "Welcome").pages[0].meta?.slug, undefined, "the home page keeps /");
  });

  test("duplicate: right after it, its own address, fresh ids", () => {
    const r = pg.duplicatePage(base(), 1);
    assert.equal(r.index, 2);
    assert.equal(r.site.pages[2].title, "About (copy)");
    assert.equal(r.site.pages[2].meta.slug, "about-copy");
    const ids = JSON.stringify(r.site.pages[2]).match(/"id":"[^"]+"/g);
    for (const id of ids) assert.ok(!JSON.stringify(r.site.pages[1]).includes(id), id);
  });

  test("delete: never the last page; deleting the home page makes the next one home at /", () => {
    const s = pg.deletePage(base(), 0);
    assert.equal(s.pages.length, 2);
    assert.equal(pagePathOf(s.pages[0], 0), "/");
    assert.ok(hrefs(s).includes('"href":"/"'));
    const lone = pg.deletePage(pg.deletePage(s, 1), 0);
    assert.equal(lone.pages.length, 1);
  });

  test("delete: every menu link to the page goes too (header, footer, parts, a Menu on a page); buttons and other pages' links are left alone", () => {
    const b = base();
    const withMore = normalizeSite({ ...b,
      header: [{ id: "hd", columns: [{ id: "hd-c", widgets: [{ ...menu, id: "m1", content: { items: [...menu.content.items, { label: "More", link: { href: "/more/" }, children: [{ label: "About us", link: { href: "/about/#team" } }, { label: "Prices again", link: { href: "/prices" } }] }] } }] }] }],
      footer: [{ id: "ft", columns: [{ id: "ft-c", widgets: [{ id: "m2", type: "nav-menu", content: { items: [{ label: "About", link: { href: "/about" } }, { label: "Site", link: { href: "https://example.com/about/" } }] } }] }] }],
      pages: [b.pages[0], b.pages[1], { ...b.pages[2], sections: [{ id: "ps", columns: [{ id: "pc", widgets: [{ id: "m3", type: "nav-menu", content: { items: [{ label: "About", link: { href: "/about/" } }] } }] }] }] }] });
    assert.equal(pg.menuLinksTo(withMore, 1), 4, "header 2 (menu + under More), footer 1, page menu 1");
    const s = pg.deletePage(withMore, 1);
    const out = JSON.stringify(s);
    assert.equal(s.pages.length, 2);
    assert.ok(!/"href":"\/about[/#"]/.test(out.replace(/"id":"btn"[\s\S]*?\}\}\}/, "")), "no menu link to /about/ is left: " + out.match(/"href":"[^"]*"/g));
    assert.ok(out.includes("https://example.com/about/"), "an outside link with the same words is not touched");
    assert.ok(out.includes('"/prices/"') || out.includes('"/prices"'), "links to other pages stay");
    assert.ok(out.includes("Prices again"), "the other link under More stays");
    assert.equal(pg.menuLinksTo(withMore, 0), 0, "the home page's / stays: the next page takes it");
  });

  test("delete: a link that opens a list keeps the links under it; a Menu with no list of its own loses its standard link", () => {
    const b = base();
    const open = normalizeSite({ ...b, header: [{ id: "hd", columns: [{ id: "hd-c", widgets: [{ id: "mk", type: "nav-menu", content: { items: [{ label: "Company", link: { href: "/about/" }, children: [{ label: "Team", link: { href: "/team/" } }] }] } }, { id: "md", type: "nav-menu", content: {} }] }] }] });
    const s = pg.deletePage(open, 1);
    const items = s.header[0].columns[0].widgets[0].content.items;
    assert.deepEqual(items.map((i) => i.label), ["Team"]);
    const std = s.header[0].columns[0].widgets[1].content.items;
    assert.ok(Array.isArray(std) && !std.some((i) => i.link.href === "/about/") && std.some((i) => i.link.href === "/contact/"), "the standard list is kept, minus About");
  });

  test("delete dialog: asks with the number of menu links that will go", () => {
    const d = read("src/design/ui/PagesDialog.tsx");
    assert.match(d, /menuLinksTo\(site, i\)/);
    assert.match(d, /data-testid="ds-pages-delete-ask"[\s\S]*menu link\$\{n === 1 \? "" : "s"\} will be removed too/);
  });

  test("move up and down; the home page stays first", () => {
    const s = pg.movePage(base(), 2, -1);
    assert.deepEqual(s.pages.map((x) => x.id), ["home", "prices", "about"]);
    assert.equal(pg.movePage(base(), 1, -1).pages[0].id, "home");
    assert.equal(pg.movePage(base(), 0, 1).pages[0].id, "home");
  });

  test("set as home: first in the list at /, the old home gets an address, links to the new home go to /", () => {
    const s = pg.setHomePage(base(), 2);
    assert.deepEqual(s.pages.map((x) => x.id), ["prices", "home", "about"]);
    assert.equal(pagePathOf(s.pages[0], 0), "/");
    assert.equal(pagePathOf(s.pages[1], 1), "/home/");
    assert.ok(!hrefs(s).includes('"href":"/prices/"'));
  });

  test("the checklist names each widget whose picture has no words (a call to action's background is decoration)", () => {
    const doc = p("x", "X", undefined, [
      { id: "i1", type: "image", content: { image: { src: "/a.jpg", alt: "" } } },
      { id: "i2", type: "image", content: { image: { src: "/b.jpg", alt: "A van" } } },
      { id: "g", type: "gallery", content: { images: [{ image: { src: "/c.jpg", alt: " " } }] } },
      { id: "cta", type: "cta", content: { image: { src: "/d.jpg", alt: "" } } },
    ]);
    assert.deepEqual(pg.missingAlt(normalizeDoc(doc)).map((x) => x.id), ["i1", "g"]);
  });

  test("the builder has the Pages button and dialog, and the checklist on the page settings", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /data-testid="ds-pages-open"/);
    assert.match(b, /data-testid="ds-alt-check"/);
    const d = read("src/design/ui/PagesDialog.tsx");
    for (const id of ["ds-pages-rename", "ds-pages-duplicate", "ds-pages-home", "ds-pages-delete", "ds-pages-delete-yes"]) assert.match(d, new RegExp(id));
  });
});

import { siteRootCss, siteTailCss } from "../src/design/siteSettings.ts";
import { patchSettings } from "../src/design/ui/SiteSettingsPanel.tsx";

describe("item 24: Site settings (global colors, fonts, buttons, layout, form fields)", () => {
  const siteWith = (settings, widgets) => normalizeSite({ schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [], settings,
    pages: [{ schema: "ia-design", version: 1, mode: "website", id: "p", title: "P", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "col", widgets }] }] }] });
  const pageCss = (s) => { const c = compilePage({ ...s.pages[0], theme: s.theme }, { site: s }); return c.criticalCss + c.css; };
  const btn = (id, extra = {}) => ({ id, type: "button", content: { label: "Go" }, ...extra });

  test("a global color is a token every color box offers; change it once and every use follows", () => {
    const s = siteWith({ colors: [{ token: "@g1", name: "Sunset", value: "#ff6600" }] }, [btn("b1", { style: { base: { background: "@g1" } } })]);
    const css = pageCss(s);
    assert.match(css, /--ds-g1:#ff6600/);
    assert.match(css, /\.d-b1\{background-color:var\(--ds-g1,currentColor\)\}/);
    const changed = pageCss({ ...s, settings: { colors: [{ token: "@g1", name: "Sunset", value: "#0000ff" }] } });
    assert.match(changed, /--ds-g1:#0000ff/);
  });

  test("the global button radius reaches every button; a button's own radius still wins; Look and Size keep theirs (guard)", () => {
    const s = siteWith({ buttons: { radius: 2, padY: 10, padX: 30, background: "#222222" } }, [btn("b1"), btn("b2", { options: { size: "s", variant: "outline" }, style: { base: { radius: 20 } } })]);
    const css = pageCss(s);
    const at = (x) => css.indexOf(x);
    assert.ok(at(".ds-btn{border-radius:2px;padding:10px 30px;background:#222222;border-color:#222222}") > at(".ds-btn{display:inline-flex"), "after the button's own CSS");
    const again = css.lastIndexOf(".ds-btn:where(.ds-s){font-size:.875rem;padding:.55em 1em}");
    assert.ok(again > at(".ds-btn{border-radius:2px"), "a small button keeps its padding");
    assert.ok(css.lastIndexOf(".ds-btn:where(.ds-outline){background:transparent") > at(".ds-btn{border-radius:2px"), "an outline button keeps its look");
    assert.ok(at(".d-b2{border-radius:20px}") > at(".ds-btn{border-radius:2px"), "the button's own Style rule comes last and wins");
  });

  test("fonts, body size, heading weight and content width are variables after the theme's; a page's own width still wins; a web font loads", () => {
    const root = siteRootCss({ typography: { heading: "'Playfair Display', Georgia, serif", baseSize: 18, headingWeight: 650 }, layout: { contentWidth: 1100 } });
    assert.match(root, /--ds-font-heading:'Playfair Display', Georgia, serif/);
    assert.match(root, /--ds-heading-weight:700/);
    assert.match(root, /--ds-content:1100px/);
    assert.match(root, /body\{font-size:18px\}/);
    const s = siteWith({ layout: { contentWidth: 1100 } }, [btn("b")]);
    const own = pageCss({ ...s, pages: [{ ...s.pages[0], contentWidth: 900 }] });
    assert.ok(own.indexOf("--ds-content:900px") > own.indexOf("--ds-content:1100px"));
  });

  test("form fields and column gap; nothing set writes nothing (older sites keep their bytes)", () => {
    const tail = siteTailCss({ forms: { radius: 0, border: "#999999" }, layout: { columnGap: 48 } }, new Set(["form"]), true);
    assert.equal(tail, ".ds-form input,.ds-form textarea,.ds-form select{border-radius:0px;border-color:#999999}.ds-in{gap:48px}");
    assert.equal(siteRootCss(undefined) + siteTailCss(undefined, new Set(["button"]), true), "");
    const plain = siteWith(undefined, [btn("b1")]);
    assert.equal("settings" in plain, false);
    assert.equal(pageCss(plain), pageCss(siteWith({}, [btn("b1")])));
  });

  test("the panel: Colors, Typography, Buttons, Layout, Form fields; a cleared field leaves no key; opened from This page", () => {
    assert.equal(patchSettings({ buttons: { radius: 4 } }, "buttons", { radius: undefined }), undefined);
    assert.deepEqual(patchSettings(undefined, "layout", { columnGap: 10 }), { layout: { columnGap: 10 } });
    const src = read("src/design/ui/SiteSettingsPanel.tsx");
    for (const id of ["ds-site-colors", "ds-site-typography", "ds-site-buttons", "ds-site-layout", "ds-site-forms", "ds-site-add-color"]) assert.match(src, new RegExp(id));
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /data-testid="ds-site-settings-open"/);
    assert.match(b, /<GlobalSwatches\.Provider value=\{globalSwatches\}>/);
    assert.match(read("src/design/ui/StyleControls.tsx"), /data-testid="ds-color-globals"/);
  });
});

import * as lib from "../src/design/sectionLibrary.ts";

describe("item 26: Save as template in every page mode, and the gallery by kind of section", () => {
  const mem = () => { const m = new Map(); globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; return m; };
  const sec = (id, label, widgets) => ({ id, label, columns: [{ id: `${id}-c`, widgets }] });

  test("a saved section is kept in this browser, newest first, and can be removed; a browser that will not keep it says so", () => {
    mem();
    const a = lib.saveSections("k", "Hero", [sec("s1", "Hero", [])], 1);
    assert.equal(a.ok, true);
    lib.saveSections("k", "  ", [sec("s2", "", [])], 2);
    const list = lib.readSavedSections("k");
    assert.deepEqual(list.map((x) => x.name), ["My section", "Hero"]);
    assert.deepEqual(lib.removeSavedSections("k", list[0].id).map((x) => x.name), ["Hero"]);
    globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error("full"); } };
    assert.equal(lib.saveSections("k", "X", [sec("s3", "", [])], 3).ok, false);
    delete globalThis.localStorage;
    assert.deepEqual(lib.readSavedSections("k"), [], "no storage: an empty list, never a crash");
  });

  test("each section has a kind for the gallery's filter", () => {
    assert.equal(lib.sectionKind(sec("a", "", [{ id: "h", type: "heading", content: {}, options: { level: "h1" } }])), "top");
    assert.equal(lib.sectionKind(sec("b", "", [{ id: "f", type: "form", content: {} }])), "contact");
    assert.equal(lib.sectionKind(sec("c", "", [{ id: "t", type: "testimonial", content: {} }])), "reviews");
    assert.equal(lib.sectionKind(sec("d", "", [{ id: "p", type: "price-table", content: {} }])), "prices");
    assert.equal(lib.sectionKind(sec("e", "", [{ id: "q", type: "accordion", content: {} }])), "questions");
    assert.equal(lib.sectionKind(sec("f", "Our services", [])), "services");
    assert.equal(lib.sectionKind(sec("g", "", [{ id: "x", type: "text", content: {} }])), "other");
  });

  test("the builder offers Save as template on the right-click menu in Website and Documents, lists saved ones with Remove, and filters by kind", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /const localTplKey = !props\.onSaveTemplate && !isCanvas \? `ia\.design\.sections\.v1:\$\{props\.storageKey\}` : null;/);
    assert.match(b, /canSaveTemplate: !!saveTemplateFn \|\| !!localTplKey/);
    // 2 Nov 2026: kept on the account; this browser only when the account does not answer.
    assert.match(b, /\(saved in this browser only\)/);
    assert.match(b, /data-testid="ds-template-remove"/);
    assert.match(b, /data-testid="ds-template-kinds"/);
  });
});

import { crc32, zipFiles, icoFromPngs, ICON_PACK_SIZES, webManifest } from "../src/design/pack.ts";
import { logoStartingPoints, initialsOf } from "../src/design/samples/canvas.ts";
import { logoVersions } from "../src/design/logo.ts";

describe("item 23: Media Studio (logo starting points, every version in a zip, the website icon pack)", () => {
  test("CRC-32 is the standard one", () => {
    assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  });

  test("the ZIP has a local entry per file, a central directory and the end record; the same files make the same bytes", () => {
    const files = [{ name: "a.txt", bytes: new TextEncoder().encode("hello") }, { name: "logo-icon.svg", bytes: new TextEncoder().encode("<svg/>") }];
    const z = zipFiles(files);
    const dv = new DataView(z.buffer);
    assert.equal(dv.getUint32(0, true), 0x04034b50);
    const end = z.length - 22;
    assert.equal(dv.getUint32(end, true), 0x06054b50);
    assert.equal(dv.getUint16(end + 10, true), 2);
    const cdAt = dv.getUint32(end + 16, true);
    assert.equal(dv.getUint32(cdAt, true), 0x02014b50);
    const nameLen = dv.getUint16(cdAt + 28, true);
    assert.equal(new TextDecoder().decode(z.slice(cdAt + 46, cdAt + 46 + nameLen)), "a.txt");
    assert.equal(dv.getUint32(cdAt + 16, true), crc32(files[0].bytes));
    assert.deepEqual(zipFiles(files), z);
  });

  test("favicon.ico carries the 16, 32 and 48 px PNGs; the pack names the sizes phones and browsers ask for", () => {
    const png = (n) => new Uint8Array([137, 80, 78, 71, n]);
    const ico = icoFromPngs([{ size: 16, bytes: png(1) }, { size: 32, bytes: png(2) }, { size: 48, bytes: png(3) }]);
    const dv = new DataView(ico.buffer);
    assert.equal(dv.getUint16(2, true), 1, "an icon file");
    assert.equal(dv.getUint16(4, true), 3);
    assert.equal(dv.getUint8(6 + 16), 32);
    assert.equal(ico[dv.getUint32(6 + 12, true) + 4], 1, "the first picture's bytes are where its entry says");
    assert.deepEqual(ICON_PACK_SIZES.map((x) => x.size), [16, 32, 48, 180, 192, 512]);
    assert.match(webManifest("Briarwood", "#1F6FEB"), /"\/android-chrome-512x512\.png"/);
  });

  test("five logo starting points, each built from the business name, each with its own icon version", () => {
    const starts = logoStartingPoints("Briarwood Lawn Care");
    assert.deepEqual(starts.map((s) => s.name), ["Monogram", "Wordmark", "Emblem", "Badge", "Mark beside the name"]);
    assert.equal(initialsOf("Briarwood Lawn Care"), "BL");
    for (const s of starts) {
      const doc = s.site.pages[0];
      assert.equal(doc.mode, "logo");
      const svg = compileCanvas(doc).svg;
      assert.ok(svg.includes("BL") || svg.includes("Briarwood Lawn Care") || svg.includes("BRIARWOOD LAWN CARE"), s.id);
      assert.ok(logoVersions(doc, NEUTRAL_BRAND_KIT).some((v) => v.version === "icon"), `${s.id} has an icon version`);
    }
  });

  test("the panel: Start from, Download every version (zip), Download the website icon pack (zip)", () => {
    // 16 Nov 2026 (approved Media Studio mockup): the logo's page settings moved to LogoPanels.tsx, the files to logoFiles.ts.
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /<LogoPageSettings /);
    assert.match(read("src/design/ui/LogoPanels.tsx"), /data-testid="logo-starts"/);
    const src = read("src/design/ui/CanvasParts.tsx");
    for (const id of ["logo-zip", "logo-icon-pack", "logo-packs"]) assert.match(src, new RegExp(id));
    assert.match(read("src/design/ui/logoFiles.ts"), /icoFromPngs\(pngs\.filter\(\(p\) => p\.size <= 48\)\)/);
  });
});
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";


describe("item 28: Toggle, and a new Accordion opens one at a time", () => {
  test("a new Accordion opens one at a time (the browser's own); an older one keeps opening each on its own", () => {
    assert.equal(blankWidget(WIDGETS.accordion, "a").options.oneOpen, true);
    assert.match(page(blankWidget(WIDGETS.accordion, "a")).html, /<details name="acc-a">/);
    assert.doesNotMatch(page({ id: "a", type: "accordion", content: {} }).html, /<details name=/);
  });
  test("Toggle: the same questions, as many open as the reader likes, its own tile, Elementor's toggle maps to it (guard)", () => {
    const t = WIDGETS.toggle;
    assert.equal(t.label, "Toggle");
    assert.equal("oneOpen" in t.options, false);
    const html = page({ ...blankWidget(t, "t"), options: { ...blankWidget(t, "t").options, oneOpen: true } }).html;
    assert.doesNotMatch(html, /<details name=/, "never one at a time, even if a stored option says so");
    assert.match(html, /class="ds-acc"/);
    assert.equal(elementorMap().toggle, "toggle");
    assert.equal(elementorMap().accordion, "accordion");
    assert.ok(widgetsForMode("website").some((d) => d.type === "toggle"));
  });
});
import { elementorMap } from "../src/design/widgets/index.ts";
import { widgetsForMode } from "../src/design/modes.ts";

import { compileEmail as compileEmail28 } from "../src/design/email/compileEmail.ts";

describe("item 28: Number (Counter) words before and after, and counting up", () => {
  test("before and after the number on the page and in an email; an older Number keeps its bytes", () => {
    const p = page({ id: "n", type: "counter", content: { value: "250", label: "Jobs", prefix: "$", suffix: "+" } });
    assert.match(p.html, /<b>\$250\+<\/b><span>Jobs<\/span>/);
    const e = compileEmail28({ ...one({ id: "n", type: "counter", content: { value: "250", label: "Jobs", prefix: "$", suffix: "+" } }, "email"), email: { subject: "S" } });
    assert.match(e.html, />\$250\+<\/p>/);
    assert.equal(page({ id: "n", type: "counter", content: {} }).html, page({ id: "n", type: "counter", content: { prefix: "", suffix: "" } }).html);
    assert.equal(page({ id: "n", type: "counter", content: {} }).js, "");
  });
  test("count up ships a tiny script only when chosen, on a website only; the words stay the real number", () => {
    const p = page({ id: "n", type: "counter", content: { value: "1,250" }, options: { countUp: true } });
    assert.match(p.html, /<div class="ds-num" data-count><b>1,250<\/b>/);
    assert.match(p.js, /IntersectionObserver/);
    assert.match(p.js, /prefers-reduced-motion/);
    assert.ok(p.js.includes(String.raw`m=/^(\D*)([\d,.]+)(.*)$/`), "the number pattern reaches the page as a real regular expression");
    assert.doesNotThrow(() => new Function(p.js), "the script parses");
    const doc = compilePage({ ...one({ id: "n", type: "counter", content: {}, options: { countUp: true } }), mode: "document" });
    assert.equal(doc.js, "");
    assert.deepEqual(WIDGETS.counter.options.countUp.modes, ["website"]);
  });
});
