// test/infographic-templates.test.mjs - the infographic family (Brandon 7 Dec 2026: "A simple background picture with
// like 1-2 sentence that have like a fun design or that switch the sentences... either a actual graph or a background
// picture."; approved mockup reviews/ia-infographics). The Portal's half: the four looks from the ONE generator
// (tldrDeck), 4:5, 8 seconds, the fields' guards (a chart only from a number WITH its source), the moves (swap,
// marker, ring and number, bars), the picker's chip and the render page's outputs. Rendered for real (MP4 + PNG) in
// headless Chromium by the build report, not here.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { INFO_IDS, INFO_TEMPLATES, INFO_PLACEHOLDERS, TLDR_IDS, tldrDeck } from "../src/design/samples/tldrTemplates.ts";
import { cleanInfoFields, markIn, photoOf, INFO_LIMITS, INFO_SECONDS } from "../src/design/samples/tldrParts.ts";
import { wordsOf, fitLines, textRuns, estimateWidth, designPages } from "../src/design/samples/infographicPages.ts";
import { layOf } from "../src/design/samples/tldrParts.ts";
import { IA_CANVAS_TEMPLATES } from "../src/design/samples/canvasTemplates.ts";
import { CANVAS_CATEGORIES } from "../src/design/studioTemplates.ts";
import { motionState, motionOf, VIDEO_SIZES } from "../src/design/animate.ts";
import { compileCanvas } from "../src/design/canvas.ts";
import { chartMarks } from "../src/design/chart.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const widgets = (d) => d.sections[0].columns[0].widgets;
const PHOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const SWAP = { tag: "Tuesday Insight", first: "Gut calls feel fast.", second: "Three numbers, checked weekly, are faster.", mark: "faster", photo: PHOTO };
const MARKER = { tag: "Tuesday Insight", line: "Stop guessing. Start counting.", mark: "counting", photo: PHOTO };
const RING = { tag: "Tuesday Insight", value: "58", caption: "of companies base at least half their decisions on gut feel", headline: "Be in the other 42%.", mark: "42%", source: "BARC research panel" };
const BARS = { tag: "Tuesday Insight", headline: "How companies really decide", mark: "really", rows: [{ label: "Half or more on gut feel", value: "58" }, { label: "Mostly on data", value: "42" }], suffix: "%", source: "BARC research panel" };
// 10 Dec 2026 (IDA voice phase 2; Brandon: "sleek modern designs, infographic style"): the photo card, a picture inset in a designed frame.
const CARD = { design: "editorial", tag: "Tuesday Insight", headline: "Three numbers, checked weekly, beat a gut call.", mark: "weekly", points: ["Pick three numbers", "Check them weekly", "Act on the change"], photo: PHOTO };
const FIELDS = { "ia-info-photo-swap": SWAP, "ia-info-photo-marker": MARKER, "ia-info-chart-ring": RING, "ia-info-chart-bars": BARS, "ia-info-design": CARD };
const deck = (id, f = FIELDS[id], o = {}) => tldrDeck(id, f, { format: "portrait", business: "Acme", ...o });

describe("the family", () => {
  test("five looks (the photo card added 10 Dec 2026), apart from the seven TLDR templates (which stay)", () => {
    assert.deepEqual([...INFO_IDS], ["ia-info-photo-swap", "ia-info-photo-marker", "ia-info-chart-ring", "ia-info-chart-bars", "ia-info-design"]);
    assert.equal(TLDR_IDS.length, 7);
    for (const id of TLDR_IDS) assert.ok(IA_CANVAS_TEMPLATES.some((t) => t.id === id), `${id} is still in the picker`);
  });
  test("each is one 4:5 frame, 8 seconds (the ask: 5 to 10)", () => {
    for (const id of INFO_IDS) {
      const d = deck(id);
      assert.ok(d, id);
      assert.equal(d.seconds, INFO_SECONDS);
      assert.ok(d.seconds >= 5 && d.seconds <= 10);
      for (const p of d.pages) { assert.equal(p.size.width, 1080); assert.equal(p.size.height, 1350); }
      assert.equal(d.slides.length, 0, "never a carousel");
    }
  });
  test("it draws at square and story too", () => {
    for (const id of INFO_IDS) for (const [format, h] of [["square", 1080], ["story", 1920]]) assert.equal(deck(id, FIELDS[id], { format }).pages[0].size.height, h);
  });
  test("every page compiles to an SVG, still and moving", () => {
    for (const id of INFO_IDS) {
      const d = deck(id);
      for (const p of [...d.pages, ...(d.stillDoc ? [d.stillDoc] : [])]) {
        assert.match(compileCanvas(p, { withBleed: false }).svg, /^<svg/);
        assert.match(compileCanvas(p, { withBleed: false, motion: { t: 1, length: 4 } }).svg, /^<svg/);
      }
    }
  });
});

describe("fields", () => {
  test("GUARD a chart with no source is not drawn (ring and bars)", () => {
    assert.equal(cleanInfoFields("ia-info-chart-ring", { ...RING, source: "" }).fields, null);
    assert.equal(cleanInfoFields("ia-info-chart-bars", { ...BARS, source: "" }).fields, null);
    assert.equal(deck("ia-info-chart-ring", { ...RING, source: " " }), null);
  });
  test("GUARD a chart with no real number is not drawn", () => {
    assert.equal(cleanInfoFields("ia-info-chart-ring", { ...RING, value: "many" }).fields, null);
    assert.equal(cleanInfoFields("ia-info-chart-bars", { ...BARS, rows: [{ label: "a", value: "58" }, { label: "b", value: "lots" }] }).fields, null);
  });
  test("a ring is a share out of 100", () => {
    assert.equal(cleanInfoFields("ia-info-chart-ring", { ...RING, value: "140" }).fields, null);
    assert.ok(cleanInfoFields("ia-info-chart-ring", RING).fields);
  });
  test("sentences are held to their word limits", () => {
    const long = Array.from({ length: 20 }, (_, i) => `w${i}`).join(" ");
    const r = cleanInfoFields("ia-info-photo-swap", { first: long, second: long });
    assert.equal(r.fields.first.split(" ").length, INFO_LIMITS.sentence);
    assert.ok(r.problems.length >= 2);
    assert.equal(cleanInfoFields("ia-info-photo-marker", { line: long }).fields.line.split(" ").length, INFO_LIMITS.line);
    assert.equal(cleanInfoFields("ia-info-chart-bars", { ...BARS, rows: Array.from({ length: 9 }, (_, i) => ({ label: `l${i}`, value: String(i + 1) })) }).fields.rows.length, INFO_LIMITS.maxBars);
  });
  test("two sentences are needed to swap", () => assert.equal(cleanInfoFields("ia-info-photo-swap", { first: "One." }).fields, null));
  test("a marked word is kept only when it is in the sentence", () => {
    assert.equal(markIn("counting", "Stop guessing. Start counting."), "counting");
    assert.equal(markIn("winning", "Stop guessing. Start counting."), "");
    assert.equal(cleanInfoFields("ia-info-photo-swap", { ...SWAP, mark: "slower" }).fields.mark, undefined);
  });
  test("a picture is a data picture or an https address, nothing else", () => {
    assert.equal(photoOf(PHOTO), PHOTO);
    assert.equal(photoOf("https://example.org/a.jpg"), "https://example.org/a.jpg");
    assert.equal(photoOf("javascript:alert(1)"), undefined);
    assert.equal(photoOf("http://example.org/a.jpg"), undefined);
  });
});

describe("the looks", () => {
  test("words: the marked word is found, lines fit, runs sit side by side", () => {
    const ws = wordsOf("Three numbers, checked weekly, are faster.", "faster");
    assert.deepEqual(ws.filter((w) => w.marked).map((w) => w.text), ["faster."]);
    const fit = fitLines([ws], 929, 4, 104, 64, estimateWidth);
    assert.ok(fit.lines.length <= 4);
    assert.equal(fit.lines.flat().map((w) => w.text).join(" "), "Three numbers, checked weekly, are faster.");
    const runs = textRuns("t", fit.lines, 76, 216, fit.size, "@white", "@brand-accent", estimateWidth, () => undefined);
    assert.equal(runs.marks.length, 1);
    const marked = runs.widgets.find((w) => w.content.text === "faster.");
    assert.equal(marked.style.base.color, "@brand-accent");
    // (textRuns takes the color it is given; the looks pass the brand's second color.)
    for (const w of runs.widgets) assert.ok(w.frame.x >= 76 && w.frame.x + estimateWidth(w.content.text, fit.size, 800) <= 76 + 929 + 1, `${w.content.text} inside the margins`);
  });
  test("swap: two pages over the same drifting picture, the first sentence leaves, the second dissolves in; the still has both", () => {
    const d = deck("ia-info-photo-swap");
    assert.equal(d.pages.length, 2);
    assert.equal(d.pages[1].ext.motion.move, "dissolve");
    const [a, b] = d.pages.map(widgets);
    const bg = (ws) => ws.find((w) => w.type === "image");
    assert.equal(bg(a).content.image.src, PHOTO);
    assert.deepEqual(bg(a).frame.anim.drift, [1.04, 1.08]);
    assert.deepEqual(bg(b).frame.anim.drift, [1.08, 1.12], "the zoom carries on where the first page left it");
    const said = (ws) => ws.filter((w) => w.type === "heading").map((w) => w.content.text).join(" ");
    assert.equal(said(a), "Gut calls feel fast.");
    assert.equal(said(b), "Three numbers, checked weekly, are faster.");
    assert.ok(a.filter((w) => w.type === "heading").every((w) => w.frame.anim.in === "rise" && w.frame.anim.out === "fade"));
    assert.ok(d.stillDoc, "a still of its own");
    assert.equal(said(widgets(d.stillDoc)), "Gut calls feel fast. Three numbers, checked weekly, are faster.");
    assert.ok(widgets(d.stillDoc).every((w) => !w.frame.anim), "the still does not move");
  });
  test("marker: one page, the marker swipes in under the key word after the words, behind them", () => {
    const d = deck("ia-info-photo-marker");
    assert.equal(d.pages.length, 1);
    const ws = widgets(d.pages[0]);
    const mk = ws.find((w) => /-mk0$/.test(w.id));
    const word = ws.find((w) => w.type === "heading" && w.content.text === "counting.");
    assert.ok(mk && word);
    assert.equal(mk.frame.anim.in, "wipe");
    assert.ok(mk.frame.anim.after > word.frame.anim.after, "the marker comes after its word");
    assert.ok(ws.indexOf(mk) < ws.indexOf(word), "the marker is painted under the word");
    assert.ok(mk.frame.x <= word.frame.x && mk.frame.y > word.frame.y && mk.frame.y < word.frame.y + word.frame.h, "under the word");
    // Each sentence starts its own line.
    const ys = [...new Set(ws.filter((w) => w.type === "heading").map((w) => w.frame.y))];
    assert.equal(ys.length, 2);
  });
  test("marker: with no marked word named, the last word is marked", () => {
    const ws = widgets(deck("ia-info-photo-marker", { line: "Know your numbers." }).pages[0]);
    assert.equal(ws.filter((w) => /-mk\d$/.test(w.id)).length, 1);
  });
  test("no picture: the brand's own color behind the words (never an empty picture)", () => {
    const d = deck("ia-info-photo-marker", { ...MARKER, photo: undefined });
    assert.equal(widgets(d.pages[0]).some((w) => w.type === "image"), false);
    assert.equal(d.pages[0].sections[0].style.base.background, "@action");
  });
  test("ring: a bare ring that grows to the number while the number counts up, with its source", () => {
    const ws = widgets(deck("ia-info-chart-ring").pages[0]);
    const ring = ws.find((w) => w.type === "chart");
    assert.equal(ring.options.kind, "progress");
    assert.equal(ring.options.bare, true);
    assert.equal(ring.content.rows[0].value, "58");
    assert.equal(ring.frame.anim.in, "grow");
    const num = ws.find((w) => w.type === "heading" && w.content.text === "58%");
    assert.equal(num.frame.anim.in, "count");
    assert.ok(ws.some((w) => w.type === "text" && /Source: BARC research panel/.test(w.content.body)));
    assert.ok(ws.some((w) => w.type === "heading" && w.content.text === "42%." && w.style.base.color === "@secondary"), "the marked word takes the brand's second color");
  });
  test("a bare ring draws no number inside and fills by its share", () => {
    const paint = (what, c) => `${what}="${c}"`;
    const svg = (grow) => chartMarks({ kind: "progress", rows: [{ label: "", value: 58, color: "@a" }], w: 500, h: 500, paint, font: "x", esc: (s) => s, bare: true, ...(grow === undefined ? {} : { grow }) });
    assert.equal(/<text/.test(svg()), false);
    assert.match(chartMarks({ kind: "progress", rows: [{ label: "", value: 58 }], w: 500, h: 500, paint, font: "x", esc: (s) => s }), /<text/, "the ordinary progress ring keeps its number");
    const dash = (s) => Number(/stroke-dasharray="([\d.]+)/.exec(s.split("<circle")[2])[1]);
    assert.ok(dash(svg(0.5)) < dash(svg()) && dash(svg(0.5)) > 0);
  });
  test("bars: every bar's width is its real share, the first in the accent, each grows and counts", () => {
    const ws = widgets(deck("ia-info-chart-bars").pages[0]);
    const fill = (i) => ws.find((w) => new RegExp(`-b${i}-f$`).test(w.id));
    const track = ws.find((w) => /-b0-t$/.test(w.id));
    assert.equal(fill(0).frame.w, Math.round(track.frame.w * 0.58));
    assert.equal(fill(1).frame.w, Math.round(track.frame.w * 0.42));
    assert.equal(fill(0).options.fill, "@secondary");
    assert.equal(fill(0).frame.anim.in, "wipe");
    assert.ok(ws.some((w) => /-b0-v$/.test(w.id) && /58%/.test(w.content.body) && w.frame.anim.in === "count"));
    // Not shares out of 100: against the largest bar.
    const w2 = widgets(deck("ia-info-chart-bars", { ...BARS, suffix: "", rows: [{ label: "This year", value: "1,250" }, { label: "Last year", value: "625" }] }).pages[0]);
    const f = (i) => w2.find((w) => new RegExp(`-b${i}-f$`).test(w.id)).frame.w;
    assert.equal(f(1), Math.round(f(0) / 2));
  });
  test("bars: four fit above the source", () => {
    const rows = [1, 2, 3, 4].map((n) => ({ label: `Row ${n}`, value: String(n * 20) }));
    const ws = widgets(deck("ia-info-chart-bars", { ...BARS, rows }).pages[0]);
    const src = ws.find((w) => /-src$/.test(w.id));
    const last = ws.find((w) => /-b3-t$/.test(w.id));
    assert.ok(last.frame.y + last.frame.h <= src.frame.y, "the last bar ends above the source line");
  });
  test("the logo is small, bottom left, all white over a picture; the name stands in when there is no logo", () => {
    const logo = (id, o) => widgets(deck(id, FIELDS[id], o).pages[0]).find((w) => w.type === "site-logo");
    assert.equal(logo("ia-info-photo-marker").ext.oneColor, "#ffffff");
    assert.equal(logo("ia-info-chart-ring").ext, undefined);
    assert.ok(logo("ia-info-chart-ring").frame.w <= 1080 * 0.42 && logo("ia-info-chart-ring").frame.y > 1350 * 0.8);
    const ws = widgets(deck("ia-info-chart-bars", BARS, { logo: false }).pages[0]);
    assert.equal(ws.some((w) => w.type === "site-logo"), false);
    assert.ok(ws.some((w) => /-brand$/.test(w.id) && /Acme/.test(w.content.body)));
  });
});

describe("the engine's new pieces", () => {
  test("drift: a slow zoom across the whole page, kept only inside its limits", () => {
    const box = { width: 1080, height: 1350 };
    assert.deepEqual(motionOf({ x: 0, y: 0, w: 1, h: 1, anim: { drift: [1.04, 1.12] } }), { drift: [1.04, 1.12] });
    assert.equal(motionOf({ x: 0, y: 0, w: 1, h: 1, anim: { drift: [1, 9] } }), null);
    assert.equal(motionState({ drift: [1.04, 1.12] }, 0, 8, box).scale, 1.04);
    assert.ok(Math.abs(motionState({ drift: [1.04, 1.12] }, 4, 8, box).scale - 1.08) < 1e-9);
    assert.ok(Math.abs(motionState({ drift: [1.04, 1.12] }, 8, 8, box).scale - 1.12) < 1e-9);
    assert.equal(motionState({ in: "fade" }, 4, 8, box).scale, 1, "nothing else drifts");
  });
  test("a 4:5 video size exists (the feed post that moves)", () => {
    const p = VIDEO_SIZES.find((s) => s.id === "portrait");
    assert.deepEqual([p.width, p.height], [1080, 1350]);
  });
  test("a logo can sit at the left of its box", () => {
    const d = deck("ia-info-chart-ring");
    const svg = compileCanvas(d.pages[0], { withBleed: false, kit: { colours: { primary: "#0C4A60", secondary: "#EF6C33", accent: "#2D9CDB", text: "#111827", background: "#FFFFFF" }, fonts: { heading: "Inter", body: "Inter", catalog: [] }, logo_url: "https://example.org/logo.png", updated_at: null } }).svg;
    assert.match(svg, /preserveAspectRatio="xMinYMid meet"/);
    assert.match(svg, /#EF6C33/i, "the highlight is the business's own second color (the approved mockup's orange for this kit)");
    assert.doesNotMatch(svg, /#2D9CDB/i);
  });
});

describe("the logo keeps its own shape", () => {
  const box = (o) => widgets(deck("ia-info-photo-marker", MARKER, o).pages[0]).find((w) => w.type === "site-logo").frame;
  test("a square mark is a small square at the left edge; a wide wordmark takes the width; unknown keeps the wide box", () => {
    const sq = box({ logoAspect: 1 });
    assert.equal(sq.w, sq.h);
    assert.equal(sq.x, Math.round(1080 * 0.07));
    assert.ok(sq.h <= 108);
    const wide = box({ logoAspect: 6 });
    assert.equal(wide.w, Math.round(1080 * 0.42));
    assert.equal(wide.h, Math.round(wide.w / 6));
    assert.equal(wide.y + wide.h, sq.y + sq.h, "both sit on the same bottom line");
    assert.equal(box({}).w, Math.round(1080 * 0.42));
  });
  test("an SVG logo's shape is read from its own viewBox", async () => {
    const { svgAspect } = await import("../src/render/socialRender.ts");
    assert.equal(svgAspect('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100"><g/></svg>'), 4);
    assert.equal(svgAspect('<svg width="64px" height="64"></svg>'), 1);
    assert.equal(svgAspect("<svg></svg>"), null);
  });
});

describe("Canvas Studio and the render page", () => {
  test("the five looks are in the picker under the Infographics chip, as 4:5 posts", () => {
    assert.ok(CANVAS_CATEGORIES.includes("Infographics"));
    assert.equal(INFO_TEMPLATES.length, 5);
    for (const t of INFO_TEMPLATES) {
      assert.ok(IA_CANVAS_TEMPLATES.some((x) => x.id === t.id), t.id);
      assert.deepEqual(t.categories, ["Infographics", "Posts"]);
      const site = t.site("Acme");
      assert.equal(site.pages[0].size.height, 1350);
    }
    assert.ok(Object.keys(INFO_PLACEHOLDERS).length === 5);
  });
  test("the render page makes the picture (post.png) and the 4:5 loop (loop.mp4) in one job", () => {
    const src = read("src/render/socialRender.ts");
    assert.match(src, /isInfoId\(job\.template_id\)\) return infoRender\(job\)/);
    assert.match(src, /name: "post\.png"/);
    assert.match(src, /name: "loop\.mp4"/);
    assert.match(src, /size: "portrait"/);
  });
});

describe("the post style where owners see their social preferences (Social Hub > Plan) and its tutorials", () => {
  test("the Plan tab shows the Post style line from arion-api; it is left out when it cannot be read", async () => {
    const { readPostStyle, SOCIAL_WEEK_PATHS, POST_STYLE_LABEL, POST_STYLE_CHANGE } = await import("../src/lib/socialHub.ts");
    assert.equal(SOCIAL_WEEK_PATHS.style, "/arion/social-style");
    assert.deepEqual(readPostStyle({ data: { style: "infographic", words: " Infographics: one picture. ", from: "setting" } }), { style: "infographic", words: "Infographics: one picture.", from: "setting" });
    assert.equal(readPostStyle({ style: "tldr", words: "The TLDR set." }).from, "default");
    assert.equal(readPostStyle({ data: { style: "carousel", words: "x" } }), null);
    assert.equal(readPostStyle(null), null);
    assert.equal(POST_STYLE_LABEL, "Post style");
    assert.match(POST_STYLE_CHANGE, /Pictures section/);
    const tab = read("src/components/myBrand/SocialPlanTab.tsx");
    assert.match(tab, /data-tour="social-post-style"/);
    assert.match(tab, /\{style && \(/, "no line when the style was not read");
    assert.match(tab, /try \{ setStyle\(await api\.socialStyle\(\)\); \} catch \{ setStyle\(null\); \}/, "a failed read never hides the plan");
    assert.match(read("src/hooks/useAgentKnowledge.ts"), /readPostStyle\(await getArionSocialStyle\(/);
  });
  test("How To, Tour and Self Guided say what the posts look like, where the picture comes from and when a chart is drawn", async () => {
    const { TOPIC } = await import("../src/help/howto/plan-your-social-media.ts");
    const sec = TOPIC.sections.find((s) => s.heading === "What your posts look like: infographics");
    assert.ok(sec, "the How To has the section");
    const text = sec.text.join(" ");
    for (const w of ["one or two short bold sentences", "about 8 seconds", "Media Library", "no words, no logos and no recognizable faces", "AI pictures: no", "real number that has its source", "never makes a number up", "not the caption", "Post style: TLDR"]) assert.ok(text.includes(w), w);
    assert.equal(TOPIC.updated, "2026-12-12"); // 12 Dec IDA launch knowledge pass touched this How To
    assert.ok(TOPIC.asks.includes("what do my social posts look like"));
    const studio = read("src/help/howto/creative-studio-posts.ts");
    assert.match(studio, /Steps: start from an Infographics template/);
    assert.match(studio, /Portrait post 1080 x 1350/);
    const journey = read("src/journeys/content/socialPlan.ts");
    assert.match(journey, /data-tour="social-post-style"/);
    assert.match(journey, /Post style: what your posts look like/);
    assert.match(journey, /whenMissing: "The Post style line shows under your plan\. Press Next\."/);
    const index = read("src/help/helpIndex.json");
    assert.match(index, /what do my social posts look like/, "the help index was rebuilt");
  });
});

// IDA voice phase 2 (10 Dec 2026), after IA's own visual round: "The styles didn't really change between the 5 slides
// ... I don't really want to get pigeon holed into a style". ia-info-design draws five WHOLE designs: each a different
// layout family, light or dark, colour use and mood, never one frame with a different picture.
test("ia-info-design: five designs that differ in ground, layout family and colour use; picture, diagram or words", () => {
  const c = { l: layOf("portrait"), business: "Your Business", widthOf: estimateWidth, logo: false, logoAspect: null };
  const one = (design, visual = "photo") => designPages(c, { ...CARD, design, visual })[0];
  // What fills the page: its colour, or the overlay design's edge-to-edge picture.
  const ground = Object.fromEntries(["tech", "editorial", "poster", "overlay", "stats"].map((d) => [d, d === "overlay" ? one(d).widgets[0].type : one(d).background]));
  assert.equal(new Set(Object.values(ground)).size, 5, JSON.stringify(ground));
  assert.equal(ground.tech, "#0B1220", "dark"); assert.equal(ground.poster, "@action", "brand colour edge to edge"); assert.equal(ground.editorial, "#FAF8F4", "light paper");
  const ids = (p) => p.widgets.map((w) => w.id);
  assert.ok(ids(one("tech")).includes("grid") && ids(one("tech")).some((x) => /^pt\dn$/.test(x)), "the dark grid with numbered rows");
  const overlayBg = one("overlay").widgets.find((w) => w.id === "bg");
  assert.equal(overlayBg.type, "image"); assert.equal(overlayBg.frame.w, c.l.W, "the overlay design's picture is edge to edge");
  assert.ok(one("overlay").widgets.some((w) => w.id === "fade"), "under a designed fade");
  const posterPic = one("poster").widgets.find((w) => w.id === "pic");
  assert.equal(posterPic.frame.w, posterPic.frame.h, "the poster cuts the picture round");
  const ed = one("editorial").widgets.find((w) => w.id === "pic");
  assert.ok(ed.frame.x > 0 && ed.frame.w < c.l.W, "editorial insets the picture with white space");
  assert.ok(one("stats").widgets.filter((w) => /^t\d$/.test(w.id)).length === 3, "three numbered tiles");
  // The picture part: a diagram or words only draws no picture.
  assert.ok(!one("editorial", "diagram").widgets.some((w) => w.type === "image"));
  assert.ok(one("editorial", "diagram").widgets.some((w) => w.id === "d0") && one("editorial", "diagram").widgets.some((w) => w.id === "panel"), "the points as numbered stops in the picture's slot");
  assert.ok(!one("tech", "type").widgets.some((w) => w.type === "image"));
  assert.equal(one("overlay", "diagram").widgets.find((w) => w.id === "bg").type, "shape", "no picture: the brand colour fades to dark");
});

test("ia-info-design poster: long points sit one a line above the business name, never over it", () => {
  const c = { l: layOf("portrait"), business: "Summit Lawn & Landscape", widthOf: estimateWidth, logo: false, logoAspect: null };
  const long = { ...CARD, design: "poster", visual: "photo", headline: "We place stakes so plows see the edges.", points: ["Marks driveway edges", "Guides plow blades", "Protects lawn edges"] };
  const p = designPages(c, long)[0];
  const brand = p.widgets.find((w) => w.id === "brand");
  const pts = p.widgets.filter((w) => /^pt\d$/.test(w.id));
  assert.equal(pts.length, 3, "one widget a point");
  for (const w of pts) assert.ok(w.frame.y + w.frame.h <= brand.frame.y, `${w.id} ends at ${w.frame.y + w.frame.h}, the name starts at ${brand.frame.y}`);
  const hl = p.widgets.filter((w) => w.id.startsWith("hl-"));
  assert.ok(Math.max(...hl.map((w) => w.frame.y)) < pts[0].frame.y, "the headline above the points");
});

test("ia-info-design overlay: chips flow into rows inside the card, never squeezed past its edge", () => {
  const c = { l: layOf("portrait"), business: "Your Business", widthOf: estimateWidth, logo: false, logoAspect: null };
  const p = designPages(c, { ...CARD, design: "overlay", visual: "photo", points: ["Marks driveway edges", "Guides plow blades", "Protects lawn edges"] })[0];
  const chips = p.widgets.filter((w) => /^c\d$/.test(w.id));
  assert.equal(chips.length, 3, "every point has its chip");
  const left = chips[0].frame.x;
  for (const ch of chips) assert.ok(ch.frame.x + ch.frame.w <= c.l.W - left + 1, `${ch.id} inside the card`);
  for (const ch of chips) {
    const t = p.widgets.find((w) => w.id === `${ch.id}t`);
    assert.ok(estimateWidth(t.content.body.replace(/<[^>]+>/g, ""), t.style.base.fontSize, 600) <= ch.frame.w, `${ch.id} fits its words on one line`);
  }
});

test("ia-info-design overlay: the tag sits on a dark pill, readable on a bright photo", () => {
  const c = { l: layOf("portrait"), business: "Your Business", widthOf: estimateWidth, logo: false, logoAspect: null };
  const pill = designPages(c, { ...CARD, design: "overlay", visual: "photo", tag: "Mulch" })[0].widgets.find((w) => w.id === "pill");
  assert.match(pill.options.fill, /^rgba\(8,22,30,0\.6\d?\)$/);
});
