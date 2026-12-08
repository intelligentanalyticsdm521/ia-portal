// test/arion-e2e-fixes-1120.test.mjs (release part, 20 Nov 2026): the two Website Studio page-template defects
// from the ARION end-to-end job walk on review/1117 (knowledge-base walks/WALK_ARION_END_TO_END.html), pinned.
//   D-ARION-STUDIO-TEMPLATE-ICONBOX-TEXT-KEY  the Services overview page template put its service words under
//                                              `text`, which the Icon box does not read, so the page published
//                                              "One or two lines on why it matters." and the panel's Text was empty.
//   D-ARION-STUDIO-TEMPLATE-FAKE-REVIEW        the Home page and Services overview templates put in a made-up
//                                              5-star review ("A happy customer"); Brandon 6 Nov 2026: never fake reviews.
// The review branch's file also pins D-ARION-POST-SEO-STUDIO-BODY, D-SOCIAL-X-FILTER-CHIP and
// D-STUDIO-SEARCH-HOURS-ROW-OVERFLOW; those ride the next release.
import test from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { PAGE_STARTS, POST_STARTS, HEADER_STARTS, FOOTER_STARTS, startSite } from "../src/design/samples/siteStarts.ts";
import { compileSite } from "../src/design/compile.ts";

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

// D-STUDIO-MEDIA-WP-ON-STATIC (20 Nov): the chooser said "Website media: We could not reach your website just now."
// on a static site, because GET /media was the plugin's only. 8 Dec 2026 (ARION Free gating, production): arion-api
// answers GET/POST /media for a Website Studio site from the pictures the website keeps (lib/sitePublish/studioMedia.js),
// so every website hands the chooser its own library again (test/free-gating-1208.test.mjs).
test("Website Studio is handed the website's own picture library on every site (plugin or Website Studio)", () => {
  const pages = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(pages, /const studioMedia = api\?\.field\.media \?\? null;/);
  assert.match(pages, /<NewPageFlow [^>]*media=\{studioMedia\}/);
  assert.match(pages, /<DesignBuilderDoor target=\{target\} media=\{studioMedia\}/);
  const design = read("src/arion/pages/website/WebsiteDesign.tsx");
  assert.match(design, /<HeadersFooters siteId=\{sid\} env=\{siteEnv\} media=\{mediaApi\}/);
});
