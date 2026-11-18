// test/design-video-self-hosted.test.mjs: the Video widget's Source (15 Nov 2026), Elementor's Video >
// Source: YouTube, Vimeo or Self Hosted. Self hosted plays the site's own .mp4 in a plain <video> with a
// poster picture and an optional captions file; Show the play controls (on), Play on its own, muted (off,
// and never for a visitor who asks for less motion) and Play again when it ends (off).
// A YouTube or Vimeo video (every design made before Source) compiles byte for byte as before: the
// markup below was read from the compiler before the change.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { blankWidget, slotShown } from "../src/design/widgets/types.ts";

const page = (ws, mode = "website") => ({ schema: "ia-design", version: 1, mode, id: "home", title: "Home", theme: { skin: "signal", scheme: "dark", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets: ws }] }] });
const site = (ws, mode) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "dark", preset: "simple" }, header: [], footer: [], pages: [page(ws, mode)] });
const build = (ws) => { const s = site(ws); return compilePage(s.pages[0], { site: s }); };
const email = (ws) => compileEmail(site(ws, "email").pages[0]).html;
const css = (p) => p.criticalCss + p.css;

const YT = { id: "yt", type: "video", content: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Demo" } };
const VM = { id: "vm", type: "video", content: { url: "https://vimeo.com/123456", title: "Tour & more" } };
const SELF = (content = {}) => ({ id: "sh", type: "video", content: { source: "self", file: "/videos/start/01-tour.mp4", poster: { src: "/videos/start/01-tour.jpg", alt: "" }, captions: "/videos/start/01-tour.vtt", title: "A tour", ...content } });

const FACADE = (embed, thumb, label) => `&lt;style&gt;*{margin:0}a{position:absolute;inset:0;display:grid;place-items:center;background:#000 center/cover no-repeat${thumb}}span{width:68px;height:48px;border-radius:12px;background:rgba(0,0,0,.75);display:grid;place-items:center}span::after{content:'';border-left:18px solid #fff;border-top:11px solid transparent;border-bottom:11px solid transparent}&lt;/style&gt;&lt;a href=&quot;${embed}&quot; aria-label=&quot;${label}&quot;&gt;&lt;span&gt;&lt;/span&gt;&lt;/a&gt;`;
const YT_HTML = `<div class="ds-video"><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1" srcdoc="${FACADE("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1", " url(https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg)", "Play Demo")}" title="Demo" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
const VM_HTML = `<div class="ds-video"><iframe src="https://player.vimeo.com/video/123456?autoplay=1" srcdoc="${FACADE("https://player.vimeo.com/video/123456?autoplay=1", "", "Play Tour &amp;amp; more")}" title="Tour &amp; more" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
const AUTOPLAY_JS = 'matchMedia("(prefers-reduced-motion:reduce)").matches;document.querySelectorAll("video[data-ds-autoplay]")';

describe("Video: YouTube and Vimeo are unchanged (snapshot)", () => {
  test("the markup is byte for byte what it was", () => {
    const p = build([YT, VM, { id: "em", type: "video", content: { url: "" } }]);
    assert.ok(p.html.includes(YT_HTML), p.html.match(/<div class="ds-video[^]*?<\/div>/)?.[0]);
    assert.ok(p.html.includes(VM_HTML));
    assert.ok(p.html.includes('<div class="ds-video ds-empty"></div>'));
  });

  test("Source set to YouTube or Vimeo draws the same as no Source", () => {
    assert.equal(build([{ ...YT, content: { ...YT.content, source: "embed" } }]).html, build([YT]).html);
  });

  test("a page without a self hosted video carries none of its CSS or script", () => {
    const p = build([YT, VM]);
    assert.ok(!css(p).includes(".ds-video video"));
    assert.ok(!(p.js ?? "").includes(AUTOPLAY_JS));
    assert.ok(!p.html.includes("<video"));
  });

  test("the email is unchanged: YouTube is its picture with a link, Vimeo a button", () => {
    const e = email([YT, VM]);
    assert.ok(e.includes('<a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"><img src="https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" alt="Play the video: Demo" width="480" height="360"'));
    assert.ok(e.includes("▶ Watch: Tour &amp; more"));
  });
});

describe("Video: Self hosted", () => {
  test("a plain <video> with the source, poster, captions and the default options", () => {
    const p = build([SELF()]);
    const html = '<div class="ds-video"><video controls preload="none" poster="/videos/start/01-tour.jpg" playsinline aria-label="A tour"><source src="/videos/start/01-tour.mp4" type="video/mp4"><track kind="captions" src="/videos/start/01-tour.vtt" srclang="en" label="English" default></video></div>';
    assert.ok(p.html.includes(html), p.html.match(/<div class="ds-video[^]*?<\/div>/)?.[0]);
    assert.ok(css(p).includes(".ds-video video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}"));
    assert.ok(!p.html.includes("<iframe"), "no player from anywhere else");
    assert.ok(!/<script[^>]+src="https?:/.test(p.html), "no outside script");
  });

  test("controls off, loop on, autoplay on (muted, only when motion is allowed)", () => {
    const p = build([SELF({ controls: false, loop: true, autoplay: true })]);
    const v = p.html.match(/<video[^>]*>/)[0];
    assert.equal(v, '<video preload="none" poster="/videos/start/01-tour.jpg" playsinline loop muted data-ds-autoplay aria-label="A tour">');
    assert.ok(!/<video[^>]* autoplay/.test(p.html), "no autoplay attribute: the script decides");
    assert.ok(p.js.includes(AUTOPLAY_JS), "the reduced-motion check ships in the page's own script");
    assert.ok(p.js.includes("if(r){v.controls=true;return;}"), "less motion: it does not start and gets controls");
    assert.ok(!/<script[^>]+src="https?:/.test(p.html), "no outside script");
  });

  // Before it plays, load (15 Nov 2026, Brandon: "can we preload them so they aren't black screen"): Nothing stays
  // the default, so every design made before it compiles byte for byte the same; Its length = preload="metadata".
  test("Before it plays, load: Nothing by default (preload none), Its length = preload metadata, nothing else", () => {
    assert.equal(WIDGETS.video.slots.preload.default, "none");
    assert.deepEqual(WIDGETS.video.slots.preload.choices.map((c) => c.value), ["none", "metadata"]);
    assert.equal(build([SELF({ preload: "none" })]).html, build([SELF()]).html, "Nothing draws exactly what no choice drew");
    const v = build([SELF({ preload: "metadata" })]).html.match(/<video[^>]*>/)[0];
    assert.equal(v, '<video controls preload="metadata" poster="/videos/start/01-tour.jpg" playsinline aria-label="A tour">');
    assert.match(build([SELF({ preload: "auto" })]).html, /<video[^>]* preload="none"/, "an unknown value never loads the whole video");
    assert.ok(!build([YT]).html.includes("preload"), "YouTube and Vimeo do not take it");
  });

  test("autoplay off ships no script", () => {
    assert.ok(!(build([SELF()]).js ?? "").includes(AUTOPLAY_JS));
  });

  test("no captions file = no track; a poster typed as an address works too; words are escaped", () => {
    const p = build([SELF({ captions: "", poster: "/p.jpg", title: 'Tom & "Jerry"' })]);
    assert.ok(!p.html.includes("<track"));
    assert.ok(p.html.includes('poster="/p.jpg"'));
    assert.ok(p.html.includes('aria-label="Tom &amp; &quot;Jerry&quot;"'));
  });

  test("an unsafe address is not written", () => {
    assert.ok(!build([SELF({ file: "javascript:alert(1)" })]).html.includes("javascript:"));
  });

  test("no file yet: the empty box, like an empty address", () => {
    assert.ok(build([SELF({ file: "" })]).html.includes('<div class="ds-video ds-empty"></div>'));
  });

  test("in an email it is the poster picture linking to the file", () => {
    const e = email([SELF()]);
    assert.ok(e.includes('<a href="/videos/start/01-tour.mp4"><img src="/videos/start/01-tour.jpg" alt="Play the video: A tour"'), e);
    assert.ok(e.includes("&#9654; Watch the video"));
    assert.ok(!e.includes("<video"));
    assert.ok(email([SELF({ poster: null })]).includes("▶ Watch: A tour"));
  });
});

describe("Video: the editor shows only the fields for the chosen source", () => {
  const def = WIDGETS.video;
  const shown = (content) => Object.entries(def.slots).filter(([, s]) => slotShown({ id: "v", type: "video", content }, def, s)).map(([k]) => k);

  test("YouTube or Vimeo (the default): the address and the title", () => {
    assert.deepEqual(shown({}), ["source", "url", "title"]);
    assert.deepEqual(shown({ source: "embed" }), ["source", "url", "title"]);
  });

  test("Self hosted: the file, poster, captions and the three options, no address", () => {
    assert.deepEqual(shown({ source: "self" }), ["source", "file", "poster", "captions", "controls", "autoplay", "loop", "preload", "title"]);
  });

  test("the fields are the kinds asked for, with the right defaults", () => {
    assert.equal(def.slots.source.type, "choice");
    assert.deepEqual(def.slots.source.choices.map((c) => c.value), ["embed", "self"]);
    assert.equal(def.slots.source.default, "embed");
    assert.equal(def.slots.poster.type, "image");
    assert.equal(def.slots.controls.default, true);
    assert.equal(def.slots.autoplay.default, false);
    assert.equal(def.slots.loop.default, false);
    assert.equal(blankWidget(def, "n").content.source, "embed");
  });

  test("the words are plain: American spelling, no em dashes, never tenant", () => {
    const words = JSON.stringify(def.slots);
    assert.ok(!words.includes("—"));
    assert.ok(!/tenant/i.test(words));
    assert.ok(!/colour|behaviour/i.test(words));
  });

  test("the Content panel filters its fields through slotShown, and a checkbox shows its default", () => {
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.match(src, /Object\.entries\(def\.slots\)\.filter\(\(\[k, sp\]\) => !\(w\.type === "proposal-block" && k === "kind"\) && slotShown\(w, def, sp\)\)\.map/);
    const slots = readFileSync(new URL("../src/design/ui/SlotEditors.tsx", import.meta.url), "utf8");
    assert.ok(slots.includes("checked={(value ?? spec.default) === true}"), "Show the play controls starts ticked");
  });
});
