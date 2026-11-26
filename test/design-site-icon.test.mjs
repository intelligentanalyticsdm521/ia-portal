// test/design-site-icon.test.mjs — Site settings > Site icon (Brandon, 15 Nov 2026: "don't forget to put
// the logos in the favicon. That should be pretty standard for all of our websites"; WordPress parity:
// Site Identity > Site Icon). src/design/siteIcon.ts, compile.ts (head links, files), sitePublish.ts.
//
// Covered: every page's head links the icon (../ for a page a folder down); the publish map carries
// favicon.ico (16, 32, 48), the PNG sizes, apple-touch-icon.png, the manifest and favicon.svg for a
// vector; the Brand kit icon when the site has none; nothing at all when neither (bytes unchanged);
// the Studio preview inlines the pictures; an unsafe SVG is never a file; the UI's words.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import fs from "node:fs";

import { compilePage, compileSite, previewHtml } from "../src/design/compile.ts";
import { blankSite } from "../src/design/samples/blank.ts";
import { iaSampleSite, IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";
import { crc32, webManifest } from "../src/design/pack.ts";
import { iconSvg, siteIconHead, siteIconOf, SITE_ICON_SIZES } from "../src/design/siteIcon.ts";
import { compileForPublish, withLocalMedia } from "../src/arion/sites/sitePublish.ts";

/** A real PNG: `size` px square, one color. */
function png(size, rgb = [12, 74, 96]) {
  const chunk = (type, data) => {
    const t = Buffer.from(type, "ascii");
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(new Uint8Array(Buffer.concat([t, data]))));
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: size }, () => rgb).flat())]);
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const dataPng = (size, rgb) => `data:image/png;base64,${png(size, rgb).toString("base64")}`;
const allSizes = (rgb) => Object.fromEntries(SITE_ICON_SIZES.map((s) => [String(s), dataPng(s, rgb)]));
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#0C4A60"/></svg>';
const svgData = `data:image/svg+xml;base64,${Buffer.from(SVG).toString("base64")}`;

const OWN = { src: svgData, alt: "IA mark", png: allSizes([12, 74, 96]) };
const BRAND = { src: dataPng(512, [200, 30, 30]), alt: "Brand kit icon", png: allSizes([200, 30, 30]) };

/** A two-page site (Home, About at /about/) with these settings. */
function site(settings) {
  const s = blankSite("Briarwood Plumbing");
  const about = { ...s.pages[0], id: "about", title: "About", meta: { ...(s.pages[0].meta ?? {}), slug: "about" } };
  return { ...s, pages: [s.pages[0], about], ...(settings ? { settings } : {}) };
}
const b64 = (f) => (typeof f === "object" && f ? Buffer.from(f.base64, "base64") : null);

describe("Site icon: the published site", () => {
  const out = compileSite(site({ icon: OWN }), { kit: IA_SAMPLE_KIT });

  test("every page's head links the icon, the ICO first, the SVG after it, a page a folder down with ../", () => {
    const home = out.files["index.html"];
    const about = out.files["about/index.html"];
    const want = (up) => [
      `<link rel="icon" href="${up}favicon.ico" sizes="any">`,
      `<link rel="icon" type="image/svg+xml" href="${up}favicon.svg">`,
      `<link rel="icon" type="image/png" sizes="32x32" href="${up}favicon-32x32.png">`,
      `<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">`,
      `<link rel="manifest" href="${up}site.webmanifest">`,
    ].join("");
    assert.ok(home.includes(want("")), "home links the icon at the top folder");
    assert.ok(about.includes(want("../")), "a page a folder down links it with ../");
    for (const html of [home, about]) {
      const head = html.slice(0, html.indexOf("</head>"));
      assert.equal((head.match(/rel="icon"/g) || []).length, 3, "one ICO, one SVG, one PNG icon link: never a second set");
      assert.equal((html.match(/rel="icon"/g) || []).length, 3, "nothing outside the head");
    }
  });

  test("the publish map carries favicon.ico (16, 32, 48), every PNG size, apple-touch-icon.png, the manifest and favicon.svg", () => {
    for (const [name, size] of [["favicon-16x16.png", 16], ["favicon-32x32.png", 32], ["favicon-48x48.png", 48], ["apple-touch-icon.png", 180], ["android-chrome-192x192.png", 192], ["android-chrome-512x512.png", 512]]) {
      const bytes = b64(out.files[name]);
      assert.ok(bytes, `${name} is in the map as bytes`);
      assert.deepEqual(bytes, png(size, [12, 74, 96]), `${name} is the ${size} px PNG drawn for the setting`);
      assert.equal(bytes.readUInt32BE(16), size, `${name} is ${size} px wide`);
    }
    const ico = b64(out.files["favicon.ico"]);
    assert.equal(ico.readUInt16LE(2), 1, "an icon file");
    assert.equal(ico.readUInt16LE(4), 3, "three pictures");
    assert.deepEqual([ico[6], ico[22], ico[38]], [16, 32, 48]);
    const first = ico.readUInt32LE(6 + 12);
    assert.deepEqual(ico.subarray(first, first + 8), png(16).subarray(0, 8), "each picture in it is the PNG itself");
    assert.equal(out.files["favicon.svg"], SVG, "a vector Site icon is also published as favicon.svg");
    const man = JSON.parse(out.files["site.webmanifest"]);
    assert.equal(man.name, "Briarwood Plumbing");
    assert.deepEqual(man.icons.map((i) => i.sizes), ["192x192", "512x512"]);
    assert.equal(man.theme_color, IA_SAMPLE_KIT.colours.primary);
    assert.deepEqual(Object.keys(out.files), [...Object.keys(out.files)].sort(), "the file list stays sorted");
  });

  test("compileForPublish hands the icon files on, and withLocalMedia keeps them", async () => {
    const files = compileForPublish(site({ icon: OWN }), {});
    assert.ok(files["favicon.ico"]?.base64);
    const sent = await withLocalMedia(files, async () => { throw new Error("nothing to fetch"); });
    assert.deepEqual(sent["apple-touch-icon.png"], files["apple-touch-icon.png"]);
    assert.ok(sent["404.html"] === undefined && typeof sent["404/index.html"] === "string", "the 404 page is a page too");
    assert.match(sent["404/index.html"], /href="\.\.\/favicon\.ico"/);
  });
});

describe("Site icon: which icon", () => {
  test("empty: the Brand kit icon is used, on every page and in the files", () => {
    const out = compileSite(site(), { kit: IA_SAMPLE_KIT, brandIcon: BRAND });
    assert.match(out.files["index.html"], /<link rel="icon" href="favicon\.ico" sizes="any">/);
    assert.match(out.files["about/index.html"], /href="\.\.\/apple-touch-icon\.png"/);
    assert.deepEqual(b64(out.files["favicon-32x32.png"]), png(32, [200, 30, 30]));
    assert.equal(out.files["favicon.svg"], undefined, "a PNG Brand kit icon has no SVG");
    assert.doesNotMatch(out.files["index.html"], /favicon\.svg/);
  });

  test("the website's own Site icon wins over the Brand kit icon", () => {
    const out = compileSite(site({ icon: OWN }), { kit: IA_SAMPLE_KIT, brandIcon: BRAND });
    assert.deepEqual(b64(out.files["favicon-32x32.png"]), png(32, [12, 74, 96]));
  });

  test("a website with a logo of its own (a second brand) never takes the business's icon", () => {
    assert.equal(siteIconOf({ settings: { brand: { logo: "https://example.org/l.png" } } }, BRAND), null);
    const out = compileSite(site({ brand: { logo: "https://example.org/l.png" } }), { brandIcon: BRAND });
    assert.equal(out.files["favicon.ico"], undefined);
  });

  test("neither: no icon at all, and the files are byte for byte what they were without the option", () => {
    for (const s of [site(), iaSampleSite()]) {
      const plain = compileSite(s, { kit: IA_SAMPLE_KIT });
      for (const o of [{ brandIcon: null }, { brandIcon: undefined }, { brandIcon: { src: "" } }, { brandIcon: { src: "https://x.org/a.png", png: { 32: "data:image/png;base64,AAAA" } } }]) {
        assert.deepEqual(compileSite(s, { kit: IA_SAMPLE_KIT, ...o }).files, plain.files);
      }
      for (const [name, body] of Object.entries(plain.files)) {
        assert.equal(typeof body, "string", `${name} is text`);
        assert.doesNotMatch(name, /favicon|apple-touch|webmanifest|android-chrome/);
        if (name.endsWith(".html")) assert.doesNotMatch(body, /rel="(icon|apple-touch-icon|manifest)"/);
      }
    }
  });

  test("a single page compiled without its site has no icon", () => {
    const s = site({ icon: OWN });
    assert.doesNotMatch(compilePage(s.pages[0], {}).html, /favicon/);
  });
});

describe("Site icon: pictures and preview", () => {
  test("the Studio preview carries the pictures inline (no files beside a preview); the published page links the files", () => {
    const s = site({ icon: OWN });
    const page = compilePage(s.pages[0], { site: s, annotate: true, pagePath: "/" });
    assert.ok(page.iconHead && page.html.includes(page.iconHead));
    const pre = previewHtml(page);
    assert.doesNotMatch(pre, /favicon\.ico|site\.webmanifest/);
    assert.match(pre, /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;base64,/);
    assert.ok(pre.includes(`<link rel="icon" type="image/png" href="${OWN.png["32"]}">`));
    assert.ok(pre.includes(`<link rel="apple-touch-icon" href="${OWN.png["180"]}">`));
  });

  test("an SVG that could run anything is never published as a file; the PNGs still are", () => {
    for (const bad of ['<svg><script>alert(1)</script></svg>', '<svg onload="x()"></svg>', '<svg><a href="javascript:x()"/></svg>', '<svg><foreignObject/></svg>']) {
      const src = `data:image/svg+xml;base64,${Buffer.from(bad).toString("base64")}`;
      assert.equal(iconSvg(src), null);
      const out = compileSite(site({ icon: { src, png: allSizes() } }), {});
      assert.equal(out.files["favicon.svg"], undefined);
      assert.ok(out.files["favicon.ico"]);
    }
    assert.equal(iconSvg(`data:image/svg+xml,${encodeURIComponent(SVG)}`), SVG, "a URL-encoded SVG reads too");
  });

  test("only what is there is linked: an SVG alone is one link; a 32 px PNG alone makes the ICO and its PNG", () => {
    assert.equal(siteIconHead({ src: svgData }, ""), '<link rel="icon" type="image/svg+xml" href="favicon.svg">');
    const head = siteIconHead({ src: "https://x.org/a.png", png: { 32: dataPng(32) } }, "");
    assert.equal(head, '<link rel="icon" href="favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png">');
    assert.equal(siteIconHead({ src: "not a picture" }, ""), "");
  });

  test("the icon pack download's manifest is unchanged (192 and 512)", () => {
    assert.equal(webManifest("Briarwood", "#123456"), JSON.stringify({
      name: "Briarwood", short_name: "Briarwood",
      icons: [{ src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" }, { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" }],
      theme_color: "#123456", background_color: "#ffffff", display: "standalone",
    }, null, 2));
  });
});

describe("Site icon: the Studio", () => {
  const panel = fs.readFileSync(new URL("../src/design/ui/SiteSettingsPanel.tsx", import.meta.url), "utf8");
  const builder = fs.readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
  const devPublish = fs.readFileSync(new URL("../scripts/design/dev-publish.mjs", import.meta.url), "utf8");

  test("Site settings has a Site icon group: choose from Media or upload, 16 and 32 px preview, the Brand kit icon when empty", () => {
    assert.match(panel, /<Group title="Site icon" testId="ds-site-icon">/);
    assert.match(panel, /Square, at least 512 px recommended/);
    assert.match(panel, /16 px and 32 px, as browser tabs show it/);
    assert.match(panel, /your Brand kit icon \(from your logo\) is used/);
    assert.match(panel, /drawSiteIcon\(img\.src\)/);
    const words = [...panel.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1]).join(" ");
    assert.doesNotMatch(words, /—|tenant|colour/i);
  });

  test("the Studio preview and the dev publish pass the Brand kit icon; the dev server writes the pictures and serves .ico and the manifest", () => {
    assert.match(builder, /\.\.\.\(brandIcon \? \{ brandIcon \} : \{\}\),\r?\n {2}\}\) : null\)/);
    assert.match(builder, /shop: getShopContext\(\), \.\.\.\(brandIcon \? \{ brandIcon \} : \{\}\)/);
    assert.match(devPublish, /Buffer\.from\(body\.base64, "base64"\)/);
    assert.match(devPublish, /"\.ico": "image\/x-icon", "\.webmanifest": "application\/manifest\+json"/);
    assert.match(devPublish, /publish\(body\.site, body\.kit \|\| IA_SAMPLE_KIT, body\.brandIcon\)/);
  });

  test("every Publish button waits for the Brand kit icon", () => {
    for (const f of ["../src/arion/sites/SitePublishBar.tsx", "../src/arion/sites/StagingControls.tsx", "../src/arion/pages/website/WebsiteStaging.tsx"]) {
      // SitePublishBar hands it to the one publish (sitePublish.compileAndPublish, 17 Nov 2026), which compiles with it.
      assert.match(fs.readFileSync(new URL(f, import.meta.url), "utf8"), /compile(ForPublish|AndPublish|AndPublishChecked)\([^;]*brandIcon: await loadBrandIcon\(lumen\.get, kit\)/, f);
    }
    assert.match(fs.readFileSync(new URL("../src/arion/sites/sitePublish.ts", import.meta.url), "utf8"), /compileForPublish\(o\.site, \{ kit: o\.kit, brandIcon: o\.brandIcon \?\? null/);
  });
});
