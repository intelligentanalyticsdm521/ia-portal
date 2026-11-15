// test/ia-site-studio-gaps.test.mjs: three Website Studio gaps found building the
// Intelligent Analytics website (13 Nov 2026, knowledge-base/projects/BUILD_IA_SITE_2026-11-13.md).
//   1. The dev publish target answers a published site's redirects and 404 page (.htaccess), and
//      http://<id>.localhost:5190/ pins one site.
//   2. Site settings > Buttons > Color no longer paints Outline buttons' border, nor fills them on hover.
//   3. Manrope is in the font list (IA's heading font).
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { parseHtaccess, redirectFor, siteFromHost, byteRange } from "../scripts/design/devPublishRoutes.mjs";
import { siteTailCss } from "../src/design/siteSettings.ts";
import { FONT_CHOICES, webFontsUsed, webFontLink } from "../src/design/fonts.ts";

// The .htaccess arion-api writes for a static site (lib/sitePublish/transforms.js htaccess), cut down.
const HT = `# Published by ARION. This file is written again on every publish.
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html
<Files ".ia-manifest.json">
  Require all denied
</Files>
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^book-a-call/?$ https://book.intelligentanalyticsdm.com [R=301,L]
  RewriteRule ^ia-consulting/build-your-brand/seo-strategy/?$ /build-your-business/brand/seo-strategy/ [R=301,L]
  RewriteRule ^old\\.page/?$ /new/ [R=302,L]
  RewriteRule ^sharethelove/?$ /spreadthelove/ [R=301,L]
</IfModule>
`;

describe("dev publish target: the site's .htaccess", () => {
  const { rules, notFound } = parseHtaccess(HT);

  test("reads every redirect and the 404 page, nothing else", () => {
    assert.equal(rules.length, 4);
    assert.equal(notFound, "/404.html");
  });

  test("a redirect answers with its address and code, with or without the end slash", () => {
    assert.deepEqual(redirectFor("/book-a-call", rules), { to: "https://book.intelligentanalyticsdm.com", code: 301 });
    assert.deepEqual(redirectFor("/book-a-call/", rules), { to: "https://book.intelligentanalyticsdm.com", code: 301 });
    assert.deepEqual(redirectFor("/ia-consulting/build-your-brand/seo-strategy/", rules), { to: "/build-your-business/brand/seo-strategy/", code: 301 });
    assert.deepEqual(redirectFor("/sharethelove", rules), { to: "/spreadthelove/", code: 301 });
    assert.deepEqual(redirectFor("/old.page", rules), { to: "/new/", code: 302 });
  });

  test("a page that is not redirected is left alone (presence and absence)", () => {
    assert.equal(redirectFor("/", rules), null);
    assert.equal(redirectFor("/services/", rules), null);
    assert.equal(redirectFor("/book-a-call-today", rules), null, "anchored at the end");
    assert.equal(redirectFor("/x/book-a-call", rules), null, "anchored at the start");
    assert.equal(redirectFor("/oldXpage", rules), null, "an escaped dot is a dot");
  });

  test("no .htaccess, or one without rules, redirects nothing", () => {
    assert.deepEqual(parseHtaccess(""), { rules: [], notFound: null });
    assert.deepEqual(parseHtaccess("Options -Indexes\nRewriteRule ^a$ /b [L]\n").rules, [], "a rewrite that is not a redirect is not followed");
  });

  test("http://<id>.localhost pins a published site; anything else falls back", () => {
    const have = new Set(["intelligentanalyticsdm-com", "getida-ai"]);
    const exists = (id) => have.has(id);
    assert.equal(siteFromHost("intelligentanalyticsdm-com.localhost:5190", exists), "intelligentanalyticsdm-com");
    assert.equal(siteFromHost("GETIDA-AI.localhost", exists), "getida-ai");
    assert.equal(siteFromHost("127.0.0.1:5190", exists), null);
    assert.equal(siteFromHost("localhost:5190", exists), null);
    assert.equal(siteFromHost("missing.localhost:5190", exists), null);
    assert.equal(siteFromHost("../x.localhost", exists), null);
  });

  // 15 Nov 2026: a video set to load only its length (preload metadata) asks for parts of the file; the dev target sent
  // the whole .mp4. It answers a Range the way the host does (206 with the part, 416 when it cannot be met).
  test("a video's Range ask: the part, the last N bytes, to the end, too far, or none", () => {
    assert.deepEqual(byteRange("bytes=0-1023", 5000), { start: 0, end: 1023 });
    assert.deepEqual(byteRange("bytes=4000-", 5000), { start: 4000, end: 4999 });
    assert.deepEqual(byteRange("bytes=-500", 5000), { start: 4500, end: 4999 });
    assert.deepEqual(byteRange("bytes=0-99999", 5000), { start: 0, end: 4999 }, "an end past the file is the file's end");
    assert.equal(byteRange("bytes=5000-", 5000), "bad");
    assert.equal(byteRange("bytes=20-10", 5000), "bad");
    assert.equal(byteRange(undefined, 5000), null);
    assert.equal(byteRange("bytes=-", 5000), null);
    assert.equal(byteRange("bytes=0-1,5-9", 5000), null, "more than one range: the whole file");
  });
});

describe("Site settings > Buttons: the Filled color stays on Filled buttons", () => {
  const tail = siteTailCss({ buttons: { radius: 10, background: "#EF6C33", color: "#0B1C24", hoverBackground: "#F27F4C" } }, new Set(["button"]), true);

  test("an Outline button's line is the action color, written after the Filled color", () => {
    const filled = tail.indexOf("background:#EF6C33;border-color:#EF6C33");
    const fix = tail.indexOf(".ds-btn:where(.ds-outline){border-color:var(--ds-action)}");
    assert.ok(tail.includes("background:#EF6C33;border-color:#EF6C33"), "the Filled color is still set");
    assert.ok(fix > filled && filled >= 0, "the Outline line comes after it");
  });

  test("the hover fill skips Outline and Text-only buttons", () => {
    assert.match(tail, /\.ds-btn:not\(\.ds-outline,\.ds-ghost\):hover\{background:#F27F4C;border-color:#F27F4C;filter:none\}/);
    assert.doesNotMatch(tail, /\.ds-btn:hover\{/);
  });

  test("no Filled color set: no Outline rule (older sites keep their bytes)", () => {
    const plain = siteTailCss({ buttons: { radius: 4 } }, new Set(["button"]), true);
    assert.doesNotMatch(plain, /ds-outline\)\{border-color/);
    assert.equal(siteTailCss(undefined, new Set(["button"]), true), "");
  });
});

describe("the font list: Manrope", () => {
  test("Manrope is a web font, and a page that uses it loads it", () => {
    const m = FONT_CHOICES.find((f) => f.label === "Manrope");
    assert.ok(m, "in the list");
    assert.equal(m.kind, "web");
    assert.equal(m.value, "'Manrope', sans-serif");
    const used = webFontsUsed(["'Manrope', sans-serif", "'Inter', sans-serif"]);
    assert.deepEqual(used.map((f) => f.label), ["Inter", "Manrope"]);
    assert.match(webFontLink(used), /family=Manrope:wght@200;300;400;500;600;700;800/);
  });
});
