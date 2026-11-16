// test/site-migration.test.mjs — Website > Pages > Bring your current site over
// (12 Nov 2026): the report's words, the wiring on Pages and in the AI website
// steps, and Gate B (Tour, Self Guided, How To, help index).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { summaryWords, partsWords, partsWhy, mediaWords, progressOf, replaceable, firstPageId, startWords, partLine, RESULT_WORDS } from "../src/arion/sites/siteMigrationView.ts";
import { SITE_MIGRATION_STEPS } from "../src/journeys/content/siteMigration.ts";
import { ARION_JOURNEY } from "../src/journeys/arionJourney.ts";
import { TOPIC } from "../src/help/howto/site-migration.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { normalizeSite } from "../src/design/schema.ts";
import { compileSite } from "../src/design/compile.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const report = {
  address: "https://intelligentanalyticsdm.com", kind: "wordpress",
  summary: { pages: 64, imported: 3, importedHtml: 61, kept: 0, notImported: 0, morePages: 0 },
  pages: [
    { key: "/", title: "Home", oldPath: "/", newPath: "/", pageId: "home", status: "imported_html", htmlParts: [{ name: "Custom HTML", why: "it was your own code on the old site" }] },
    { key: "/about", title: "About", oldPath: "/about/", newPath: "/about/", pageId: "p-1", status: "kept", canReplace: true, why: "You changed this page after the last import, so your version was kept." },
    { key: "/gone", title: "Gone", oldPath: "/gone/", newPath: "/gone/", status: "not_imported", why: "The page answered 404." },
  ],
  header: { pageId: "imported-header", status: "imported_html", htmlParts: [{ name: "Custom HTML", why: "x" }, { name: "Custom HTML", why: "x" }] },
  footer: { pageId: "imported-footer", status: "kept", canReplace: true, why: "You changed the footer after the last import, so your version was kept." },
  menus: [], forms: [], popups: [], redirects: [], posts: { found: 95 }, stagingCreated: true, designBytes: 1,
  media: { copied: 4, reused: 1, failed: 2, elsewhere: 0 },
};

test("the report's words: counts, parts kept as HTML by name, pictures, header and footer", () => {
  assert.equal(summaryWords(report.summary), "64 pages: 3 imported, 61 imported with parts kept as HTML.");
  assert.equal(summaryWords({ pages: 1, imported: 0, importedHtml: 0, kept: 1, notImported: 0, morePages: 3 }), "1 page: 0 imported, 1 kept as you have them. 3 more pages were not read (the limit is 150 at a time).");
  assert.equal(partsWords([{ name: "Custom HTML", why: "a" }, { name: "Flip box", why: "b" }, { name: "Custom HTML", why: "a" }]), "Custom HTML (2), Flip box");
  assert.deepEqual(partsWhy([{ name: "Flip box", why: "Website Studio has no widget like it yet" }]), ["Flip box: Website Studio has no widget like it yet."]);
  assert.equal(mediaWords(report.media), "5 pictures in your Media Library; 2 could not be copied and keep their old address.");
  assert.equal(partLine("Header", report.header), "Header: Imported, with parts kept as HTML (Custom HTML (2))");
  assert.equal(partLine("Footer", { status: "none" }), "Footer: none found");
  // An old header that came over empty (D-IMPORTER-ATOMIC-EMPTY): Not imported, with the reason, never "none found".
  assert.equal(partLine("Header", { status: "not_imported", why: "Your old site has a header, but nothing in it could be read into Website Studio widgets (0 widgets), so it was not brought over." }),
    "Header: Not imported. Your old site has a header, but nothing in it could be read into Website Studio widgets (0 widgets), so it was not brought over");
  assert.equal(RESULT_WORDS.not_imported, "Not imported");
});

test("replace with the import: only kept pages, the header and the footer; Open goes to the home page", () => {
  assert.deepEqual(replaceable(report).map((r) => r.id), ["p-1", "imported-footer"]);
  assert.equal(firstPageId(report), "home");
  assert.equal(startWords(null), "Bring it over");
  assert.equal(startWords({ status: "done", report }), "Bring it over again");
});

test("progress: words and a share of the bar by phase", () => {
  const p = progressOf({ status: "running", progress: { phase: "pages", done: 31, total: 64, words: "Reading /about" } });
  assert.equal(p.words, "Reading /about (32 of 64)");
  assert.ok(p.percent > 35 && p.percent < 45, String(p.percent));
  assert.equal(progressOf({ status: "done" }).percent, null);
});

test("Website > Pages: Bring your current site over on both page lists; ?move=site opens it; Open lands in Staging", () => {
  const pages = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(pages, /data-tour="pages-move-site"/);
  assert.equal((pages.match(/\{moveButton\}/g) || []).length, 2, "on the Website Studio list and the WordPress list");
  assert.match(pages, /params\.get\('move'\) === 'site'/);
  const screen = read("src/arion/sites/SiteMigration.tsx");
  assert.match(screen, /writeEnv\(siteId, 'staging'\)/, "Website Studio opens on Staging, where the import is");
  for (const t of ["migration-address", "migration-start", "migration-open-studio"]) assert.match(screen, new RegExp(`data-tour="${t}"`));
  // A WordPress website whose import is only in Staging lists Staging's pages there.
  assert.match(read("src/arion/sites/useOnPlatform.ts"), /env === 'staging' && !!\(await ops\.getDesign\(siteId, 'staging'\)\)/);
});

test("the AI website steps: Moving an existing website? is the real Bring your current site over", () => {
  const w = read("src/arion/build/WebsiteBuildWizard.tsx");
  assert.doesNotMatch(w, /Coming next: bring an HTML site/);
  assert.match(w, /moveSiteHref = '\/app\/services\/arion_website_pages\?move=site'/);
  assert.match(w, /Bring your current site over<\/a>/);
});

test("on-screen words: no em dashes, no tenant, no credits, no vendor names but WordPress and HTML", () => {
  const files = ["src/arion/sites/SiteMigration.tsx", "src/arion/sites/siteMigrationView.ts", "src/journeys/content/siteMigration.ts", "src/help/howto/site-migration.ts"];
  for (const f of files) {
    const s = read(f).replace(/^\s*(\/\/|\*|\/\*\*).*$/gm, "");
    assert.doesNotMatch(s, /—/, `${f}: em dash`);
    assert.doesNotMatch(s, /\btenant\b|\bcredits?\b/i, `${f}: tenant or credits`);
    assert.doesNotMatch(s, /Elementor|Hostinger|Azure|Squarespace|Wix|Google|LUMEN|SPARK/, `${f}: a vendor name`);
    assert.doesNotMatch(s, /\b(colour|behaviour|organis|recognis)/i, `${f}: American spelling`);
  }
});

test("Gate B: the How To is registered; its Tour and Self Guided open journey steps; the Self Guided changes nothing; the help index has it", () => {
  assert.ok(HELP_TOPICS.some((t) => t.id === "site-migration"));
  const ids = new Set(ARION_JOURNEY.steps.map((s) => s.id));
  for (const id of TOPIC.tour) assert.ok(ids.has(id), id);
  for (const id of TOPIC.selfGuided) assert.ok((ARION_JOURNEY.steps.find((s) => s.id === id)?.doIt || []).length, `${id} has practice steps`);
  for (const s of SITE_MIGRATION_STEPS) for (const d of s.doIt || []) {
    if (/migration-start|migration-open-studio/.test(d.targetSelector)) assert.equal(d.advance, "next", "never presses Bring it over or Open");
  }
  // The Website Tour stays the last section of Digital Presence (ai-website-tutorials).
  assert.equal(ARION_JOURNEY.steps.at(-1).id, "arion.newsite_publish");
  assert.match(read("src/help/helpIndex.json"), /site-migration/);
});

test("an imported design (the importer's shapes) compiles: Raw HTML with the old look, a header part, a form", () => {
  const site = normalizeSite({
    schema: "ia-design-site", version: 1, id: "site-x", name: "Prairie", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
    parts: [{ id: "imported-header", kind: "header", name: "Header (from your old site)", rules: [{ show: true, place: "site" }], sections: [{ id: "hd-s1", tag: "header", style: { className: "iadm-nav-bar", hideOn: { phone: true } }, columns: [{ id: "hd-c1", widgets: [{ id: "hd-w1", type: "nav-menu", content: { items: [{ label: "About", link: { href: "/about/" } }] } }] }] }] }],
    pages: [
      { schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "light", preset: "simple" }, meta: {}, sections: [{ id: "home-s1", width: "full", columns: [{ id: "home-c1", widgets: [{ id: "home-w1", type: "html", content: { code: "<style data-old-site-look>.ia-hero{background:#0B1C24}</style><section class=\"ia-hero\"><h1>Hi</h1></section>" } }] }] }] },
      { schema: "ia-design", version: 1, mode: "website", id: "p-1", title: "About", theme: { skin: "signal", scheme: "light", preset: "simple" }, meta: { slug: "about", parent: "home" }, sections: [{ id: "p-1-s1", columns: [{ id: "p-1-c1", widgets: [{ id: "p-1-w1", type: "form", content: { fields: [{ label: "Email", name: "email", kind: "email", required: true }], submit: "Send", thanks: "Thanks", purpose: "contact" } }] }] }] },
    ],
  });
  const out = compileSite(site);
  assert.ok(out.files["index.html"].includes('<section class="ia-hero"><h1>Hi</h1></section>'));
  assert.ok(out.files["index.html"].includes("data-old-site-look"));
  assert.ok(out.files["about/index.html"].includes("<form"));
  assert.match(out.files["index.html"], /iadm-nav-bar/, "the old header's own class is on the section");
});

// 12 Nov 2026 (clicked on the review host): a refused start ("This website has no address yet") was cleared at
// once by the status reload that followed, so the page said nothing. The reload now runs first, then the error.
test("a refused start keeps its message on screen (the status reload runs before the error is set)", () => {
  const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "arion", "sites", "SiteMigration.tsx"), "utf8");
  const i = src.indexOf("const start = async");
  const block = src.slice(i, src.indexOf("finally", i));
  const reload = block.indexOf("await load();");
  const err = block.indexOf("setError(e instanceof SiteOpsError");
  assert.ok(reload > 0 && err > reload, "await load() comes before setError in start's catch");
  assert.doesNotMatch(block, /void load\(\);\s*\}/, "no fire-and-forget reload after the error");
});
