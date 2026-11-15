// test/design-new-page-screen.test.mjs — Website Studio's New page screen
// (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 6, in
// place of the name box behind "+ New page…"): Page name, Address (from the
// name, editable; links follow a change), Search title (/60, amber past 60),
// Search description (/160, amber past 160), Share picture, Show this page in
// search engines (checked), Add it to the menu (checked), a Google-style
// preview, Start from Blank page | A page template, Create page. The starting
// title and description are filled by our code (no AI). The same fields stay
// on This page > Page.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · the title counter turning amber at 60 instead of past it      → "the counters" fails
//   · Create page leaving the page out of the menu                   → "Add it to the menu" fails
//   · a template's sections copied with their own ids                → "A page template" fails
//   · the address changing without its links following               → "links follow a change" fails
//   · the published page ignoring the search title                   → "the search title is the page's title" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  SEARCH_DESCRIPTION_MAX, SEARCH_TITLE_MAX, cleanAddress, counter, createPage, setAddress, startingFields,
  suggestSearchDescription, suggestSearchTitle,
} from "../src/design/newPage.ts";
import { compilePage, pagePathOf } from "../src/design/compile.ts";
import { blankSite } from "../src/design/samples/blank.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

/** A site whose header has a Menu, and a home page with a button to /about/. */
function site() {
  const s = blankSite("Rolling In It");
  s.header = [{ id: "hdr", columns: [{ id: "hdr-c1", widgets: [{ id: "menu", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }] } }] }] }];
  s.pages[0].sections = [{ id: "s1", columns: [{ id: "s1-c1", widgets: [{ id: "b1", type: "button", content: { label: "About", link: { href: "/about/" } } }] }] }];
  s.pages.push({ ...s.pages[0], id: "about", title: "About", meta: { slug: "about" }, sections: [] });
  return s;
}
const menuItems = (s) => s.header[0].columns[0].widgets[0].content.items;

describe("the New page screen's fields", () => {
  test("starting fields from the page name and the business name, by our code", () => {
    const f = startingFields(site(), "Snow Removal", "Rolling In It");
    assert.equal(f.address, "snow-removal");
    assert.equal(f.searchTitle, "Snow Removal | Rolling In It");
    assert.match(f.searchDescription, /^Snow Removal from Rolling In It\./);
    assert.ok(f.searchDescription.length <= SEARCH_DESCRIPTION_MAX);
    assert.equal(f.showInSearch, true);
    assert.equal(f.addToMenu, true);
    assert.equal(startingFields(site(), "About", "x").address, "about-2", "an address no other page uses");
    assert.equal(suggestSearchTitle("Rolling In It", "Rolling In It"), "Rolling In It");
    assert.equal(suggestSearchDescription("", "x"), "");
    assert.equal(cleanAddress("/Snow Removal!/"), "snow-removal");
  });

  test("the counters: out of 60 and 160, amber only past them", () => {
    assert.deepEqual(counter("x".repeat(60), SEARCH_TITLE_MAX), { text: "60 / 60", over: false });
    assert.deepEqual(counter("x".repeat(61), SEARCH_TITLE_MAX), { text: "61 / 60", over: true });
    assert.equal(counter("x".repeat(160), SEARCH_DESCRIPTION_MAX).over, false);
    assert.equal(counter("x".repeat(161), SEARCH_DESCRIPTION_MAX).over, true);
  });
});

describe("Create page", () => {
  test("a Blank page with the fields on it, and Add it to the menu", () => {
    const before = site();
    const f = { ...startingFields(before, "Snow Removal", "Rolling In It"), image: "https://cdn.example/snow.jpg" };
    const r = createPage(before, f);
    const p = r.site.pages[r.index];
    assert.equal(r.index, 2);
    assert.equal(p.title, "Snow Removal");
    assert.deepEqual(p.meta, { slug: "snow-removal", title: "Snow Removal | Rolling In It", description: f.searchDescription, image: "https://cdn.example/snow.jpg" });
    assert.deepEqual(p.sections, [], "Blank page: an empty page; the header and footer are the site's");
    assert.deepEqual(menuItems(r.site).at(-1), { label: "Snow Removal", link: { href: "/snow-removal/" } });
    assert.equal(menuItems(before).length, 1, "the site before is untouched (one Undo step)");
    const hidden = createPage(before, { ...f, showInSearch: false, addToMenu: false });
    assert.equal(hidden.site.pages[2].meta.noindex, true);
    assert.equal(menuItems(hidden.site).length, 1);
  });

  test("A page template: its sections copied in with fresh ids; the template never changes", () => {
    const tpl = site();
    tpl.pages = [{ ...tpl.pages[0], sections: [{ id: "hero", columns: [{ id: "hero-c1", widgets: [{ id: "h", type: "heading", content: { text: "Plowed by 6am" } }] }] }] }];
    const snapshot = JSON.stringify(tpl);
    const r = createPage(site(), startingFields(site(), "Snow Removal", "R"), tpl);
    const secs = r.site.pages[r.index].sections;
    assert.equal(secs.length, 1);
    assert.equal(secs[0].columns[0].widgets[0].content.text, "Plowed by 6am");
    assert.notEqual(secs[0].id, "hero");
    assert.notEqual(secs[0].columns[0].widgets[0].id, "h");
    assert.equal(JSON.stringify(tpl), snapshot);
  });

  test("the search title is the page's title on the published page", () => {
    const r = createPage(site(), startingFields(site(), "Snow Removal", "Rolling In It"));
    const doc = r.site.pages[r.index];
    const html = compilePage({ ...doc, meta: { ...doc.meta, title: "Snow plowing in Springfield" } }, { site: r.site, pagePath: pagePathOf(doc, r.index) }).html;
    assert.match(html, /<title>Snow plowing in Springfield<\/title>/);
    assert.match(html, /og:title" content="Snow plowing in Springfield"/);
    const plain = compilePage({ ...doc, meta: { slug: "snow-removal" } }, { site: r.site, pagePath: "/snow-removal/" }).html;
    assert.match(plain, /<title>Snow Removal \| Rolling In It<\/title>/, "no search title: the page name and the business name, as before");
  });
});

describe("This page > Page keeps the same fields", () => {
  test("links follow a change of address", () => {
    const moved = setAddress(site(), 1, "about-us");
    assert.equal(moved.pages[1].meta.slug, "about-us");
    assert.equal(moved.pages[0].sections[0].columns[0].widgets[0].content.link.href, "/about-us/");
    const home = site();
    assert.equal(setAddress(home, 0, "x"), home, "the home page has no address to change");
  });

  test("the wiring: + New page… opens the screen; the panel shows the same fields", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /if \(v === "new"\) \{ setNewPageOpen\(true\); \}/);
    assert.doesNotMatch(b, /title: "New page", label: "Name of the new page"/, "the name box is gone");
    // G2 (12 Nov 2026): the templates are drawn in the website's own brand kit when it has one (`kit`, from props.kit).
    assert.match(b, /<NewPageDialog site=\{site\} kit=\{kit\} pickImage=\{pickImage\}/);
    assert.match(b, /onCreate=\{\(r\) => \{ setNewPageOpen\(false\); commit\(r\.site\); setPage\(r\.index\); setSelected\(null\); \}\}/);
    assert.match(b, /<PageSearchFields site=\{site\} page=\{page\} onChange=\{commit\} pickImage=\{pickImage\} \/>/);
    const d = read("src/design/ui/NewPageDialog.tsx");
    // 6 Nov 2026 (approved mockup screens 2 and 3): set up the page, then Next: choose a template (Start from an empty page is in the picker).
    for (const words of ["Page name", "Address", "Search title", "Search description", "Share picture", "Parent page", "Show this page in search engines", "Add it to the menu", "How it can look on Google", "Next: choose a template"]) assert.ok(d.includes(words), `the screen has ${words}`);
    assert.match(d, /<StudioTemplatePicker kind="page"/, "Next opens THE picker");
    assert.match(d, /onBlank=\{\(\) => create\(null\)\}/, "Start from an empty page makes the page empty");
    assert.doesNotMatch(d, /fetch\(|\/ai\/|textAssist|anthropic/i, "no AI call: our code fills the starting words");
    const panel = read("src/design/ui/PageSearchFields.tsx");
    assert.match(panel, /onBlur=\{\(\) => \{ if \(page > 0 && address !== String\(doc\.meta\?\.slug \?\? ""\)\) onChange\(setAddress\(site, page, address\)\); \}\}/);
    assert.match(panel, /checked=\{!meta\.noindex\}[\s\S]{0,140}Show this page in search engines/);
  });
});
