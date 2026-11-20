// test/tldr-templates.test.mjs - the TLDR social templates (Brandon 20 Nov 2026: "Yes Infographics into short reels."),
// the Portal's half: fields and word limits, each template's pages, moves and lengths, the PDF, the picker's chip,
// the render job's outputs. Rendered for real (MP4, PNG, PDF) in headless Chromium by the build report, not here.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TLDR_IDS, TLDR_TEMPLATES, TLDR_POST_TEMPLATES, PLACEHOLDERS, tldrDeck, quoteLines } from "../src/design/samples/tldrTemplates.ts";
import { cleanFields, cutWords, deltaOf, displayUrl, LIMITS } from "../src/design/samples/tldrParts.ts";
import { pdfFromJpegs, pdfPageCount } from "../src/design/video/pdf.ts";
import { IA_CANVAS_TEMPLATES } from "../src/design/samples/canvasTemplates.ts";
import { CANVAS_CATEGORIES } from "../src/design/studioTemplates.ts";
import { motionState, motionOf } from "../src/design/animate.ts";
import { compileCanvas } from "../src/design/canvas.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const widgets = (d) => d.sections[0].columns[0].widgets;

describe("fields and word limits", () => {
  test("a field over its limit is cut at a word boundary", () => {
    assert.equal(cutWords("one two three four five six", 3), "one two three");
    const r = cleanFields("ia-tldr-carousel", { hook: "a b c d e f g h i j k l", points: [1, 2, 3].map((n) => ({ headline: `h${n}`, line: "x" })), takeaway: "t" });
    assert.equal(r.fields.hook.split(" ").length, LIMITS.carousel.hook);
    assert.ok(r.problems.some((p) => /hook was cut/.test(p)));
  });
  test("lists are held to their length; too few means no template", () => {
    const pts = Array.from({ length: 12 }, (_, i) => ({ headline: `p${i}`, line: "l" }));
    assert.equal(cleanFields("ia-tldr-carousel", { hook: "h", points: pts, takeaway: "t" }).fields.points.length, 8);
    assert.equal(cleanFields("ia-tldr-carousel", { hook: "h", points: pts.slice(0, 2), takeaway: "t" }).fields, null);
    assert.equal(cleanFields("ia-tldr-howto", { title: "t", steps: [{ title: "a" }, { title: "b" }] }).fields, null);
  });
  test("GUARD a number with no source is not used (stat)", () => {
    assert.equal(cleanFields("ia-tldr-stat", { hook: "h", value: "42", meaning: "m" }).fields, null);
    assert.ok(cleanFields("ia-tldr-stat", { hook: "h", value: "42", meaning: "m", source: "A public study" }).fields);
  });
  test("GUARD a quote needs its owner or a named source with a link", () => {
    assert.equal(cleanFields("ia-tldr-quote", { words: "x y" }).fields, null);
    assert.equal(cleanFields("ia-tldr-quote", { words: "x y", source: { kind: "public", name: "N" } }).fields, null);
    assert.ok(cleanFields("ia-tldr-quote", { words: "x y", source: { kind: "public", name: "N", link: "https://e.org" } }).fields);
    assert.ok(cleanFields("ia-tldr-quote", { words: "x y", source: { kind: "owner", name: "N" } }).fields);
  });
  test("the delta is computed by code from the compare number", () => {
    assert.equal(deltaOf("42", "35"), "+20%");
    assert.equal(deltaOf("30", "40"), "-25%");
    assert.equal(deltaOf("1,250", "0"), "");
  });
  test("addresses are shown without protocol, query or slash", () => assert.equal(displayUrl("https://www.getida.ai/blog/x/?utm_source=social"), "getida.ai/blog/x"));
  test("quote lines are 2 to 4 and never lose a word", () => {
    for (const n of [4, 9, 15, 30]) {
      const w = Array.from({ length: n }, (_, i) => `w${i}`).join(" ");
      const ls = quoteLines(w);
      assert.ok(ls.length >= 2 && ls.length <= 4);
      assert.equal(ls.join(" "), w);
    }
  });
});

describe("the templates", () => {
  const decks = (format, variant) => TLDR_IDS.map((id) => [id, tldrDeck(id, PLACEHOLDERS[id], { format, business: "Acme", end: { site: "acme.com", cta: "Book" }, variant })]);
  test("all seven draw at every format with the page size of that format", () => {
    for (const [format, h] of [["square", 1080], ["portrait", 1350], ["story", 1920]]) {
      for (const [id, d] of decks(format)) {
        assert.ok(d, id);
        for (const p of d.pages) { assert.equal(p.size.width, 1080); assert.equal(p.size.height, h); }
      }
    }
  });
  test("lengths: stat 10, carousel 2.6 a slide, before/after 9, quote 9.5, compare 10, take 10, how-to 10/12/14", () => {
    const sec = (id, f, o = {}) => tldrDeck(id, f ?? PLACEHOLDERS[id], { format: "story", ...o }).seconds;
    assert.equal(sec("ia-tldr-stat"), 10);
    assert.equal(sec("ia-tldr-carousel"), 5 * 2.6);
    assert.equal(sec("ia-tldr-before-after"), 9);
    assert.equal(sec("ia-tldr-quote"), 9.5);
    assert.equal(sec("ia-tldr-compare"), 10);
    assert.equal(sec("ia-tldr-take"), 10);
    const steps = (n) => ({ title: "t", steps: Array.from({ length: n }, (_, i) => ({ title: `s${i}`, path: "a > b" })) });
    assert.deepEqual([3, 4, 5].map((n) => sec("ia-tldr-howto", steps(n))), [10, 12, 14]);
    assert.equal(sec("ia-tldr-howto", steps(3), { variant: "story" }), 2.5 + 9 + 2.5);
  });
  test("carousel: cover + points + takeaway, a counter n / N on every slide, page moves as the spec", () => {
    const d = tldrDeck("ia-tldr-carousel", PLACEHOLDERS["ia-tldr-carousel"], { format: "portrait", business: "Acme" });
    assert.equal(d.slides.length, 5);
    d.pages.forEach((p, i) => assert.ok(widgets(p).some((w) => w.type === "text" && w.content.body.includes(`${i + 1} / 5`)), `slide ${i + 1}`));
    assert.equal(d.pages[1].ext.motion.move, "slide");
    assert.equal(d.pages[4].ext.motion.move, "circle-wipe");
    const reel = tldrDeck("ia-tldr-carousel", PLACEHOLDERS["ia-tldr-carousel"], { format: "story", business: "Acme" });
    assert.ok(widgets(reel.pages[1]).some((w) => w.id.includes("pg-t0")));
    assert.ok(!widgets(d.pages[1]).some((w) => w.id.includes("pg-t0")));
  });
  test("how-to: the connector draws DOWN (new engine option), steps arrive 1.3 s apart, the title matches across pages", () => {
    const f = { title: "How to x", steps: [1, 2, 3].map((n) => ({ title: `s${n}`, path: "a > b" })), demo: "getida.ai/how-to", url: "https://x.com/b" };
    const d = tldrDeck("ia-tldr-howto", f, { format: "story", business: "Acme" });
    const conn = widgets(d.pages[1]).find((w) => w.id.endsWith("conn"));
    assert.equal(conn.frame.anim.dir, "down");
    assert.equal(motionOf(conn.frame).dir, "down");
    const at = [1, 2, 3].map((n) => widgets(d.pages[1]).find((w) => w.id.endsWith(`st${n}-c`)).frame.anim.after);
    assert.deepEqual(at, [0.3, 1.6, 2.9]);
    assert.equal(d.pages[1].ext.motion.move, "match-move");
    assert.equal(widgets(d.pages[0]).find((w) => w.id.endsWith("-t")).content.text, widgets(d.pages[1]).find((w) => w.id.endsWith("-t")).content.text);
    assert.ok(widgets(d.pages[2]).some((w) => w.type === "text" && /Demo: getida\.ai\/how-to/.test(w.content.body)));
  });
  test("how-to with no demo has no demo line and no play circle", () => {
    const d = tldrDeck("ia-tldr-howto", { title: "t", steps: [1, 2, 3].map((n) => ({ title: `s${n}`, path: "" })), url: "https://x.com/b" }, { format: "story" });
    assert.ok(!widgets(d.pages[2]).some((w) => w.id.includes("play") || /Demo:/.test(w.content?.body || "")));
  });
  test("end page: button only when the plan has one; no web address when the plan has none (holiday)", () => {
    const f = PLACEHOLDERS["ia-tldr-before-after"];
    const withBtn = tldrDeck("ia-tldr-before-after", f, { format: "square", business: "Acme", end: { site: "acme.com", cta: "Book" } });
    const without = tldrDeck("ia-tldr-before-after", f, { format: "square", business: "Acme", end: {} });
    assert.ok(widgets(withBtn.pages.at(-1)).some((w) => w.type === "button"));
    assert.ok(!widgets(without.pages.at(-1)).some((w) => w.type === "button"));
    assert.ok(!JSON.stringify(without.pages.at(-1)).includes("acme.com"));
  });
  test("the stat counts up and shows its source; bars and a delta chip only with a compare number", () => {
    const f = { ...PLACEHOLDERS["ia-tldr-stat"] };
    const d = tldrDeck("ia-tldr-stat", f, { format: "portrait", business: "Acme" });
    const p = widgets(d.pages[1]);
    assert.equal(p.find((w) => w.id.endsWith("-num")).frame.anim.in, "count");
    assert.ok(p.some((w) => w.type === "chart" && w.frame.anim.in === "grow"));
    assert.ok(p.some((w) => /Source: /.test(w.content?.body || "")));
    assert.ok(p.some((w) => /\+\d+%/.test(w.content?.body || "")));
    const none = tldrDeck("ia-tldr-stat", { ...f, compare: [] }, { format: "portrait" });
    assert.ok(!widgets(none.pages[1]).some((w) => w.type === "chart"));
    const t8 = tldrDeck("ia-tldr-stat", f, { format: "story", variant: "story" });
    assert.ok(!widgets(t8.pages[1]).some((w) => w.type === "chart"));
  });
  test("the Take card: initials without a photo, the owner's own pull line only when given", () => {
    const f = { title: "T", owner: "Pat Lee", url: "https://x.com/b" };
    const d = tldrDeck("ia-tldr-take", f, { format: "square", business: "Acme" });
    assert.ok(widgets(d.pages[0]).some((w) => w.type === "heading" && w.content.text === "PL"));
    assert.ok(!widgets(d.pages[0]).some((w) => w.id.endsWith("pull")));
  });
  test("brand tokens only: no literal color in any template (opens in each business's kit)", () => {
    for (const format of ["portrait", "story"]) for (const [id, d] of decks(format)) {
      assert.ok(!/#[0-9a-fA-F]{3,8}"/.test(JSON.stringify(d.pages)), `${id} ${format} has a literal color`);
    }
  });
  test("every template compiles to an SVG", () => {
    for (const [id, d] of decks("portrait")) for (const p of d.pages) assert.match(compileCanvas(p, { withBleed: false }).svg, /<svg/, id);
  });
});

describe("the engine: Wipe down", () => {
  test("a wipe with dir down reveals from the top; without it, from the left", () => {
    assert.equal(motionState({ in: "wipe", dir: "down" }, 0.2, 3, { width: 100, height: 100 }).wipeDir, "down");
    assert.equal(motionState({ in: "wipe" }, 0.2, 3, { width: 100, height: 100 }).wipeDir, undefined);
    assert.equal(motionOf({ x: 0, y: 0, w: 1, h: 1, anim: { in: "fade", dir: "down" } }).dir, undefined);
  });
});

describe("the PDF", () => {
  test("pages and structure", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = pdfFromJpegs([1, 2, 3].map(() => ({ jpeg, width: 1080, height: 1350 })), "A title");
    assert.equal(pdfPageCount(pdf), 3);
    const t = new TextDecoder("latin1").decode(pdf);
    assert.ok(t.startsWith("%PDF-1.4") && t.trimEnd().endsWith("%%EOF"));
    assert.equal((t.match(/\/Type \/Page \//g) || []).length, 3);
    assert.throws(() => pdfFromJpegs([]));
  });
});

describe("Canvas Studio and the render job", () => {
  test("the templates are in Ours under the TLDR chip, as a reel and as a post", () => {
    assert.ok(CANVAS_CATEGORIES.includes("TLDR"));
    for (const id of TLDR_IDS) {
      assert.ok(IA_CANVAS_TEMPLATES.some((t) => t.id === id && t.categories.includes("TLDR") && t.categories.includes("Stories")), id);
      assert.ok(IA_CANVAS_TEMPLATES.some((t) => t.id === `${id}-post` && t.categories.includes("Posts")), id);
    }
    assert.equal(TLDR_TEMPLATES.length, 7);
    assert.equal(TLDR_POST_TEMPLATES.length, 7);
  });
  test("the render page makes every output asked for in ONE job", () => {
    const s = read("src/render/socialRender.ts");
    for (const w of ['job.kind === "tldr"', "BUNDLE_MIME", "pdfFromJpegs", '"slides"', '"story"', "tldrDeck"]) assert.ok(s.includes(w), w);
  });
  test("no business's own preferences or names are written into the templates", () => {
    const body = (f) => { const t = read(f); return t.slice(t.indexOf("*/") + 2); };
    const s = body("src/design/samples/tldrTemplates.ts") + body("src/design/samples/tldrParts.ts");
    for (const w of ["Intelligent Analytics", "Brandon", "#0C4A60", "#EF6C33", "Tuesday", "Thursday"]) assert.ok(!s.includes(w), w);
  });
});

describe("the story safe zones and the draft's extra files", () => {
  test("a story page gets the safe-zone guide (top 14%, bottom 20%); a square does not", async () => {
    const { isStoryShape, STORY_SAFE } = await import("../src/design/canvasPage.ts");
    assert.equal(isStoryShape(1080, 1920), true);
    assert.equal(isStoryShape(1080, 1080), false);
    assert.equal(isStoryShape(1080, 1350), false);
    assert.deepEqual({ ...STORY_SAFE }, { top: 0.14, bottom: 0.2 });
    assert.match(read("src/design/ui/CanvasPagePanel.tsx"), /ds-guides-safe/);
    assert.match(read("src/design/ui/CanvasParts.tsx"), /ds-guide-safe-top[\s\S]*ds-guide-safe-bottom/);
  });
  test("every story template keeps its content inside the safe zones", () => {
    for (const id of TLDR_IDS) {
      const d = tldrDeck(id, PLACEHOLDERS[id], { format: "story", business: "Acme", end: { site: "acme.com", cta: "Book" } });
      for (const p of d.pages.slice(0, -1)) for (const w of widgets(p)) {
        if (!w.frame || /-(?:pg|ft|ct)$|^.*pg-/.test(w.id)) continue;   // the reel's progress segments are decoration
        assert.ok(w.frame.y >= 1920 * 0.14 - 1 || /-num$/.test(w.id), `${id} ${w.id} starts at ${w.frame.y}`);
      }
    }
  });
  test("a draft's extra files (reel, story, PDF) are read from the card's detail", async () => {
    const { draftView } = await import("../src/lib/draftPreview.ts");
    const v = draftView({ id: "1", detail: { extras: [{ name: "pdf", label: "PDF for LinkedIn", url: "https://x.example/a.pdf" }, { name: "bad", label: "x", url: "javascript:alert(1)" }] } });
    assert.deepEqual(v.extras, [{ name: "pdf", label: "PDF for LinkedIn", url: "https://x.example/a.pdf" }]);
    assert.match(read("src/components/argus/team/DraftPreview.tsx"), /data-draft-extras/);
  });
});
