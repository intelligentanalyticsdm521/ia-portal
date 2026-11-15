// test/design-ask-argus.test.mjs â€” D-DESIGN-STUDIO-NO-ARGUS-CREATE (6 Nov
// 2026): the Design Studio's top bar has Ask ARGUS again, with the old My
// Brand editor's two actions on its LUMEN calls: Write words (into the
// selected words, or a new Heading) and Make a picture (into the selected
// Image, or a new Image). A plan answer that is not back yet calls nothing.
//
// Unit tests of design/askArgus.ts and source pins of the bar. Not a walk:
// nothing here clicks the builder.
//
// Mutations that turn these red (checked by hand, 6 Nov 2026):
//   Â· the bar button wrapped in {!isCanvas && ...}                 â†’ "the bar has Ask ARGUS in every studio" fails
//   Â· applyWords always adding a heading (selection ignored)        â†’ "words replace the selected Heading" fails
//   Â· applyWords setting a Text widget's body without <p>           â†’ "a Text widget's words are paragraphs" fails
//   Â· applyPicture ignoring the selected Image                      â†’ "the picture goes into the selected Image" fails
//   Â· askGate checking "read" instead of "spend"                    â†’ "an undecided plan calls nothing" fails
//   Â· runAsk calling through on "undecided"                         â†’ "an undecided plan calls nothing" fails
//   Â· the picture call sending n: 1 again (the route reads count)   â†’ "the LUMEN calls" fails
//   Â· askWrite calling askSource.write without runAsk               â†’ "the builder runs every call through the gate" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeSite } from "../src/design/schema.ts";
import * as ops from "../src/design/editOps.ts";
import { applyPicture, applyWords, askGate, currentWords, emailAskSource, lumenAskSource, newWordsType, runAsk, LUMEN_ASK_KEYS, EMAIL_ASK_KEYS } from "../src/design/askArgus.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const THEME = { skin: "signal", scheme: "light", preset: "simple" };
function site(widgets, mode = "website") {
  return normalizeSite({
    schema: "ia-design-site", version: 1, id: "x", name: "X", theme: THEME, header: [], footer: [],
    pages: [{ schema: "ia-design", version: 1, mode, id: "p", title: "P", theme: THEME, ...(mode === "website" ? {} : { size: { name: "square", width: 1080, height: 1080, unit: "px" } }),
      sections: [{ id: "s1", columns: [{ id: "s1-c1", widgets }] }] }],
  });
}
const all = (s) => s.pages[0].sections.flatMap((x) => x.columns.flatMap((c) => c.widgets));
const PIC = { src: "https://cdn.example.com/dog.png", alt: "a dog in a hard hat", width: 1024, height: 1024, origin: "ai", assetId: "abc" };

describe("the bar has Ask IDA in every studio", () => {
  const src = read("src/design/ui/DesignBuilder.tsx");
  test("one Ask IDA button in the top bar, drawn in every mode (Website, Canvas, Media, Social, Email, Documents)", () => {
    const at = src.indexOf('data-testid="ds-ask-argus"');
    assert.ok(at > 0, "the bar's Ask IDA button");
    assert.equal(src.split('data-testid="ds-ask-argus"').length, 2, "exactly one");
    // Straight after the bar's spacer, with no condition around it (a `cond &&` or `? (` would hide it in some mode).
    const spacer = src.lastIndexOf("<span style={{ flex: 1 }} />", at);
    assert.ok(spacer > 0 && at - spacer < 400, "in the top bar, after the spacer");
    // 11 Nov 2026 (walk step 1.6, "ask IDA, needs our branding"): the bar's door is the shared
    // AskIdaButton (the IDA node and "Ask IDA" on IDA Midnight), not a hand-made gold button.
    const between = src.slice(spacer, src.lastIndexOf("<AskIdaButton", at));
    assert.doesNotMatch(between.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /&&|\?\s*\(|\{[a-zA-Z!]/, "nothing decides whether it is drawn");
    assert.match(src.slice(src.lastIndexOf("<AskIdaButton", at), at + 400), /^<AskIdaButton variant="label"[\s\S]*?\} \/>/);
  });

  // 11 Nov 2026: the post builder opens Canvas Studio (designhub) or Media Studio (logo); the Social mode door is gone.
  test("the studios open the Design Builder in website, designhub and logo, and none of them takes the door away", () => {
    const callers = {
      "src/design/ui/MediaStudioNew.tsx": /mode="logo"/,
      "src/design/ui/PostPictureStudio.tsx": /const mode = media \? "logo" : "designhub";[\s\S]*mode=\{mode\}/,
      "src/pages/myBrand/TemplateStudioPage.tsx": /mode=\{builder\.mode\}/,
      "src/arion/pages/website/WebsitePages.tsx": /<DesignBuilder/,
    };
    for (const [f, re] of Object.entries(callers)) {
      const s = read(f);
      assert.match(s, re, f);
      assert.doesNotMatch(s, /askSource=/, `${f} keeps the LUMEN calls (no askSource of its own)`);
    }
    // Email Studio is the one that brings its own: the AI Writer's call.
    assert.match(read("src/design/ui/EmailStudio.tsx"), /askSource=\{askSource\}/);
    assert.match(read("src/design/ui/EmailStudio.tsx"), /emailAskSource\(spark\.post, lumen\.post\)/);
  });

  test("the builder runs every call through the gate, and the dialog holds the keys while it is open", () => {
    assert.match(src, /runAsk\(askGates\.write, \(\) => askSource\.write\(/);
    assert.match(src, /runAsk\(askGates\.picture, \(\) => askSource\.picture\(/);
    // No call outside runAsk: every call is the gated shape (the bar's two, and IDA's blog page guide's Write my heading, 12 Nov 2026).
    const calls = (src.match(/askSource\.(write|picture)\(/g) ?? []).length;
    assert.ok(calls >= 2);
    assert.equal((src.match(/runAsk\(askGates\.(write|picture), \(\) => askSource\.(write|picture)\(/g) ?? []).length, calls, "no call outside runAsk");
    assert.match(src, /const busyDialog = [^;]*askOpen/);
    // The signed-in business's answer, unless the screen brings its own (AI website setup, 6 Nov 2026).
    assert.match(src, /const askFeatures = props\.askFeatures !== undefined \? props\.askFeatures : gate\.features;/);
    assert.match(src, /askGate\(askFeatures, askSource\.keys\.write\)/);
    // Disabled until the plan says yes.
    assert.match(src, /g\.write\.state !== "allowed"/);
    assert.match(src, /g\.picture\.state !== "allowed"/);
  });
});

describe("Write words", () => {
  test("words replace the selected Heading", () => {
    const s = site([{ id: "h1", type: "heading", content: { text: "Old" } }, { id: "t1", type: "text", content: { body: "<p>x</p>" } }]);
    const r = applyWords(s, 0, "h1", "Spring clean-up, booking now", "website");
    assert.equal(r.id, "h1");
    assert.equal(all(r.site).length, 2, "nothing added");
    assert.equal(all(r.site)[0].content.text, "Spring clean-up, booking now");
  });

  test("a Text widget's words are paragraphs, escaped", () => {
    const s = site([{ id: "t1", type: "text", content: { body: "<p>Old words</p>" } }]);
    const r = applyWords(s, 0, "t1", "First <b>part</b>\n\nSecond part", "website");
    assert.equal(all(r.site)[0].content.body, "<p>First &lt;b&gt;part&lt;/b&gt;</p><p>Second part</p>");
    assert.equal(currentWords(all(s)[0]), "Old words");
  });

  test("nothing with words selected: a new Heading where the author is", () => {
    const s = site([{ id: "i1", type: "image", content: {} }]);
    const r = applyWords(s, 0, "i1", "Book your spring clean-up", "website", (x, type) => ops.addWidget(x, 0, type, "i1"));
    const ws = all(r.site);
    assert.deepEqual(ws.map((w) => w.type), ["image", "heading"], "after the selected picture");
    assert.equal(ws[1].id, r.id);
    assert.equal(ws[1].content.text, "Book your spring clean-up");
    assert.equal(all(s).length, 1, "the picture is not replaced");
  });

  test("long words land as a Text block; Media Studio's land as a Text mark", () => {
    assert.equal(newWordsType("website", "one two three"), "heading");
    assert.equal(newWordsType("social", "one two three four five six seven eight nine ten eleven twelve thirteen"), "text");
    assert.equal(newWordsType("logo", "Briarwood"), "text-mark");
    const r = applyWords(site([], "logo"), 0, null, "Briarwood", "logo");
    assert.equal(all(r.site)[0].type, "text-mark");
    assert.equal(all(r.site)[0].content.text, "Briarwood");
  });
});

describe("Make a picture", () => {
  test("the picture goes into the selected Image", () => {
    const s = site([{ id: "i1", type: "image", content: { image: { src: "old.png", alt: "" } } }, { id: "h1", type: "heading", content: { text: "x" } }]);
    const r = applyPicture(s, 0, "i1", PIC);
    assert.equal(r.id, "i1");
    assert.equal(all(r.site).length, 2);
    assert.deepEqual(all(r.site)[0].content.image, PIC);
  });

  test("no Image selected: a new Image, and on a canvas it keeps the picture's shape inside the canvas", () => {
    const s = site([{ id: "h1", type: "heading", content: { text: "x" }, frame: { x: 0, y: 0, w: 400, h: 100 } }], "designhub");
    const add = (x, type) => ops.addWidget(x, 0, type, "h1", { x: 216, y: 475, w: 648, h: 130 });
    const r = applyPicture(s, 0, "h1", PIC, add, { width: 1080, height: 1080 });
    const w = all(r.site).find((x) => x.id === r.id);
    assert.equal(w.type, "image");
    assert.deepEqual(w.content.image, PIC);
    assert.equal(all(r.site).find((x) => x.id === "h1").content.text, "x", "the heading is left alone");
    assert.deepEqual([w.frame.w, w.frame.h], [648, 648], "square, like the picture");
    assert.ok(w.frame.y >= 0 && w.frame.y + w.frame.h <= 1080, "inside the canvas");
  });
});

describe("the plan gate: an undecided plan calls nothing", () => {
  const allowed = { allowed: true, reason: "", needs: null, product: "my_brand", min_tier: null, addon: null, kind: "feature" };
  test("no answer yet, or no row for the key, holds both actions", async () => {
    for (const features of [null, {}, { my_brand_write_assist: { ...allowed, allowed: null } }]) {
      const g = askGate(features, LUMEN_ASK_KEYS.write);
      assert.equal(g.state, "undecided");
      let called = 0;
      const r = await runAsk(g, async () => { called++; return ["x"]; });
      assert.equal(called, 0, "the API is not called");
      assert.equal(r.ok, false);
      assert.match(r.why, /Nothing was charged/);
    }
  });

  test("a refusal names the plan and calls nothing; a yes calls once", async () => {
    const locked = askGate({ my_brand_image_studio: { ...allowed, allowed: false, needs: "My Brand Pro" } }, LUMEN_ASK_KEYS.picture);
    assert.deepEqual(locked, { state: "locked", key: "my_brand_image_studio", needs: "My Brand Pro" });
    let called = 0;
    const no = await runAsk(locked, async () => { called++; });
    assert.equal(called, 0);
    assert.match(no.why, /My Brand Pro/);
    const yes = askGate({ my_brand_image_studio: allowed }, LUMEN_ASK_KEYS.picture);
    const r = await runAsk(yes, async () => { called++; return 1; });
    assert.deepEqual(r, { ok: true, value: 1 });
    assert.equal(called, 1);
    // Email: both of the AI Writer's keys must say yes.
    assert.equal(askGate({ spark_ai_writer: allowed }, EMAIL_ASK_KEYS.write).state, "undecided");
    assert.equal(askGate({ spark_ai_writer: allowed, ai_features: { ...allowed, allowed: false, needs: "SPARK Pro" } }, EMAIL_ASK_KEYS.write).state, "locked");
  });
});

describe("the calls", () => {
  test("the LUMEN calls: the old editor's write, and ONE picture (count: 1)", async () => {
    const sent = [];
    const post = async (p, body) => { sent.push([p, body]); return p.endsWith("/write") ? { options: ["A", " B ", ""] } : { assets: [{ assetId: "ABC", url: "https://x/y.png" }] }; };
    const src = lumenAskSource(post);
    // Words are my_brand_write_assist (Standard), split from Canvas Studio's Pro key on 6 Nov 2026.
    assert.deepEqual(src.keys, { write: ["my_brand_write_assist"], picture: ["my_brand_image_studio"] });
    assert.deepEqual(await src.write(" headline ", "Old words"), ["A", "B"]);
    const img = await src.picture("a dog in a hard hat");
    assert.deepEqual(sent, [
      ["/api/v1/my-brand/designs/assist/write", { prompt: "headline", current_text: "Old words" }],
      ["/api/v1/my-brand/image-studio/generate", { prompt: "a dog in a hard hat", count: 1, size: "1024x1024" }],
    ]);
    assert.deepEqual(img, { src: "https://x/y.png", alt: "a dog in a hard hat", width: 1024, height: 1024, origin: "ai", assetId: "abc" });
  });

  test("Email Studio writes with the AI Writer's draft call", async () => {
    const sent = [];
    const spark = async (p, body) => { sent.push([p, body]); return { data: { content: "Fresh words", credits_charged: 1 } }; };
    const src = emailAskSource(spark, async () => ({}));
    assert.deepEqual(await src.write("a welcome", null), ["Fresh words"]);
    assert.equal(sent[0][1].feature, "spark_ai_writer");
    assert.equal(sent[0][1].prompt, "a welcome");
  });
});

describe("Gate B: the tutorials say Ask IDA", () => {
  test("Website, Canvas, Media and Social post: the Tour and the Self Guided each have it", async () => {
    const { ARION_PAGES } = await import("../src/journeys/content/arionPages.ts");
    for (const key of ["arion_website_pages", "my_brand_templates", "my_brand_assets", "my_brand_calendar"]) {
      const e = ARION_PAGES[key];
      assert.ok((e.onPage ?? []).some((s) => /Ask IDA/.test(s.body)), `${key}: Tour`);
      assert.ok((e.doIt ?? []).some((s) => /Ask IDA/.test(s.body)), `${key}: Self Guided`);
    }
    // The studio steps point at the bar button itself.
    for (const key of ["arion_website_pages", "my_brand_templates", "my_brand_assets"]) {
      assert.ok(ARION_PAGES[key].doIt.some((s) => s.targetSelector === '[data-tour="ds-ask-argus"]'), key);
    }
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /data-tour="ds-ask-argus"/);
    // 11 Nov 2026: the post's picture is made from inside the post builder (Create this with Canvas Studio).
    assert.ok(ARION_PAGES.my_brand_calendar.doIt.some((s) => s.targetSelector === '[data-tour="social-canvas-create"]' && /Ask IDA/.test(s.body)));
    assert.match(read("src/components/myBrand/SocialComposerModal.tsx"), /data-tour="social-canvas-create"/);
  });

  test("the How To topics and the help index say it", () => {
    for (const f of ["src/help/howto/design-studio-web-page.ts", "src/help/howto/creative-studio-posts.ts", "src/help/howto/business-profile-brand-kit.ts"]) {
      assert.match(read(f), /Ask IDA[^"]*(Write words|writes words)/, f);
    }
    assert.match(read("src/help/howto/creative-studio-posts.ts"), /Ask IDA, in the top bar of Canvas Studio's canvas \(and of the post builder's Create this with Canvas Studio and Edit in Media Studio\)/);
    // The help index carries each topic's title, path and asks (rebuilt; the topics' asks are at the cap of 14).
    const index = JSON.parse(read("src/help/helpIndex.json"));
    assert.ok(JSON.stringify(index).includes("Build a web page in Website Studio"));
  });
});
