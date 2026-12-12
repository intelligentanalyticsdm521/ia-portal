// GATE D (knowledge-base WORK_PROCESS section 9) for the Website Studio Posts widget.
// Brandon, 12 Nov 2026, approving the blog page flow: "as long as those [widget options: hero,
// subscriber stats, estimated read time, ...] are still available under the new design flow then
// yeah this flow ... works for me". The old widget is the plugin's IA Posts (14 panels, 207
// controls), read from its code into test/fixtures/ia-posts-plugin-panel.json
// (scripts/gen-ia-posts-panel.mjs). This test FAILS while any of those controls is missing on the
// new widget, while a control is shown but changes nothing on the page, or while the list is
// shorter than the old widget really was. The only exceptions are the LATER rows below, each with
// its reason; nothing is dropped (no row is "drop" without Brandon's own yes).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compilePage } from "../src/design/compile.ts";
import { POSTS, POSTS_OPTIONS, POSTS_PANELS, POSTS_LATER as LATER, newPostsOptions } from "../src/design/widgets/posts.ts";
import { IA_POSTS_DEF } from "../src/builder/widgets/families/f7-data-lists/iaPosts.ts";

const OLD = JSON.parse(readFileSync(new URL("./fixtures/ia-posts-plugin-panel.json", import.meta.url), "utf8"));
const KEYS = JSON.parse(readFileSync(new URL("./fixtures/WIDGET_SETTINGS_KEYS.json", import.meta.url), "utf8")).widgets.ia_posts.keys;

// Rows marked LATER (POSTS_LATER in posts.ts), each with its reason; at most these, never more without a reason.
test("the LATER rows are few and each names its reason", () => {
  assert.ok(Object.keys(LATER).length <= 1);
  for (const [k, why] of Object.entries(LATER)) { assert.ok(POSTS_OPTIONS[k], k); assert.ok(why.length > 20, k); }
});

const twin = (k) => /_(tablet|mobile)$/.test(k);
const baseOf = (k) => k.replace(/_(tablet|mobile)$/, "");

test("the old widget's list is complete: 14 panels and 207 controls, the same keys the install had", () => {
  assert.equal(OLD.panels.length, 14);
  assert.equal(OLD.controls.length, 207);
  const listed = new Set([...OLD.panels.map((p) => p.key), ...OLD.controls.map((c) => c.key)]);
  assert.deepEqual([...listed].sort(), [...KEYS].sort(), "the panel list and the install's own keys agree, so the list can never be shorter than the old widget");
});

test("every one of the old widget's controls is on the new Posts widget, under its own key", () => {
  const missing = [];
  for (const c of OLD.controls) {
    if (twin(c.key)) {
      const base = POSTS_OPTIONS[baseOf(c.key)];
      if (!base?.responsive) missing.push(`${c.key} (its own tablet and phone value)`);
      continue;
    }
    if (c.type === "heading") {
      if (!Object.values(POSTS_OPTIONS).some((o) => o.heading === c.label)) missing.push(`${c.key} (the "${c.label}" heading)`);
      continue;
    }
    if (c.type === "media") { if (!POSTS.slots[c.key]) missing.push(c.key); continue; }
    if (!POSTS_OPTIONS[c.key]) missing.push(c.key);
  }
  assert.deepEqual(missing, [], "Gate D: a control of the old IA Posts widget is missing on the Website Studio Posts widget");
});

test("each list of choices keeps every value the old widget offered", () => {
  const short = [];
  for (const c of OLD.controls) {
    if (!Array.isArray(c.options) || c.type !== "select" || twin(c.key)) continue;
    const mine = new Set((POSTS_OPTIONS[c.key]?.choices ?? []).map((x) => x.value));
    for (const v of c.options) if (!mine.has(v)) short.push(`${c.key}: "${v}"`);
  }
  assert.deepEqual(short, []);
});

test("a control the old widget showed only on a condition is conditional here too; the 14 panels are the old ones", () => {
  for (const c of OLD.controls) {
    if (!c.condition || twin(c.key) || c.type === "heading" || c.type === "media") continue;
    assert.equal(typeof POSTS_OPTIONS[c.key].showIf, "function", `${c.key} shows only when ${JSON.stringify(c.condition)}`);
  }
  assert.equal(POSTS_PANELS.length, 14);
  const used = new Set(Object.values(POSTS_OPTIONS).map((o) => o.section));
  for (const p of POSTS_PANELS) assert.ok(used.has(p), `panel ${p} has its controls`);
});

test("the older builder's IA Posts panel (builder/widgets iaPosts.ts) has nothing the new widget lacks", () => {
  const missing = IA_POSTS_DEF.controls.map((c) => c.key).filter((k) => !POSTS_OPTIONS[k]);
  assert.deepEqual(missing, []);
});

/* ── Every control WORKS: changing it changes the page ─────────────────────── */

const posts = () => [
  { title: "Aerate in spring", excerpt: "One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo", link: { href: "/blog/aerate/" }, category: "Tips", categories: ["Tips"], date: "October 3, 2026", iso: "2026-10-03", author: "Sam", readTime: "3 min read", views: 5, tags: ["lawn", "spring"], price: "$120", status: "Active", specs: "2 hours", issue: "4", kind: "blog", modified: "2026-10-03", image: { src: "/media/a.jpg", alt: "", width: 800, height: 500 } },
  { title: "Big job recap", excerpt: "Short words here", link: { href: "/blog/recap/" }, category: "News", categories: ["News"], date: "October 2, 2026", iso: "2026-10-02", author: "Ana", readTime: "2 min read", views: 50, tags: ["crew"], price: "$90", status: "Sold", specs: "1 day", issue: "3", kind: "newsletter", modified: "2026-11-01", image: { src: "/media/b.jpg", alt: "", width: 800, height: 500 } },
  { title: "Checklist", excerpt: "Before you call", link: { href: "/blog/check/" }, category: "Projects", categories: ["Projects"], date: "October 1, 2026", iso: "2026-10-01", author: "Sam", readTime: "4 min read", views: 1, tags: [], price: "", status: "", specs: "", issue: "2" },
  { title: "Dethatch", excerpt: "In the fall", link: { href: "/blog/dethatch/" }, category: "Tips", categories: ["Tips"], date: "September 9, 2026", iso: "2026-09-09", author: "Ana", readTime: "1 min read", views: 2, tags: [], issue: "1" },
];

/** Everything on, so each control has something to change. */
function rich() {
  const o = { ...newPostsOptions(), show_hero: true, show_subscribe: true, show_stats: true, show_footer_cta: true, stats_count: 8, footer_cta_layout: "double", posts_per_page: 1, filter_max_tabs: 1, archive_link: "/all/", image_mode: "featured_image", hero_title: "Our blog", hero_cta_text: "Call", hero_cta_url: "/contact/", footer_cta_1_label: "Book", footer_cta_2_label: "Call", subscribe_show_name: true, card_shadow_box_shadow_type: true, title_typography_typography: true, excerpt_typography_typography: true, meta_typography_typography: true };
  for (let i = 1; i <= 8; i++) { o[`stat_${i}_value`] = String(i * 10); o[`stat_${i}_label`] = `Stat ${i}`; }
  return o;
}
/** What a control needs around it to show its effect (the old widget's conditions). */
const SETUP = {
  show_price: { post_type: "portfolio" }, show_status: { post_type: "portfolio" }, show_specs: { post_type: "portfolio" }, show_days: { post_type: "portfolio" }, days_mode: { post_type: "portfolio" },
  featured_post_id: { featured_mode: "static" }, single_color: { color_mode: "single" }, footer_cta_headline: { footer_cta_layout: "banner" },
  filter_style: { filter_max_tabs: 6 }, image_position: { image_mode: "featured_image" },
  // The Query picker (approved 17 Nov 2026): Any or All only matters with two pieces in Include.
  query_match: { query_include: "category:tips,tag:lawn" },
};
/** What a control needs the PAGE to hold (content), not the options: an empty list, or page 2 of a list. */
const EXTRA = { nothing_found_text: { posts: [] }, pagination_prev_label: { page: { n: 2, of: 4, base: "/blog/" } } };
const ALT = { query_exclude: "category:tips", post_type: "newsletter", post_skin: "archive", featured_post_id: "Big job recap", category_ids: "Tips", card_padding: "8 12", card_shadow_box_shadow: "2 4 6 0 #112233", hero_cta_url: "/other/", archive_link: "/everything/", stats_count: 3, footer_cta_1_url: "555-1234", footer_cta_2_url: "a@b.co", posts_per_page: 2, filter_max_tabs: 2 };

function alt(key, spec, cur) {
  if (key in ALT && ALT[key] !== cur) return ALT[key];
  if (spec.type === "bool") return !(cur === true || cur === "yes");
  if (spec.type === "select") return spec.choices.find((c) => c.value !== String(cur) && c.value !== "")?.value ?? spec.choices.find((c) => c.value !== String(cur)).value;
  if (spec.type === "number") return Number(cur) === (spec.max ?? 99) ? (spec.min ?? 0) + 1 : Math.min(spec.max ?? 99, Number(cur || 0) + 3);
  if (spec.type === "color") return "#123456";
  if (/url|link/.test(key)) return "/changed/";
  if (/_value$/.test(key)) return "77";
  return "Zz9 words";
}

function page(options, extra = {}) {
  // A portfolio page lists portfolio items.
  const list = options.post_type === "portfolio" ? posts().map((p) => ({ ...p, kind: "portfolio" })) : posts();
  const w = { id: "w1", type: "posts", content: { posts: list, today: "2026-11-12", stats: { post_count: 4, post_count_month: 2, category_count: 3, days_publishing: 60 }, ...extra }, options };
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "Blog", theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [w] }] }] };
  const c = compilePage(doc, { pagePath: "/blog/" });
  return c.html + c.css + c.criticalCss + c.js;
}

test("every control changes the published page (a control that changes nothing is not on the panel)", () => {
  const dead = [];
  for (const [key, spec] of Object.entries(POSTS_OPTIONS)) {
    if (LATER[key]) continue;
    const base = { ...rich(), ...(SETUP[key] ?? {}) };
    const before = page(base, EXTRA[key]);
    const after = page({ ...base, [key]: alt(key, spec, base[key]) }, EXTRA[key]);
    if (before === after) dead.push(key);
    if (spec.responsive) {
      const t = page({ ...base, [`${key}@tablet`]: alt(key, spec, base[key]) });
      if (t === before) dead.push(`${key}@tablet`);
    }
  }
  assert.deepEqual(dead, [], "these controls are shown but change nothing");
  const img = page(rich(), { hero_bg_image: { src: "/media/band.jpg", alt: "" } });
  assert.notEqual(img, page(rich()), "the heading band picture");
});

test("a Posts widget saved before the looks draws exactly as it did, and its panel stays the three controls it honors", () => {
  const w = { id: "old", type: "posts", content: { posts: posts().slice(0, 2), source: "latest" }, options: { columns: 2, count: 6 } };
  const html = compilePage({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "Home", theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [w] }] }] }).html;
  assert.match(html, /<div class="ds-posts d-old"><article class="ds-post">/);
  assert.doesNotMatch(html, /ia-posts/);
  const get = (k) => w.options[k] ?? POSTS_OPTIONS[k]?.default ?? "";
  const shown = Object.entries(POSTS_OPTIONS).filter(([, o]) => !o.showIf || o.showIf(get)).map(([k]) => k);
  assert.deepEqual(shown.sort(), ["columns", "post_skin", "posts_per_page"]);
});

test("Sample cards show in the Studio only, marked Sample; a published page never has one", () => {
  const w = { id: "w1", type: "posts", content: {}, options: newPostsOptions() };
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "Blog", theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [w] }] }] };
  assert.match(compilePage(doc, { annotate: true }).html, /<span class="ia-sample">Sample<\/span>/);
  const live = compilePage(doc).html;
  assert.doesNotMatch(live, /class="ia-sample"/);
  assert.match(live, /No posts yet\./);
});

test("the 13 looks each draw their own layout", () => {
  const marks = { signal: "ia-feat-block", spotlight: "ia-spotlight-item", dispatch: "ia-dispatch-item", stream: "ia-timeline-entry", sidebar: "ia-sidebar-layout", showcase: "ia-feat-card", atlas: "ia-list-row", horizon: "ia-feat-card", archive: "ia-issue-item", edition: "ia-latest-issue", editorial: "ia-editorial-layout", magazine: "ia-magazine-hero", broadsheet: "ia-editorial-layout" };
  for (const [skin, mark] of Object.entries(marks)) {
    assert.match(page({ ...newPostsOptions(), post_skin: skin, posts_per_page: 9 }), new RegExp(`class="${mark}`), skin);
  }
});
