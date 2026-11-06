// test/website-flow-walk-fixes.test.mjs — three things found clicking the
// website flow on the dev copy (6 Nov 2026, Portal wh-portal :5187 -> arion 4014):
//
//   (a) Start your page / Start your header: the cards' pictures were blank
//       white until a card was clicked. A header's picture was a thin band at
//       the top of a 1280 x 960 white frame (so it read as blank), drawn with
//       the template's name where the business name belongs; and a card's
//       picture box was measured once, when the card mounted, so a picture
//       drawn into a box that was not laid out yet stayed unsized until the
//       click changed the card's border. Now a header (or footer) is drawn on
//       a greyed page so it reads as the top (or bottom) of a page, every
//       picture carries the business name, and the box is measured again when
//       its picture arrives.
//   (b) New header > Where it shows, Show on: Entire site: the live line said
//       "no page yet", because the draft tied with Main header and lost (it had
//       no date yet). A draft counts as the one changed last (it is, once it is
//       saved), and a tie is said in plain words.
//   (c) The header's Studio read "Website Studio · Untitled · Header: ..." and
//       Preview under opened on the home page, not a page the header lands on.
//
// Each test fails on 1186b9ce / b3a409e4 and passes after the fix.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { webStudioTemplates, studioEntries } from "../src/design/studioTemplates.ts";
import { addPart, landsOn, landsOnReport, liveLine, firstPageOf, partStudioTitle, siteParts, MAIN_HEADER_ID } from "../src/design/siteParts.ts";
import { blankSite } from "../src/design/samples/blank.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const ctx = { name: "Summit Lawn", menu: [{ label: "Home", link: { href: "/" } }, { label: "Services", link: { href: "/services/" } }] };

function site3() {
  const s = blankSite("Summit Lawn");
  const home = s.pages[0];
  s.pages = [
    { ...home, id: "home", title: "Home" },
    { ...home, id: "services", title: "Services", meta: { slug: "services" } },
    { ...home, id: "spring-cleanup", title: "Spring Cleanup Offer", meta: { slug: "spring-cleanup" } },
  ];
  return s;
}

describe("(a) the template cards show their pictures up front", () => {
  test("a header template is drawn as the top of a page (a greyed page under the band), with the business name", () => {
    const base = { name: "Summit Lawn", theme: blankSite("x").theme };
    for (const kind of ["header", "footer"]) {
      const entries = studioEntries(webStudioTemplates(kind, ctx, base), kind);
      for (const e of entries.filter((x) => !x.blank)) {
        const p = e.preview();
        assert.match(p.html, /data-ds-locked="page"/, `${e.title}: a page drawn with it`);
        assert.match(p.html, /Summit Lawn/, `${e.title}: the business name`);
        assert.doesNotMatch(p.html, new RegExp(`class="ds-logo[^"]*"[^>]*>${e.title}<`), `${e.title}: never the template's name as the logo`);
      }
    }
    const body = (h) => h.slice(h.indexOf("<body"));
    const header = body(studioEntries(webStudioTemplates("header", ctx, base), "header").find((x) => x.id === "header-classic").preview().html);
    assert.ok(header.indexOf("<main") < header.indexOf('class="ds-logo') && header.indexOf('class="ds-logo') < header.indexOf('data-ds-locked="page"'), "the header band first, the page under it");
    const footer = body(studioEntries(webStudioTemplates("footer", ctx, base), "footer").find((x) => x.id === "footer-simple").preview().html);
    assert.ok(footer.indexOf('data-ds-locked="page"') > 0 && footer.indexOf('data-ds-locked="page"') < footer.indexOf("© Summit Lawn"), "the page first, the footer under it");
  });

  test("a page template carries the business name too", () => {
    const base = { name: "Summit Lawn", theme: blankSite("x").theme };
    const e = studioEntries(webStudioTemplates("page", ctx, base), "page").find((x) => x.id === "page-home");
    assert.match(e.preview().html, /Summit Lawn/);
  });

  test("a card's picture box is measured again when its picture arrives (not only when the card mounts)", () => {
    const s = read("src/builder/TemplateLibrary.tsx");
    assert.match(s, /\}, \[built\]\);/, "the measuring effect runs again once the picture is built");
    assert.match(s, /requestAnimationFrame\(measure\)/, "and once more after the box is laid out");
  });
});

describe("(b) the live line names the pages a new header lands on, and says when it ties", () => {
  test("Show on: Entire site, beside Main header (also Entire site): every page, and the tie in plain words", () => {
    const s = site3();
    const draft = { id: "__new__", kind: "header", name: "Landing header", rules: [{ show: true, place: "site" }], sections: [] };
    assert.deepEqual(landsOn(draft, s), ["Home", "Services", "Spring Cleanup Offer", "the blog lists"], "a draft is the one changed last");
    const r = landsOnReport(draft, s);
    assert.deepEqual(r.ties, ["Main header"]);
    assert.equal(liveLine(draft, s), "Right now this would show on: every page and the blog lists. It ties with Main header there, and the one changed last wins: this one, once you save it.");
  });

  test("a more specific header: its pages, no tie", () => {
    const s = site3();
    const draft = { id: "__new__", kind: "header", name: "Landing header", rules: [{ show: true, place: "page", ids: ["spring-cleanup"] }], sections: [] };
    assert.equal(liveLine(draft, s), "Right now this would show on: Spring Cleanup Offer. When two headers fit a page, the more specific one wins.");
  });

  test("nowhere: says so", () => {
    const draft = { id: "__new__", kind: "footer", name: "F", rules: [{ show: false, place: "site" }], sections: [] };
    assert.equal(liveLine(draft, site3()), "Right now this would show on: no page yet. When two footers fit a page, the more specific one wins.");
  });

  test("the setup screen shows that line", () => {
    assert.match(read("src/arion/sites/HeadersFooters.tsx"), /\{liveLine\(part, site, posts\)\}/);
  });
});

describe("(c) the header's Studio: its title, and Preview under opens on a page it lands on", () => {
  test("the title names the studio and the header, never Untitled", () => {
    assert.equal(partStudioTitle("header", "Landing header"), "Website Studio · Header: Landing header");
    assert.equal(partStudioTitle("footer", ""), "Website Studio · Footer");
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /title=\{props\.part \? partStudioTitle\(props\.part\.kind, doc\?\.title \?\? ""\) :/);
    assert.doesNotMatch(b, /studioTitle\(\{ mode, studioName: props\.studioName, name: null \}\)/);
  });

  test("Preview under starts on the first page the header lands on", () => {
    let s = site3();
    s = addPart(s, { kind: "header", name: "Landing header", rules: [{ show: true, place: "page", ids: ["spring-cleanup"] }], sections: [] }, "2026-11-06T10:00:00Z").site;
    const landing = siteParts(s).find((p) => p.name === "Landing header");
    assert.equal(firstPageOf(s, landing), 2);
    assert.equal(firstPageOf(s, siteParts(s).find((p) => p.id === MAIN_HEADER_ID)), 0);
    assert.equal(firstPageOf(s, { ...landing, rules: [] }), 0, "on no page: the home page");
    assert.match(read("src/design/ui/DesignBuilderDoor.tsx"), /start: firstPageOf\(phase\.real, part\)/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /const \[previewAt, setPreviewAt\] = useState\(\(\) => props\.part\?\.start \?\? 0\);/);
  });
});
