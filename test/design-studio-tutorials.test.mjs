// test/design-studio-tutorials.test.mjs — Gate B for the studio New and
// Templates build (2 Nov 2026): Canvas Studio, Media Studio and Website
// Studio's Tour, Self Guided and How To say the new buttons and names, and
// every place they point at is on the screen.
//
// Mutations that turn these red (checked by hand, 2 Nov 2026):
//   · the Canvas Studio Self Guided pointing at the old Social post button → "every place the tours point at" fails
//   · the help index saying "Design a flyer" again                         → "the old buttons are gone from Help" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARION_PAGES } from "../src/journeys/content/arionPages.ts";
import { TOPIC as POSTS } from "../src/help/howto/creative-studio-posts.ts";
import { TOPIC as WEB } from "../src/help/howto/design-studio-web-page.ts";
import { TOPIC as BRAND } from "../src/help/howto/business-profile-brand-kit.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const words = (t) => JSON.stringify(t);

/** Every data-tour and data-testid the studio screens draw (template-literal ones spelled out). */
function anchors() {
  const files = ["src/pages/myBrand/TemplateStudioPage.tsx", "src/pages/myBrand/AssetLibraryPage.tsx", "src/design/ui/MediaStudioNew.tsx", "src/design/ui/NewDesignDialog.tsx", "src/design/ui/DesignHubDoor.tsx", "src/design/ui/DesignBuilder.tsx", "src/design/ui/CanvasParts.tsx",
    // Media Studio's page settings (16 Nov 2026).
    "src/design/ui/LogoPanels.tsx",
    // Canvas parity (16 Nov 2026): This design's page settings, the Self Guided's "The page's settings" step.
    "src/design/ui/CanvasPagePanel.tsx"];
  const out = new Set();
  for (const f of files) {
    const s = read(f);
    for (const m of s.matchAll(/data-(tour|testid)="([^"]+)"/g)) out.add(`[data-${m[1]}="${m[2]}"]`);
    for (const m of s.matchAll(/data-tour=\{`new-\$\{kind\}-([a-z]+)`\}/g)) for (const k of ["canvas", "media"]) out.add(`[data-tour="new-${k}-${m[1]}"]`);
    for (const m of s.matchAll(/data-tour=\{`design-hub-\$\{k\}`\}/g)) for (const k of ["flyer", "post", "logo"]) { void m; out.add(`[data-tour="design-hub-${k}"]`); }
  }
  return out;
}

describe("the studio tours point at what is on the screen", () => {
  test("every place the Canvas and Media Studio tours point at", () => {
    const have = anchors();
    const missing = [];
    for (const key of ["my_brand_templates", "my_brand_assets"]) {
      for (const s of [...(ARION_PAGES[key].onPage ?? []), ...(ARION_PAGES[key].doIt ?? [])]) {
        if (s.targetSelector && /^\[data-(tour|testid)=/.test(s.targetSelector) && !have.has(s.targetSelector)) missing.push(`${key}: ${s.targetSelector}`);
      }
    }
    assert.deepEqual(missing, []);
  });

  test("Canvas Studio: + New Canvas and Templates; Media Studio: + New Media and Templates", () => {
    const canvas = words(ARION_PAGES.my_brand_templates);
    assert.match(canvas, /\+ New Canvas/);
    assert.match(canvas, /canvas-templates/);
    assert.match(canvas, /Blank Canvas/);
    assert.doesNotMatch(canvas, /Design a flyer|Design a social post|Starter templates|Social post \(square\)/);
    const media = words(ARION_PAGES.my_brand_assets);
    assert.match(media, /\+ New Media/);
    assert.match(media, /media-templates/);
    assert.match(media, /Brand kit/);
  });

  test("Website Studio's tour names the New page screen", () => {
    // 6 Nov 2026: + New page on Pages sets the page up first (approved mockup screen 2).
    assert.match(words(ARION_PAGES.arion_website_pages), /\+ New page sets up a new page \(its name, address, search words, share picture, parent page/);
  });
});

describe("How To and Help", () => {
  test("the How To topics say the new buttons", () => {
    assert.match(words(POSTS), /\+ New Canvas starts a NEW design: Blank Canvas/);
    assert.match(words(POSTS), /Templates, beside \+ New Canvas, shows IA templates and Your templates/);
    assert.match(words(POSTS), /Keep things where they are[\s\S]*Fit things to the new size/);
    assert.match(words(BRAND), /Media Studio → \+ New Media/);
    assert.match(words(WEB), /open the New page screen/);
    assert.match(words(WEB), /Steps: New page/);
    assert.match(words(WEB), /Search title counts to 60 and the Search description to 160/);
  });

  test("the old buttons are gone from Help", () => {
    const index = read("src/help/helpIndex.json");
    assert.doesNotMatch(index, /Design a flyer|Design a social post|New design asks/);
    assert.match(index, /\+ New Canvas/);
    assert.match(index, /\+ New Media/);
  });
});
