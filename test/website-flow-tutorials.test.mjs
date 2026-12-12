// test/website-flow-tutorials.test.mjs — Gate B for the website flow (approved
// mockup 6 Nov 2026: + New page, Edit, Posts through the same steps, Brand &
// Layout > Headers & footers): the Tour, Self Guided and How To for Pages,
// New page, Posts and Headers & footers say the new buttons, every place they
// point at is drawn on the screen, and Help has none of the old card.
//
// Mutations (run by hand, 6 Nov 2026):
//   · the Pages Self Guided pointing at the old design-builder-open card    → "every place the website tours point at" fails
//   · the How To keeping "Press Open Website Studio."                       → "the old card is gone from the tours and How To" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARION_PAGES } from "../src/journeys/content/arionPages.ts";
import { TOPIC as WEB } from "../src/help/howto/design-studio-web-page.ts";
import { TOPIC as POSTS } from "../src/help/howto/creative-studio-posts.ts";
import { TOPIC as HEADERS } from "../src/help/howto/headers-footers.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const words = (t) => JSON.stringify(t);

/** Every data-tour and data-testid the website screens draw (template-literal ones spelled out). */
function anchors() {
  const files = [
    "src/arion/pages/website/WebsitePages.tsx", "src/arion/sites/PlatformPages.tsx", "src/arion/sites/PostsHub.tsx",
    "src/arion/sites/HeadersFooters.tsx", "src/arion/pages/website/WebsiteDesign.tsx", "src/design/ui/DesignBuilder.tsx",
    "src/arion/sites/SitePublishBar.tsx", "src/design/ui/NewPageDialog.tsx", "src/design/ui/WidgetPanel.tsx",
    // 16 Nov 2026: This page's search fields (Structured data, studio search build B2).
    "src/design/ui/PageSearchFields.tsx",
  ];
  const out = new Set();
  for (const f of files) {
    const s = read(f);
    for (const m of s.matchAll(/data-(tour|testid)="([^"]+)"/g)) out.add(`[data-${m[1]}="${m[2]}"]`);
    // 9 Dec 2026 (pages draft/publish): a row anchor sits on the first row only, data-tour={cond ? 'x' : undefined}.
    for (const m of s.matchAll(/data-tour=\{[^{}]*\? '([a-z0-9-]+)' : undefined\}/g)) out.add(`[data-tour="${m[1]}"]`);
    if (/data-tour=\{`ds-region-\$\{kind\}`\}/.test(s)) for (const k of ["header", "footer"]) out.add(`[data-tour="ds-region-${k}"]`);
    if (/data-tour=\{`tab-\$\{t\.id\}`\}/.test(s)) for (const k of ["colors", "text", "header-footer"]) out.add(`[data-tour="tab-${k}"]`);
    // RR-a2.2 (28 Nov 2026): a header's More (components/HeaderMoreMenu.tsx) draws data-tour from its props.
    for (const m of s.matchAll(/<HeaderMoreMenu tour="([^"]+)"/g)) out.add(`[data-tour="${m[1]}"]`);
    if (/<HeaderMoreMenu /.test(s)) for (const m of s.matchAll(/tour: '([a-z0-9-]+)', onClick/g)) out.add(`[data-tour="${m[1]}"]`);
  }
  return out;
}

describe("the website tours point at what is on the screen", () => {
  test("every place the website tours point at", () => {
    const have = anchors();
    const missing = [];
    for (const key of ["arion_website_pages", "arion_website_posts", "arion_website_design"]) {
      for (const s of [...(ARION_PAGES[key].onPage ?? []), ...(ARION_PAGES[key].doIt ?? [])]) {
        if (s.targetSelector && /^\[data-(tour|testid)=/.test(s.targetSelector) && !have.has(s.targetSelector)) missing.push(`${key}: ${s.targetSelector}`);
      }
    }
    assert.deepEqual(missing, []);
  });

  test("the old card is gone from the tours and How To", () => {
    for (const key of ["arion_dashboard", "arion_website_pages"]) {
      assert.doesNotMatch(words(ARION_PAGES[key]), /design-builder-open|Open Website Studio/, key);
    }
    assert.doesNotMatch(words(WEB), /Press Open Website Studio\.|the button Open Website Studio/);
    assert.doesNotMatch(read("src/help/helpIndex.json"), /Open Website Studio/);
  });
});

describe("the words", () => {
  test("Pages: + New page, Edit, the shared header", () => {
    const pages = words(ARION_PAGES.arion_website_pages);
    assert.match(pages, /\+ New page sets up a new page/);
    assert.match(pages, /Next: choose a template shows only page templates \(Home, About, Services, Contact, Landing \/ offer, Gallery, Blog list and Your templates\)/);
    assert.match(pages, /Edit opens that page in Website Studio, and only that page/);
    assert.match(pages, /Edit header and Edit footer open them in their own Studio/);
    assert.ok((ARION_PAGES.arion_website_pages.doIt ?? []).some((s) => s.targetSelector === '[data-tour="pages-row-edit"]' && s.advance === "click"), "Self Guided opens a page with Edit");
  });

  test("Posts: + New post through the same steps; Edit and Details", () => {
    const posts = words(ARION_PAGES.arion_website_posts);
    assert.match(posts, /\+ New post sets the post up \(title, address, category, tags, summary, share picture, search title and description, its own header and footer\)/);
    assert.match(posts, /Edit opens the post's body in Website Studio/);
    assert.match(words(POSTS), /Start your post shows only post templates/);
  });

  test("Brand & Layout: Headers & footers, + New, where it shows, the more specific wins", () => {
    const d = words(ARION_PAGES.arion_website_design);
    assert.match(d, /Headers & footers lists every header and footer/);
    assert.match(d, /Create header or Create footer/);
    assert.match(d, /the more specific one wins: a chosen page beats All pages, which beats Entire site/);
    assert.ok((ARION_PAGES.arion_website_design.doIt ?? []).length >= 3, "Headers & footers has a Self Guided");
    assert.ok(WEB.selfGuided.includes("arion.arion_website_design"));
    const h = words(WEB);
    // 17 Nov 2026 round 2 (one home per job): "Steps: headers and footers" left the web page How To for the Headers &
    // footers How To's own single-job sections (make one, where it shows, sticky and phones, change or delete).
    assert.doesNotMatch(h, /Steps: headers and footers/);
    assert.ok(HEADERS.sections.length >= 4, "the Headers & footers How To holds the steps");
    for (const re of [/Stick to the top when scrolling/, /Background when stuck/, /Hide on phones and Hide on desktops/]) assert.match(words(HEADERS), re);
    assert.match(h, /Steps: New page/);
    assert.match(h, /Parent page puts the page under another one/);
    // 9 Nov 2026: the How To says what a phone shows (Open this on a tablet or computer).
    // 11 Nov 2026 (plan 1.9): its Ask ARGUS is Ask IDA. 12 Nov 2026: the Staging section (one-click staging).
    // 12 Nov 2026: the getida.ai design calls (G2, G5, G7, G10, G15) add their steps.
    // 15 Nov 2026: Ambient effects (Motion effects > Ambient effect) adds its section.
    assert.match(h, /Ambient effects/);
    // 16 Nov 2026: the Studio search builds (B1 to B6) point Site settings at their own How To.
    assert.match(h, /Business details for search and About this business, for AI tools \(the How To Get your website found on Google and AI search\)/);
    // 29 Nov 2026 (RR-a1.1, a1.3): the page speed section (Loads fast, Page speed details).
    assert.match(h, /Steps: see how fast a page loads \(Loads fast, Page speed details\)/);
    // 9 Dec 2026 (pages draft/publish, M4): status, Save draft | Publish, Publish per page.
    assert.match(h, /Each page says its status: Live, Draft/);
    assert.equal(WEB.updated, "2026-12-09");
  });
});
