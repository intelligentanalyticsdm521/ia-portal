// test/arion-e2e-fixes-1120.test.mjs: the defects the ARION end-to-end job walk found on review/1117
// (20 Nov 2026, knowledge-base walks/WALK_ARION_END_TO_END.html), each pinned so it cannot come back.
//   D-ARION-STUDIO-TEMPLATE-ICONBOX-TEXT-KEY  the Services overview page template put its service words under
//                                              `text`, which the Icon box does not read, so the page published
//                                              "One or two lines on why it matters." and the panel's Text was empty.
//   D-ARION-STUDIO-TEMPLATE-FAKE-REVIEW        the Home page and Services overview templates put in a made-up
//                                              5-star review ("A happy customer"); Brandon 6 Nov 2026: never fake reviews.
//   D-ARION-POST-SEO-STUDIO-BODY               a post built in Website Studio scored "It has 0 words" (the check read
//                                              bodyHtml, which a Studio post leaves empty).
//   D-SOCIAL-X-FILTER-CHIP                     Social Hub > Every post offered an X filter (X dropped 16 Nov 2026).
//   D-STUDIO-SEARCH-HOURS-ROW-OVERFLOW         Site settings > Business details for search: an hours row was wider
//                                              than the 300 px panel (days picker and Remove cut off).
import test from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PAGE_STARTS, POST_STARTS, HEADER_STARTS, FOOTER_STARTS, startSite } from "../src/design/samples/siteStarts.ts";
import { compileSite } from "../src/design/compile.ts";
import { postSeoBody } from "../src/arion/sites/newsletterPost.ts";
import { factsFromPost, scoreSeo } from "../src/arion/sites/seoCheck.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const CTX = { name: "Summit Lawn & Landscape", menu: [{ label: "Home", href: "/" }], booking: { label: "Book now", href: "/contact/" }, phone: "(515) 555-0142", year: 2026 };
const htmlOf = (start) => Object.entries(compileSite(startSite(null, start, CTX)).files).filter(([k]) => k.endsWith(".html")).map(([, v]) => String(v)).join("\n");
const textOf = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");

test("the Services overview template's three services carry their own words (Icon box `body`)", () => {
  const svc = PAGE_STARTS.find((s) => s.id === "page-services");
  assert.ok(svc, "the Services overview template exists");
  const boxes = svc.sections(CTX).flatMap((s) => s.columns.flatMap((c) => c.widgets)).filter((w) => w.type === "icon-box");
  assert.equal(boxes.length, 3);
  for (const b of boxes) {
    assert.equal(b.content.body, "<p>What is included and what it costs.</p>", "the words are in the slot the Icon box reads");
    assert.equal(b.content.text, undefined, "no words under a key the Icon box ignores");
  }
  const page = textOf(htmlOf(svc));
  assert.match(page, /What is included and what it costs\./);
  assert.doesNotMatch(page, /One or two lines on why it matters/, "the widget's own default never reaches the page");
});

test("no template puts a made-up review or a star rating on a page", () => {
  for (const s of [...PAGE_STARTS, ...POST_STARTS, ...HEADER_STARTS, ...FOOTER_STARTS]) {
    const html = htmlOf(s);
    assert.doesNotMatch(html, /A happy customer/, `${s.id}: no invented reviewer`);
    assert.doesNotMatch(html, /fairly priced|did exactly what they said/, `${s.id}: no invented quote`);
    assert.doesNotMatch(html, /out of 5 stars|★/, `${s.id}: no star rating nobody gave`);
  }
  // The review cards that are left ask for a real review, so an unfilled one reads as an instruction.
  for (const id of ["page-home", "page-services"]) {
    const page = textOf(htmlOf(PAGE_STARTS.find((s) => s.id === id)));
    assert.match(page, /Paste a real review here, in your customer's own words\./, `${id}: the card asks for a real review`);
  }
});

test("a post built in Website Studio is SEO-checked on its sections, not an empty bodyHtml", () => {
  const words = "Give your lawn one last short mow before the first snow, rake the leaves off, and mark your driveway edges so the plow stays off the grass.";
  const post = {
    title: "Getting your lawn ready for the first snow", slug: "getting-your-lawn-ready-for-the-first-snow", bodyHtml: "",
    design: { sections: [{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "t1", type: "text", content: { body: `<p>${words} <a href="/contact/">Call us</a>.</p>` } }] }] }] },
  };
  const body = postSeoBody(post);
  assert.match(body, /first snow/);
  const facts = factsFromPost({ ...post, bodyHtml: body });
  assert.ok(facts.words >= 25, `counts the Studio body's words (${facts.words})`);
  assert.ok(facts.internalLinks >= 1, "sees the Studio body's link to another page");
  assert.doesNotMatch(scoreSeo(facts).checks.map((r) => r.words).join("\n"), /It has 0 words/);
  // A words-editor post keeps its own body.
  assert.equal(postSeoBody({ title: "x", bodyHtml: "<p>Hello there</p>", design: null }), "<p>Hello there</p>");
  // Both places the Posts page scores a post use it.
  const hub = read("src/arion/sites/PostsHub.tsx");
  assert.match(hub, /scoreSeo\(factsFromPost\(\{ \.\.\.p, bodyHtml: postSeoBody\(p\) \}\)\)/, "the list");
  assert.match(hub, /factsFromPost\(\{ \.\.\.f, bodyHtml: postSeoBody\(\{ title: f\.title, bodyHtml: f\.bodyHtml, design: full\?\.design \?\? null \}\), slug: address \}\)/, "Details");
});

test("Social Hub > Every post offers no X filter (X dropped 16 Nov 2026)", () => {
  const src = read("src/pages/myBrand/SocialContentPage.tsx");
  assert.match(src, /const FILTER_NETWORKS = \["facebook", "instagram", "linkedin"\];/);
  assert.match(src, /Object\.entries\(PLATFORM_BRAND\)\.filter\(\(\[key\]\) => FILTER_NETWORKS\.includes\(key\)\)\.map/);
  assert.doesNotMatch(src, /\{Object\.entries\(PLATFORM_BRAND\)\.map\(/, "the chips are never every brand, X included");
});

test("an opening-hours row fits the Site settings panel: days and Remove, then opens and closes", () => {
  const src = read("src/design/ui/SiteSettingsPanel.tsx");
  const row = src.slice(src.indexOf('data-testid="ds-search-hours-row"'), src.indexOf('aria-label="Closes"'));
  assert.match(row, /gridTemplateColumns: "minmax\(0, 1fr\) minmax\(0, 1fr\)"/, "two equal columns: opens and closes side by side");
  assert.match(row, /<div style=\{\{ gridColumn: "1 \/ -1", display: "flex"[^}]*\}\}>\s*<select style=\{\{ \.\.\.field, flex: 1, minWidth: 0 \}\} aria-label="Days"/, "the days fill line 1");
  assert.ok(row.indexOf('aria-label="Remove these hours"') > row.indexOf('aria-label="Days"') && row.indexOf('aria-label="Remove these hours"') < row.indexOf('aria-label="Opens"'), "Remove shares line 1 with the days");
  assert.doesNotMatch(src, /"1fr auto auto auto"/, "the four-across row that overflowed is gone");
});

test("Website Studio on a site that is not WordPress is not handed the plugin's picture library", () => {
  // D-STUDIO-MEDIA-WP-ON-STATIC: the chooser said "Website media: We could not reach your website just now."
  const pages = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(pages, /const studioMedia = isPluginSite\(selectedSite as any\) \? api\?\.field\.media \?\? null : null;/);
  assert.match(pages, /<NewPageFlow [^>]*media=\{studioMedia\}/);
  assert.match(pages, /<DesignBuilderDoor target=\{target\} media=\{studioMedia\}/);
  assert.doesNotMatch(pages, /media=\{api\?\.field\.media \?\? null\}/, "no Studio door gets the plugin library unconditionally");
  const design = read("src/arion/pages/website/WebsiteDesign.tsx");
  assert.match(design, /<HeadersFooters siteId=\{sid\} env=\{siteEnv\} media=\{isPluginSite\(selectedSite as any\) \? mediaApi : null\}/);
});
