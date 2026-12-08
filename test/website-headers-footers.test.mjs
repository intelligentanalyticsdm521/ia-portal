// test/website-headers-footers.test.mjs — Brandon's approved website flow
// (6 Nov 2026 mockup "Website: new pages, and headers and footers you build":
// "pass, more specific wins, posts use the same flow"; register
// ASK-WEBSITE-NEW-PAGE-AND-HEADER-FOOTER-FLOW).
//
//   1. THE RULE (design/siteParts.ts resolvePart): a page's own choice wins;
//      a Not on rule removes; the more specific Show on wins (chosen page or
//      post > all pages / all posts / blog list > entire site); a tie goes to
//      the one changed last, then the first listed. Every pair of rule places.
//   2. Old sites: their one header and footer read as Main header / Main
//      footer on the entire site, and compile byte for byte as before.
//   3. The compiler, the Pages list column and publishing all use it.
//   4. Headers and footers: add, change, remove, the Studio's working copy,
//      the list's words and the live line; templates only of their kind.
//
// Mutations that turn these red (run by hand, 6 Nov 2026; see the report):
//   · specificity of a chosen page 3 -> 1                   → "every pair of places" fails
//   · Not on ignored (partScore skips the !show check)       → "Not on removes" fails
//   · the page's own choice ignored                         → "a page's own choice" fails
//   · compile reading site.header instead of the resolver   → "the compiler draws the header each page gets" fails
//   · lockRegions leaving data-ds-id on the header          → "greyed and not pickable" fails
//   · webStudioTemplates not filtering by templateFor       → "only templates of their kind" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  resolvePart, partScore, specificity, siteParts, ensureParts, regionsFor, regionsLine, describeRules, landsOn, landsOnLine,
  addPart, updatePart, removePart, workingCopy, applyWorking, addToEveryMenu, siteMenuItems, PLACES, MAIN_HEADER_ID, MAIN_FOOTER_ID, targetOfDoc,
} from "../src/design/siteParts.ts";
import { compilePage, compileSite, pagePathOf } from "../src/design/compile.ts";
import { normalizeSite } from "../src/design/schema.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { relink } from "../src/design/pagesOps.ts";
import { createPage, startingFields, addressFor } from "../src/design/newPage.ts";
import { webStudioTemplates, templateForOf, categoriesFor } from "../src/design/studioTemplates.ts";
import { HEADER_STARTS, FOOTER_STARTS, PAGE_STARTS, POST_STARTS, PAGE_CHIPS, HEADER_CHIPS } from "../src/design/samples/siteStarts.ts";
import { checkPages } from "../src/arion/sites/pageChecks.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { withPostPages } from "../src/arion/sites/postPages.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const sec = (id, text) => ({ id, columns: [{ id: `${id}-c1`, widgets: [{ id: `${id}-t`, type: "text", content: { body: `<p>${text}</p>` } }] }] });
const part = (id, kind, rules, extra = {}) => ({ id, kind, name: id, rules, sections: [sec(`${id}-s`, `${id.toUpperCase()}-MARK`)], ...extra });

/** A site with Home, Services, Spring Cleanup Offer; no parts yet. */
function site3() {
  const s = blankSite("Summit Lawn & Landscape");
  const home = s.pages[0];
  s.header = [sec("old-h", "OLD-HEADER")];
  s.footer = [sec("old-f", "OLD-FOOTER")];
  s.pages = [
    { ...home, id: "home", title: "Home", sections: [sec("h1", "home words")] },
    { ...home, id: "services", title: "Services", meta: { slug: "services" }, sections: [sec("sv1", "services words")] },
    { ...home, id: "spring-cleanup", title: "Spring Cleanup Offer", meta: { slug: "spring-cleanup" }, sections: [sec("sp1", "offer words")] },
  ];
  return s;
}

/* ── 1. the rule ─────────────────────────────────────────────────────────── */

describe("the rule: the more specific wins", () => {
  // A target each place fits: a chosen page fits "page" (with its id), "pages" and "site"; and so on.
  const fitting = {
    site: { type: "page", id: "p1" },
    pages: { type: "page", id: "p1" },
    posts: { type: "post", id: "q1" },
    blog: { type: "blog" },
    page: { type: "page", id: "p1" },
    post: { type: "post", id: "q1" },
  };
  const rule = (place) => ({ show: true, place, ...(place === "page" ? { ids: ["p1"] } : place === "post" ? { ids: ["q1"] } : {}) });
  const fits = (place, t) => partScore({ rules: [rule(place)] }, t) > 0;

  test("specificity: chosen 3, a kind of page 2, the entire site 1", () => {
    assert.deepEqual(PLACES.map((p) => [p.place, specificity(p.place)]), [["site", 1], ["pages", 2], ["posts", 2], ["blog", 2], ["page", 3], ["post", 3]]);
    assert.deepEqual(PLACES.map((p) => p.label), ["Entire site", "All pages", "All posts", "Blog list", "Chosen pages", "Chosen posts"]);
  });

  test("every pair of places: when both fit a page, the more specific wins; equal goes to the one changed last, then the first listed", () => {
    let pairs = 0;
    for (const a of PLACES.map((p) => p.place)) {
      for (const b of PLACES.map((p) => p.place)) {
        for (const t of Object.values(fitting)) {
          if (!fits(a, t) || !fits(b, t)) continue;
          pairs += 1;
          const A = part("a", "header", [rule(a)], { updatedAt: "2026-11-01" });
          const B = part("b", "header", [rule(b)], { updatedAt: "2026-11-02" });
          const win = resolvePart([A, B], "header", t).id;
          const want = specificity(a) > specificity(b) ? "a" : specificity(b) > specificity(a) ? "b" : "b"; // tie: B changed last
          assert.equal(win, want, `${a} vs ${b} on ${JSON.stringify(t)}`);
          // The same pair with no dates: a tie goes to the first listed.
          const noDates = resolvePart([{ ...A, updatedAt: undefined }, { ...B, updatedAt: undefined }], "header", t).id;
          assert.equal(noDates, specificity(b) > specificity(a) ? "b" : "a", `${a} vs ${b}, no dates`);
        }
      }
    }
    assert.ok(pairs >= 20, `checked ${pairs} pairs`);
  });

  test("a place never claims what it does not fit", () => {
    assert.equal(fits("pages", { type: "post", id: "q1" }), false);
    assert.equal(fits("posts", { type: "page", id: "p1" }), false);
    assert.equal(fits("blog", { type: "page", id: "p1" }), false);
    assert.equal(fits("page", { type: "page", id: "p2" }), false, "a chosen page is only that page");
    assert.equal(fits("post", { type: "post", id: "q2" }), false);
    assert.equal(fits("site", { type: "blog" }), true, "the entire site is every page, post and list");
  });

  test("Not on removes, whatever else fits (Main footer: Entire site, except Spring Cleanup Offer)", () => {
    const main = part("main", "footer", [{ show: true, place: "site" }, { show: false, place: "page", ids: ["offer"] }]);
    assert.equal(resolvePart([main], "footer", { type: "page", id: "offer" }), null);
    assert.equal(resolvePart([main], "footer", { type: "page", id: "home" }).id, "main");
    const onlyNot = part("x", "footer", [{ show: false, place: "pages" }]);
    assert.equal(resolvePart([onlyNot], "footer", { type: "post", id: "q" }), null, "Not on alone shows nowhere");
    const both = part("y", "header", [{ show: true, place: "page", ids: ["offer"] }, { show: false, place: "pages" }]);
    assert.equal(resolvePart([both], "header", { type: "page", id: "offer" }), null, "Not on beats even a chosen page");
  });

  test("a page's own choice beats the rules; none means none; a choice of one that is gone goes back to the rules", () => {
    const main = part("main", "header", [{ show: true, place: "site" }]);
    const landing = part("landing", "header", [{ show: false, place: "site" }]);
    const t = { type: "page", id: "home" };
    assert.equal(resolvePart([main, landing], "header", t, { header: "landing" }).id, "landing", "even one whose rules say Not on");
    assert.equal(resolvePart([main, landing], "header", t, { header: "none" }), null);
    assert.equal(resolvePart([main, landing], "header", t, { header: "deleted-one" }).id, "main");
    assert.equal(resolvePart([main, landing], "header", t, { footer: "landing" }).id, "main", "a footer choice is not a header choice");
    assert.equal(resolvePart([main], "footer", t), null, "a header is never a footer");
  });
});

/* ── 2. old sites ────────────────────────────────────────────────────────── */

describe("a site from before the list", () => {
  test("its header and footer read as Main header and Main footer on the entire site", () => {
    const s = site3();
    const parts = siteParts(s);
    assert.deepEqual(parts.map((p) => [p.id, p.kind, p.name, p.rules]), [
      [MAIN_HEADER_ID, "header", "Main header", [{ show: true, place: "site" }]],
      [MAIN_FOOTER_ID, "footer", "Main footer", [{ show: true, place: "site" }]],
    ]);
    assert.equal(siteParts({ header: [], footer: [] }).length, 0, "none of either: no part");
  });

  test("it compiles byte for byte the same once its header and footer are written as parts", () => {
    const s = site3();
    const before = compileSite(s).files;
    const after = compileSite(normalizeSite(JSON.parse(JSON.stringify(ensureParts(s))))).files;
    assert.deepEqual(after, before);
    assert.deepEqual(ensureParts(s).header, [], "nothing is kept twice");
  });

  test("normalizeSite keeps the parts and a page's own choice", () => {
    const s = addPart(site3(), { kind: "header", name: "Landing header", rules: [{ show: true, place: "page", ids: ["spring-cleanup"] }], sections: [sec("lh", "LH")] }, "2026-11-06T10:00:00Z").site;
    s.pages[2] = { ...s.pages[2], parts: { footer: "none" } };
    const back = normalizeSite(JSON.parse(JSON.stringify(s)));
    assert.equal(back.parts.length, 3);
    assert.equal(back.parts[2].name, "Landing header");
    assert.deepEqual(back.parts[2].rules, [{ show: true, place: "page", ids: ["spring-cleanup"] }]);
    assert.deepEqual(back.pages[2].parts, { footer: "none" });
    assert.equal(back.pages[0].parts, undefined);
  });
});

/* ── 3. one rule everywhere ──────────────────────────────────────────────── */

function landingSite() {
  let s = site3();
  s = addPart(s, { kind: "header", name: "Landing header", rules: [{ show: true, place: "page", ids: ["spring-cleanup"] }], sections: [sec("lh", "LANDING-HEADER")] }, "2026-11-06T10:00:00Z").site;
  s = updatePart(s, MAIN_FOOTER_ID, { rules: [{ show: true, place: "site" }, { show: false, place: "page", ids: ["spring-cleanup"] }] }, "2026-11-06T10:01:00Z");
  return s;
}

describe("the compiler, the Pages list and publishing use the rule", () => {
  test("the compiler draws the header each page gets", () => {
    const s = landingSite();
    const home = compilePage(s.pages[0], { site: s, pagePath: "/" }).html;
    const offer = compilePage(s.pages[2], { site: s, pagePath: "/spring-cleanup/" }).html;
    assert.match(home, /OLD-HEADER/); assert.doesNotMatch(home, /LANDING-HEADER/); assert.match(home, /OLD-FOOTER/);
    assert.match(offer, /LANDING-HEADER/); assert.doesNotMatch(offer, /OLD-HEADER/); assert.doesNotMatch(offer, /OLD-FOOTER/, "Not on removed the footer");
    assert.match(offer, /<header class="ds-s[^"]*">/, "a part is still the page's header landmark");
  });

  test("the Pages list's Header / footer column", () => {
    const rows = checkPages(landingSite());
    assert.deepEqual(rows.map((r) => [r.id, r.headerFooter]), [
      ["home", "Main header · Main footer"],
      ["services", "Main header · Main footer"],
      ["spring-cleanup", "Landing header · No footer"],
    ]);
  });

  test("publishing (the files the static host and WordPress both take) carries each page's own header and footer", () => {
    const files = compileForPublish(landingSite(), { origin: "https://summitlawn.example" });
    assert.match(files["index.html"], /OLD-HEADER/);
    assert.match(files["services/index.html"], /OLD-HEADER[\s\S]*OLD-FOOTER/);
    assert.match(files["spring-cleanup/index.html"], /LANDING-HEADER/);
    assert.doesNotMatch(files["spring-cleanup/index.html"], /OLD-HEADER|OLD-FOOTER/);
    assert.match(files["404/index.html"], /OLD-HEADER/, "the 404 page is a page: the entire site's header");
  });

  test("posts and blog lists: All posts, Blog list and a post's own choice", () => {
    let s = landingSite();
    s = addPart(s, { kind: "header", name: "Blog header", rules: [{ show: true, place: "posts" }, { show: true, place: "blog" }], sections: [sec("bh", "BLOG-HEADER")] }, "2026-11-06T11:00:00Z").site;
    const content = {
      landings: [{ landingId: "L1", name: "Blog", slug: "blog", kind: "blog", intro: null }],
      posts: [
        { postId: "P1", landingId: "L1", title: "Aerate", slug: "aerate", excerpt: "x", bodyHtml: "<p>WORDS-BODY</p>", image: null, status: "published", publishedAt: "2026-11-01T00:00:00Z", authorName: null, seoTitle: null, seoDescription: null, focusKeyword: null, noindex: false, source: "platform", updatedAt: "", categories: [], tags: [] },
        { postId: "P2", landingId: "L1", title: "Mulch", slug: "mulch", excerpt: "y", bodyHtml: "<p>old</p>", image: null, status: "published", publishedAt: "2026-11-02T00:00:00Z", authorName: null, seoTitle: null, seoDescription: null, focusKeyword: null, noindex: false, source: "platform", updatedAt: "", categories: [], tags: [],
          design: { sections: [sec("studio-body", "STUDIO-BODY")], parts: { header: "none", footer: MAIN_FOOTER_ID } } },
      ],
      terms: [],
    };
    const files = compileForPublish(s, { extraPages: (x) => withPostPages(x, content) });
    assert.match(files["blog/index.html"], /BLOG-HEADER/, "the blog list gets the Blog list header");
    assert.match(files["blog/aerate/index.html"], /BLOG-HEADER[\s\S]*WORDS-BODY/, "a post gets the All posts header, its words body as before");
    assert.doesNotMatch(files["blog/mulch/index.html"], /BLOG-HEADER|OLD-HEADER/, "its own choice: no header");
    assert.match(files["blog/mulch/index.html"], /STUDIO-BODY[\s\S]*OLD-FOOTER/, "a body built in Website Studio is published, with the footer it chose");
    assert.doesNotMatch(files["blog/mulch/index.html"], />old</, "the words editor's body is not published under a Studio body");
    assert.match(files["services/index.html"], /OLD-HEADER/, "pages keep the entire site's header");
  });
});

/* ── 4. headers and footers ──────────────────────────────────────────────── */

describe("Brand & Layout > Headers & footers", () => {
  const names = (s) => ({ page: (id) => s.pages.find((d) => d.id === id)?.title ?? null, post: (id) => (id === "P1" ? "Aerate" : null) });

  test("the list's Shows on and the setup screen's live line", () => {
    const s = landingSite();
    const parts = siteParts(s);
    assert.deepEqual(parts.map((p) => describeRules(p.rules, names(s))), ["Entire site", "Entire site, except Spring Cleanup Offer", "Spring Cleanup Offer"]);
    assert.equal(describeRules([], names(s)), "Nowhere yet");
    assert.equal(describeRules([{ show: true, place: "post", ids: [] }], names(s)), "Chosen posts (none yet)");
    const landing = parts.find((p) => p.name === "Landing header");
    assert.deepEqual(landsOn(landing, s), ["Spring Cleanup Offer"]);
    assert.equal(landsOnLine(landsOn(landing, s)), "Spring Cleanup Offer");
    const main = parts.find((p) => p.id === MAIN_HEADER_ID);
    assert.deepEqual(landsOn(main, s, [{ id: "P1", title: "Aerate" }]), ["Home", "Services", "Aerate", "the blog lists"], "the more specific landing header keeps the offer page");
    // A draft not saved yet stands in for the saved one: a rule changed on screen changes the line at once.
    assert.deepEqual(landsOn({ ...landing, rules: [{ show: true, place: "pages" }] }, s), ["Home", "Services", "Spring Cleanup Offer"]);
    assert.equal(landsOnLine(["A", "B", "C", "D", "E"]), "A, B, C and 2 more");
    assert.equal(landsOnLine([]), "no page yet");
  });

  test("add, change and remove; a page that chose a removed one goes back to the rules", () => {
    let s = site3();
    const r = addPart(s, { kind: "footer", name: "Offer footer", rules: [{ show: true, place: "page", ids: ["spring-cleanup", "spring-cleanup"] }], sections: [] }, "2026-11-06T09:00:00Z");
    assert.equal(r.id, "footer-offer-footer");
    assert.deepEqual(r.site.parts.at(-1).rules, [{ show: true, place: "page", ids: ["spring-cleanup"] }], "a page chosen twice is kept once");
    assert.equal(r.site.parts.at(-1).updatedAt, "2026-11-06T09:00:00Z");
    assert.equal(addPart(r.site, { kind: "footer", name: "Offer footer", rules: [], sections: [] }, "t").id, "footer-offer-footer-2");
    s = { ...r.site, pages: r.site.pages.map((d, i) => (i === 1 ? { ...d, parts: { footer: r.id, header: "none" } } : d)) };
    s = updatePart(s, r.id, { name: "Offer footer 2" }, "2026-11-06T09:05:00Z");
    assert.equal(s.parts.at(-1).name, "Offer footer 2");
    assert.equal(updatePart(s, "nope", { name: "x" }, "t"), s, "an unknown id changes nothing");
    s = removePart(s, r.id);
    assert.equal(s.parts.some((p) => p.id === r.id), false);
    assert.deepEqual(s.pages[1].parts, { header: "none" }, "its own choice of the removed one is gone; the other stays");
  });

  test("Website Studio on one header: its working copy holds only the band, and every save puts it back", () => {
    const s = landingSite();
    const landing = siteParts(s).find((p) => p.name === "Landing header");
    const w = workingCopy(s, landing);
    assert.equal(w.pages.length, 1);
    assert.deepEqual(w.pages[0].sections, landing.sections);
    assert.deepEqual(w.header, []);
    const edited = { ...w, pages: [{ ...w.pages[0], title: "Landing header (new)", sections: [sec("lh2", "NEW-BAND")], ext: { part: { id: landing.id, kind: "header", settings: { sticky: true, stuckBackground: "@surface" } } } }] };
    const back = applyWorking(s, landing.id, edited, "2026-11-06T12:00:00Z");
    const now = siteParts(back).find((p) => p.id === landing.id);
    assert.equal(now.name, "Landing header (new)");
    assert.deepEqual(now.settings, { sticky: true, stuckBackground: "@surface" });
    assert.equal(back.pages.length, 3, "the website's pages are untouched");
    assert.deepEqual(back.pages, s.pages);
    const legacy = applyWorking(site3(), MAIN_HEADER_ID, workingCopy(site3(), siteParts(site3())[0]), "t");
    assert.deepEqual(legacy.header, [], "an old site's header is written as a part on its first save");
    assert.equal(legacy.parts[0].id, MAIN_HEADER_ID);
  });

  test("header settings: stick to the top, background when stuck, hide on phone or desktop (absent: the bytes as before)", () => {
    const s = updatePart(landingSite(), MAIN_HEADER_ID, { settings: { sticky: true, stuckBackground: "@surface", hideOnPhone: true } }, "t");
    const p = compilePage(s.pages[0], { site: s, pagePath: "/" });
    assert.match(p.html, /<div class="ds-band ds-stick ds-hide-p" data-ds-stuck><header/);
    assert.match(p.criticalCss, /\.ds-stick\{position:sticky;top:0;z-index:40;background:var\(--ds-bg\)\}/);
    assert.match(p.criticalCss, /\.ds-stick\.ds-stuck\{background:var\(--ds-surface\)/);
    assert.match(p.js, /ds-stuck/);
    const plain = compilePage(landingSite().pages[0], { site: landingSite(), pagePath: "/" });
    assert.doesNotMatch(plain.html, /ds-band/);
    assert.doesNotMatch(plain.criticalCss, /ds-stick/);
  });

  test("greyed and not pickable: a page's Studio draws its header and footer locked; a header's Studio draws the page around it locked", () => {
    const s = landingSite();
    const page = compilePage(s.pages[0], { site: s, annotate: true, lockRegions: true, pagePath: "/" }).html;
    const head = page.slice(page.indexOf("<body>"), page.indexOf('<main id="main">'));
    assert.match(head, /data-ds-locked="header"/);
    assert.doesNotMatch(head, /data-ds-id=/, "nothing in the header can be picked");
    assert.match(page.slice(page.indexOf('<main id="main">')), /data-ds-id="h1"/, "the page itself can");
    assert.match(page, /\.ds-locked\{opacity:\.55/);
    const landing = siteParts(s).find((p) => p.name === "Landing header");
    const w = workingCopy(s, landing);
    const band = compilePage(w.pages[0], { site: w, annotate: true, around: { after: s.pages[2].sections } }).html;
    assert.match(band, /data-ds-id="landing header-s|data-ds-id="[^"]*lh/);
    assert.match(band, /data-ds-locked="page"[\s\S]*offer words/);
    assert.doesNotMatch(band.slice(band.indexOf('data-ds-locked="page"')), /data-ds-id=/, "the page under it cannot be picked");
    assert.doesNotMatch(band, /OLD-HEADER/, "a header's Studio does not draw another header over it");
  });

  test("a new page: Add it to the menu reaches every menu in every header and footer; links follow a rename everywhere", () => {
    let s = landingSite();
    const menuPart = { kind: "header", name: "Menu header", rules: [{ show: true, place: "pages" }], sections: [{ id: "mh", columns: [{ id: "mh-c1", widgets: [{ id: "mh-menu", type: "nav-menu", content: { items: [{ label: "Services", link: { href: "/services/" } }] } }] }] }] };
    s = addPart(s, menuPart, "t").site;
    const r = createPage(s, { ...startingFields(s, "Snow Removal", "Summit"), parts: { header: "none" } });
    const menu = r.site.parts.find((p) => p.name === "Menu header").sections[0].columns[0].widgets[0].content.items;
    assert.deepEqual(menu.map((i) => i.link.href), ["/services/", "/snow-removal/"]);
    assert.deepEqual(r.site.pages[r.index].parts, { header: "none" }, "its own header choice is kept");
    const moved = relink(r.site, "/services/", "/our-services/");
    assert.equal(moved.parts.find((p) => p.name === "Menu header").sections[0].columns[0].widgets[0].content.items[0].link.href, "/our-services/");
    assert.deepEqual(addToEveryMenu(s, "X", "/services/", []).parts, s.parts.map((p) => ({ ...p })), "a link already there is not added twice");
  });

  test("Parent page: the address sits under the parent's; the first page of a new website is its home page", () => {
    const s = site3();
    assert.equal(addressFor(s, "Snow Removal", "services"), "services/snow-removal");
    assert.equal(addressFor(s, "Snow Removal", "home"), "snow-removal", "the home page is no parent address");
    const r = createPage(s, { ...startingFields(s, "Snow Removal", "Summit"), parent: "services", address: addressFor(s, "Snow Removal", "services") });
    assert.equal(pagePathOf(r.site.pages[r.index], r.index), "/services/snow-removal/");
    assert.equal(r.site.pages[r.index].meta.parent, "services");
    const empty = { ...blankSite("Summit"), pages: [] };
    const first = createPage(empty, startingFields(empty, "Welcome", "Summit"));
    assert.equal(first.index, 0);
    assert.equal(pagePathOf(first.site.pages[0], 0), "/", "the first page made is the home page");
  });

  test("the website's menu for templates: the home page's header's Menu, else one link per page", () => {
    const s = landingSite();
    assert.deepEqual(siteMenuItems(s, pagePathOf).map((i) => i.link.href), ["/", "/services/", "/spring-cleanup/"]);
    const withMenu = blankSite("Summit");
    assert.deepEqual(siteMenuItems(withMenu, pagePathOf), [{ label: "Home", link: { href: "/" } }, { label: "Contact", link: { href: "/#contact" } }]);
  });

  test("targets: a generated post or list says what it is", () => {
    assert.deepEqual(targetOfDoc({ id: "about" }), { type: "page", id: "about" });
    assert.deepEqual(targetOfDoc({ id: "pp-1", ext: { target: { type: "post", id: "P9" } } }), { type: "post", id: "P9" });
    assert.deepEqual(targetOfDoc({ id: "pp-2", ext: { target: { type: "blog" } } }), { type: "blog", id: undefined });
    assert.equal(regionsLine(regionsFor(landingSite(), { id: "spring-cleanup" })), "Landing header · No footer");
  });
});

describe("templates: only their kind (mockup screens 3 and 8)", () => {
  const ctx = { name: "Summit Lawn", menu: [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/services/" } }], booking: { label: "Book now", href: "https://book.example/summit" } };
  const rows = [
    { id: "r-page", name: "Promo layout", site: { ...blankSite("x"), pages: [{ ...blankSite("x").pages[0], ext: {} }] } },
    { id: "r-head", name: "Our header", site: { ...blankSite("x"), pages: [{ ...blankSite("x").pages[0], ext: { templateFor: "header" } }] } },
    { id: "r-post", name: "Our post", site: { ...blankSite("x"), pages: [{ ...blankSite("x").pages[0], ext: { templateFor: "post" } }] } },
  ];
  test("each picker lists ours of that kind and the business's own of that kind only", () => {
    const page = webStudioTemplates("page", ctx, null, rows);
    assert.deepEqual(page.filter((t) => t.source === "yours").map((t) => t.name), ["Promo layout"], "an older template with no kind is a page template");
    assert.ok(page.filter((t) => t.source === "ia").every((t) => t.id.startsWith("page-")));
    assert.deepEqual(webStudioTemplates("header", ctx, null, rows).filter((t) => t.source === "yours").map((t) => t.name), ["Our header"]);
    assert.deepEqual(webStudioTemplates("post", ctx, null, rows).filter((t) => t.source === "yours").map((t) => t.name), ["Our post"]);
    assert.deepEqual(webStudioTemplates("footer", ctx, null, rows).filter((t) => t.source === "yours"), []);
    assert.equal(templateForOf(rows[1].site), "header");
  });
  test("the chips are the mockup's", () => {
    assert.deepEqual(categoriesFor("page"), ["Home", "About", "Services", "Contact", "Landing / offer", "Gallery", "Blog list"]);
    assert.deepEqual(categoriesFor("header"), ["Logo left, menu right", "Centered logo", "With a top bar (phone, hours)", "With a button"]);
    assert.deepEqual(PAGE_CHIPS, categoriesFor("page"));
    for (const chip of PAGE_CHIPS) assert.ok(PAGE_STARTS.some((s) => s.categories.includes(chip)), `a page template under ${chip}`);
    for (const chip of HEADER_CHIPS) assert.ok(HEADER_STARTS.some((s) => s.categories.includes(chip)), `a header template under ${chip}`);
  });
  test("a header template opens with the logo, the website's menu and the booking button; every start compiles", () => {
    const classic = HEADER_STARTS.find((s) => s.id === "header-classic").sections(ctx);
    const ws = classic.flatMap((s) => s.columns.flatMap((c) => c.widgets));
    assert.deepEqual(ws.map((w) => w.type), ["site-logo", "nav-menu", "button"]);
    assert.deepEqual(ws[1].content.items, ctx.menu);
    assert.deepEqual(ws[2].content, { label: "Book now", link: { href: "https://book.example/summit" } });
    for (const st of [...PAGE_STARTS, ...POST_STARTS, ...HEADER_STARTS, ...FOOTER_STARTS]) {
      const t = webStudioTemplates(st.kind, ctx, null).find((x) => x.id === st.id);
      const html = compilePage(t.site().pages[0], { site: t.site() }).html;
      assert.ok(html.startsWith("<!doctype html>"), st.id);
      assert.deepEqual(compilePage(t.site().pages[0], { site: t.site() }).unknown, [], `${st.id} uses only widgets the builder knows`);
    }
  });
  test("the header widgets: Phone / hours and Search are on the panel's Site group", () => {
    const html = compilePage({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "p", theme: blankSite("x").theme, sections: [{ id: "s", columns: [{ id: "s-c1", widgets: [
      { id: "ph", type: "phone-hours", content: { phone: "(515) 555-0100", hours: "Mon to Fri, 8am to 5pm" } },
      { id: "sr", type: "site-search", content: {} },
    ] }] }] }, { site: { ...blankSite("x"), origin: "https://summitlawn.example" } }).html;
    assert.match(html, /href="tel:5155550100"/);
    assert.match(html, /Mon to Fri, 8am to 5pm/);
    assert.match(html, /<form class="ds-search" role="search" action="https:\/\/duckduckgo\.com\/" method="get"><input type="hidden" name="sites" value="summitlawn\.example">/);
    assert.match(read("src/design/panel.ts"), /Site: \["site-logo", "site-title", "nav-menu", "phone-hours", "site-search"/);
  });
});

/* ── the screens' wiring (React: drawn on the dev copy; pinned here) ────── */

describe("the screens", () => {
  test("Brand & Layout: Headers & footers is the list on a Website Studio site; the old settings stay for a WordPress design; the chat switch stays", () => {
    const d = read("src/arion/pages/website/WebsiteDesign.tsx");
    assert.match(d, /\{ id: 'header-footer', label: 'Headers & footers' \}/);
    assert.match(d, /\{tab === 'header-footer' && onPlatform && sid && \(<>\n\s*<HeadersFooters siteId=\{sid\}/);
    assert.match(d, /\{tab === 'header-footer' && onPlatform === false && \(<>/, "a WordPress design keeps what it saved");
    assert.match(d, /data-testid="chat-bubble-switch"/);
    const h = read("src/arion/sites/HeadersFooters.tsx");
    for (const words of ["Create header", "Create footer", "What are you making?", "Only you see this.", "Next: choose a template", "+ Add a rule", "Where it shows", "Last changed", "Shows on"]) assert.ok(h.includes(words), `the screen says ${words}`);
    assert.match(h, /<StudioTemplatePicker kind=\{d\.kind\}/, "templates of that kind only");
    // The live line's words are design/siteParts.ts liveLine (6 Nov 2026 walk fix: it names the pages and says a tie).
    assert.match(h, /\{liveLine\(part, site, posts\)\}/);
    assert.match(h, /addPart\(base, \{ kind: draft\.kind, name: draft\.name, rules: draft\.rules, sections \}/);
    assert.match(h, /editPart\(\{ kind: draft\.kind, id \}\)/, "then the Studio opens on it");
  });

  test("Pages: + New page sets up, then templates, then the Studio on the new page; Edit opens that page", () => {
    const p = read("src/arion/pages/website/WebsitePages.tsx");
    assert.doesNotMatch(p, /<DesignBuilderDoor media=/, "no Open Website Studio card");
    assert.match(p, /onMade=\{\(id\) => \{ setNewPage\(false\); setListAt\(\(n\) => n \+ 1\); editPage\(id\); \}\}/);
    assert.match(p, /<PlatformPages siteId=\{sid\} env=\{siteEnv\} domain=\{[^}]+\} onEdit=\{editPage\}/);
    const flow = read("src/arion/sites/StudioStarts.tsx");
    assert.match(flow, /changeSiteDesign\(ops, store\(\), ref, \(cur\) => \{\n\s*const r = createPage\(cur \?\? startingSite\(name\), asked\.fields, asked\.from\);/);
    assert.match(flow, /webStudioTemplates\('page'/);
  });

  test("Posts: + New post sets up, then post templates, then the Studio on its body; Edit opens the body, Details the words editor", () => {
    const h = read("src/arion/sites/PostsHub.tsx");
    // 11 Nov 2026: with no blog page yet, + New post opens "Create your blog page first" instead.
    assert.match(h, /onClick=\{\(\) => \(landings\.length \? setSetup\(true\) : setNeedLanding\(true\)\)\}>\+ New post<\/button>/);
    assert.match(h, /<StudioTemplatePicker kind="post"/);
    assert.match(h, /await ops\.savePostDesign\(siteId, String\(saved\.postId\), \{ sections,/);
    // 17 Nov 2026: a post on the Newsletters page says which issue it is as the Studio opens (onMade's words).
    assert.match(h, /onMade=\{\(postId, said\) => \{ setSetup\(false\); setSetupLanding\(null\); if \(said\) setNote\(said\); void load\(\); editBody\(postId\); \}\}/);
    assert.match(h, /data-testid="post-edit"[\s\S]{0,200}onClick=\{\(\) => editBody\(String\(p\.postId\)\)\}>Edit<\/button>/);
    for (const words of ["Title", "Address", "Category", "Tags", "Summary (excerpt)", "Share picture", "Search title", "Search description", "Whatever fits this post"]) assert.ok(h.includes(words), `the post setup has ${words}`);
  });

  test("Website Studio: a page's header and footer, greyed, with Edit header and Edit footer", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /\.\.\.\(studioWeb && !props\.part \? \{ lockRegions: true \} : \{\}\)/);
    assert.match(b, /data-testid=\{`ds-edit-\$\{kind\}`\} onClick=\{\(\) => \{ void leaveTo\(\(\) => props\.onEditPart!\(kind, part\.id\)\); \}\}>Edit \{words\}<\/button>/);
    for (const words of ["Header settings", "Stick to the top when scrolling", "Background when stuck", "Hide on phones", "Hide on desktops", "Preview under"]) assert.ok(b.includes(words), `the Studio has ${words}`);
  });
});
