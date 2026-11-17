// D-POSTS-FILTER-TABS-PAGE-ONLY (MASTER_DEFECT_REGISTER, 17 Nov 2026). Brandon on the live /articles/ page:
// "there are only two brandon's take on the new articles page" (16 posts in that category, 2 of them on page 1;
// the tabs only hid and showed the 12 cards already on the page). His expectation: "if I search for a category
// it should show me all of those in that category and then switch to the pages view so I can see multiple pages
// of just that topic", and "when I hit older articles the category filter goes away".
// The fix (src/arion/sites/postPages.ts Listing, src/design/widgets/posts.ts filterLinks): a Posts widget with a
// look and its filter bar on gets /<page>/page/N/ and /<page>/category/<slug>/ (+ /page/N/) in the same look,
// every tab is a link to its topic's pages, and every page of the list keeps the same filter bar.
import test from "node:test";
import assert from "node:assert/strict";
import { withPostPages } from "../src/arion/sites/postPages.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { compilePage } from "../src/design/compile.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { newPostsOptions } from "../src/design/widgets/posts.ts";

const INS = { landingId: "L1", name: "Insights", slug: "insights", kind: "blog", intro: null };
const OTHER = { landingId: "L2", name: "News", slug: "news", kind: "blog", intro: null };
const TAKE = { name: "Brandon's Take", slug: "brandons-take" };
const CATS = [TAKE, { name: "How-To", slug: "how-to" }, { name: "Finance", slug: "finance" }, { name: "Operations", slug: "operations" }, { name: "SEO", slug: "seo" }, { name: "CRM", slug: "crm" }, { name: "Automation", slug: "automation" }, { name: "Software", slug: "software" }];

const post = (n, cat, landingId = "L1") => ({
  postId: `P${n}`, landingId, title: `Post ${n}`, slug: `post-${n}`, excerpt: `Summary ${n}`, bodyHtml: `<p>Words ${n}</p>`,
  image: null, status: "published", publishedAt: new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString(), authorName: "Brandon",
  seoTitle: null, seoDescription: null, focusKeyword: null, noindex: false, source: "platform", updatedAt: null,
  categories: [cat], tags: [],
});

// 16 Brandon's Take posts, the oldest 14 of them behind 40 newer posts of seven other topics (like the live site).
function posts() {
  const out = [];
  for (let i = 1; i <= 14; i++) out.push(post(i, TAKE));
  for (let i = 15; i <= 54; i++) out.push(post(i, CATS[1 + (i % 7)]));
  out.push(post(55, TAKE), post(56, TAKE));
  // Another blog page's Brandon's Take post: never on the Insights list.
  out.push(post(57, TAKE, "L2"));
  return out;
}
const content = () => ({ landings: [INS, OTHER], posts: posts(), terms: CATS.map((c) => ({ kind: "category", ...c, description: null })) });

const articlesOptions = (extra = {}) => ({ ...newPostsOptions(), post_skin: "signal", filter_bar: true, posts_per_page: 12, pagination_type: "none", archive_link: "/insights/page/2/", archive_label: "Older articles", ...extra });

/** The IA site: /insights/ (the blog page, its Posts widget's filter bar off) and /articles/ (a page whose Posts widget is filled from it, filter bar on). */
function site(articles = articlesOptions(), source = "landing:insights") {
  const s = iaSampleSite();
  const own = (id, slug, title, w) => ({ ...s.pages[0], id, title, meta: { slug }, sections: [{ id: `${id}-h`, columns: [{ id: `${id}-hc`, widgets: [{ id: `${id}-t`, type: "heading", content: { text: title }, options: { level: "h1" } }] }] }, { id: `${id}-s`, columns: [{ id: `${id}-c`, widgets: [w] }] }] });
  s.pages.push(own("ins", "insights", "Insights", { id: "posts-4016", type: "posts", content: { posts: [], source: "landing:insights" }, options: { ...newPostsOptions(), post_skin: "signal", filter_bar: false, posts_per_page: 12 } }));
  s.pages.push(own("art", "articles", "Articles", { id: "posts-4066", type: "posts", content: { posts: [], source }, options: articles }));
  return s;
}

const build = (s = site(), c = content()) => compileForPublish(s, { extraPages: (x) => withPostPages(x, c) });
const bar = (html) => /<nav class="ia-filter-bar[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "";
const linked = (html) => [...new Set([...html.matchAll(/href="\/insights\/(post-\d+)\/"/g)].map((m) => m[1]))];
const takeSlugs = [...Array.from({ length: 14 }, (_, i) => `post-${i + 1}`), "post-55", "post-56"];

test("the Brandon's Take tab is a link to that topic's own pages, which hold all 16 of its posts", () => {
  const f = build();
  const tab = /<a href="([^"]*)"[^>]*>Brandon&#39;s Take<\/a>|<a href="([^"]*)"[^>]*>Brandon's Take<\/a>/.exec(bar(f["articles/index.html"]));
  assert.ok(tab, "the tab is on /articles/");
  assert.equal(tab[1] ?? tab[2], "/articles/category/brandons-take/");
  assert.doesNotMatch(bar(f["articles/index.html"]), /data-filter=/, "tabs on a published list are links, not show/hide");
  const p1 = f["articles/category/brandons-take/index.html"];
  const p2 = f["articles/category/brandons-take/page/2/index.html"];
  assert.ok(p1 && p2, "the topic has its own page 1 and page 2");
  const got = [...linked(p1), ...linked(p2)].sort();
  assert.deepEqual(got, [...takeSlugs].sort(), "all 16, and only Brandon's Take posts");
  assert.equal(f["articles/category/brandons-take/page/3/index.html"], undefined);
});

test("a tab only ever shows posts the widget's Fill from holds (another blog page's post in the same topic stays off)", () => {
  const f = build();
  const all = Object.entries(f).filter(([k]) => k.startsWith("articles/")).map(([, v]) => v).join("");
  assert.doesNotMatch(all, /\/news\/post-57\//);
  // Fill from: latest takes every blog page's posts, so that one is on its topic pages too.
  const latest = build(site(articlesOptions(), "latest"));
  const t = latest["articles/category/brandons-take/index.html"] + (latest["articles/category/brandons-take/page/2/index.html"] ?? "");
  assert.match(t, /\/news\/post-57\//);
});

test("every page of the list keeps the same filter bar: page 2 of All and each topic page, with the tab of the page you are on lit", () => {
  const f = build();
  const first = bar(f["articles/index.html"]);
  assert.ok(first, "page 1 has the bar");
  const tabsOf = (b) => [...b.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
  for (const k of ["articles/page/2/index.html", "articles/page/4/index.html", "articles/category/brandons-take/index.html", "articles/category/brandons-take/page/2/index.html", "articles/category/finance/index.html"]) {
    assert.ok(f[k], k);
    assert.deepEqual(tabsOf(bar(f[k])), tabsOf(first), `${k}: the same tabs, in the same order`);
    assert.match(f[k], /class="ia-posts ia-skin-signal/, `${k}: the same look`);
  }
  assert.match(bar(f["articles/index.html"]), /<a href="\/articles\/" class="active"/, "All is lit on page 1");
  assert.match(bar(f["articles/category/brandons-take/page/2/index.html"]), /class="active" aria-current="page">Brandon/);
  assert.doesNotMatch(bar(f["articles/category/brandons-take/page/2/index.html"]), /<a href="\/articles\/" class="active"/);
});

test("Older articles walks the list it is on (All, or the topic), and is gone on the last page", () => {
  const f = build();
  const older = (html) => /<div class="ia-archive-link"><a href="([^"]*)">Older articles<\/a>/.exec(html)?.[1] ?? null;
  assert.equal(older(f["articles/index.html"]), "/articles/page/2/", "it stays on this list (it pointed at /insights/page/2/, whose look has no filter bar)");
  assert.equal(older(f["articles/page/2/index.html"]), "/articles/page/3/");
  assert.equal(older(f["articles/category/brandons-take/index.html"]), "/articles/category/brandons-take/page/2/");
  assert.equal(older(f["articles/category/brandons-take/page/2/index.html"]), null, "the last page of the topic");
  // An Older link somewhere else is the owner's and is kept.
  const g = build(site(articlesOptions({ archive_link: "https://example.org/archive/" })));
  assert.equal(older(g["articles/page/2/index.html"]), "https://example.org/archive/");
});

test("the topic and later pages stay out of search; the page the owner made is kept as made", () => {
  const f = build();
  for (const k of ["articles/page/2/index.html", "articles/category/brandons-take/index.html", "articles/category/brandons-take/page/2/index.html"]) assert.match(f[k], /<meta name="robots" content="noindex/, k);
  assert.doesNotMatch(f["articles/index.html"], /<meta name="robots" content="noindex/);
  assert.match(f["articles/category/brandons-take/index.html"], /<h1[^>]*>Articles<\/h1>/, "the owner's own page, copied");
});

test("More topics keeps working: the tabs past Most tabs shown sit in the dropdown, as links", () => {
  const f = build(site(articlesOptions({ filter_max_tabs: 3 })));
  const b = bar(f["articles/category/software/index.html"]);
  const drop = /<div class="ia-filter-dropdown">([\s\S]*?)<\/div>/.exec(b)?.[1] ?? "";
  assert.match(b, /<button type="button">More topics/);
  assert.match(drop, /href="\/articles\/category\/software\/" class="active"/, "the lit tab may sit in the dropdown");
  assert.equal([...drop.matchAll(/<a /g)].length, CATS.length - 3);
});

test("a blog page drawn from its look (no page of the owner's at its address) gets the same topic pages", () => {
  const s = iaSampleSite();
  const look = { options: { ...newPostsOptions(), post_skin: "dispatch", filter_bar: true, posts_per_page: 12 } };
  const f = compileForPublish(s, { extraPages: (x) => withPostPages(x, { ...content(), landings: [{ ...INS, look }, OTHER] }) });
  assert.match(bar(f["insights/index.html"]), /href="\/insights\/category\/brandons-take\/"/);
  assert.deepEqual([...linked(f["insights/category/brandons-take/index.html"]), ...linked(f["insights/category/brandons-take/page/2/index.html"])].sort(), [...takeSlugs].sort());
  assert.equal(bar(f["insights/page/3/index.html"]), bar(f["insights/index.html"]), "page 3 keeps page 1's bar, All lit");
});

test("a filter bar that is off makes no topic pages, and the Studio preview's tabs still show and hide the cards on the page", () => {
  const f = build(site(articlesOptions({ filter_bar: false })));
  assert.equal(Object.keys(f).some((k) => k.startsWith("articles/category/") || k.startsWith("articles/page/")), false);
  const w = { id: "w1", type: "posts", content: { posts: [] }, options: articlesOptions() };
  const doc = { schema: "ia-design", version: 1, mode: "website", id: "p", title: "Blog", theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [w] }] }] };
  const c = compilePage(doc, { pagePath: "/blog/", annotate: true });
  assert.match(c.html, /data-filter="all"/);
  assert.match(c.html, /data-filter="tips"/);
});

test("the live set-up since 17 Nov: the blog page itself is /articles/ (the owner's page, Fill from landing:articles, filter bar on)", () => {
  const ART = { ...INS, slug: "articles", name: "Articles" };
  const s = iaSampleSite();
  s.pages.push({ ...s.pages[0], id: "art", title: "Articles", meta: { slug: "articles" }, sections: [{ id: "h", columns: [{ id: "hc", widgets: [{ id: "t", type: "heading", content: { text: "Articles" }, options: { level: "h1" } }] }] }, { id: "s", columns: [{ id: "c", widgets: [{ id: "posts-4066", type: "posts", content: { posts: [], source: "landing:articles" }, options: articlesOptions({ archive_link: "/articles/page/2/" }) }] }] }] });
  const f = compileForPublish(s, { extraPages: (x) => withPostPages(x, { ...content(), landings: [ART, OTHER] }) });
  const p2 = f["articles/page/2/index.html"];
  assert.match(p2, /<h1[^>]*>Articles<\/h1>/, "page 2 is the owner's page, not a bare list");
  assert.equal(bar(p2), bar(f["articles/index.html"]), "page 2 keeps page 1's filter bar");
  assert.match(p2, /<a href="\/articles\/page\/3\/">Older articles<\/a>/);
  const all = (f["articles/category/brandons-take/index.html"] ?? "") + (f["articles/category/brandons-take/page/2/index.html"] ?? "");
  assert.deepEqual([...new Set([...all.matchAll(/href="\/articles\/(post-\d+)\/"/g)].map((m) => m[1]))].sort(), [...takeSlugs].sort());
});
