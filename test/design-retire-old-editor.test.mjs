// test/design-retire-old-editor.test.mjs — Canvas Studio's + New design and
// every template and design card open the Design Builder's canvas; the old
// editor stays in the code but nothing opens it (1 Nov 2026, merged only on
// Brandon's yes). Unit tests of the converter and source pins; not a walk.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { sceneToSite, OLD_EDITOR_ONLY } from "../src/design/fromScene.ts";
import { compileCanvas } from "../src/design/canvas.ts";
import { validateDoc } from "../src/design/schema.ts";
import { knownTypes } from "../src/design/widgets/index.ts";
import { PREMADE_DESIGNS, buildPremade } from "../src/builder/adapters/mybrand/templates.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const KIT = { colours: { primary: "#1F6FEB", secondary: "#334155", accent: "#F59E0B", text: "#111827" }, fonts: { heading: "Inter", body: "Inter" }, logo_url: null };

describe("retire the old editor: the converter", () => {
  test("text, pictures, shapes and icons come across with place, size, turn, transparency, lock, group and hidden", () => {
    const scene = { version: 1, width: 1200, height: 630, background_color: "#FAFAFA", layers: [
      { id: "t1", kind: "text", x: 40, y: 50, w: 600, h: 120, rotation: 5, content: "Big title", size: 72, color: "#112233", weight: "800", align: "center", textCase: "upper" },
      { id: "t2", kind: "text", x: 40, y: 200, w: 600, h: 80, content: "Line one\nLine two", size: 22, locked: true },
      { id: "i1", kind: "image", x: 700, y: 50, w: 400, h: 400, src: "https://cdn.example.com/a.jpg", radius: 12, opacity: 0.5 },
      { id: "s1", kind: "shape", shape: "ellipse", x: 0, y: 0, w: 100, h: 100, fill: "#FF0000", stroke: "#000000", strokeWidth: 3, groupId: "g1" },
      { id: "s2", kind: "shape", shape: "icon", icon: Object.keys(ICON_PATHS)[0], x: 10, y: 10, w: 50, h: 50, fill: "#00FF00", visible: false },
    ] };
    const r = sceneToSite(scene, { id: "tpl-x", title: "Spring post", business: "Briarwood" });
    const doc = r.site.pages[0];
    assert.equal(doc.mode, "designhub");
    assert.deepEqual([doc.size.width, doc.size.height], [1200, 630]);
    assert.deepEqual(validateDoc(doc, knownTypes()), []);
    const ws = doc.sections[0].columns[0].widgets;
    assert.deepEqual(ws.map((w) => w.type), ["heading", "text", "image", "shape", "icon"]);
    assert.equal(ws[0].options.level, "h1");
    assert.deepEqual(ws[0].style.base, { fontSize: 72, color: "#112233", fontWeight: 800, align: "center", textTransform: "uppercase" });
    assert.equal(ws[0].frame.rotate, 5);
    assert.equal(ws[1].content.body, "<p>Line one</p><p>Line two</p>");
    assert.equal(ws[1].frame.lock, true);
    assert.equal(ws[2].frame.opacity, 0.5);
    assert.equal(ws[3].frame.group, "g1");
    assert.equal(ws[4].frame.hidden, true);
    assert.equal(ws[4].content.icon.viewBox, "0 0 100 100");
    const svg = compileCanvas(doc).svg;
    assert.match(svg, /BIG TITLE|Big title/);
    assert.match(svg, /a\.jpg/);
    assert.equal(r.leftOut.length, 0);
  });

  test("what the new canvas does not draw yet is named, once each", () => {
    const r = sceneToSite({ version: 1, width: 1080, height: 1080, background_gradient: { from: "#000", to: "#fff", dir: "h" }, pages: [{ layers: [] }], layers: [
      { id: "c", kind: "chart", chart: "bar", values: [{ value: 1 }], x: 0, y: 0, w: 10, h: 10 },
      { id: "t", kind: "text", content: "x", x: 0, y: 0, w: 10, h: 10, curve: 40, effect: "neon" },
      { id: "i", kind: "image", x: 0, y: 0, w: 10, h: 10, mask: "circle" },
    ] }, { id: "d", title: "D", business: "B" });
    for (const w of ["charts", "curved text", "text effects", "masks", "pages after the first", "gradient background", "empty picture frames"]) assert.ok(r.leftOut.some((x) => x.includes(w)), w);
  });

  test("every starter template the old editor ships converts and draws", () => {
    for (const p of PREMADE_DESIGNS) {
      const scene = buildPremade(p.key, KIT);
      const r = sceneToSite(scene, { id: p.key, title: p.label, business: "Briarwood" });
      assert.deepEqual(validateDoc(r.site.pages[0], knownTypes()), [], p.key);
      assert.ok(r.site.pages[0].sections[0].columns[0].widgets.length > 0, `${p.key} has pieces`);
      assert.match(compileCanvas(r.site.pages[0]).svg, /^<svg /, p.key);
    }
  });
});

describe("retire the old editor: Canvas Studio's doors", () => {
  test("+ New design asks post or flyer and opens the Design Builder; every card opens it with the converted template or design", () => {
    const page = read("src/pages/myBrand/TemplateStudioPage.tsx");
    assert.match(page, /onClick=\{\(\) => setChoosing\(true\)\}/);
    // 2 Nov 2026 (approved mockup): + New Canvas asks Blank Canvas (a size) or Start from a Template (pinned on purpose).
    assert.match(page, /<NewDesignDialog kind="canvas"/);
    assert.match(page, /onClick=\{\(\) => openCard\(card\)\}/);
    assert.match(page, /sceneToSite\(scene, \{ id: card\.key, title: card\.name, business: businessName \}\)/);
    // 2 Nov 2026: the canvas opens in the design's own mode (a logo saved on the account opens in Media Studio's).
    assert.match(page, /<DesignBuilder\s+mode=\{builder\.mode\}/);
  });
  test("the old editor's code stays, and nothing in the Portal opens it", () => {
    assert.ok(fs.existsSync(path.join(ROOT, "src/builder/adapters/mybrand/StudioBuilder.tsx")));
    const offenders = [];
    const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(tsx?|mjs)$/.test(f.name) && !p.includes(`${path.sep}mybrand${path.sep}`) && /from ["'][^"']*mybrand\/StudioBuilder["']/.test(fs.readFileSync(p, "utf8"))) offenders.push(path.relative(ROOT, p)); } };
    walk(path.join(ROOT, "src"));
    assert.deepEqual(offenders, []);
  });
  test("the list of what the old editor did that the new one does not is kept with the converter", () => {
    // 2 Nov 2026: designs and templates save to the account and Save to Media
    // Library works from the new canvas, so neither is on the list any more.
    assert.equal(OLD_EDITOR_ONLY.length, 7);
    assert.ok(!OLD_EDITOR_ONLY.some((x) => /account|Media Library/.test(x)));
    for (const w of [/More than one page/, /Charts/, /Curved text/, /masks/, /Gradient and pattern/, /Flip/, /Smart Resize/]) assert.ok(OLD_EDITOR_ONLY.some((x) => w.test(x)), String(w));
  });
});

import { ICON_PATHS } from "../src/builder/adapters/mybrand/scene.ts";

