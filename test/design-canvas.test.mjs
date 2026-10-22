// test/design-canvas.test.mjs — Design Builder phase 3: the canvas modes
// (Design Hub, Logo and icon). Our own QR encoder, the SVG compiler (sizes,
// bleed, tokens, determinism), print pages and the five logo versions.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { qrEncode, qrSvg } from "../src/design/qr.ts";
import { hash8 } from "../src/design/html.ts";
import { compileCanvas, canvasBox, canvasPrintHtml, wrapLines, colorResolver, CANVAS_TYPES } from "../src/design/canvas.ts";
import { logoVersions, LOGO_VERSIONS } from "../src/design/logo.ts";
import { flyerSample, logoSample, socialSample } from "../src/design/samples/canvas.ts";
import { MODES, widgetsForMode, plannedForMode } from "../src/design/modes.ts";
import { compilePage } from "../src/design/compile.ts";
import { validateDoc, normalizeDoc } from "../src/design/schema.ts";
import { knownTypes } from "../src/design/widgets/index.ts";
import { brandChecks } from "../src/design/brandChecks.ts";
import * as ops from "../src/design/editOps.ts";
import { IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";

const bits = (m) => hash8(m.modules.map((r) => r.map((c) => (c ? 1 : 0)).join("")).join("\n"));

describe("QR codes, made here", () => {
  // Pinned from runs checked module for module against the `qrcode` package
  // oliver-api vendors (28 texts × 4 levels matched, masks included, 22 Oct 2026).
  for (const [text, ecc, version, mask, hash] of [
    ["https://intelligentanalyticsdm.com/", "M", 3, 2, "bc7147fc"],
    ["https://example.com/book", "M", 2, 2, "4999078b"],
    ["x".repeat(300), "L", 11, 0, "5c28a843"],
    ["Ünïcødé ✓ 🌨", "H", 3, 2, "30077d4a"],
  ]) {
    test(`${JSON.stringify(text.slice(0, 30))} at ${ecc}`, () => {
      const m = qrEncode(text, ecc);
      assert.equal(m.version, version);
      assert.equal(m.mask, mask);
      assert.equal(m.size, version * 4 + 17);
      assert.equal(bits(m), hash);
    });
  }

  test("finder patterns sit in three corners", () => {
    const m = qrEncode("https://example.com/");
    for (const [x, y] of [[0, 0], [m.size - 7, 0], [0, m.size - 7]]) {
      assert.equal(m.modules[y][x], true);
      assert.equal(m.modules[y + 1][x + 1], false);
      assert.equal(m.modules[y + 3][x + 3], true);
    }
  });

  test("as SVG: one path, a quiet zone, no outside service", () => {
    const svg = qrSvg("https://example.com/");
    assert.equal((svg.match(/<path/g) || []).length, 1);
    assert.match(svg, /viewBox="0 0 33 33"/);
    assert.doesNotMatch(svg, /qrserver|chart\.googleapis|goqr/);
  });
});

describe("the canvas compiler", () => {
  test("a print size in inches with bleed becomes px at 96 per inch, bleed on every side", () => {
    const doc = flyerSample("Summit Lawn").pages[0];
    assert.deepEqual(canvasBox(doc), { width: 816, height: 1056, bleed: 12 });
    const c = compileCanvas(doc, { kit: IA_SAMPLE_KIT });
    assert.equal(c.width, 840);
    assert.equal(c.height, 1080);
    const trim = compileCanvas(doc, { kit: IA_SAMPLE_KIT, withBleed: false });
    assert.equal(trim.width, 816);
  });

  test("deterministic, tokens resolved to the brand's literal colors, every flyer widget drawn", () => {
    const doc = flyerSample("Summit Lawn").pages[0];
    const a = compileCanvas(doc, { kit: IA_SAMPLE_KIT }).svg;
    assert.equal(a, compileCanvas(doc, { kit: IA_SAMPLE_KIT }).svg);
    assert.doesNotMatch(a, /var\(--/);
    assert.match(a, /fill="#0C4A60"/, "the brand primary is the action color on a light theme");
    assert.match(a, /<path d="M4 4h1v1h-1z/, "the QR code is drawn");
    assert.match(a, /Spring clean-up/);
    assert.match(a, /Scan to book/);
  });

  test("the canvas preview is the export plus selection hooks", () => {
    const doc = socialSample("Bluebird").pages[0];
    const pre = compileCanvas(doc, { annotate: true }).svg;
    assert.match(pre, /data-ds-id="title"/);
    const pub = compileCanvas(doc).svg;
    assert.doesNotMatch(pub, /data-ds-id/);
  });

  test("a theme switch changes the colors and keeps every word", () => {
    const site = flyerSample("Summit Lawn");
    const next = ops.setTheme(site, { skin: "magazine", scheme: "dark", preset: "bold" });
    assert.equal(ops.contentOf(next), ops.contentOf(site));
    const a = compileCanvas(site.pages[0], { kit: IA_SAMPLE_KIT }).svg;
    const b = compileCanvas(next.pages[0], { kit: IA_SAMPLE_KIT }).svg;
    assert.notEqual(a, b);
    const words = (s) => [...s.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => m[1]).join(" ");
    assert.equal(words(a), words(b));
  });

  test("the print page is the real size with the bleed, margin zero", () => {
    const doc = flyerSample("Summit Lawn").pages[0];
    const html = canvasPrintHtml(compileCanvas(doc, { kit: IA_SAMPLE_KIT }), doc);
    assert.match(html, /@page\{size:8\.75in 11\.25in;margin:0\}/);
  });

  test("words wrap to the frame", () => {
    // 20 px type at about 11 px a letter: ten letters to a 120 px line.
    assert.deepEqual(wrapLines("one two three four five", 20, 120), ["one two", "three four", "five"]);
  });

  test("colors: tokens follow kit and theme; literals pass; nonsense falls back", () => {
    const c = colorResolver({ skin: "signal", scheme: "light", preset: "classic" }, IA_SAMPLE_KIT);
    assert.equal(c("@primary"), "#0C4A60");
    assert.equal(c("#123456"), "#123456");
    assert.equal(c("red;}x", "#000000"), "#000000");
  });

  test("a QR code is also a widget on a web page and in a document", () => {
    const d = normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "t", theme: {}, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "q", type: "qr-code", content: { url: "https://example.com/" } }] }] }] });
    const p = compilePage(d);
    assert.match(p.html, /<figure class="ds-qr"><svg viewBox="0 0 33 33"/);
  });
});

describe("Logo and icon mode", () => {
  test("five versions, all vector: primary, horizontal (3:1), icon (square), on light, on dark", () => {
    const doc = logoSample("Summit Lawn Care").pages[0];
    const sets = logoVersions(doc, IA_SAMPLE_KIT);
    assert.deepEqual(sets.map((s) => s.version), LOGO_VERSIONS);
    const by = Object.fromEntries(sets.map((s) => [s.version, s.compiled]));
    assert.equal(by.horizontal.width, 1200); assert.equal(by.horizontal.height, 400);
    assert.equal(by.icon.width, 512); assert.equal(by.icon.height, 512);
    for (const s of sets) assert.match(s.compiled.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.doesNotMatch(by.primary.svg, /<rect x="0" y="0"/, "primary is on transparent");
    assert.match(by.light.svg, /<rect x="0" y="0" width="800" height="800" fill="#ffffff"\/>/);
    assert.match(by.dark.svg, /fill="#111111"/);
    assert.match(by.dark.svg, /fill="#ffffff"[^>]*>Summit Lawn Care/);
    assert.doesNotMatch(by.icon.svg, />Summit Lawn Care<\/text>/, "the icon is the mark alone");
    assert.match(by.horizontal.svg, />Summit Lawn Care<\/text>/);
  });

  test("a raster logo stays one picture and the versions lay it out", () => {
    const site = logoSample("Harbor Point");
    const doc = { ...site.pages[0], sections: [{ id: "canvas", columns: [{ id: "c", widgets: [
      { id: "img", type: "image", content: { image: { src: "https://cdn.example.com/logo.png", alt: "Harbor Point" } }, frame: { x: 100, y: 100, w: 300, h: 300 } },
      { id: "nm", type: "text-mark", content: { text: "Harbor Point" }, frame: { x: 100, y: 420, w: 600, h: 120 } },
    ] }] }] };
    const sets = logoVersions(doc, IA_SAMPLE_KIT);
    const icon = sets.find((s) => s.version === "icon").compiled;
    assert.equal((icon.svg.match(/<image /g) || []).length, 1);
    assert.deepEqual(icon.images, ["https://cdn.example.com/logo.png"]);
  });

  test("no mark drawn: the icon is the first letter on the brand color", () => {
    const doc = { ...logoSample("Bluebird").pages[0], sections: [{ id: "canvas", columns: [{ id: "c", widgets: [{ id: "nm", type: "text-mark", content: { text: "Bluebird" }, frame: { x: 0, y: 0, w: 600, h: 120 } }] }] }] };
    const icon = logoVersions(doc, IA_SAMPLE_KIT).find((s) => s.version === "icon").compiled.svg;
    assert.match(icon, />B<\/tspan>/);
  });

  test("brand checks run on canvases too", () => {
    const site = flyerSample("x");
    const off = ops.setStyle(site, 0, "title", "base", { color: "#ff00aa" });
    assert.equal(brandChecks(off.pages[0], IA_SAMPLE_KIT)[0].rule, "off-kit-color");
  });
});

describe("modes and editing", () => {
  test("Design Hub and Logo are built; their panels offer only what the canvas draws", () => {
    assert.equal(MODES.designhub.status, "built");
    assert.equal(MODES.logo.status, "built");
    assert.deepEqual(plannedForMode("designhub"), []);
    assert.deepEqual(plannedForMode("logo"), []);
    for (const m of ["designhub", "logo"]) for (const d of widgetsForMode(m)) assert.ok(CANVAS_TYPES.has(d.type), `${m}: ${d.type}`);
    assert.ok(MODES.designhub.sizes.some((s) => s.bleed), "print sizes carry bleed");
  });

  test("move and resize: frames change, content does not", () => {
    let site = flyerSample("Summit Lawn");
    const before = ops.contentOf(site);
    site = ops.setFrame(site, 0, "qr", { x: 10, y: 20, w: 150.4 });
    const w = ops.findInSite(site, 0, "qr").widget;
    assert.deepEqual(w.frame, { x: 10, y: 20, w: 150, h: 200 });
    assert.equal(ops.contentOf(site), before);
    site = ops.setSize(site, 0, MODES.designhub.sizes.find((s) => s.name === "square"));
    assert.equal(canvasBox(site.pages[0]).width, 1080);
    assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(site.pages[0])), knownTypes()), []);
  });
});

import { socialChecks } from "../src/design/social.ts";

describe("Social mode (phase 4)", () => {
  test("built, platform sizes, the smallest widget set, all drawn by the canvas", () => {
    assert.equal(MODES.social.status, "built");
    assert.deepEqual(plannedForMode("social"), []);
    const types = widgetsForMode("social").map((d) => d.type);
    assert.ok(types.length <= 6, `social offers ${types.length}`);
    for (const t of types) assert.ok(CANVAS_TYPES.has(t), t);
    for (const n of ["instagram-square", "instagram-portrait", "story", "facebook-link", "linkedin", "x", "google-business"]) assert.ok(MODES.social.sizes.some((s) => s.name === n), n);
  });

  test("checked against the content plan: topic and date", () => {
    const doc = socialSample("Bluebird", "social").pages[0];
    const off = socialChecks(doc, { plan: { topic: "teeth whitening special", due: "2026-10-20" }, today: "2026-10-22" });
    assert.deepEqual(off.map((f) => f.rule).sort(), ["plan-late", "plan-topic"]);
    const on = socialChecks(doc, { plan: { topic: "free first visit", due: "2026-10-30" }, today: "2026-10-22" });
    assert.deepEqual(on, []);
  });

  test("feed length and the story safe zone", () => {
    const long = { ...socialSample("x", "social").pages[0] };
    long.sections = [{ id: "canvas", columns: [{ id: "c", widgets: [{ id: "h", type: "heading", content: { text: "x".repeat(90) }, frame: { x: 0, y: 500, w: 900, h: 200 } }] }] }];
    assert.equal(socialChecks(long, { today: "2026-10-22" })[0].rule, "feed-length");
    const story = { ...long, size: { name: "story", width: 1080, height: 1920, unit: "px" }, sections: [{ id: "canvas", columns: [{ id: "c", widgets: [{ id: "h", type: "heading", content: { text: "Hi" }, frame: { x: 0, y: 40, w: 900, h: 200 } }] }] }] };
    assert.equal(socialChecks(story, { today: "2026-10-22" })[0].rule, "safe-zone");
  });
});
