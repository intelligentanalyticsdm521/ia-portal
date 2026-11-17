// Brandon, 17 Nov 2026, the live IA site: the Insights hub (/insights/, a Studio page that is not a blog
// page's address, Fill from latest) showed page numbers /insights/page/2/ ... /page/8/ and every one was a
// 404: publish (src/arion/sites/postPages.ts) only made /<landing>/page/N/ for blog pages. Now any page whose
// Posts block has a look and pages (page numbers or Load more) gets its own page 2 on, in the same look with
// the same filter bar. This test compiles a site with every kind of list and follows every link a list makes.
import test from "node:test";
import assert from "node:assert/strict";
import { withPostPages } from "../src/arion/sites/postPages.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { newPostsOptions } from "../src/design/widgets/posts.ts";

const ART = { landingId: "L1", name: "Articles", slug: "articles", kind: "blog", intro: null };
const HOW = { landingId: "L2", name: "How-to", slug: "how-to", kind: "blog", intro: null };
const CATS = [{ name: "Brandon's Take", slug: "brandons-take" }, { name: "Finance", slug: "finance" }, { name: "Operations", slug: "operations" }, { name: "How-To & Resources", slug: "how-to-resources" }];
const post = (n) => ({
  postId: `P${n}`, landingId: n % 5 === 0 ? "L2" : "L1", title: `Post ${n}`, slug: `post-${n}`, excerpt: "", bodyHtml: `<p>${n}</p>`, image: null, status: "published",
  publishedAt: new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString(), authorName: "Brandon", seoTitle: null, seoDescription: null, focusKeyword: null,
  noindex: false, source: "platform", updatedAt: null, categories: [CATS[n % 5 === 0 ? 3 : n % 3]], tags: [{ name: "ARION", slug: "arion" }],
});
const content = { landings: [ART, HOW], posts: Array.from({ length: 60 }, (_, i) => post(i + 1)), terms: [...CATS.map((c) => ({ kind: "category", ...c, description: null })), { kind: "tag", name: "ARION", slug: "arion", description: null }] };

const looked = (id, source, extra = {}) => ({ id, type: "posts", content: { posts: [], source }, options: { ...newPostsOptions(), post_skin: "signal", posts_per_page: 12, ...extra } });
const page = (s, id, slug, w) => ({ ...s.pages[0], id, title: id, meta: { slug }, sections: [{ id: `${id}-s`, columns: [{ id: `${id}-c`, widgets: [w] }] }] });

function site() {
  const s = iaSampleSite();
  s.pages[0] = { ...s.pages[0], sections: [...s.pages[0].sections, { id: "home-posts", columns: [{ id: "home-c", widgets: [looked("home-w", "latest", { posts_per_page: 6, filter_bar: true })] }] }] };
  s.pages.push(page(s, "insights", "insights", looked("ins-w", "latest", { filter_bar: true })));
  s.pages.push(page(s, "articles", "articles", looked("art-w", "landing:articles", { filter_bar: true, pagination_type: "none", archive_link: "/articles/page/2/", archive_label: "Older articles" })));
  s.pages.push(page(s, "reading", "reading", looked("read-w", "landing:how-to", { filter_bar: false, pagination_type: "load_more", posts_per_page: 4 })));
  return s;
}

const fileOf = (href) => (href === "/" ? "index.html" : `${href.replace(/^\/+|\/+$/g, "")}/index.html`);

test("every link a list makes (page numbers, Load more, filter tabs, Older) opens a page publish made", () => {
  const files = compileForPublish(site(), { extraPages: (x) => withPostPages(x, content) });
  const broken = [];
  let seen = 0;
  for (const [f, html] of Object.entries(files)) {
    if (!f.endsWith(".html")) continue;
    const parts = [
      ...[...html.matchAll(/<nav class="ia-pagination"[\s\S]*?<\/nav>/g)].map((m) => m[0]),
      ...[...html.matchAll(/<nav class="ia-filter-bar[\s\S]*?<\/nav>/g)].map((m) => m[0]),
      ...[...html.matchAll(/<div class="ia-archive-link">[\s\S]*?<\/div>/g)].map((m) => m[0]),
    ].join("");
    const hrefs = [...parts.matchAll(/href="([^"#]+)"/g), ...html.matchAll(/data-next="([^"]+)"/g)].map((m) => m[1]).filter((h) => h.startsWith("/"));
    for (const h of hrefs) { seen++; if (!files[fileOf(h)]) broken.push(`${f}: ${h}`); }
  }
  assert.ok(seen > 40, `the site's lists make links (${seen})`);
  assert.deepEqual([...new Set(broken)], []);
});

test("the Insights hub (not a blog page, Fill from latest) gets its own page 2 on, in its look and with its filter bar", () => {
  const files = compileForPublish(site(), { extraPages: (x) => withPostPages(x, content) });
  assert.match(files["insights/index.html"], /<a href="\/insights\/page\/2\/">2<\/a>/);
  const p2 = files["insights/page/2/index.html"];
  assert.ok(p2, "page 2 exists");
  assert.match(p2, /class="ia-posts ia-skin-signal/);
  assert.match(p2, /<nav class="ia-filter-bar/);
  assert.match(p2, /<span class="current" aria-current="page">2<\/span>/);
  assert.match(p2, /<meta name="robots" content="noindex/);
  // Every post of Fill from latest is somewhere on the hub's pages, once.
  const all = Object.entries(files).filter(([k]) => k === "insights/index.html" || /^insights\/page\/\d+\/index\.html$/.test(k)).map(([, v]) => v).join("");
  for (let n = 1; n <= 60; n++) assert.match(all, new RegExp(`/post-${n}/"`), `post ${n}`);
});

test("the home page's list pages too (/page/2/), and Load more reads the next page of its own list", () => {
  const files = compileForPublish(site(), { extraPages: (x) => withPostPages(x, content) });
  assert.match(files["index.html"], /href="\/page\/2\/"/);
  assert.ok(files["page/2/index.html"]);
  assert.equal(files["category/finance/index.html"] !== undefined, true, "the site's own category pages are still there");
  assert.match(files["reading/index.html"], /data-next="\/reading\/page\/2\/"/);
  assert.ok(files["reading/page/2/index.html"]);
  assert.doesNotMatch(files["reading/page/2/index.html"], /\/articles\/post-1\//, "How-to only");
});
