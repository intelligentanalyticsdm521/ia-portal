// Brandon, walk 11 Nov 2026: "+New Posts - failed button doesn't open ... +New Posts with no landing page
// should trigger a popup that says create a landing page first." The button was disabled with a hover-only
// tooltip, so a click or a tap did nothing.
// Brandon, 12 Nov 2026 (approving the guided blog page): the popup's button opens Website Studio on a new
// blog page with the Posts widget placed and IDA's guide open; Back to your post returns to + New post.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ensureBlogPage, addBlogToMenu } from "../src/design/blogPage.ts";
import { openBlogGuide, closeStudio, studioTarget } from "../src/arion/sites/studioRoute.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { siteMenuItems } from "../src/design/siteParts.ts";
import { pagePathOf } from "../src/design/compile.ts";

const src = readFileSync(new URL("../src/arion/sites/PostsHub.tsx", import.meta.url), "utf8");
const btn = src.slice(src.indexOf('data-tour="posts-new"') - 200, src.indexOf('+ New post</button>'));

test("+ New post is never disabled; with no blog page it opens the popup", () => {
  assert.doesNotMatch(btn, /disabled=/, "a disabled button with a hover tooltip does nothing on a click");
  assert.match(btn, /landings\.length \? setSetup\(true\) : setNeedLanding\(true\)/);
});

test("the popup says your posts need a blog page; Let me choose the look opens Website Studio on the blog page with IDA's guide (or plans on a plan with none)", () => {
  // RR-a2.1 (28 Nov 2026): "Your posts need a blog page" with Make it and start my post (one click) and the
  // 4-step guide kept as Let me choose the look; a plan with no blog page keeps "Create your blog page first".
  assert.match(src, /title=\{limit === 0 \? 'Create your blog page first' : NEED_BLOG_WORDS\.title\}/);
  assert.match(src, /data-testid="need-landing-create"[^>]*onClick=\{\(\) => \{ void startBlogPage\(\); \}\}/);
  assert.match(src, /data-testid="need-landing-oneclick"[^>]*onClick=\{\(\) => \{ void makeBlogAndPost\(\); \}\}/);
  assert.doesNotMatch(src, /setNeedLanding\(false\); setLandingModal\('new'\)/, "no longer the four-box pop-up");
  assert.match(src, /openBlogGuide\(params, made\.pageId, made\.widgetId, true\)/);
  assert.match(src, /limit === 0[\s\S]{0,80}See plans/);
});

test("the blog page is a normal Studio page with a Posts widget in a look, filled from its own address; pressing twice never makes two", () => {
  const site = iaSampleSite();
  const before = site.pages.length;
  const r = ensureBlogPage(site, []);
  assert.equal(r.site.pages.length, before + 1);
  const page = r.site.pages.find((d) => d.id === r.pageId);
  assert.equal(page.title, "Blog");
  const w = page.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).find((x) => x.id === r.widgetId);
  assert.equal(w.type, "posts");
  assert.equal(w.options.post_skin, "signal", "the look is on: the 13 looks and every panel");
  assert.equal(w.content.source, `landing:${page.meta.slug}`);
  assert.equal(w.content.blogDraft, true);
  const again = ensureBlogPage(r.site, []);
  assert.equal(again.reused, true);
  assert.equal(again.pageId, r.pageId);
  assert.equal(again.site.pages.length, before + 1);
  // Once a blog page is made at that address, the next one is a new page at a free address.
  const third = ensureBlogPage(r.site, [page.meta.slug]);
  assert.equal(third.reused, false);
  assert.notEqual(third.site.pages.find((d) => d.id === third.pageId).meta.slug, page.meta.slug);
});

test("Create blog page puts the page in the menu once and it stops being a draft", () => {
  const r = ensureBlogPage(iaSampleSite(), []);
  const i = r.site.pages.findIndex((d) => d.id === r.pageId);
  const href = pagePathOf(r.site.pages[i], i);
  assert.ok(!siteMenuItems(r.site, pagePathOf).some((m) => m.link?.href === href), "not in the menu while it is being set up");
  const made = addBlogToMenu(r.site, i, r.widgetId);
  assert.equal(siteMenuItems(made, pagePathOf).filter((m) => m.link?.href === href).length, 1);
  assert.equal(siteMenuItems(addBlogToMenu(made, i, r.widgetId), pagePathOf).filter((m) => m.link?.href === href).length, 1, "once");
  const w = made.pages[i].sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).find((x) => x.id === r.widgetId);
  assert.equal(w.content.blogDraft, undefined);
});

test("the address opens the blog page with the guide and Back to your post; Back from the Studio clears both", () => {
  const p = openBlogGuide(new URLSearchParams("tab=posts"), "blog", "posts-1", true);
  assert.deepEqual(studioTarget(p), { kind: "page", id: "blog" });
  assert.equal(p.get("guide"), "posts-1");
  assert.equal(p.get("back"), "post");
  const back = closeStudio(p);
  assert.equal(back.toString(), "tab=posts");
});
