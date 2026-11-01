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
    // The same widget with no options at all (an older design) draws as it always did.
    const old = { id: "a1", type: "accordion", content: {} };
    assert.equal(page(old).html, page(W("accordion", "a1")).html);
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
    assert.match(p.html, /<div class="ds-carw d-k1" data-auto="5" role="region" aria-roledescription="carousel" aria-label="Carousel"><ul class="ds-car ds-cg" tabindex="0"><li id="k1-s1">/);
    assert.match(p.html, /<button class="ds-car-nav ds-car-prev" type="button" aria-label="Previous slide">/);
    assert.match(p.html, /<ol class="ds-car-dots"><li><a href="#k1-s1" aria-label="Slide 1" aria-current="true">/);
    assert.match(p.js, /ds-carw/);
    assert.match(p.js, /prefers-reduced-motion/, "turning by itself stops for people who ask for less motion");
    assert.ok(css(p).includes(".ds-carw:not(.ds-js) .ds-car-nav"), "no script: no arrows that do nothing");
  });

  test("Menu: pointer, a mark on links that open a list, fold into a button on phones only or never", () => {
    const items = [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/s/" }, children: [{ label: "A", link: { href: "/a/" } }] }];
    const p = page(W("nav-menu", "m1", { options: { pointer: "underline", indicator: "chevron", breakpoint: "phone" }, content: { items } }));
    assert.match(p.html, /class="ds-nav ds-pt-line ds-pt-underline ds-bp-phone"/);
    assert.match(p.html, />Services<span class="ds-sub-i" aria-hidden="true">&#9662;<\/span><\/a><ul>/);
    assert.doesNotMatch(p.html, />Home<span/, "only a link with a list under it is marked");
    assert.match(css(p), /@media \(min-width:768px\) and \(max-width:1024px\)\{\.ds-nav:where\(\.ds-bp-phone\)\.ds-js \.ds-nav-tg\{display:none\}/);
    const never = page(W("nav-menu", "m1", { options: { breakpoint: "never" }, content: { items } }));
    assert.match(css(never), /@media \(max-width:1024px\)\{\.ds-nav:where\(\.ds-bp-never\)/);
    const plain = page(W("nav-menu", "m1", { content: { items } }));
    assert.match(plain.html, /<nav class="ds-nav" aria-label="Main">/);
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
    assert.match(src, /Object\.entries\(def\.options\)\.filter\(\(\[, o\]\) => !o\.modes \|\| o\.modes\.includes\(mode\)\)/);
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
