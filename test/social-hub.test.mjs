// test/social-hub.test.mjs — Social Hub and the post builder's round trip to
// the one Design Studio (Brandon, 11 Nov 2026).
//
//   "Social Studio" is renamed Social Hub. It manages posts, the calendar and
//   accounts, and opens the simple post builder. The post builder gets a
//   "Create this with Canvas Studio" button: it opens Canvas Studio at the
//   network's size (square for a feed post, tall for a story or reel) and
//   brings the finished picture back into the post. A photo already in the
//   post gets "Edit in Media Studio" the same way. Creative Studio then holds
//   Canvas Studio and Media Studio only; Social Hub sits under ARION.
//
// Each block goes red when that comes apart:
//   1. the rename: no "Social Studio" left on any screen, help or Ask IDA word;
//   2. the menu: Social Hub sits in Creative Studio (first row), on
//      the same key and address as before; Creative Studio is Canvas Studio and
//      Media Studio, and lands on Canvas Studio;
//   3. the size per network and format (postCanvasSize);
//   4. "Use in this post" attaches the stored picture to THE OPEN POST (the
//      Canvas picture joins it; the Media Studio edit takes the photo's place),
//      drawn by our code and kept in the asset library, never a new post;
//   5. the old "Design a post" door is gone, and the studio wears ARION.
//
// MUTATIONS RUN (edit -> this test -> restore), 11 Nov 2026:
//   M1 postPicture.postCanvasSize: drop the story/reel line                         -> 3 RED
//   M2 SocialComposerModal.takeStudioPicture: replacePicture -> attachPicture         -> 4 "media" RED
//   M3 SubNav: Social Hub row back inside Creative Studio                             -> 2 RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readMenus, readRouterKeys } from "../scripts/gen-help-index.mjs";
import { MOVED_ARION_KEYS } from "../src/arion/arionNavMap.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";
import { PHONE_STOP_PAGES } from "../src/lib/phoneStop.ts";
import { builderProduct } from "../src/lib/builderProduct.ts";
import {
  postCanvasSize, canvasPostSite, photoEditSite, photoSize, attachPicture, replacePicture,
  uploadedPicture, pictureFileName, PHOTO_WIDGET_ID, PHOTO_MAX_SIDE,
} from "../src/design/postPicture.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
/** Comments out: what is left is what reaches a screen (or code). */
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ").replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, " ");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|json)$/.test(name)) out.push(p);
  }
  return out;
}

const ARION = readMenus().arion;
const section = (label) => ARION.groups.find((g) => g.label === label);
const rows = (g) => (g?.items || []).filter((i) => !i.merged);

describe("1. Social Studio is Social Hub on every screen", () => {
  test("no screen, help, tour or Ask IDA word says Social Studio", () => {
    const hits = [];
    for (const f of walk(path.join(ROOT, "src"))) {
      const text = strip(readFileSync(f, "utf8"));
      if (/Social Studio/.test(text)) hits.push(path.relative(ROOT, f));
    }
    assert.deepEqual(hits, []);
    assert.equal(/Social Studio/.test(read("scripts/help-kb-coverage.json").replace(/\(was Social Studio\)/g, "")), false);
  });

  test("the page, the catalog, the phone stop, the help index and the help path say Social Hub", () => {
    assert.match(read("src/pages/myBrand/SocialCalendarPage.tsx"), /const pageTitle = "Social Hub";/);
    assert.equal(SERVICE_CATALOG.find((s) => s.key === "my_brand_calendar").displayName, "Social Hub");
    // PBP-27 (28 Nov 2026): Social Hub opens on a phone, so it is no longer a phone stop page.
    assert.equal(PHONE_STOP_PAGES.my_brand_calendar, undefined);
    const index = JSON.parse(read("src/help/helpIndex.json"));
    const page = index.entries.find((e) => e.id === "my_brand_calendar");
    assert.equal(page.name, "Social Hub");
    assert.deepEqual(page.path, ["Digital Presence", "Creative Studio", "Social Hub"], "inside Creative Studio (11 Nov: nothing on its own under Dashboard)");
    // The old name still finds it.
    assert.ok(page.synonyms.includes("social studio"));
    const howto = read("src/help/howto/creative-studio-posts.ts");
    assert.match(howto, /path: \["Digital Presence", "Creative Studio", "Social Hub"\],/);
    assert.match(howto, /open: \{ label: "Open Social Hub", route: "\/app\/services\/my_brand_calendar" \}/);
  });
});

describe("2. the menu: Social Hub inside Creative Studio (Brandon 11 Nov: nothing on its own under Dashboard)", () => {
  test("Social Hub is the first row of Creative Studio, on the key and address it always had; Dashboard stands alone", () => {
    assert.deepEqual(rows(ARION.groups[0]).map((i) => i.label), ["Dashboard"]);
    const hub = rows(section("Creative Studio"))[0];
    assert.equal(hub.label, "Social Hub");
    assert.equal(hub.key, "my_brand_calendar");
    assert.equal(hub.route, "/app/services/my_brand_calendar");
    // Same address, so nothing to redirect: it is still a page of its own, never moved.
    assert.ok(readRouterKeys().includes("my_brand_calendar"));
    assert.equal(MOVED_ARION_KEYS.my_brand_calendar, undefined);
    // The addresses that already pointed at it still do.
    assert.equal(MOVED_ARION_KEYS.my_brand_social_content, "my_brand_calendar?tab=posts", "Social Content lands on Posts and results (RR-a5.2)");
    assert.equal(MOVED_ARION_KEYS.arion_business_posts, "my_brand_calendar?posts=google");
  });

  test("Creative Studio holds Social Hub, Canvas Studio and Media Studio, and opens on its first row, Social Hub (PBP-55)", () => {
    const cs = section("Creative Studio");
    assert.deepEqual(rows(cs).map((i) => i.label), ["Social Hub", "Canvas Studio", "Media Studio"]);
    assert.equal(cs.landingRoute, "/app/services/my_brand_calendar");
    assert.equal(ARION.groups.filter((g) => g.items.some((i) => i.key === "my_brand_calendar")).length, 1, "one row for Social Hub");
  });
});

describe("3. the size Canvas Studio opens at, per network and format", () => {
  const dims = (s) => `${s.id} ${s.size.width}x${s.size.height}`;
  test("a feed post is square; a story or a reel is tall", () => {
    assert.equal(dims(postCanvasSize("post", ["facebook", "instagram"])), "square 1080x1080");
    assert.equal(dims(postCanvasSize("post", ["instagram"])), "square 1080x1080");
    assert.equal(dims(postCanvasSize("post", ["facebook"])), "square 1080x1080");
    assert.equal(dims(postCanvasSize("post", [])), "square 1080x1080");
    assert.equal(dims(postCanvasSize("story", ["instagram"])), "story 1080x1920");
    assert.equal(dims(postCanvasSize("reel", ["facebook", "instagram"])), "story 1080x1920");
    assert.equal(dims(postCanvasSize("story", [])), "story 1080x1920");
  });
  test("a post only for LinkedIn takes that network's size; a mix stays square; X is dropped (16 Nov 2026) and has no size of its own", () => {
    assert.equal(dims(postCanvasSize("post", ["linkedin"])), "linkedin 1200x627");
    assert.equal(dims(postCanvasSize("post", new Set(["x"]))), "square 1080x1080");
    assert.equal(dims(postCanvasSize("post", ["linkedin", "x"])), "square 1080x1080");
    assert.equal(dims(postCanvasSize("post", ["x", "facebook"])), "square 1080x1080");
  });
  test("the post builder asks with its own Content type and Destinations, and opens Canvas Studio (designhub) at that size", () => {
    const c = read("src/components/myBrand/SocialComposerModal.tsx");
    assert.match(c, /postCanvasSize\(contentType, destinations\)/);
    assert.match(c, /setStudio\(\{ kind: "canvas", size: canvasSize \}\)/);
    const s = read("src/design/ui/PostPictureStudio.tsx");
    assert.match(s, /const mode = media \? "logo" : "designhub";/);
    assert.match(s, /canvasPostSite\(open\.size, name\)/);
  });
  test("the design starts in the post's size, in brand", () => {
    for (const fmt of [["post", ["instagram"]], ["story", []], ["post", ["linkedin"]], ["post", ["x"]]]) {
      const size = postCanvasSize(...fmt);
      const site = canvasPostSite(size, "Bluebird Dental");
      assert.equal(site.pages[0].size.width, size.size.width);
      assert.equal(site.pages[0].size.height, size.size.height);
      assert.equal(site.pages[0].mode, "designhub");
      assert.ok(site.pages[0].sections[0].columns[0].widgets.length > 0);
    }
  });
  test("Edit in Media Studio: the photo fills a Media Studio canvas of its own size (big camera photos are kept to 4096)", () => {
    const site = photoEditSite({ assetId: "A1", url: "https://cdn.example.com/a.jpg", width: 1600, height: 1200 }, "Bluebird Dental");
    const doc = site.pages[0];
    assert.equal(doc.mode, "logo");
    assert.deepEqual([doc.size.width, doc.size.height, doc.size.unit], [1600, 1200, "px"]);
    const w = doc.sections[0].columns[0].widgets;
    assert.equal(w.length, 1);
    assert.equal(w[0].id, PHOTO_WIDGET_ID);
    assert.equal(w[0].type, "image");
    assert.deepEqual(w[0].frame, { x: 0, y: 0, w: 1600, h: 1200 });
    assert.equal(w[0].content.image.src, "https://cdn.example.com/a.jpg");
    assert.equal(w[0].content.image.assetId, "A1");
    assert.deepEqual(photoSize(6000, 4000), { width: PHOTO_MAX_SIDE, height: 2731, unit: "px" });
    assert.deepEqual(photoSize(null, null), { width: 1080, height: 1080, unit: "px" });
  });
});

describe("4. Use in this post attaches to the open post", () => {
  const a = (id) => ({ asset_id: id, url: `https://cdn/${id}.png` });
  test("Canvas Studio's picture joins the post's pictures, after the ones it has, never past the post's limit", () => {
    assert.deepEqual(attachPicture([a("p1")], a("new"), 10).map((x) => x.asset_id), ["p1", "new"]);
    assert.deepEqual(attachPicture([a("p1"), a("p2"), a("p3"), a("p4")], a("new"), 4).map((x) => x.asset_id), ["p1", "p2", "p3", "p4"]);
    assert.deepEqual(attachPicture([a("NEW")], a("new"), 10).map((x) => x.asset_id), ["NEW"], "already on the post (ids differ in case only)");
  });
  test("Media Studio's edit takes the photo's place, in the same spot", () => {
    assert.deepEqual(replacePicture([a("p1"), a("p2"), a("p3")], "p2", a("edited")).map((x) => x.asset_id), ["p1", "edited", "p3"]);
    assert.deepEqual(replacePicture([a("p1")], "gone", a("edited")).map((x) => x.asset_id), ["p1", "edited"], "a photo removed meanwhile: the edit is still added");
  });
  test("the post builder takes the picture into THIS post: no new post, the words and schedule untouched, the studio closed", () => {
    const c = strip(read("src/components/myBrand/SocialComposerModal.tsx"));
    const body = c.slice(c.indexOf("function takeStudioPicture"), c.indexOf("async function openPicker"));
    assert.ok(body.length > 100, "takeStudioPicture is there");
    assert.match(body, /if \(from\?\.kind === "media"\) setAttachedAssets\(\(prev\) => replacePicture\(prev, from\.photo\.assetId, picture\)\);/);
    assert.match(body, /else setAttachedAssets\(\(prev\) => attachPicture\(prev, picture, maxAttachments\)\);/);
    assert.match(body, /setStudio\(null\)/);
    for (const never of [/social\/posts/, /onChanged/, /onClose\(/, /setBodyDefault/, /setPerPlatform/, /setDestinations/, /setSchedule/]) {
      assert.doesNotMatch(body, never, `takeStudioPicture must not touch ${never}`);
    }
    // The studio sits outside the post's modal, and Escape inside it never closes the post.
    assert.match(c, /onClose=\{studio \? \(\) => \{\} : onClose\}/);
    assert.match(c, /\{open && studio && <PostPictureStudio open=\{studio\} onUse=\{takeStudioPicture\} onClose=\{\(\) => setStudio\(null\)\} \/>\}/);
    const tail = c.slice(c.lastIndexOf("</IadmModal>"));
    assert.match(tail, /<PostPictureStudio/, "drawn after the post's modal closes, not inside it");
  });
  test("the buttons: Create this with Canvas Studio beside the picture buttons, Edit in Media Studio on each photo (not a video)", () => {
    const c = read("src/components/myBrand/SocialComposerModal.tsx");
    assert.match(c, /onClick=\{openCanvasStudio\}[\s\S]{0,400}data-tour="social-canvas-create"[\s\S]{0,700}Create this with Canvas Studio\n/);
    assert.match(c, /\{a\.kind !== "video" && a\.url && \(\s*<button[\s\S]{0,200}openMediaStudio\(a\)[\s\S]{0,700}Edit in Media Studio\n/);
  });
  test("the studio's last action is Use in this post: our code draws the PNG and keeps it in the asset library", () => {
    const s = read("src/design/ui/PostPictureStudio.tsx");
    assert.match(s, /export const USE_IN_POST = "Use in this post";/);
    assert.match(s, /applyLabel=\{USE_IN_POST\}/);
    assert.match(s, /rasterize\(compileCanvas\(doc, \{ kit, withBleed: false, measure: browserMeasure\(\) \}\), 1, "image\/png"\)/);
    assert.match(s, /lumen\.post<unknown>\("\/api\/v1\/my-brand\/assets\/upload", \{ data: await blobToDataUrl\(blob\), filename: pictureFileName\(doc\.title\) \}\)/);
    // Never a model call to convert (feedback_ai_writes_content_code_converts), never a post.
    assert.doesNotMatch(strip(s), /ai-draft|askArgus|runAsk|images\/generate|social\/posts/);
    // An edited photo the canvas could not read is never handed back blank.
    assert.match(s, /if \(media && missing\.length\) throw new Error/);
  });
  test("the upload's answer, with or without its envelope", () => {
    assert.deepEqual(uploadedPicture({ data: { assetId: "X1", url: "u", width: 1080, height: 1920 } }), { assetId: "X1", url: "u", width: 1080, height: 1920 });
    assert.deepEqual(uploadedPicture({ asset_id: "X2" }), { assetId: "X2", url: null, width: null, height: null });
    assert.equal(uploadedPicture({ data: {} }), null);
    assert.equal(pictureFileName("Spring sale! 50% off"), "Spring sale 50 off.png");
    assert.equal(pictureFileName(""), "post.png");
  });
});

describe("5. the old door is gone, and the studio wears ARION", () => {
  test("Design a post is folded into the post builder (replace means delete)", () => {
    assert.equal(existsSync(path.join(ROOT, "src/design/ui/SocialPostDoor.tsx")), false);
    const page = read("src/pages/myBrand/SocialCalendarPage.tsx");
    assert.doesNotMatch(page, /SocialPostDoor|social-design-door/);
    assert.match(page, /data-tour="social-new-post"/);
  });
  test("opened from Social Hub, Canvas Studio and Media Studio are ARION's, and so is the post builder", () => {
    assert.equal(builderProduct({ kind: "designhub", pathname: "/app/services/my_brand_calendar" }), "arion");
    assert.equal(builderProduct({ kind: "logo", pathname: "/app/services/my_brand_compose" }), "arion");
    assert.doesNotMatch(read("src/design/ui/PostPictureStudio.tsx"), /product=/, "the page it was opened from decides");
    const c = read("src/components/myBrand/SocialComposerModal.tsx");
    assert.doesNotMatch(c, /product="spark"/);
    assert.match(c, /eyebrow=\{draft \? "SOCIAL MEDIA · DRAFT" : "SOCIAL HUB · POST"\}/);
  });
  test("the tutorials walk the new way: the Tour names it, the Self Guided points at the button", async () => {
    const { ARION_PAGES } = await import("../src/journeys/content/arionPages.ts");
    const e = ARION_PAGES.my_brand_calendar;
    assert.match(e.title, /^Social Hub/);
    assert.ok(e.onPage.some((s) => /Create this with Canvas Studio/.test(s.body) && /Use in this post/.test(s.body)));
    assert.ok(e.doIt.some((s) => s.targetSelector === '[data-tour="social-canvas-create"]'));
    assert.ok(!JSON.stringify(e).includes("social-design-door"));
    const howto = read("src/help/howto/creative-studio-posts.ts");
    assert.match(howto, /press Create this with Canvas Studio\. Canvas Studio opens at the post's size/);
    assert.match(howto, /press Edit in Media Studio on it\. Media Studio opens with the photo on the canvas at its own size/);
  });
  test("on screen: no em dash, no tenant, no credits, no Canva in what this change wrote", () => {
    // The words in quotes (what can reach a screen), not the code around them.
    const quoted = (t) => [...strip(t).matchAll(/"([^"\n]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2]).join("\n");
    const s = quoted(read("src/design/ui/PostPictureStudio.tsx")) + quoted(read("src/design/postPicture.ts"));
    const c = read("src/components/myBrand/SocialComposerModal.tsx");
    const mine = [
      ...c.matchAll(/(Create this with Canvas Studio[^<\n]*|Edit in Media Studio[^<\n]*|Opens [^`]*`)/g),
    ].map((m) => m[0]).join("\n") + s;
    assert.ok(mine.includes("Drawing the picture and keeping it in your Media Library"), "the studio's words are read");
    assert.doesNotMatch(mine, /—|\btenant\b|\bcredits?\b|\bCanva\b/i);
  });
});
