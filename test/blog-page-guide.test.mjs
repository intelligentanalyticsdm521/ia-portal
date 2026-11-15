// IDA's guided blog page setup in Website Studio (approved mockup MOCKUP_BLOG_PAGE_GUIDED_2026-11-12;
// Brandon, 12 Nov 2026: the guide runs inside Website Studio; scripted and free, AI only on "Write my
// heading"; a skin's extras turn back off on a skin change unless the owner pressed Keep it).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as G from "../src/design/postsGuide.ts";
import { newPostsOptions } from "../src/design/widgets/posts.ts";
import { blogFacts, saveBlogPage } from "../src/arion/sites/blogGuide.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";

const facts = (x = {}) => ({ business: "Summit Lawn & Landscape", kind: "blog", postCount: 0, authors: 0, services: ["Lawn Mowing", "Aeration"], categories: [], sparkLists: [], ...x });

test("four steps, eight features in page order (Stats strip right after Subscribe bar)", () => {
  assert.deepEqual(G.GUIDE_STEPS.map((s) => s.label), ["Basics", "Look", "Features", "Review"]);
  assert.deepEqual([...G.FEATURES], ["hero", "featured", "filter", "cards", "pagination", "subscribe", "stats", "cta"]);
});

test("IDA's look by rule on the business's data: newsletter Archive or Edition, portfolio Showcase or Horizon, a blog by its size and writers", () => {
  assert.equal(G.suggestLook(facts({ kind: "newsletter" })).skin, "archive");
  assert.equal(G.suggestLook(facts({ kind: "newsletter", postCount: 8 })).skin, "edition");
  assert.equal(G.suggestLook(facts({ kind: "portfolio" })).skin, "showcase");
  assert.equal(G.suggestLook(facts({ kind: "portfolio", postCount: 9 })).skin, "horizon");
  assert.equal(G.suggestLook(facts({ authors: 3, postCount: 5 })).skin, "editorial");
  assert.equal(G.suggestLook(facts({ postCount: 20 })).skin, "magazine");
  assert.equal(G.suggestLook(facts({ postCount: 2 })).skin, "spotlight");
  assert.equal(G.suggestLook(facts()).skin, "signal");
});

test("a look turns on its usual extras and IDA says so; a new look turns them back off unless kept", () => {
  const o = newPostsOptions();
  const a = G.pickLook(o, "archive", [], []);
  assert.deepEqual(a.turnedOn, ["subscribe"]);
  assert.equal(a.options.show_subscribe, true);
  assert.match(G.lookNotice("archive", a), /Archive usually comes with the subscribe bar, so I turned it on\./);
  assert.match(G.lookNotice("archive", a), /no featured spot/);
  const back = G.pickLook(a.options, "signal", a.fromLook, []);
  assert.deepEqual(back.turnedOff, ["subscribe"]);
  assert.equal(back.options.show_subscribe, false);
  const kept = G.pickLook(a.options, "signal", a.fromLook, ["subscribe"]);
  assert.equal(kept.options.show_subscribe, true, "Keep it: stays on");
  const ed = G.pickLook(o, "editorial", [], []);
  assert.deepEqual(ed.turnedOn, ["subscribe", "cta"]);
  const br = G.pickLook(ed.options, "broadsheet", ed.fromLook, []);
  assert.deepEqual(br.turnedOff, [], "the same extras: nothing flickers off");
  assert.equal(G.pickLook(o, "horizon", [], []).options.post_theme, "dark");
  assert.equal(G.pickLook(o, "magazine", [], []).options.post_preset, "bold");
});

test("each feature's suggestion is a rule on the business's own data, with its why", () => {
  const o = newPostsOptions();
  assert.equal(G.suggestFeature("featured", facts({ postCount: 1 }), o).on, false);
  assert.equal(G.suggestFeature("featured", facts({ postCount: 5 }), o).on, true);
  assert.match(G.suggestFeature("featured", facts({ postCount: 5 }), { ...o, post_skin: "stream" }).why, /no featured spot/);
  assert.match(G.suggestFeature("filter", facts({ services: ["Lawn Mowing", "Aeration", "Leaf Removal"] }), o).why, /Lawn Mowing, Aeration, Leaf Removal/);
  assert.equal(G.suggestFeature("subscribe", facts({ sparkLists: ["Newsletter readers"] }), o).set.subscribe_spark_tag, "Newsletter readers");
  assert.equal(G.suggestFeature("subscribe", facts(), o).set.subscribe_spark_tag, "Blog subscribers");
  assert.equal(G.suggestFeature("stats", facts({ postCount: 3 }), o).on, false, "never brag with tiny numbers");
  assert.equal(G.suggestFeature("cta", facts({ booking: "/book/" }), o).set.footer_cta_1_type, "book");
  assert.equal(G.suggestFeature("cta", facts({ phone: "555-0100" }), o).set.footer_cta_1_type, "call");
});

test("Use all my suggestions sets every feature in one click; the review lists each, on or off", () => {
  const r = G.allSuggestions(newPostsOptions(), facts({ postCount: 12, categories: ["Tips", "News"], booking: "/book/" }));
  assert.equal(r.options.show_featured, true);
  assert.equal(r.options.filter_bar, true);
  assert.equal(r.options.show_stats, true);
  assert.equal(r.options.stat_1_source, "post_count");
  assert.equal(r.options.footer_cta_1_label, "Book now");
  const rows = G.reviewRows(r.options);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.map((x) => x.name), ["Heading band", "Featured post", "Filter bar", "Post cards", "Page numbers", "Subscribe bar", "Stats strip", "Call to action"]);
});

test("IDA's words: scripted, free, no em dashes, American spelling, no 'tenant' or 'credits', no vendor names", () => {
  const all = [
    G.basicsMessage(facts()), G.lookMessage(facts()), G.featuresMessage(), G.reviewMessage(false), G.reviewMessage(true),
    ...G.FEATURES.flatMap((f) => [G.FEATURE_INFO[f].name, G.FEATURE_INFO[f].what, G.suggestFeature(f, facts(), newPostsOptions()).why, G.suggestFeature(f, facts({ postCount: 40, authors: 4, categories: ["a", "b"], booking: "/b/" }), newPostsOptions()).why]),
    ...["archive", "editorial", "horizon", "stream"].map((s) => G.lookNotice(s, G.pickLook(newPostsOptions(), s, [], []))),
  ].join(" ");
  const ui = readFileSync(new URL("../src/design/ui/PostsGuide.tsx", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  for (const text of [all, ui]) {
    assert.doesNotMatch(text, /—/, "no em dashes");
    assert.doesNotMatch(text, /\b(colour|favourite|organis|centre)\b/i, "American spelling");
    assert.doesNotMatch(text, /\btenant|\bcredits?\b/i);
    assert.doesNotMatch(text, /elementor|wordpress/i);
  }
  assert.match(ui, /Write my heading \(uses AI\)/, "the one AI button says it uses AI");
});

test("the business's facts come from its own website and posts; Create makes the blog page with its look and any new category or tag", async () => {
  const site = iaSampleSite();
  const f = blogFacts(site, { posts: [{ authorName: "Ana", trashed: false }, { authorName: "ana", trashed: false }, { authorName: "Sam", trashed: true }] }, "Summit", "/book/");
  assert.equal(f.postCount, 2);
  assert.equal(f.authors, 1);
  assert.ok(f.services.every((s) => !/^(about|contact|blog)$/i.test(s)));
  const calls = [];
  const ops = {
    createLanding: async (siteId, b) => { calls.push(["create", b.slug, b.look.options.post_skin]); return { landingId: "L1", slug: b.slug }; },
    updateLanding: async (siteId, id, b) => { calls.push(["update", id, b.intro]); return { landingId: id, slug: b.slug }; },
    createTerm: async (siteId, t) => { calls.push(["term", t.kind, t.name]); if (t.name === "Dupe") throw new Error("There is already a category called Dupe."); return {}; },
  };
  const state = { landings: [{ landingId: "L1", name: "Blog", slug: "blog", kind: "blog", intro: "Hi" }], terms: [{ kind: "category", name: "Tips" }] };
  const made = await saveBlogPage(ops, "S", state, { landingId: null, name: "Blog", slug: "blog", kind: "blog", look: { options: { post_skin: "archive" } }, categories: ["Tips", "News", "Dupe"], tags: ["spring"] });
  assert.deepEqual(made, { landingId: "L1", slug: "blog" });
  assert.deepEqual(calls, [["create", "blog", "archive"], ["term", "category", "News"], ["term", "category", "Dupe"], ["term", "tag", "spring"]]);
  calls.length = 0;
  await saveBlogPage(ops, "S", state, { landingId: "L1", name: "Blog", slug: "blog", kind: "blog", look: { options: {} }, categories: [], tags: [] });
  assert.deepEqual(calls, [["update", "L1", "Hi"]], "saving again keeps the line about it");
});

test("Website Studio offers Set up with IDA and All settings on a selected Posts widget, and the guide drives the widget's own options", () => {
  const b = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
  assert.match(b, /data-testid="posts-guide-open"[\s\S]{0,400}?>Set up with IDA<\/button>/);
  assert.match(b, /data-testid="posts-guide-all"[\s\S]{0,400}?>All settings<\/button>/);
  assert.match(b, /setOptions=\{\(patch\) => commit\(Object\.entries\(patch\)\.reduce\(\(s2, \[k, v\]\) => setOption\(s2, page, w\.id, k, v\), site\)\)\}/);
  assert.match(b, /postsGuide: \{ widgetId: guideFor, focus: guidePreview\.focus/, "the outline reaches the preview only");
});
