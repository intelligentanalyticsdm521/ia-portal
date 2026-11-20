// test/needs-you-reel-slides.test.mjs - the Needs you card for an IDA-made social draft shows the reel as a
// playable video and the carousel as a swipeable strip (20 Nov 2026), through the SAME components Social
// Hub > Drafts uses (src/components/social/SocialMedia.tsx). The Ask IDA chat's draft card draws the same
// DraftPreview, so it gets them too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { draftView } from "../src/lib/draftPreview.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      export { DraftPreview } from "./src/components/argus/team/DraftPreview.tsx";
      export { ReelPlayer, CarouselStrip } from "./src/components/social/SocialMedia.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(C, props));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"' },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const brand = { name: "Cold Start Test Co", logoUrl: null };
const VIDEO = "https://arion.example/public/content-image/d4444444-4444-4444-8444-444444444444/abc.mp4";
const SLIDES = [1, 2, 3].map((n) => `https://arion.example/public/content-image/d4444444-4444-4444-8444-444444444444/slide-${n}-abc.png`);
const draw = (detail) => ui.render(ui.DraftPreview, { kind: "social", view: draftView({ id: "x", detail }), brand });

test("draftView reads the reel's address and screens and the carousel's slides, and nothing unsafe", () => {
  const v = draftView({ id: "r", detail: { title: "R", video_url: VIDEO, reel_screens: ["One", " ", "Two"], slide_urls: [...SLIDES, "javascript:alert(1)", "http://insecure/x.png"] } });
  assert.equal(v.videoUrl, VIDEO);
  assert.deepEqual(v.reelScreens, ["One", "Two"]);
  assert.deepEqual(v.slideUrls, SLIDES);
  const none = draftView({ id: "p", detail: { title: "P" } });
  assert.equal(none.videoUrl, null);
  assert.deepEqual(none.slideUrls, []);
  assert.deepEqual(none.reelScreens, []);
});

test("a reel on the Needs you card is a playable video, in each channel's mockup", () => {
  const html = draw({ title: "Render proof: reel", video_url: VIDEO, reel_screens: ["One"], captions: { instagram: "ig words", facebook: "fb words" }, channels: ["instagram", "facebook"] });
  assert.match(html, /data-mockup-reel/);
  assert.match(html, /<video[^>]*playsInline/i);
  assert.ok(html.includes(`src="${VIDEO}"`));
  assert.match(html, /data-mockup="instagram"/);
  assert.doesNotMatch(html, /No picture yet/);
});

test("a reel with no MP4 yet shows its screens' words, not an empty picture", () => {
  const html = draw({ title: "R", reel_screens: ["Screen one words"], captions: { instagram: "x" }, channels: ["instagram"] });
  assert.match(html, /data-draft-screens-preview/);
  assert.ok(html.includes("Screen one words"));
});

test("a carousel on the Needs you card shows every slide as a strip with Next and a count", () => {
  const html = draw({ title: "Render proof: carousel", slide_urls: SLIDES, captions: { instagram: "ig" }, channels: ["instagram"] });
  assert.match(html, /data-carousel-strip/);
  assert.equal((html.match(/data-carousel-slide/g) || []).length, 3);
  assert.match(html, /data-carousel-next/);
  assert.match(html, /Slide 1 of 3/);
  assert.doesNotMatch(html, /No picture yet/);
});

test("a plain post keeps its one picture and gets no player or strip", () => {
  const html = draw({ title: "Card", featured_image_url: "https://arion.example/p.jpg", captions: { facebook: "x" }, channels: ["facebook"] });
  assert.match(html, /data-picture-ratio/);
  assert.doesNotMatch(html, /<video|data-carousel-strip/);
});

test("Social Hub > Drafts and the Needs you card share one reel player and the chat card draws the same DraftPreview", () => {
  const hub = read("src/components/myBrand/SocialDraftsTab.tsx");
  assert.match(hub, /from "\.\.\/social\/SocialMedia"/);
  assert.doesNotMatch(hub, /<video/);
  assert.match(read("src/components/argus/team/DraftPreview.tsx"), /from "\.\.\/\.\.\/social\/SocialMedia"/);
  assert.match(read("src/components/argus/ChatDraftPreview.tsx"), /<DraftPreview/);
});
