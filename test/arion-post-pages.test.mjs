// test/arion-post-pages.test.mjs — posts compiled like pages (SCOPE_ARION_REDESIGN
// step 5, piece 5; src/arion/sites/postPages.ts): every landing page, post,
// category and tag gets its page from the builder's own compiler; the builder's
// Posts widgets are filled from the platform; a page the owner built at a
// landing page's address is kept; long lists page; nothing that runs gets in;
// the same posts make the same files.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { withPostPages, splitBody, postDate, PER_PAGE } from "../src/arion/sites/postPages.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";

const L = { landingId: "L1", name: "Lawn Tips", slug: "tips", kind: "blog", intro: "Seasonal advice from our crew." };
const post = (n, extra = {}) => ({
  postId: `P${n}`, landingId: "L1", title: `Post ${n}`, slug: `post-${n}`, excerpt: `Summary ${n}`,
  bodyHtml: `<h2>Part ${n}</h2><p>Words <a href="/contact/">call us</a></p><figure><img src="https://cdn.example.org/${n}.jpg" alt="Pic ${n}" width="800" height="600"><figcaption>Caption ${n}</figcaption></figure><p>After</p>`,
  image: { src: `https://cdn.example.org/f${n}.jpg`, alt: `Feature ${n}` }, status: "published",
  publishedAt: new Date(Date.UTC(2026, 9, n)).toISOString(), authorName: "Avery", seoTitle: null, seoDescription: null,
  focusKeyword: null, noindex: false, source: "platform", updatedAt: "2026-10-22T00:00:00Z",
  categories: [{ name: "Lawn", slug: "lawn" }], tags: [{ name: "Spring", slug: "spring" }], ...extra,
});
const content = (posts) => ({ landings: [L], posts, terms: [{ kind: "category", name: "Lawn", slug: "lawn", description: null }, { kind: "tag", name: "Spring", slug: "spring", description: null }] });

function siteWithPostsWidget(source) {
  const s = iaSampleSite();
  s.pages[0].sections.push({ id: "latest", columns: [{ id: "latest-c1", widgets: [{ id: "lp", type: "posts", content: { posts: [{ title: "Sample card", link: { href: "#" } }], ...(source ? { source } : {}) }, options: { count: 3 } }] }] });
  return s;
}

test("each landing page, post, category and tag gets a page; the sitemap lists them", () => {
  const files = compileForPublish(siteWithPostsWidget(), { origin: "https://example.org", extraPages: (s) => withPostPages(s, content([post(1), post(2)])) });
  for (const f of ["tips/index.html", "tips/post-1/index.html", "tips/post-2/index.html", "category/lawn/index.html", "tag/spring/index.html"]) assert.ok(files[f], f);
  assert.match(files["sitemap.xml"], /<loc>https:\/\/example\.org\/tips\/post-1\/<\/loc>/);
  const p1 = files["tips/post-1/index.html"];
  assert.match(p1, /<h1[^>]*>Post 1<\/h1>/);
  assert.match(p1, /href="\/category\/lawn\/"/);
  assert.match(p1, /October 1, 2026/);
  assert.match(p1, /<img[^>]+src="https:\/\/cdn\.example\.org\/1\.jpg"/, "a picture in the body is a picture");
  assert.match(p1, /Caption 1/);
  assert.match(p1, /href="\/tag\/spring\/"/);
  assert.match(p1, /More from Lawn Tips/);
  assert.match(p1, /href="\/tips\/post-2\/"/, "three more from the landing page");
  assert.match(files["tips/index.html"], /Seasonal advice from our crew\./);
});

test("the builder's Posts widgets are filled from the platform, never a sample card", () => {
  const files = compileForPublish(siteWithPostsWidget(), { extraPages: (s) => withPostPages(s, content([post(1), post(2), post(3), post(4)])) });
  const home = files["index.html"];
  assert.doesNotMatch(home, /Sample card/);
  assert.match(home, /href="\/tips\/post-4\/"/, "newest first");
  assert.doesNotMatch(home, /href="\/tips\/post-1\/"/, "the widget's own count (3)");
  const none = compileForPublish(siteWithPostsWidget(), { extraPages: (s) => withPostPages(s, { landings: [], posts: [], terms: [] }) });
  assert.doesNotMatch(none["index.html"], /Sample card/, "no posts: an empty list, not a sample");
  const byTag = compileForPublish(siteWithPostsWidget("tag:nothing"), { extraPages: (s) => withPostPages(s, content([post(1)])) });
  assert.doesNotMatch(byTag["index.html"], /href="\/tips\/post-1\/"/, "Fill from tag: only that tag");
});

test("a page the owner built at the landing page's address is kept, and its Posts widget is filled", () => {
  const s = siteWithPostsWidget();
  s.pages.push({ ...s.pages[0], id: "tips", title: "Our tips page", meta: { slug: "tips" }, sections: [{ id: "own", columns: [{ id: "own-c1", widgets: [{ id: "own-h", type: "heading", content: { text: "Owner's own design" } }, { id: "own-p", type: "posts", content: { posts: [], source: "landing:tips" } }] }] }] });
  const files = compileForPublish(s, { extraPages: (x) => withPostPages(x, content([post(1)])) });
  assert.match(files["tips/index.html"], /Owner&#39;s own design|Owner's own design/);
  assert.match(files["tips/index.html"], /href="\/tips\/post-1\/"/);
});

test("long lists page 12 at a time; later pages say Newer posts and stay out of search", () => {
  const many = Array.from({ length: PER_PAGE + 1 }, (_, i) => post(i + 1));
  const files = compileForPublish(siteWithPostsWidget(), { extraPages: (s) => withPostPages(s, content(many)) });
  assert.ok(files["tips/page/2/index.html"]);
  assert.match(files["tips/index.html"], /href="\/tips\/page\/2\/"/);
  assert.match(files["tips/page/2/index.html"], /href="\/tips\/"/);
  assert.match(files["tips/page/2/index.html"], /noindex/);
  assert.equal(files["tips/page/3/index.html"], undefined);
});

test("nothing that runs gets in; the same posts make the same files", () => {
  const bad = post(1, { title: '<script>alert(1)</script>', bodyHtml: '<p onclick="x()">Hi</p><img src="javascript:alert(1)">', categories: [{ name: '"><script>x</script>', slug: "lawn" }] });
  const a = compileForPublish(siteWithPostsWidget(), { extraPages: (s) => withPostPages(s, content([bad])) });
  for (const [f, html] of Object.entries(a)) if (f.endsWith(".html")) assert.doesNotMatch(html, /<script>alert|<script>x|onclick=|src="javascript:/, f);
  const b = compileForPublish(siteWithPostsWidget(), { extraPages: (s) => withPostPages(s, content([bad])) });
  assert.deepEqual(a, b);
});

test("a body splits at its pictures into text and image widgets, in order", () => {
  let n = 0;
  const parts = splitBody('<p>One</p><img src="https://x.example/a.png" alt="A"><p>Two</p><figure><img src="/m/b.png" alt="B"><figcaption>Cap</figcaption></figure>', () => `w${++n}`);
  assert.deepEqual(parts.map((w) => w.type), ["text", "image", "text", "image"]);
  assert.equal(parts[1].content.image.src, "https://x.example/a.png");
  assert.equal(parts[3].content.caption, "Cap");
  assert.equal(postDate("2026-10-22T03:00:00Z"), "October 22, 2026");
  assert.equal(postDate(null), "");
});

test("postPages changes nothing in the builder's own files", () => {
  const src = fs.readFileSync(new URL("../src/arion/sites/postPages.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /from ['"]\.\.\/\.\.\/design\/(compile|widgets)/, "it calls the compiler through compileForPublish only");
});

test("every published site has its own 404 page (the owner's when there is one), kept out of the sitemap, with the latest posts", () => {
  const files = compileForPublish(siteWithPostsWidget(), { origin: "https://example.org", extraPages: (s) => withPostPages(s, content([post(1)])) });
  assert.ok(files["404/index.html"]);
  assert.match(files["404/index.html"], /We could not find that page/);
  assert.match(files["404/index.html"], /href="\/tips\/post-1\/"/, "the latest posts are filled");
  assert.doesNotMatch(files["sitemap.xml"], /404/);
  const own = siteWithPostsWidget();
  own.pages.push({ ...own.pages[0], id: "missing", title: "Lost?", meta: { slug: "404" }, sections: [{ id: "m", columns: [{ id: "m-c1", widgets: [{ id: "m-h", type: "heading", content: { text: "Our own lost page" } }] }] }] });
  const mine = compileForPublish(own, {});
  assert.match(mine["404/index.html"], /Our own lost page/);
  assert.doesNotMatch(mine["404/index.html"], /We could not find that page/);
});

/* ── The blog page keeps its look (approved flow 11 Nov 2026; arion-api migration 140) ── */

const LOOK = { options: { post_skin: "archive", post_theme: "dark", post_preset: "bold", posts_per_page: 2, show_subscribe: true, pagination_type: "numbers" } };
const looked = (posts, look = LOOK) => ({ ...content(posts), landings: [{ ...L, look }] });
const NOW = new Date("2026-11-12T12:00:00Z");

test("a blog page with a look: its own page and page 2 on are drawn in that look, paged the way the widget pages", () => {
  const ps = [post(1), post(2), post(3), post(4), post(5)];
  const files = compileForPublish(siteWithPostsWidget(), { origin: "https://example.org", extraPages: (s) => withPostPages(s, looked(ps), NOW) });
  const p1 = files["tips/index.html"];
  assert.match(p1, /class="ia-posts ia-skin-archive ia-theme-dark ia-preset-bold/);
  assert.match(p1, /class="ia-issue-item"/, "Archive's newsletter list");
  assert.match(p1, /class="ia-subscribe"/, "the subscribe bar the look turned on");
  assert.match(p1, /href="\/tips\/page\/2\/"/, "page numbers to page 2");
  assert.ok(files["tips/page/2/index.html"] && files["tips/page/3/index.html"], "5 posts, 2 a page (Archive has no featured spot)");
  assert.ok(!files["tips/page/4/index.html"]);
  assert.match(files["tips/page/2/index.html"], /href="\/tips\/post-3\/"/);
  assert.match(files["tips/page/2/index.html"], /<span class="current" aria-current="page">2<\/span>/);
});

test("the blog's Studio page wins: its Posts widget's look is the one page 2 and the post pages wear", () => {
  const s = siteWithPostsWidget();
  s.pages.push({ ...s.pages[0], id: "blog", title: "Tips", meta: { slug: "tips" }, sections: [{ id: "b", columns: [{ id: "b-c1", widgets: [{ id: "bw", type: "posts", content: { source: "landing:tips" }, options: { post_skin: "dispatch", posts_per_page: 1 } }] }] }] });
  const files = compileForPublish(s, { extraPages: (x) => withPostPages(x, looked([post(1), post(2), post(3)]), NOW) });
  assert.match(files["tips/index.html"], /ia-skin-dispatch/, "the owner's page, not a made one");
  assert.match(files["tips/page/2/index.html"], /ia-skin-dispatch/, "the Studio widget's look, not the saved one");
  assert.match(files["tips/post-1/index.html"], /ia-skin-dispatch/);
});

test("a post's page wears its blog's skin: breadcrumb, category links, read time, tag pills, share, author box, side column, related posts", () => {
  const files = compileForPublish(siteWithPostsWidget(), { origin: "https://example.org", extraPages: (s) => withPostPages({ ...s, origin: "https://example.org" }, looked([post(1), post(2), post(3)]), NOW) });
  const p = files["tips/post-1/index.html"];
  assert.match(p, /aria-label="Breadcrumb"/);
  assert.match(p, /href="\/tips\/"[^>]*>Lawn Tips</);
  assert.match(p, /href="\/category\/lawn\/"/);
  assert.match(p, /\d+ min read/);
  assert.match(p, /href="\/tag\/spring\/"[^>]*>[^<]*#Spring/, "tag pill");
  assert.match(p, /facebook\.com\/sharer\/sharer\.php\?u=https%3A%2F%2Fexample\.org%2Ftips%2Fpost-1%2F/);
  assert.match(p, /Written by Avery/);
  assert.match(p, /More from Lawn Tips/);
  assert.match(p, /You might also like/);
  assert.match(p, /ia-skin-archive|ia-skin-dispatch/, "related posts in the look");
  const plain = compileForPublish(siteWithPostsWidget(), { extraPages: (s) => withPostPages(s, content([post(1), post(2)]), NOW) });
  assert.doesNotMatch(plain["tips/post-1/index.html"], /ia-posts/, "no look: the post page is as before");
});

test("the Stats strip counts from the live posts and never makes a number up", () => {
  const s = siteWithPostsWidget();
  s.pages[0].sections.push({ id: "st", columns: [{ id: "st-c1", widgets: [{ id: "sw", type: "posts", content: {}, options: { post_skin: "signal", show_stats: true, stats_count: 3, stat_1_source: "post_count", stat_1_label: "Posts", stat_2_source: "subscriber_count", stat_2_label: "Subscribers", stat_3_source: "days_publishing", stat_3_label: "Days" } }] }] });
  const home = compileForPublish(s, { extraPages: (x) => withPostPages(x, content([post(1), post(2), post(3)]), NOW) })["index.html"];
  assert.match(home, /<div class="ia-stat-n">3<\/div><div class="ia-stat-l">Posts<\/div>/);
  assert.doesNotMatch(home, /Subscribers<\/div>/, "subscribers are not counted on the platform yet: left out, never made up");
  assert.match(home, /<div class="ia-stat-n">\d+<\/div><div class="ia-stat-l">Days<\/div>/);
});

test("category and tag pages wear the blog page's own page title section (its look and moving light), headed by their name; the widget's boxed title is off (IA 15 Nov)", () => {
  const s = siteWithPostsWidget();
  const hero = { id: "h", label: "Page title", style: { base: { background: "#F7F4F1" }, ambient: { name: "light", strength: "subtle" } }, columns: [{ id: "h-c1", widgets: [
    { id: "eb", type: "text", content: { body: "<p>Tips</p>" } },
    { id: "h1", type: "heading", content: { text: "Lawn Tips." }, options: { level: "h1", hlText: "Tips.", hlLook: "split" } },
    { id: "sub", type: "text", content: { body: "<p>Seasonal advice.</p>" } },
  ] }] };
  s.pages.push({ ...s.pages[0], id: "blog", title: "Tips", meta: { slug: "tips" }, sections: [hero, { id: "b", columns: [{ id: "b-c1", widgets: [{ id: "bw", type: "posts", content: { source: "landing:tips" }, options: { post_skin: "dispatch", posts_per_page: 1, show_hero: true } }] }] }] });
  const c = looked([post(1), post(2)]);
  c.terms = [{ kind: "category", name: "Lawn <Care>", slug: "lawn", description: "Mowing & more." }, { kind: "tag", name: "Spring", slug: "spring", description: null }];
  const out = withPostPages(s, c, NOW);
  const cat = out.pages.find((p) => p.meta?.slug === "category/lawn");
  assert.equal(cat.sections[0].label, "Page title");
  assert.deepEqual(cat.sections[0].style, hero.style, "the landing page's look and effect");
  const ws = cat.sections[0].columns[0].widgets;
  assert.deepEqual(ws.map((w) => w.type), ["text", "heading", "text"]);
  assert.equal(ws[1].content.text, "Lawn <Care>", "plain words; the heading widget escapes them");
  assert.equal(ws[1].options.hlText, undefined, "no highlight carried over");
  assert.equal(ws[2].content.body, "<p>Mowing &amp; more.</p>");
  const ids = JSON.stringify(cat).match(/"id":"[^"]+"/g);
  assert.equal(new Set(ids).size, ids.length, "fresh ids, none shared");
  assert.ok(!ids.includes('"id":"h1"'), "not the landing page's ids");
  const w = cat.sections[1].columns[0].widgets[0];
  assert.equal(w.options.show_hero, false, "the widget's boxed title is off");
  const tag = out.pages.find((p) => p.meta?.slug === "tag/spring");
  assert.deepEqual(tag.sections[0].columns[0].widgets.map((x) => x.type), ["text", "heading"], "no description: the line under the title is gone");
  assert.equal(tag.sections[0].columns[0].widgets[1].content.text, "Tagged: Spring");
  const p2 = out.pages.find((p) => p.meta?.slug === "category/lawn/page/2");
  assert.equal(p2.sections[0].columns[0].widgets[1].content.text, "Lawn <Care>, page 2");
  // A landing page with no title section of its own keeps the widget's boxed title.
  const html = compileForPublish(s, { extraPages: (x) => withPostPages(x, c, NOW) })["category/lawn/index.html"];
  assert.match(html, /<h1[^>]*>Lawn &lt;Care&gt;<\/h1>/, "escaped once on the page, never &amp;lt;");
  const plain = withPostPages(siteWithPostsWidget(), looked([post(1)]), NOW).pages.find((p) => p.meta?.slug === "category/lawn");
  assert.equal(plain.sections[0].columns[0].widgets[0].options.show_hero, true);
});
