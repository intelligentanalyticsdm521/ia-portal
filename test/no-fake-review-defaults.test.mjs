// test/no-fake-review-defaults.test.mjs: no widget default and no template of ours carries a made-up review
// or a star rating nobody gave (D-STUDIO-WIDGET-FAKE-REVIEW-DEFAULTS, 20 Nov 2026). Brandon, 6 Nov 2026: "we are not
// going to make up fake reviews." Today's template fix (D-ARION-STUDIO-TEMPLATE-FAKE-REVIEW, siteStarts.ts realReview)
// put the page templates on a placeholder that asks for a real review and shows no stars; this pins the same rule on
//   - every registered widget's own defaults (what a newly dragged Testimonial, Review card or Star rating shows),
//   - every IA template (page/post/header/footer starts, Canvas and Media Studio templates, the reels, the samples),
//   - the paths that fill in stars when none were given (Email Studio's Testimonial, a converted landing page).
import test from "node:test";
import assert from "node:assert/strict";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { blankWidget } from "../src/design/widgets/types.ts";
import { reviewCardSvg } from "../src/design/widgets/canvasApps.ts";
import { compilePage } from "../src/design/compile.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { emailStarter, newsletterStarter, blankEmail } from "../src/design/email/samples.ts";
import { convertLandingWidget } from "../src/design/landing/fromLanding.ts";
import { PAGE_STARTS, POST_STARTS, HEADER_STARTS, FOOTER_STARTS, startSite } from "../src/design/samples/siteStarts.ts";
import { IA_CANVAS_TEMPLATES, iaMediaTemplates } from "../src/design/samples/canvasTemplates.ts";
import { flyerSample, socialSample } from "../src/design/samples/canvas.ts";
import { blankSite } from "../src/design/samples/blank.ts";

const PLACEHOLDER = "Paste a real review here, in your customer's own words.";
const CTX = { name: "Summit Lawn & Landscape", menu: [{ label: "Home", href: "/" }], booking: { label: "Book now", href: "/contact/" }, phone: "(515) 555-0142", year: 2026 };
/** Words a made-up review was written with, in any default or template we ever shipped. */
const INVENTED = /A happy customer|Dana R\.|Sam, a customer since|did exactly what they (promised|said)|fairly priced|never looked better|showed up on time/i;
/** A slot that holds a review's words. */
const QUOTE_KEYS = new Set(["quote", "review", "testimonial"]);
/** A slot that holds a star rating. */
const isStarSlot = (def, key) => key === "stars" || key === "rating" || (def.type === "rating" && key === "value");

const widgetsOf = (sections) => {
  const out = [];
  const visit = (ws) => { for (const w of ws ?? []) { out.push(w); visit(w.children); } };
  for (const s of sections ?? []) for (const c of s.columns ?? []) visit(c.widgets);
  return out;
};
const sitesOfOurs = () => [
  ...[...PAGE_STARTS, ...POST_STARTS, ...HEADER_STARTS, ...FOOTER_STARTS].map((s) => [s.id, startSite(null, s, CTX)]),
  ...IA_CANVAS_TEMPLATES.map((t) => [t.id, t.site("Summit Lawn & Landscape")]),
  ...iaMediaTemplates().map((t) => [t.id, t.site("Summit Lawn & Landscape")]),
  ["flyer-sample", flyerSample("Summit Lawn")], ["social-sample", socialSample("Summit Lawn")], ["blank-site", blankSite("Summit Lawn")],
  ["email-starter", emailStarter("Summit Lawn")], ["newsletter-starter", newsletterStarter("Summit Lawn")], ["blank-email", blankEmail("Summit Lawn")],
];
const textOfWidget = (w) => JSON.stringify(w.content ?? {});

test("every widget's own defaults: no invented review, no star rating nobody gave", () => {
  const bad = [];
  for (const def of Object.values(WIDGETS)) {
    const fresh = blankWidget(def, "x");
    for (const [key, spec] of Object.entries(def.slots ?? {})) {
      if (isStarSlot(def, key) && Number(spec.default ?? 0) > 0) bad.push(`${def.type}.${key}: ${spec.default} stars by default`);
      if (typeof spec.default === "string" && INVENTED.test(spec.default)) bad.push(`${def.type}.${key}: "${spec.default}"`);
      if (QUOTE_KEYS.has(key) && typeof spec.default === "string" && spec.default && spec.default !== PLACEHOLDER) bad.push(`${def.type}.${key}: a review's words that are not the placeholder ("${spec.default}")`);
    }
    if (INVENTED.test(textOfWidget(fresh))) bad.push(`${def.type}: a new one carries invented review words`);
  }
  assert.deepEqual(bad, []);
});

test("a newly dragged Testimonial asks for a real review and shows no stars (website and email)", () => {
  const def = WIDGETS.testimonial;
  const w = blankWidget(def, "t1");
  assert.equal(w.content.quote, PLACEHOLDER);
  assert.equal(w.content.name, "Your customer's name");
  assert.equal(w.content.role, "Where they left it (Google, Facebook)");
  assert.equal(Number(w.content.stars), 0);
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "Home", theme: DEFAULT_THEME, sections: [{ id: "s", columns: [{ id: "c", widgets: [w] }] }] };
  const html = compilePage(doc).html;
  assert.match(html, /Paste a real review here, in your customer(&#39;|&#x27;|')s own words\./);
  assert.doesNotMatch(html, /★|out of 5 stars/, "no stars on a new Testimonial");
  // Email Studio: a Testimonial with no stars of its own draws none (it filled in five).
  const s = emailStarter("Summit Lawn");
  const d = { ...s.pages[0], theme: s.theme };
  d.sections[0].columns[0].widgets.push({ id: "q1", type: "testimonial", content: { quote: "Words a real customer wrote.", name: "Pat" } });
  d.sections[0].columns[0].widgets.push({ ...blankWidget(def, "q2") });
  const mail = compileEmail(d, {}).html;
  assert.doesNotMatch(mail, /&#9733;|★/, "no stars in the email when none were given");
  assert.match(mail, /Paste a real review here/);
});

test("a newly placed Review card (Canvas Studio) asks for a real review and draws no stars", () => {
  const w = blankWidget(WIDGETS["review-card"], "r1");
  assert.equal(w.content.quote, PLACEHOLDER);
  assert.equal(w.content.name, "Your customer's name");
  assert.equal(Number(w.content.stars), 0);
  const svg = reviewCardSvg(w, 480, 340, (v, fb) => fb ?? String(v), { heading: "Inter", body: "Inter" });
  assert.doesNotMatch(svg, /<path /, "no star shapes on a card with no rating");
  assert.match(svg, /Paste a real review/);
  // Stars come back once a real rating is typed in.
  const rated = reviewCardSvg({ ...w, content: { ...w.content, stars: 5 } }, 480, 340, (v, fb) => fb ?? String(v), { heading: "Inter", body: "Inter" });
  assert.equal((rated.match(/<path /g) ?? []).length, 5);
});

test("a newly dragged Star rating gives no rating until one is typed in", () => {
  const w = blankWidget(WIDGETS.rating, "s1");
  assert.equal(Number(w.content.value), 0);
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "Home", theme: DEFAULT_THEME, sections: [{ id: "s", columns: [{ id: "c", widgets: [w] }] }] };
  const html = compilePage(doc).html;
  assert.doesNotMatch(html, /★/, "no filled star on a new Star rating");
});

test("a converted landing-page quote with no rating gets no stars (it used to get five)", () => {
  const [w] = convertLandingWidget({ id: "lq", kind: "testimonial", props: { quote: "Words a real customer wrote.", attribution: "Pat" } }, new Set());
  assert.equal(w.type, "testimonial");
  assert.equal(Number(w.content.stars), 0);
  const [r] = convertLandingWidget({ id: "lq2", kind: "testimonial", props: { quote: "Words.", attribution: "Pat", rating: 4 } }, new Set());
  assert.equal(Number(r.content.stars), 4, "a rating the page really had is kept");
});

test("no template of ours carries a made-up review or a row of rating stars", () => {
  const bad = [];
  for (const [id, site] of sitesOfOurs()) {
    for (const page of site.pages ?? []) {
      const ws = widgetsOf(page.sections);
      for (const w of ws) {
        const text = textOfWidget(w);
        if (INVENTED.test(text)) bad.push(`${id}/${w.id}: invented review words`);
        // A quoted line (“…”) is a customer's words: only the placeholder may stand in for one.
        // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): two things in the TLDR social templates (ia-tldr-quote, ia-tldr-take, and their -post twins) are not a
        // customer's words and are allowed: the big decorative quotation mark (a lone “ glyph), and the take card's prompt to the owner, "One line from
        // your own words, if you want it on the card." Neither says anything a customer said; every other quoted line still fails here.
        const tldrDecoration = /^\{"text":"“"\}$/.test(text.trim()) || /^\{"body":"(<p>)?“One line from your own words, if you want it on the card\.”(<\/p>)?"\}$/.test(text.trim());
        if (/[“”]/.test(text) && !text.includes("Paste a real review") && !tldrDecoration) bad.push(`${id}/${w.id}: a quoted line that is not the placeholder: ${text.slice(0, 90)}`);
        const def = WIDGETS[w.type];
        for (const key of Object.keys(w.content ?? {})) if (def && isStarSlot(def, key) && Number(w.content[key]) > 0) bad.push(`${id}/${w.id}: ${w.content[key]} stars`);
      }
      const stars = ws.filter((w) => w.type === "icon" && w.content?.icon === "star").length;
      if (stars >= 3) bad.push(`${id}/${page.id}: a row of ${stars} star icons reads as a rating`);
    }
  }
  assert.deepEqual(bad, []);
});
