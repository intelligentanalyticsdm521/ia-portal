// test/design-search-builds.test.mjs: Website Studio search builds B1, B2, B3 (screen), B4 (screen and line)
// (MOCKUP_IA_SEO_PAGE_2026-11-15 + PLAN_IA_SITE_SEO_AI_SEARCH_2026-11-15, approved by Brandon 15 Nov 2026).
// src/design/searchData.ts, compile.ts, siteSettings.ts, ui/SiteSettingsPanel.tsx, ui/PageSearchFields.tsx.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/design-search-builds.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { compileSite, compilePage } from "../src/design/compile.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { llmsTxt, mergeFaq, pageGraph, updatedLine, monthYear, internalPath, isPostPage } from "../src/design/searchData.ts";
import { socialLinksOf, DAY_CHOICES } from "../src/design/siteSettings.ts";
import { withPostPages } from "../src/arion/sites/postPages.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ld = (html) => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const head = (html) => html.slice(0, html.indexOf("</head>"));

function page(id, title, slug, sections = [], meta = {}) {
  return { schema: "ia-design", version: 1, mode: "website", id, title, theme: blankSite("x").theme, meta: { slug, description: `${title} words.`, ...meta }, sections };
}
const sec = (id, widgets) => ({ id, columns: [{ id: `${id}-c`, widgets }] });
const faqW = (id, qs) => ({ id, type: "accordion", content: { items: qs.map((q) => ({ title: q, body: `<p>${q} answer</p>` })) }, options: { faq: true } });

function site() {
  const s = blankSite("Summit Lawn");
  s.origin = "https://summit.example";
  s.header[0].columns[1].widgets[0].content.items = [
    { label: "Home", link: { href: "/" } },
    { label: "Services", link: { href: "/services/" }, opens: "list", children: [{ label: "Mowing", link: { href: "/services/mowing/" } }, { label: "Snow", link: { href: "https://summit.example/services/snow/" } }] },
    { label: "About", link: { href: "/about/" } },
  ];
  s.footer[0].columns[0].widgets.push({ id: "soc", type: "social-icons", content: { links: [{ network: "facebook", link: { href: "https://facebook.com/summit" } }, { network: "x", link: { href: "#" } }, { network: "linkedin", link: { href: "http://insecure.example" } }] } });
  s.pages.push(
    page("services", "Services", "services"),
    page("mowing", "Mowing", "services/mowing", [sec("m1", [faqW("f1", ["How often?", "How much grass?"]), faqW("f2", ["Do you bag it?"])])], { schema: { kind: "service", area: "Ankeny, Iowa", audience: "Homeowners" } }),
    page("snow", "Snow removal", "services/snow", [sec("s1", [{ id: "bc", type: "breadcrumbs", content: { items: [{ label: "Home", link: { href: "/" } }, { label: "Our services", link: { href: "/services/" } }, { label: "Snow" }] } }])]),
    page("about", "About us", "about", [], { schema: { kind: "about" }, showUpdated: true }),
    page("contact", "Contact", "contact", [], { schema: { kind: "contact" } }),
    page("hidden", "Hidden", "hidden", [], { noindex: true, schema: { kind: "service" } }),
    page("app", "Lawn app", "app", [], { schema: { kind: "software", category: "UtilitiesApplication" } }),
  );
  s.settings = { search: { about: "Summit Lawn mows and plows in Ankeny, Iowa." } };
  return s;
}

test("B1: llms.txt beside sitemap.xml: name, About for AI tools, pages grouped by the menu, then the rest; not without an address", () => {
  const out = compileSite(site(), { today: "2026-11-16" });
  const txt = out.files["llms.txt"];
  assert.ok(txt, "written");
  const lines = txt.split("\n");
  assert.equal(lines[0], "# Summit Lawn");
  assert.equal(lines[2], "> Summit Lawn mows and plows in Ankeny, Iowa.");
  assert.match(txt, /## Pages\n- \[Summit Lawn\]\(https:\/\/summit\.example\/\)\n- \[About us\]\(https:\/\/summit\.example\/about\/\): About us words\./);
  assert.match(txt, /## Services\n- \[Services\]\(https:\/\/summit\.example\/services\/\): Services words\.\n- \[Mowing\]\(https:\/\/summit\.example\/services\/mowing\/\): Mowing words\.\n- \[Snow removal\]/, "a menu item with a list is its own group, its own page first; a full address of the site counts");
  assert.match(txt, /## More pages\n- \[Contact\]\(https:\/\/summit\.example\/contact\/\)/);
  assert.doesNotMatch(txt, /Hidden|not-found|404/, "pages out of search are left out");
  assert.equal((txt.match(/summit\.example\/about\//g) || []).length, 1, "each page once");
  const bare = site(); delete bare.origin;
  assert.equal(compileSite(bare).files["llms.txt"], undefined, "no address, no file (like sitemap.xml)");
  const noAbout = site(); delete noAbout.settings;
  assert.doesNotMatch(compileSite(noAbout).files["llms.txt"], /^>/m, "no About words, no quote line");
});

test("B1: posts go under Articles, newest as listed; category, tag and further list pages are left out", () => {
  const s = site();
  const content = {
    landings: [{ landingId: "L1", name: "Lawn tips", slug: "tips", intro: null }],
    posts: [{ postId: "P1", landingId: "L1", title: "Fall [cleanup]", slug: "fall", excerpt: "Leaves", seoDescription: "Leaves out.", publishedAt: "2026-10-01T00:00:00Z", updatedAt: "2026-10-02T00:00:00Z", image: null, authorName: null, categories: [{ name: "Lawn", slug: "lawn" }], tags: [], bodyHtml: "<p>x</p>" }],
    stats: {},
  };
  const withPosts = withPostPages(s, content);
  const txt = compileSite(withPosts).files["llms.txt"];
  assert.match(txt, /## Articles\n- \[Fall \(cleanup\)\]\(https:\/\/summit\.example\/tips\/fall\/\): Leaves out\./, "square brackets in a title cannot break the link");
  assert.doesNotMatch(txt, /\/category\//);
  assert.ok(withPosts.pages.some((d) => isPostPage(d)));
});

test("B2: a Service page writes Service (provider the business) and its BreadcrumbList into the head", () => {
  const out = compileSite(site());
  const html = out.files["services/mowing/index.html"];
  const g = ld(head(html)).find((x) => x["@graph"])["@graph"];
  const svc = g.find((n) => n["@type"] === "Service");
  assert.equal(svc.name, "Mowing", "defaults to the page name");
  assert.deepEqual(svc.provider, { "@type": "Organization", "@id": "https://summit.example/#business", name: "Summit Lawn" });
  assert.equal(svc.areaServed, "Ankeny, Iowa");
  assert.deepEqual(svc.audience, { "@type": "Audience", audienceType: "Homeowners" });
  const crumbs = g.find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.deepEqual(crumbs.map((c) => [c.name, c.item]), [["Home", "https://summit.example/"], ["Services", "https://summit.example/services/"], ["Mowing", "https://summit.example/services/mowing/"]], "from the pages above it by address");
});

test("B2: two FAQ Accordions on a page become ONE FAQPage block in the head; one stays where it was", () => {
  const html = compileSite(site()).files["services/mowing/index.html"];
  const faqs = ld(html).filter((x) => x["@type"] === "FAQPage");
  assert.equal(faqs.length, 1);
  assert.deepEqual(faqs[0].mainEntity.map((q) => q.name), ["How often?", "How much grass?", "Do you bag it?"]);
  assert.ok(head(html).includes('"@type":"FAQPage"'), "in the head");
  const single = "<div>x<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"FAQPage\",\"mainEntity\":[]}</script></div>";
  assert.deepEqual(mergeFaq(single), { html: single, faq: null });
});

test("B2: a Breadcrumbs widget gives its steps; About, Contact, Software product; nothing for home, a page out of search, Nothing extra, or a post", () => {
  const out = compileSite(site());
  const snow = ld(head(out.files["services/snow/index.html"]))[0]["@graph"];
  assert.deepEqual(snow.map((n) => n["@type"]), ["BreadcrumbList"], "no kind chosen: only the widget's breadcrumbs");
  assert.deepEqual(snow[0].itemListElement.map((c) => c.name), ["Home", "Our services", "Snow"]);
  assert.equal(snow[0].itemListElement[2].item, "https://summit.example/services/snow/", "the last step is this page");
  assert.equal(ld(head(out.files["about/index.html"]))[0]["@graph"][0]["@type"], "AboutPage");
  assert.equal(ld(head(out.files["contact/index.html"]))[0]["@graph"][0]["@type"], "ContactPage");
  const app = ld(head(out.files["app/index.html"]))[0]["@graph"][0];
  assert.equal(app["@type"], "SoftwareApplication");
  assert.equal(app.applicationCategory, "UtilitiesApplication");
  assert.equal(app.operatingSystem, "Web");
  assert.equal("offers" in app, false, "no price is invented");
  assert.equal(ld(head(out.files["hidden/index.html"])).length, 0);
  assert.equal(ld(head(out.files["index.html"])).length, 0, "the home page's business data is arion-api's");
  assert.equal(ld(head(out.files["services/index.html"])).length, 0, "Nothing extra: nothing");
  const s = site();
  assert.equal(pageGraph(s, { ...s.pages[2], ext: { target: { type: "post", id: "P" } } }, 2, "/services/mowing/", []), null, "a post's data is arion-api's");
  delete s.origin;
  assert.equal(pageGraph(s, s.pages[2], 2, "/services/mowing/", []), null, "no address, nothing");
});

test("B2: every other page keeps its bytes (no kind, no Breadcrumbs, at most one FAQ)", () => {
  const s = blankSite("Plain");
  s.origin = "https://plain.example";
  s.pages.push(page("p2", "Two", "two", [sec("t", [faqW("f", ["One?"])])]));
  const html = compileSite(s).files["two/index.html"];
  assert.equal(ld(head(html)).length, 0);
  assert.equal(ld(html).length, 1, "the one FAQ block stays in the page");
  assert.doesNotMatch(html, /ds-updated/);
});

test("B4: Show when this page was last updated: a small dated line at the end of the page, the date arion-api replaces", () => {
  const html = compileSite(site(), { today: "2026-11-16" }).files["about/index.html"];
  assert.match(html, /<p class="ds-updated"[^>]*>Page updated <time data-ds-updated datetime="2026-11-16">November 2026<\/time><\/p><\/main>/);
  assert.equal(monthYear("2026-02-01"), "February 2026");
  assert.match(updatedLine("2026-11-16T23:59:00Z"), /datetime="2026-11-16"/);
  const p = compilePage(site().pages.find((d) => d.id === "about"), { today: "2026-01-05" });
  assert.match(p.html, /January 2026/);
});

test("internalPath: the site's own addresses only", () => {
  assert.equal(internalPath("/services"), "/services/");
  assert.equal(internalPath("/services/#x"), "/services/");
  assert.equal(internalPath("https://a.example/b/", "https://a.example"), "/b/");
  assert.equal(internalPath("https://other.example/b/", "https://a.example"), null);
  assert.equal(internalPath("mailto:x@y"), null);
  assert.equal(internalPath("//evil.example/"), null);
});

test("B3 screen: Site settings > Business details for search and About this business, for AI tools; social links from the site", () => {
  assert.deepEqual(socialLinksOf(site()), ["https://facebook.com/summit"], "https links the business gave only");
  assert.equal(DAY_CHOICES[0].label, "Monday to Friday");
  const panel = read("src/design/ui/SiteSettingsPanel.tsx");
  for (const id of ["ds-site-search-business", "ds-search-phone", "ds-search-city", "ds-search-state", "ds-search-area", "ds-search-add-hours", "ds-search-sameas", "ds-search-show-email", "ds-site-search-about", "ds-search-about"]) assert.ok(panel.includes(`"${id}"`), id);
  assert.match(panel, /Show our email to search engines/);
  assert.match(panel, /Your street address is never sent/);
  assert.match(panel, /<SiteSearchFields search=\{s\.search\}/);
  assert.match(read("src/design/ui/DesignBuilder.tsx"), /siteLinks=\{socialLinksOf\(site\)\}/);
  const fields = read("src/design/ui/PageSearchFields.tsx");
  for (const id of ["ds-page-structured", "ds-page-kind", "ds-page-service-name", "ds-page-service-area", "ds-page-service-audience", "ds-page-software-name", "ds-page-show-updated"]) assert.ok(fields.includes(`"${id}"`), id);
  assert.match(fields, /Home \(automatic\)/);
  const mine = panel.slice(panel.indexOf("export function SiteSearchFields"), panel.indexOf("/** The icon at 16 and 32 px"));
  for (const words of [mine, fields.slice(fields.indexOf("ds-page-structured"))]) {
    assert.doesNotMatch(words, /[–—]/, "no em or en dashes in screen words");
    assert.doesNotMatch(words, /\btenant\b|\bcredits\b/i);
  }
});
