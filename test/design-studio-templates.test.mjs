// test/design-studio-templates.test.mjs — Canvas Studio's page, + New Canvas
// and THE studio template picker (approved mockup
// MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screens 1 to 3, with Brandon's
// two changes on 2 Nov 2026: the card shows the actual template, not a color,
// and the picker is the proposal's library: search, chips, a real render,
// hover for more, click selects, Load <name>, the blank card first).
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · matchesPurpose reading only `purpose` (categories ignored)     → "a holiday post is under Posts and Holidays" fails
//   · matchesSource dropping the blank card from a tab              → "the blank card is first on every tab" fails
//   · canvasPreview drawing a color swatch instead of the design     → "each card is the template itself" fails
//   · newFromTemplate handing back the template's own object        → "the template never changes" fails
//   · renameTemplate not removing the old row                       → "rename keeps it under the new name" fails
//   · Canvas Studio listing the starter template cards again         → "Your designs only" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ALL, BLANK_TEMPLATE_ID, filterAndSort, matchesPurpose, matchesSource, previewSrcDoc } from "../src/builder/templateLibraryModel.ts";
import {
  CANVAS_CATEGORIES, MEDIA_CATEGORIES, TEMPLATE_SOURCES, canvasPreview, canvasStudioTemplates, categoriesOfSite,
  mediaStudioTemplates, newFromTemplate, studioEntries,
} from "../src/design/studioTemplates.ts";
import { IA_CANVAS_TEMPLATES } from "../src/design/samples/canvasTemplates.ts";
import { CANVAS_SIZES, CUSTOM_SIZE, MEDIA_SIZES, chosenSize, defaultDesignName, sizeText } from "../src/design/canvasSizes.ts";
import { DESIGN_FORMAT, renameTemplate } from "../src/design/accountStore.ts";
import { socialSample } from "../src/design/samples/canvas.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const KIT = { ...NEUTRAL_BRAND_KIT, colours: { ...NEUTRAL_BRAND_KIT.colours, primary: "#7A2E8E" } };

describe("+ New Canvas and + New Media sizes, exactly as approved", () => {
  test("Canvas: social first, then print with bleed, then Presentation; Custom beside them", () => {
    assert.deepEqual(CANVAS_SIZES.map((s) => `${s.label} ${sizeText(s.size)}`), [
      "Square post 1080 x 1080", "Portrait post 1080 x 1350", "Story 1080 x 1920", "Facebook link 1200 x 630",
      "LinkedIn 1200 x 627", "Google Business 1200 x 900", "Flyer 8.5 x 11 in", "Postcard 4 x 6 in",
      "Business card 3.5 x 2 in", "Poster 24 x 36 in", "Presentation 1920 x 1080",
    ]);
    for (const s of CANVAS_SIZES.filter((x) => x.size.unit === "in")) assert.equal(s.size.bleed, 0.125, `${s.label} keeps its bleed`);
    assert.deepEqual(MEDIA_SIZES.map((s) => `${s.label} ${sizeText(s.size)}`), ["Logo 800 x 800", "Wide logo 1200 x 400", "Icon 512 x 512", "Banner 1500 x 500"]);
  });

  test("the size made, Custom in pixels or inches (with bleed), and the default name", () => {
    assert.deepEqual(chosenSize("designhub", "story"), { name: "story", width: 1080, height: 1920, unit: "px" });
    assert.deepEqual(chosenSize("designhub", CUSTOM_SIZE, { width: 640, height: 360, unit: "px" }), { width: 640, height: 360, unit: "px" });
    assert.equal(chosenSize("designhub", CUSTOM_SIZE, { width: 5, height: 7, unit: "in" }).bleed, 0.125);
    assert.equal(chosenSize("logo", "banner").width, 1500);
    assert.equal(defaultDesignName("designhub"), "Untitled canvas");
  });
});

describe("the picker's chips and tabs (the proposal library, extended)", () => {
  const e = (o) => ({ id: o.id, title: o.title ?? o.id, purpose: o.purpose ?? "Posts", businessTypes: ["Any business"], tags: [], useCase: "u", bestFor: "b", preview: () => ({ width: 10, html: "" }), ...o });

  test("a holiday post is under Posts and Holidays", () => {
    const t = e({ id: "h", purpose: "Posts", categories: ["Posts", "Holidays"] });
    assert.equal(matchesPurpose(t, "Holidays"), true);
    assert.equal(matchesPurpose(t, "Posts"), true);
    assert.equal(matchesPurpose(t, "Print"), false);
    assert.equal(matchesPurpose(t, ALL), true);
  });

  test("the blank card is first on every tab; the others are under their own tab", () => {
    const list = [e({ id: "z", source: "ia" }), e({ id: "a", source: "yours" }), e({ id: BLANK_TEMPLATE_ID, blank: true, title: "Blank canvas" })];
    assert.equal(matchesSource(list[2], "yours"), true);
    assert.deepEqual(filterAndSort(list, { source: "ia" }).map((x) => x.id), [BLANK_TEMPLATE_ID, "z"]);
    assert.deepEqual(filterAndSort(list, { source: "yours" }).map((x) => x.id), [BLANK_TEMPLATE_ID, "a"]);
    assert.deepEqual(TEMPLATE_SOURCES.map((s) => s.label), ["IA templates", "Your templates"]);
  });
});

describe("the templates", () => {
  test("every approved category has IA templates, and each one draws", () => {
    for (const c of CANVAS_CATEGORIES) assert.ok(IA_CANVAS_TEMPLATES.some((t) => t.categories.includes(c)), `nothing under ${c}`);
    for (const c of MEDIA_CATEGORIES) assert.ok(mediaStudioTemplates([], "Briarwood").some((t) => t.categories.includes(c)), `no media under ${c}`);
    // 7 Dec 2026 (main a1e17241): the Infographics chip, before TLDR.
    assert.deepEqual(CANVAS_CATEGORIES, ["Posts", "Stories", "Flyers", "Holidays", "Promotions", "Print", "Infographics", "TLDR"]);
  });

  test("each card is the template itself, drawn in the business's brand (never a color swatch)", () => {
    const t = canvasStudioTemplates([], "Briarwood").find((x) => x.id === "ia-holiday-hours");
    const p = canvasPreview(t.site(), KIT);
    const doc = previewSrcDoc(p);
    assert.match(doc, /<svg /);
    assert.match(doc, /Holiday hours/, "the template's own words are on its card");
    assert.match(doc.toUpperCase(), /#7A2E8E/, "in the business's primary color");
    assert.equal(p.width, 640);
    // A story fits whole in the 4:3 card: drawn shorter than the box.
    const story = canvasPreview(IA_CANVAS_TEMPLATES.find((x) => x.id === "ia-story-tips").site("B"), KIT);
    const h = Number(/style="width:(\d+)px;height:(\d+)px/.exec(story.html)[2]);
    assert.ok(h <= 440, `the story is fitted (${h}px)`);
  });

  test("the blank card is first, then every template with its size in the use case", () => {
    const list = canvasStudioTemplates([], "Briarwood");
    const entries = studioEntries(list, "canvas", KIT);
    assert.equal(entries[0].id, BLANK_TEMPLATE_ID);
    assert.equal(entries[0].title, "Blank canvas");
    const flyer = entries.find((x) => x.id === "ia-seasonal-flyer");
    assert.match(flyer.useCase, /Flyer, 8\.5 x 11 in\.$/);
    assert.deepEqual(flyer.categories, ["Flyers", "Promotions", "Print"]);
    assert.equal(studioEntries(list, "canvas", KIT, { blank: false })[0].id, list[0].id);
  });

  test("account rows: starters are ours, the rest are Your templates; logos and section templates are not Canvas Studio's", () => {
    const post = socialSample("B");
    const rows = [
      { template_id: "S1", name: "Spring sale", kind: "design-canvas", canvas: post, is_system: true, format: DESIGN_FORMAT },
      { template_id: "M1", name: "Our holiday card", kind: "design-canvas", canvas: post, is_system: false, format: DESIGN_FORMAT },
      { template_id: "O1", name: "Old flyer", kind: "flyer", canvas: { version: 1, width: 816, height: 1056, background_color: "#fff", layers: [] }, is_system: false },
      { template_id: "L1", name: "A logo", kind: "design-logo", canvas: post, is_system: false, format: DESIGN_FORMAT },
      { template_id: "W1", name: "Hero", kind: "design-website", canvas: post, is_system: false, format: DESIGN_FORMAT },
    ];
    const list = canvasStudioTemplates(rows, "B");
    const byRow = Object.fromEntries(list.filter((t) => t.rowId).map((t) => [t.rowId, t]));
    assert.deepEqual(Object.keys(byRow).sort(), ["M1", "O1", "S1"]);
    assert.equal(byRow.S1.source, "ia");
    assert.equal(byRow.M1.source, "yours");
    assert.equal(byRow.M1.store, "design");
    assert.equal(byRow.O1.store, "studio");
    assert.ok(byRow.M1.categories.includes("Holidays") && byRow.M1.categories.includes("Posts"));
    assert.ok(byRow.S1.categories.includes("Promotions"));
    assert.deepEqual(categoriesOfSite(byRow.O1.site(), "canvas"), ["Flyers", "Print"]);
    assert.deepEqual(mediaStudioTemplates(rows, "B").filter((t) => t.rowId).map((t) => t.rowId), ["L1"]);
  });

  test("the template never changes: Load makes a NEW design from a copy", () => {
    const t = canvasStudioTemplates([{ template_id: "M1", name: "Mine", kind: "design-canvas", canvas: socialSample("B"), is_system: false, format: DESIGN_FORMAT }], "B").find((x) => x.rowId === "M1");
    const before = JSON.stringify(t.site());
    const made = newFromTemplate(t);
    assert.equal(made.pages[0].title, "Mine");
    made.pages[0].sections[0].columns[0].widgets.length = 0;
    made.pages[0].title = "Changed";
    assert.equal(JSON.stringify(t.site()), before);
  });
});

describe("Your templates: Rename and Delete", () => {
  test("rename keeps it under the new name, then removes the old row (LUMEN has no rename)", async () => {
    const calls = [];
    const api = {
      get: async () => [], put: async () => null,
      post: async (url, body) => { calls.push(["POST", url, body.name, body.kind, body.format]); return { template_id: "NEW-1", name: body.name }; },
      del: async (url) => { calls.push(["DELETE", url]); return null; },
    };
    const id = await renameTemplate(api, { id: "OLD-1", kind: "design-canvas", site: socialSample("B") }, "  Holiday hours  ");
    assert.equal(id, "NEW-1");
    assert.deepEqual(calls, [["POST", "/api/v1/design-templates", "Holiday hours", "design-canvas", DESIGN_FORMAT], ["DELETE", "/api/v1/design-templates/OLD-1"]]);
    const failing = { ...api, del: async () => { throw new Error("503"); } };
    await assert.rejects(renameTemplate(failing, { id: "OLD-1", kind: "design-canvas", site: socialSample("B") }, "X"), /kept under "X", but the old name was not removed/);
    await assert.rejects(renameTemplate(api, { id: "OLD-1", kind: "design-canvas", site: socialSample("B") }, "   "), /needs a name/);
  });
});

describe("Canvas Studio's page", () => {
  // The code, without its comments (the header comment names what is gone).
  const page = read("src/pages/myBrand/TemplateStudioPage.tsx").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");

  test("Your designs only: no flyer and post doors, no starter cards, no All / Starter / Your templates filters", () => {
    assert.doesNotMatch(page, /Design a flyer|Design a social post|DesignHubDoor kinds=\{\["flyer", "post"\]\}/);
    assert.doesNotMatch(page, /Starter templates|FILTER_SEGMENTS|canvas-template-card/);
    assert.doesNotMatch(page, /kind: "template"/);
    assert.match(page, /let list: GalleryCard\[\] = \[\.\.\.kept, \.\.\.mine\];/);
    assert.match(page, />Your designs</);
    assert.match(page, /<DesignThumb site=\{card\.site\} kit=\{kit\} \/>/, "each design shows its own picture");
  });

  test("the header: Templates, and the orange + New Canvas", () => {
    assert.match(page, /data-testid="canvas-templates"[\s\S]{0,700}<LayoutTemplate className="h-3\.5 w-3\.5" \/> Templates/);
    assert.match(page, /data-testid="canvas-new"[\s\S]{0,600}bg-\[#EF6C33\][\s\S]{0,200}<Plus className="h-3\.5 w-3\.5" \/> New Canvas/);
  });

  test("+ New Canvas: Blank (a new blank design at the size) | Start from a Template (the picker)", () => {
    assert.match(page, /<NewDesignDialog kind="canvas" onClose=\{\(\) => setChoosing\(false\)\} onCreate=\{createBlank\} onTemplates=\{\(\) => setPicking\(true\)\} \/>/);
    assert.match(page, /const site = blankCanvasSite\("designhub", size, name, businessName\);\n\s+setBuilder\(\{ key: "new-blank", storageKey: newDesignKey\(business\),/);
    assert.match(page, /<StudioTemplatePicker\s+kind="canvas"\s+templates=\{studioTemplates\}/);
    assert.match(page, /const site = newFromTemplate\(t\);\n\s+setBuilder\(\{ key: `new-\$\{t\.id\}`, storageKey: newDesignKey\(business\), mode: canvasModeOf\(site\), site, notice: null, designId: null,/);
    assert.match(page, /onRename=\{renameStudioTemplate\}/);
    assert.match(page, /onDelete=\{deleteStudioTemplate\}/);
  });

  test("the picker is the proposal library: same component, real previews, Rename and Delete beside the card", () => {
    const picker = read("src/design/ui/StudioTemplatePicker.tsx");
    assert.match(picker, /<TemplateLibrary\b/);
    assert.match(picker, /sources=\{TEMPLATE_SOURCES\}/);
    assert.match(picker, /if \(!t \|\| t\.source !== "yours"\) return null;/);
    assert.doesNotMatch(picker, /window\.(prompt|confirm|alert)/);
    const lib = read("src/builder/TemplateLibrary.tsx");
    assert.match(lib, /return extra \? <div key=\{e\.id\} className="tl-cell">\{card\}<span className="tl-act">\{extra\}<\/span><\/div> : card;/);
    assert.match(lib, /sandbox=""/);
    const dialog = read("src/design/ui/NewDesignDialog.tsx");
    assert.match(dialog, /Blank \{Thing\}/);
    assert.match(dialog, /Start from a Template/);
    assert.match(dialog, /Shown in Your designs\. Rename it any time\./);
  });
});
