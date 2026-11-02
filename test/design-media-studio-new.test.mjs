// test/design-media-studio-new.test.mjs — Media Studio's Templates and
// + New Media (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02
// screen 5): Blank Media (Logo, Wide logo, Icon, Banner, Custom) | Start from
// a Template (the same picker as Canvas Studio; logo starters made from the
// business name); Make or edit your logo and the library stay; a small link
// "Your colors, fonts and logo live in Brand kit".
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · logo starters drawn with a placeholder name, not the business's  → "logo starters are made from the business name" fails
//   · a new media design opening under one shared key                  → "every new media is a NEW design" fails
//   · the Brand kit link pointed elsewhere                             → "the Brand kit link" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { BLANK_TEMPLATE_ID, previewSrcDoc } from "../src/builder/templateLibraryModel.ts";
import { MEDIA_CATEGORIES, canvasPreview, mediaStudioTemplates, newFromTemplate, studioEntries } from "../src/design/studioTemplates.ts";
import { DESIGN_FORMAT } from "../src/design/accountStore.ts";
import { logoSample } from "../src/design/samples/canvas.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

describe("Media Studio's templates", () => {
  test("logo starters are made from the business name; icons and banners too; every one is Media Studio's canvas", () => {
    const list = mediaStudioTemplates([], "Briarwood Lawn Care");
    assert.deepEqual(MEDIA_CATEGORIES, ["Logos", "Icons", "Banners"]);
    const logos = list.filter((t) => t.categories.includes("Logos"));
    assert.ok(logos.length >= 5, "the monogram, wordmark, emblem, badge and mark beside the name");
    for (const t of list) assert.equal(t.site().pages[0].mode, "logo", `${t.name} opens in Media Studio's canvas`);
    const word = list.find((t) => t.id === "ia-logo-wordmark");
    assert.match(previewSrcDoc(canvasPreview(word.site())), /Briarwood Lawn Care/);
    const mono = list.find((t) => t.id === "ia-logo-monogram");
    assert.match(previewSrcDoc(canvasPreview(mono.site())), />BL</);
    assert.ok(list.some((t) => t.categories.includes("Icons")) && list.some((t) => t.categories.includes("Banners")));
  });

  test("the business's own logo templates are Your templates; Load is a new design from a copy", () => {
    const rows = [{ template_id: "L1", name: "Our badge", kind: "design-logo", canvas: logoSample("B"), format: DESIGN_FORMAT, is_system: false }];
    const list = mediaStudioTemplates(rows, "B");
    const mine = list.find((t) => t.rowId === "L1");
    assert.equal(mine.source, "yours");
    assert.deepEqual(mine.categories, ["Logos"]);
    const made = newFromTemplate(mine);
    made.pages[0].title = "x";
    assert.equal(mine.site().pages[0].title, "B logo");
    const entries = studioEntries(list, "media");
    assert.equal(entries[0].id, BLANK_TEMPLATE_ID);
    assert.equal(entries[0].title, "Blank media");
  });
});

describe("Media Studio's page", () => {
  const page = read("src/pages/myBrand/AssetLibraryPage.tsx");
  const door = read("src/design/ui/MediaStudioNew.tsx");

  test("the header: Templates, Upload, then the orange + New Media", () => {
    assert.match(page, /<MediaStudioNew onClosed=\{\(\) => \{ void load\(\); \}\}>\s*<button[\s\S]{0,400}Upload\s*<\/button>\s*<\/MediaStudioNew>/);
    const t = door.indexOf('data-testid="media-templates"'), c = door.indexOf("{children}"), n = door.indexOf('data-testid="media-new"');
    assert.ok(t > 0 && t < c && c < n, "Templates, then Upload, then + New Media");
    assert.match(door, /bg-\[#EF6C33\][\s\S]{0,120}<Plus className="h-3\.5 w-3\.5" \/> New Media/);
  });

  test("every new media is a NEW design: Blank at the size, or from a template, under its own key", () => {
    assert.match(door, /<NewDesignDialog kind="media"/);
    assert.match(door, /<StudioTemplatePicker kind="media"/);
    assert.match(door, /setOpen\(\{ key: newDesignKey\(business\), site: blankCanvasSite\("logo", size, title, name\), templateId: null \}\);/);
    assert.match(door, /setOpen\(\{ key: newDesignKey\(business\), site: newFromTemplate\(t\), templateId: t\.rowId \?\? null \}\);/);
    assert.match(door, /mode="logo"/);
    assert.match(door, /onSetBusinessLogo=\{setBusinessLogo\}/);
  });

  test("Make or edit your logo and the library stay; the Brand kit link", () => {
    assert.match(page, /<DesignHubDoor kinds=\{\["logo"\]\} \/>/);
    assert.match(page, /<a href="\/app\/services\/my_brand_voice" onClick=\{\(e\) => \{ e\.preventDefault\(\); navigate\("\/app\/services\/my_brand_voice"\); \}\}[^>]*>Your colors, fonts and logo live in Brand kit<\/a>/);
    assert.match(page, /<AssetGrid/);
  });
});
