// test/design-engine.test.mjs — the Design Builder engine (ARION redesign
// scope 2026-10-22, work step 4 phase 1): the model, the compiler, themes,
// determinism (snapshot), brand checks, effect costs and the edit operations.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeDoc, normalizeSite, validateDoc, DESIGN_SCHEMA_VERSION, DESIGN_JSON_SCHEMA } from "../src/design/schema.ts";
import { compilePage, compileSite, previewHtml, stripAnnotations, BASE_CSS } from "../src/design/compile.ts";
import { WIDGETS, registerWidgets, knownTypes } from "../src/design/widgets/index.ts";
import { MODES, widgetsForMode, plannedForMode } from "../src/design/modes.ts";
import { SKIN_PALETTES, SKIN_IDS, allThemes, paletteFor } from "../src/design/themes.ts";
import { tokenCss, contrastRatio } from "../src/design/tokens.ts";
import { sanitizeRich, safeHref, hash8 } from "../src/design/html.ts";
import { brandChecks, voiceFindings } from "../src/design/brandChecks.ts";
import { effectCosts, weightReadout } from "../src/design/effects.ts";
import { coverage } from "../src/design/coverage.ts";
import * as ops from "../src/design/editOps.ts";
import { iaSampleSite, IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SNAP_DIR = path.join(HERE, "fixtures", "design");

const doc = (sections, extra = {}) => normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "T", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections, ...extra });
const one = (...widgets) => [{ id: "s1", columns: [{ id: "c1", widgets }] }];

describe("the model", () => {
  test("has a schema name and a version", () => {
    assert.equal(DESIGN_SCHEMA_VERSION, 1);
    assert.equal(DESIGN_JSON_SCHEMA.properties.schema.const, "ia-design");
    const d = normalizeDoc({});
    assert.equal(d.schema, "ia-design");
    assert.equal(d.version, 1);
  });

  test("normalize makes ids class-safe and unique", () => {
    const d = normalizeDoc({ sections: [{ id: "A B", columns: [{ id: "x", widgets: [{ id: "x", type: "heading", content: {} }] }] }] });
    assert.equal(d.sections[0].id, "A-B");
    assert.notEqual(d.sections[0].columns[0].id, d.sections[0].columns[0].widgets[0].id);
  });

  test("validate refuses a look stored as content and names unknown widgets", () => {
    const raw = { schema: "ia-design", version: 1, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "w", type: "heading", content: { text: "x", color: "#f00" } }, { id: "w2", type: "nope", content: {} }] }] }] };
    const problems = validateDoc(raw, knownTypes());
    assert.ok(problems.some((p) => /a look is not content/.test(p.message)));
    assert.ok(problems.some((p) => /unknown widget type "nope"/.test(p.message)));
    assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(iaSampleSite().pages[0])), knownTypes()), []);
  });

  test("every widget keeps content slots apart from style: no slot is named like a look", () => {
    for (const def of Object.values(WIDGETS)) {
      for (const k of Object.keys(def.slots)) assert.ok(!["color", "background", "style", "fontSize"].includes(k), `${def.type}.${k}`);
    }
  });
});

describe("the registry and modes", () => {
  test("two files claiming one type throw", () => {
    assert.throws(() => registerWidgets("dup", [{ ...WIDGETS.heading }]), /Two widget files define "heading"/);
  });

  test("Website is built; every mode declares its widget set", () => {
    assert.equal(MODES.website.status, "built");
    for (const m of ["document", "designhub", "logo", "social"]) {
      assert.ok(MODES[m].widgets.length > 3);
    }
    assert.equal(plannedForMode("website").length, 0, "every Website widget is built");
    assert.ok(widgetsForMode("website").length >= 30);
    assert.deepEqual(plannedForMode("designhub"), []);
  });

  test("covers every Elementor widget the IA home page uses, and the sites' top kinds", () => {
    const { covered, later } = coverage();
    const have = new Set(covered.map((r) => r.slug));
    for (const k of ["heading", "text-editor", "button", "image", "html", "nav-menu", "theme-site-logo", "icon-list", "spacer", "form"]) assert.ok(have.has(k), k);
    const coveredUses = covered.reduce((a, r) => a + r.uses, 0);
    const all = coveredUses + later.reduce((a, r) => a + r.uses, 0);
    assert.ok(coveredUses / all > 0.95, `covered ${coveredUses} of ${all}`);
  });
});

describe("the compiler", () => {
  test("clean semantic HTML: landmarks, a skip link, no builder wrappers", () => {
    const p = compileSite(iaSampleSite(), { kit: IA_SAMPLE_KIT }).pages[0];
    assert.match(p.html, /^<!doctype html><html lang="en-US">/);
    assert.match(p.html, /<header class="ds-s[^"]*">/);
    assert.match(p.html, /<main id="main">/);
    assert.match(p.html, /<footer class="ds-s[^"]*">/);
    assert.match(p.html, /<nav class="ds-nav[^"]*" aria-label="Main">/);
    assert.match(p.html, /<h1 class="ds-h">/);
    assert.doesNotMatch(p.html, /elementor/);
    assert.doesNotMatch(p.html, /data-ds-id/);
  });

  test("only the CSS of widgets on the page; a page without interactive widgets ships no script", () => {
    const p = compilePage(doc(one({ id: "h", type: "heading", content: { text: "Hi" } })));
    assert.ok(!/\.ds-form/.test(p.criticalCss + p.css));
    assert.ok(!/\.ds-btn/.test(p.criticalCss + p.css));
    assert.equal(p.js, "");
    assert.equal(p.jsFile, null);
    assert.deepEqual(p.types, ["heading"]);
  });

  test("interactive widgets each add their script once", () => {
    const p = compilePage(doc(one(
      { id: "n1", type: "nav-menu", content: {} }, { id: "n2", type: "nav-menu", content: {} }, { id: "f", type: "form", content: {} },
    )));
    assert.ok(p.jsFile && /^assets\/p-[0-9a-f]{8}\.js$/.test(p.jsFile));
    assert.equal((p.js.match(/\.ds-nav"\)\.forEach/g) || []).length, 1);
    assert.equal((p.js.match(/form\.ds-form/g) || []).length, 1);
    // (the phone menu's styles add their own small script, 15 Nov 2026: about 1.1 KB)
    assert.ok(p.js.length < 3800, `script ${p.js.length} bytes`);
    assert.match(p.html, /<script src="assets\/p-[0-9a-f]{8}\.js" defer><\/script><\/body>/);
  });

  test("the first screen's CSS is inline; the rest is one hashed file at the end of the body", () => {
    const sections = [
      { id: "a", columns: [{ id: "a1", widgets: [{ id: "h", type: "heading", content: { text: "Top" } }] }] },
      { id: "b", columns: [{ id: "b1", widgets: [{ id: "acc", type: "accordion", content: {} }] }] },
    ];
    const p = compilePage(doc(sections));
    assert.match(p.criticalCss, /\.ds-h\{/);
    assert.doesNotMatch(p.criticalCss, /\.ds-acc/);
    assert.match(p.css, /\.ds-acc/);
    assert.ok(p.html.includes(`<link rel="stylesheet" href="${p.cssFile}"></body>`));
    assert.ok(p.html.indexOf(BASE_CSS.slice(0, 40)) < p.html.indexOf("</head>"));
  });

  test("pictures: width and height, srcset and sizes, modern formats first, lazy below the fold, one high-priority LCP", () => {
    const img = (n) => ({ src: `/m/${n}.jpg`, alt: n, width: 1600, height: 900, sizes: [{ w: 800, src: `/m/${n}-800.jpg` }, { w: 1600, src: `/m/${n}.jpg` }], variants: [{ type: "image/webp", srcset: `/m/${n}.webp 1600w` }, { type: "image/avif", srcset: `/m/${n}.avif 1600w` }] });
    const sections = [
      { id: "a", columns: [{ id: "a1", widgets: [{ id: "i1", type: "image", content: { image: img("one") } }, { id: "i2", type: "image", content: { image: img("two") } }] }, { id: "a2", widgets: [] }] },
      { id: "b", columns: [{ id: "b1", widgets: [{ id: "i3", type: "image", content: { image: img("three") } }] }] },
    ];
    const html = compilePage(doc(sections)).html;
    const tags = html.match(/<img[^>]+>/g);
    assert.equal(tags.length, 3);
    for (const t of tags) assert.match(t, /width="1600" height="900"/);
    assert.match(tags[0], /loading="eager" fetchpriority="high"/);
    assert.match(tags[1], /loading="eager"/);
    assert.doesNotMatch(tags[1], /fetchpriority/);
    assert.match(tags[2], /loading="lazy"/);
    assert.match(tags[0], /srcset="\/m\/one-800\.jpg 800w, \/m\/one\.jpg 1600w" sizes="\(max-width:767px\) 100vw, 600px"/);
    assert.ok(html.indexOf('type="image/avif"') < html.indexOf('type="image/webp"'));
  });

  test("deterministic: same input, same bytes; asset names are content hashes", () => {
    const a = compileSite(iaSampleSite(), { kit: IA_SAMPLE_KIT });
    const b = compileSite(iaSampleSite(), { kit: IA_SAMPLE_KIT });
    assert.deepEqual(Object.keys(a.files), Object.keys(b.files));
    for (const k of Object.keys(a.files)) assert.equal(a.files[k], b.files[k], k);
    for (const [k, v] of Object.entries(a.files)) if (k.startsWith("assets/")) assert.ok(k.includes(hash8(v)), k);
  });

  test("snapshot: the sample home page compiles to the pinned bytes", () => {
    const html = compileSite(iaSampleSite(), { kit: IA_SAMPLE_KIT }).files["index.html"];
    const file = path.join(SNAP_DIR, "ia-home.index.html");
    if (!existsSync(file) || process.env.UPDATE_SNAPSHOTS === "1") {
      mkdirSync(SNAP_DIR, { recursive: true });
      writeFileSync(file, html);
    }
    assert.equal(html, readFileSync(file, "utf8"), "the compiled page changed; if on purpose, run with UPDATE_SNAPSHOTS=1");
  });

  test("what you see is what publishes: the preview minus its annotations is the published page", () => {
    const site = iaSampleSite();
    const pub = compilePage(site.pages[0], { site, kit: IA_SAMPLE_KIT, pagePath: "/" });
    const pre = compilePage(site.pages[0], { site, kit: IA_SAMPLE_KIT, pagePath: "/", annotate: true });
    assert.match(pre.html, /data-ds-id="hero"/);
    assert.equal(stripAnnotations(pre.html), pub.html);
    assert.equal(pre.css, pub.css);
    assert.ok(previewHtml(pre).includes(pub.css), "the preview inlines the very CSS file the site gets");
  });

  test("the canvas keeps a page's web font link and puts the page's own CSS after the base CSS (IA site, 15 Nov 2026)", () => {
    const font = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700&amp;display=swap">';
    const page = {
      html: `<!doctype html><html><head>${font}<style>.ds-btn{background:var(--ds-action)}</style></head><body><a class="d-b1 ds-btn">Book a call</a><link rel="stylesheet" href="../assets/p-1234abcd.css"><script src="../assets/p-9876fedc.js" defer></script></body></html>`,
      css: ".d-b1{background:#EF6C33}", cssFile: "assets/p-1234abcd.css", js: "1", jsFile: "assets/p-9876fedc.js",
    };
    const out = previewHtml(page);
    assert.ok(out.includes(font), "the font link stays");
    assert.ok(!out.includes("p-1234abcd.css"), "the page's own CSS file link is swapped");
    assert.ok(!out.includes("p-9876fedc.js"), "the page's own script link is dropped");
    assert.ok(out.indexOf("<style data-ds-file>.d-b1{background:#EF6C33}") > out.indexOf(".ds-btn{background:var(--ds-action)}"), "the page's own rules come after the base CSS, as on the published page");
  });

  test("a page under a folder links its assets relatively", () => {
    const site = iaSampleSite();
    site.pages.push({ ...site.pages[0], id: "about", title: "About", meta: { slug: "about" } });
    const out = compileSite(site, { kit: IA_SAMPLE_KIT });
    assert.ok(out.files["about/index.html"]);
    assert.match(out.files["about/index.html"], /href="\.\.\/assets\/p-[0-9a-f]{8}\.css"/);
  });

  test("sitemap and robots when the site knows its address", () => {
    const site = { ...iaSampleSite(), origin: "https://example.com" };
    const out = compileSite(site, { kit: IA_SAMPLE_KIT });
    assert.match(out.files["sitemap.xml"], /<loc>https:\/\/example\.com\/<\/loc>/);
    assert.match(out.files["robots.txt"], /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
  });

  test("unknown widget types are listed, never drawn as broken markup", () => {
    const p = compilePage(doc(one({ id: "x", type: "elementor-lottie", content: {} })));
    assert.deepEqual(p.unknown, ["elementor-lottie"]);
    assert.doesNotMatch(p.html, /lottie/);
  });

  test("the sample page is light: under 60 KB before pictures, three requests", () => {
    const p = compileSite(iaSampleSite(), { kit: IA_SAMPLE_KIT }).pages[0];
    assert.ok(p.weight.totalBytes < 60 * 1024, `${p.weight.totalBytes} bytes`);
    assert.equal(p.weight.requests, 3);
  });
});

describe("safety", () => {
  test("rich text keeps words and a small set of tags; scripts and handlers go", () => {
    const out = sanitizeRich(`<p onclick="x()">Hi <b>there</b><script>alert(1)</script><a href="javascript:alert(1)">x</a><img src=x onerror=y></p>`);
    assert.equal(out, `<p>Hi <b>there</b><a href="#">x</a></p>`);
    assert.equal(safeHref(" JavaScript:alert(1)"), "#");
    assert.equal(safeHref("/contact/"), "/contact/");
  });

  test("a literal color that is not a color never reaches the CSS", () => {
    const p = compilePage(doc(one({ id: "h", type: "heading", content: { text: "x" }, style: { base: { color: "red;}body{display:none" } } })));
    assert.doesNotMatch(p.criticalCss + p.css, /display:none/);
  });
});

describe("themes", () => {
  test("the IA Posts skins, value for value: 13 skins × light/dark × simple/classic/bold", () => {
    assert.equal(SKIN_IDS.length, 13);
    assert.equal(allThemes().length, 78);
    assert.equal(SKIN_PALETTES.signal.light.classic.accent, "#0C4A60");
    assert.equal(SKIN_PALETTES.magazine.dark.bold["filter-active"], "#D4A00A");
    assert.equal(SKIN_PALETTES.signal.light.simple.bg, "#F5F0E8");
    assert.deepEqual(SKIN_PALETTES.broadsheet, SKIN_PALETTES.magazine);
    for (const s of SKIN_IDS) for (const sc of ["light", "dark"]) for (const p of ["simple", "classic", "bold"]) assert.equal(Object.keys(SKIN_PALETTES[s][sc][p]).length, 13);
  });

  test("switching the theme keeps every slot's content and changes the look", () => {
    const site = iaSampleSite();
    const before = ops.contentOf(site);
    const cssBefore = compileSite(site, { kit: IA_SAMPLE_KIT }).pages[0].criticalCss;
    for (const t of allThemes()) {
      const next = ops.setTheme(site, t);
      assert.equal(ops.contentOf(next), before, `${t.skin}/${t.scheme}/${t.preset}`);
      const page = compileSite(next, { kit: IA_SAMPLE_KIT }).pages[0];
      assert.match(page.criticalCss, new RegExp(`--ds-bg:${paletteFor(t).bg.replace(/[()]/g, "\\$&")}`));
    }
    const dark = compileSite(ops.setTheme(site, { skin: "magazine", scheme: "dark", preset: "bold" }), { kit: IA_SAMPLE_KIT }).pages[0];
    assert.notEqual(dark.criticalCss, cssBefore);
    // Same words in the published HTML body whatever the theme.
    const words = (h) => h.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    assert.equal(words(dark.html), words(compileSite(site, { kit: IA_SAMPLE_KIT }).pages[0].html));
  });

  test("the button color is the brand's only where it reads on the background", () => {
    const light = tokenCss({ skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, IA_SAMPLE_KIT);
    assert.match(light, /:root\{[^}]*--ds-action:var\(--ds-primary\)/);
    // In the dark band the IA navy does not read (under 4.5:1), so the theme accent is used.
    assert.ok(contrastRatio("#0C4A60", paletteFor({ skin: "signal", scheme: "dark", preset: "classic" }).bg) < 4.5);
    assert.match(light, /\.ds-invert\{[^}]*--ds-action:var\(--ds-accent\)/);
  });

  test("brand tokens come from the Brand kit; the neutral kit is used when none is given", () => {
    const p = compilePage(doc(one({ id: "h", type: "heading", content: { text: "x" } })));
    assert.ok(p.criticalCss.includes(`--ds-primary:${NEUTRAL_BRAND_KIT.colours.primary}`));
  });
});

describe("brand checks, effects and the weight readout", () => {
  test("off-kit color and font are flagged; tokens and kit colors pass", () => {
    const d = doc(one(
      { id: "a", type: "heading", content: { text: "Hello there" }, style: { base: { color: "#ff00aa", fontFamily: "Comic Sans MS" } } },
      { id: "b", type: "heading", content: { text: "Fine" }, style: { base: { color: "@primary", background: "#0c4a60" } } },
    ));
    const f = brandChecks(d, IA_SAMPLE_KIT);
    assert.deepEqual(f.map((x) => [x.rule, x.id]), [["off-kit-color", "a"], ["off-kit-font", "a"]]);
  });

  test("an old logo is flagged", () => {
    const d = doc(one({ id: "l", type: "site-logo", content: { image: { src: "/old-logo.png", alt: "x" } } }));
    assert.equal(brandChecks(d, IA_SAMPLE_KIT)[0].rule, "old-logo");
  });

  test("light voice check: shouting, exclamation piles, words to avoid", () => {
    assert.equal(voiceFindings("x", "BUY NOW FROM US TODAY").length, 1);
    assert.equal(voiceFindings("x", "Great!!").length, 1);
    assert.equal(voiceFindings("x", "We are the cheapest in town", { avoid: ["cheapest"] }).length, 1);
    assert.equal(voiceFindings("x", "We look after your lawn.").length, 0);
  });

  test("an entrance effect on the first screen costs its time; a scroll effect costs nothing to load", () => {
    const sections = [
      { id: "a", columns: [{ id: "a1", widgets: [{ id: "h", type: "heading", content: { text: "x" }, style: { animation: { name: "rise", duration: 700, delay: 200, trigger: "load" } } }] }] },
      { id: "b", columns: [{ id: "b1", widgets: [{ id: "k", type: "heading", content: { text: "y" }, style: { animation: { name: "fade", trigger: "scroll" } } }] }] },
    ];
    const d = doc(sections);
    const p = compilePage(d);
    const costs = effectCosts(d, p);
    assert.equal(costs.find((c) => c.id === "h").lcpMs, 900);
    assert.equal(costs.find((c) => c.id === "k").lcpMs, 0);
    assert.match(p.criticalCss, /prefers-reduced-motion:no-preference/);
    assert.match(p.css, /animation-timeline:view\(\)/);
    const w = weightReadout(p, costs);
    assert.equal(w.lcpMs, 900);
    assert.equal(w.verdict, "light");
  });
});

describe("edit operations", () => {
  test("a content edit never touches style; a style edit never touches content", () => {
    let site = iaSampleSite();
    const before = JSON.stringify(site.pages[0].sections.map((s) => s.columns.map((c) => c.widgets.map((w) => w.style ?? null))));
    site = ops.setSlot(site, 0, site.pages[0].sections[0].columns[0].widgets[1].id, "text", "New words");
    assert.equal(JSON.stringify(site.pages[0].sections.map((s) => s.columns.map((c) => c.widgets.map((w) => w.style ?? null)))), before);
    const content = ops.contentOf(site);
    site = ops.setStyle(site, 0, site.pages[0].sections[0].columns[0].widgets[1].id, "phone", { fontSize: 28 });
    assert.equal(ops.contentOf(site), content);
    assert.equal(site.pages[0].sections[0].columns[0].widgets[1].style.phone.fontSize, 28);
  });

  test("add, move, duplicate and remove", () => {
    let site = blankSite("Summit Lawn");
    const r = ops.addWidget(site, 0, "accordion", "heading-1");
    site = r.site;
    const col = site.pages[0].sections[0].columns[0].widgets.map((w) => w.id);
    assert.deepEqual(col, ["heading-1", r.id, "text-1", "button-1"]);
    site = ops.moveNode(site, 0, r.id, 1);
    assert.equal(site.pages[0].sections[0].columns[0].widgets[2].id, r.id);
    const d = ops.duplicateNode(site, 0, "hero");
    site = d.site;
    assert.equal(site.pages[0].sections[1].id, d.id);
    assert.equal(validateDoc(JSON.parse(JSON.stringify(site.pages[0])), knownTypes()).length, 0);
    site = ops.removeNode(site, 0, d.id);
    assert.equal(site.pages[0].sections.length, 2);
    const s = ops.addSection(site, 0, 3, "hero", 3);
    assert.equal(s.site.pages[0].sections[1].columns.length, 3);
    assert.equal(normalizeSite(JSON.parse(JSON.stringify(s.site))).pages[0].sections[1].perRow, 3);
  });

  test("boxes nest: add into a box, edit, move and remove at depth", () => {
    let site = blankSite("Summit Lawn");
    const box = ops.addWidget(site, 0, "group", "text-1");
    site = box.site;
    const a = ops.addWidget(site, 0, "heading", box.id); site = a.site;
    const b = ops.addWidget(site, 0, "button", box.id); site = b.site;
    let hit = ops.findInSite(site, 0, b.id);
    assert.equal(hit.box.id, box.id);
    assert.equal(hit.widgetIndex, 1);
    site = ops.setSlot(site, 0, a.id, "text", "Inside a box");
    site = ops.moveNode(site, 0, b.id, -1);
    hit = ops.findInSite(site, 0, b.id);
    assert.equal(hit.widgetIndex, 0);
    const html = compilePage(site.pages[0], { site }).html;
    assert.match(html, /<div class="ds-box">.*Inside a box/);
    const dup = ops.duplicateNode(site, 0, box.id);
    const copy = ops.findInSite(dup.site, 0, dup.id).widget;
    assert.equal(copy.children.length, 2);
    assert.ok(copy.children.every((c) => !ops.findInSite(site, 0, c.id)), "the copy's children have fresh ids");
    site = ops.removeNode(dup.site, 0, a.id);
    assert.equal(ops.findInSite(site, 0, a.id), null);
    assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(site.pages[0])), knownTypes()), []);
  });

  test("library pictures: expired signed addresses are refreshed by asset id, nothing else moves", () => {
    let site = blankSite("Summit Lawn");
    const r = ops.addWidget(site, 0, "image", "text-1");
    site = ops.setSlot(r.site, 0, r.id, "image", { src: "https://store/a.png?sig=old", assetId: "ABC-1", alt: "A lawn", width: 10, height: 10 });
    assert.deepEqual(ops.assetIdsOf(site), ["abc-1"]);
    const next = ops.refreshAssetUrls(site, { "abc-1": "https://store/a.png?sig=new" });
    assert.equal(ops.findInSite(next, 0, r.id).widget.content.image.src, "https://store/a.png?sig=new");
    assert.equal(ops.findInSite(next, 0, r.id).widget.content.image.alt, "A lawn");
    assert.equal(ops.refreshAssetUrls(next, { "abc-1": "https://store/a.png?sig=new" }), next, "no change, same object");
  });
});

