// Gate D, the 115 rows once marked "covered as a whole" (Posts, Loop Grid, Portfolio, Taxonomy Filter, Search; 26 Nov 2026):
// the controls of the older widgets that had no Design Studio answer and were cheap to add to the Posts widget. Each is checked
// in the published files: Skip the first, words when empty, page-number words and side, title/summary/meta/tab colors,
// tab words/side/direction/gap, and the words' own alignment. The rest of the old controls are named in
// PARITY_STUDIO_OLD_WIDGETS_2026-11-26.md (covered by a named control, or later with the reason).
import test from "node:test";
import assert from "node:assert/strict";
import { withPostPages } from "../src/arion/sites/postPages.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { queryPosts, POSTS_OPTIONS } from "../src/design/widgets/posts.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { newPostsOptions } from "../src/design/widgets/posts.ts";

const ART = { landingId: "L1", name: "Articles", slug: "articles", kind: "blog", intro: null };
const CATS = [{ name: "Finance", slug: "finance" }, { name: "Operations", slug: "operations" }];
const post = (n) => ({
  postId: `P${n}`, landingId: "L1", title: `Post ${n}`, slug: `post-${n}`, excerpt: "", bodyHtml: `<p>${n}</p>`, image: null, status: "published",
  publishedAt: new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString(), authorName: "Brandon", seoTitle: null, seoDescription: null, focusKeyword: null,
  noindex: false, source: "platform", updatedAt: null, categories: [CATS[n % 2]], tags: [],
});
const mk = (n) => ({ landings: [ART], posts: Array.from({ length: n }, (_, i) => post(i + 1)), terms: CATS.map((c) => ({ kind: "category", ...c, description: null })) });
const looked = (extra) => ({ id: "pw", type: "posts", content: { posts: [], source: "latest" }, options: { ...newPostsOptions(), post_skin: "signal", posts_per_page: 3, filter_bar: true, ...extra } });
function build(extra, n = 8) {
  const s = iaSampleSite();
  s.pages[0] = { ...s.pages[0], sections: [{ id: "s1", columns: [{ id: "c1", widgets: [looked(extra)] }] }] };
  const files = compileForPublish(s, { extraPages: (x) => withPostPages(x, mk(n)) });
  const css = Object.entries(files).filter(([f]) => f.endsWith(".css")).map(([, b]) => b).join("") + files["index.html"];
  return { html: files["index.html"], css, files };
}
const titles = (html) => [...html.matchAll(/class="ia-card-title"[^>]*>(?:<a[^>]*>)?([^<]+)/g)].map((m) => m[1]);

test("Skip the first: the list starts after the posts skipped, and the pages count what is left", () => {
  const all = titles(build({ pagination_type: "numbers" }).html);
  const skipped = build({ query_offset: 2, pagination_type: "numbers" });
  assert.ok(all.length >= 2);
  assert.ok(!titles(skipped.html).includes(all[0]) && !titles(skipped.html).includes(all[1]), "the first two are gone");
  // 8 posts, 1 featured on page 1, per page 3; skipping 6 leaves 2: one page, no page numbers.
  assert.ok(!/class="ia-pagination"/.test(build({ query_offset: 6 }).html));
});

test("queryPosts offsets after the order is applied", () => {
  const cards = Array.from({ length: 5 }, (_, i) => ({ title: `T${i}`, href: `/${i}`, iso: `2026-01-0${5 - i}`, categories: [], views: 0 }));
  assert.deepEqual(queryPosts(cards, { categories: [], orderby: "date", order: "DESC", offset: 2 }).map((c) => c.title), ["T2", "T3", "T4"]);
  assert.deepEqual(queryPosts(cards, { categories: [], orderby: "date", order: "ASC", offset: 1 }).map((c) => c.title), ["T3", "T2", "T1", "T0"]);
  assert.equal(queryPosts(cards, { categories: [], orderby: "date", order: "DESC" }).length, 5);
});

test("page numbers: words for newer/older, and the side they sit on", () => {
  const b = build({ pagination_prev_label: "Newer posts", pagination_next_label: "Older posts", pagination_align: "end" }, 20);
  assert.match(b.html, /aria-label="Older">Older posts<\/a>/);
  assert.match(b.css, /--ia-pg-justify:flex-end/);
  const plain = build({}, 20);
  assert.match(plain.html, /aria-label="Older">&rarr;<\/a>/);
  assert.ok(!plain.css.includes("--ia-pg-justify:"));
});

test("title, summary, meta and tab colors, tab words, side, direction and gap", () => {
  const b = build({ title_color: "#112233", excerpt_color: "#223344", meta_color: "#334455", filter_text_color: "#445566", filter_all_label: "Everything", filter_align: "center", filter_direction: "down", filter_gap: 12, card_text_align: "center" });
  for (const v of ["--ia-tt-color:#112233", "--ia-te-color:#223344", "--ia-tm-color:#334455", "--ia-fb-color:#445566", "--ia-fb-justify:center", "--ia-fb-dir:column", "--ia-fb-gap:12px", "text-align:center"]) assert.ok(b.css.includes(v), v);
  assert.match(b.html, /data-filter="all">Everything<\/a>/);
  const d = build({});
  assert.match(d.html, /data-filter="all">All<\/a>/);
  for (const v of ["--ia-tt-color:", "--ia-fb-dir:", "--ia-fb-gap:"]) assert.ok(!d.css.includes(v), `${v} not set by default`);
});

test("words when there are no posts: the owner's, else the old line", () => {
  assert.match(build({ nothing_found_text: "Nothing here yet, check back soon." }, 0).html, /ia-no-posts">Nothing here yet, check back soon\.</);
  assert.match(build({}, 0).html, /ia-no-posts">No posts yet\.</);
});

test("every new control is on the panel, hidden until a look is picked, and saved with the widget", () => {
  for (const k of ["query_offset", "nothing_found_text", "pagination_align", "pagination_prev_label", "pagination_next_label", "title_color", "excerpt_color", "meta_color", "card_text_align", "filter_all_label", "filter_align", "filter_direction", "filter_gap", "filter_text_color"]) {
    assert.ok(POSTS_OPTIONS[k], k);
    assert.equal(POSTS_OPTIONS[k].showIf?.((x) => (x === "post_skin" ? "" : x === "filter_bar" ? true : "")), false, `${k} hidden with no look`);
  }
});

test("Search: the button can be left off (visitors press Enter); on by default", async () => {
  const { compilePage } = await import("../src/design/compile.ts");
  const doc = (options) => ({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "Home", theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "sr", type: "site-search", content: {}, ...(options ? { options } : {}) }] }] }] });
  assert.match(compilePage(doc()).html, /<button type="submit">Search<\/button>/);
  assert.match(compilePage(doc({ show_button: false })).html, /<input type="search" name="q"[^>]*><\/form>/);
  assert.ok(!compilePage(doc({ show_button: false })).html.includes('<button type="submit"'));
});
