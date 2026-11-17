// The Posts block's Query picker (approved mockup knowledge-base walks/MOCKUP_POSTS_QUERY_PICKER_2026-11-17.html;
// Brandon, 17 Nov 2026: "mockup approved, go with your recommendations"): Show posts from (a landing page or
// Every landing page), Include and Leave out chips from a pop-up of categories and tags with post counts, Any
// (the default) or All, and the live count. It replaces the typed Fill from box. Saved values from before
// (latest, landing:<slug>, category:<slug>, tag:<slug>) keep working and open in it (Gate D); publish honors
// the choice, and the filter tabs and topic pages respect the same scope; a new category is never added to a
// page by itself.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { readQuery, writeQuery, scopeOf, inScope, queryPosts, cardsFrom } from "../src/design/postsQuery.ts";
import { pickerItems, countFor, countLine, landingChoices, addPieces, pieceName } from "../src/design/postsQueryPicker.ts";
import { queryData } from "../src/arion/sites/blogGuide.ts";
import { withPostPages } from "../src/arion/sites/postPages.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { newPostsOptions, POSTS_OPTIONS } from "../src/design/widgets/posts.ts";

const ROOT = process.cwd();

// The drawing goes through react-dom/server (built first, so every test below is registered before the run starts).
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: { contents: `import { createElement } from "react"; import { renderToStaticMarkup } from "react-dom/server.browser"; export { PostsQueryPicker } from "./src/design/ui/PostsQueryPicker.tsx"; export const render = (C, props) => renderToStaticMarkup(createElement(C, props));`, resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx" },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);

/* -- the site: Articles (16 Brandon's Take, 10 Finance, 6 Build Your Business), How-to, tags ------------ */
const TAKE = { name: "Brandon's Take", slug: "brandons-take" };
const FIN = { name: "Finance", slug: "finance" };
const BYB = { name: "Build Your Business", slug: "build-your-business" };
const HOWC = { name: "How-To & Resources", slug: "how-to-resources" };
const ARION = { name: "ARION", slug: "arion" };
const SPARK = { name: "SPARK", slug: "spark" };
const LANDINGS = [{ landingId: "L1", name: "Articles", slug: "articles", kind: "blog", intro: null }, { landingId: "L2", name: "How-to", slug: "how-to", kind: "blog", intro: null }];
let n = 0;
const post = (cats, tags, landingId = "L1") => {
  n++;
  return { postId: `P${n}`, landingId, title: `Post ${n}`, slug: `post-${n}`, excerpt: "", bodyHtml: "<p>x</p>", image: null, status: "published", publishedAt: new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString(), authorName: "Brandon", seoTitle: null, seoDescription: null, focusKeyword: null, noindex: false, source: "platform", updatedAt: null, categories: cats, tags };
};
const POSTS = [
  ...Array.from({ length: 16 }, (_, i) => post([TAKE], i < 4 ? [ARION] : [])),
  ...Array.from({ length: 10 }, (_, i) => post([FIN], i < 5 ? [SPARK] : [])),
  ...Array.from({ length: 6 }, () => post([BYB], [])),
  ...Array.from({ length: 5 }, () => post([HOWC], [ARION], "L2")),
];
const TERMS = [TAKE, FIN, BYB, HOWC].map((c) => ({ kind: "category", ...c, description: null })).concat([ARION, SPARK].map((t) => ({ kind: "tag", ...t, description: null })));
const CONTENT = { landings: LANDINGS, posts: POSTS, terms: TERMS };
const slugsOf = (p) => p.slug;

function build(source, extra = {}, at = "articles") {
  const s = iaSampleSite();
  s.pages.push({ ...s.pages[0], id: "art", title: "Articles", meta: { slug: at }, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "w", type: "posts", content: { posts: [], source }, options: { ...newPostsOptions(), post_skin: "signal", posts_per_page: 12, filter_bar: true, ...extra } }] }] }] });
  return compileForPublish(s, { extraPages: (x) => withPostPages(x, CONTENT) });
}
/** Every post linked from the Articles list (all its pages). */
function listed(files, base = "articles") {
  const html = Object.entries(files).filter(([k]) => k === `${base}/index.html` || new RegExp(`^${base}/page/\\d+/index\\.html$`).test(k)).map(([, v]) => v).join("");
  return [...new Set([...html.matchAll(/href="\/(?:articles|how-to)\/(post-\d+)\/"/g)].map((m) => m[1]))].sort();
}
const want = (f) => POSTS.filter(f).map(slugsOf).sort();
const has = (p, slug) => [...p.categories, ...p.tags].some((t) => t.slug === slug);

/* -- 1. saved values from before open in the new picker (Gate D) ----------------------------------- */
test("saved values from before open in the picker as they were: latest, landing:<slug>, category:<slug>, tag:<slug>", () => {
  assert.deepEqual(readQuery("latest", {}), { landing: "", include: [], exclude: [], match: "any" });
  assert.deepEqual(readQuery("", {}), { landing: "", include: [], exclude: [], match: "any" });
  assert.deepEqual(readQuery("landing:articles", {}), { landing: "articles", include: [], exclude: [], match: "any" }, "Articles chosen, Include empty");
  assert.deepEqual(readQuery("category:brandons-take", {}), { landing: "", include: ["category:brandons-take"], exclude: [], match: "any" });
  assert.deepEqual(readQuery("tag:arion", { query_match: "all" }), { landing: "", include: ["tag:arion"], exclude: [], match: "all" });
  assert.deepEqual(writeQuery(readQuery("category:brandons-take", {})), { source: "latest", options: { query_include: "category:brandons-take", query_exclude: "", query_match: "any" } }, "saving it writes the new shape");
  assert.deepEqual(writeQuery({ landing: "articles", include: ["category:finance", "tag:spark"], exclude: ["tag:arion"], match: "all" }), { source: "landing:articles", options: { query_include: "category:finance,tag:spark", query_exclude: "tag:arion", query_match: "all" } });
  assert.equal(POSTS_OPTIONS.query_match.default, "any", "Any is the default (his yes to the recommendation)");
});

test("old saved Fill from values still publish what they did", () => {
  // On a page that is not a blog page's own address (the blog page's own pages list all of its posts).
  assert.deepEqual(listed(build("landing:articles", {}, "hub"), "hub"), want((p) => p.landingId === "L1"));
  assert.deepEqual(listed(build("category:finance", {}, "hub"), "hub"), want((p) => has(p, "finance")));
  assert.deepEqual(listed(build("tag:arion", {}, "hub"), "hub"), want((p) => has(p, "arion")), "a tag reaches across landing pages");
  assert.deepEqual(listed(build("latest", {}, "hub"), "hub"), want(() => true));
});

/* -- 2. the rule --------------------------------------------------------------------------------- */
test("a post shows when it has any (default) or all of the included pieces, and none of the left-out ones", () => {
  const any = scopeOf({ query_include: "category:finance,tag:arion" });
  assert.equal(inScope(["category:finance"], any), true);
  assert.equal(inScope(["tag:arion"], any), true);
  assert.equal(inScope(["category:brandons-take"], any), false);
  const all = scopeOf({ query_include: "category:finance,tag:spark", query_match: "all" });
  assert.equal(inScope(["category:finance", "tag:spark"], all), true);
  assert.equal(inScope(["category:finance"], all), false);
  const out = scopeOf({ query_exclude: "tag:arion" });
  assert.equal(inScope(["category:brandons-take", "tag:arion"], out), false);
  assert.equal(inScope(["category:brandons-take"], out), true, "empty Include = every post");
  assert.equal(inScope(["category:finance"], scopeOf({ query_include: "Finance" })), false, "a piece written by hand that is not category:/tag: matches nothing, never everything");
});

test("publish honors Include, Leave out and Any / All, on every page of the list", () => {
  assert.deepEqual(listed(build("landing:articles", { query_include: "category:brandons-take,category:finance" })), want((p) => p.landingId === "L1" && (has(p, "brandons-take") || has(p, "finance"))));
  assert.deepEqual(listed(build("landing:articles", { query_exclude: "tag:arion,category:build-your-business" })), want((p) => p.landingId === "L1" && !has(p, "arion") && !has(p, "build-your-business")));
  assert.deepEqual(listed(build("landing:articles", { query_include: "category:finance,tag:spark", query_match: "all" })), want((p) => p.landingId === "L1" && has(p, "finance") && has(p, "spark")));
  assert.deepEqual(listed(build("latest", { query_include: "tag:arion" })), want((p) => has(p, "arion")), "Every landing page + a tag");
});

test("the filter tabs and topic pages respect the same choice", () => {
  const f = build("landing:articles", { query_include: "category:brandons-take,category:finance", query_exclude: "tag:arion" });
  const bar = /<nav class="ia-filter-bar[\s\S]*?<\/nav>/.exec(f["articles/index.html"])[0];
  assert.match(bar, /\/articles\/category\/brandons-take\//);
  assert.match(bar, /\/articles\/category\/finance\//);
  assert.doesNotMatch(bar, /build-your-business/, "a category the choice leaves out has no tab");
  assert.equal(f["articles/category/build-your-business/index.html"], undefined);
  assert.deepEqual(listed(f, "articles/category/brandons-take"), want((p) => has(p, "brandons-take") && !has(p, "arion")), "the topic holds only what the block's choice lets through");

  // A blog page drawn from its saved look (no page of the owner's at its address): the same.
  const look = { options: { ...newPostsOptions(), post_skin: "signal", filter_bar: true, query_include: "category:brandons-take,category:finance" } };
  const g = compileForPublish(iaSampleSite(), { extraPages: (x) => withPostPages(x, { ...CONTENT, landings: [{ ...LANDINGS[0], look }, LANDINGS[1]] }) });
  const bar2 = /<nav class="ia-filter-bar[\s\S]*?<\/nav>/.exec(g["articles/index.html"])[0];
  assert.match(bar2, /\/articles\/category\/finance\//);
  assert.doesNotMatch(bar2, /build-your-business/);
  assert.deepEqual(listed(g), want((p) => p.landingId === "L1" && (has(p, "brandons-take") || has(p, "finance"))));
});

test("a new category is not added to a page by itself: a page with an Include shows only what it names", () => {
  const NEW = { name: "Brand New", slug: "brand-new" };
  const s = iaSampleSite();
  s.pages.push({ ...s.pages[0], id: "art", title: "Articles", meta: { slug: "articles" }, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "w", type: "posts", content: { posts: [], source: "landing:articles" }, options: { ...newPostsOptions(), post_skin: "signal", query_include: "category:finance" } }] }] }] });
  const f = compileForPublish(s, { extraPages: (x) => withPostPages(x, { ...CONTENT, posts: [...POSTS, post([NEW], [])], terms: [...TERMS, { kind: "category", ...NEW, description: null }] }) });
  assert.doesNotMatch(f["articles/index.html"], new RegExp(`/post-${n}/`));
  assert.match(f["category/brand-new/index.html"], new RegExp(`/post-${n}/`), "it still has the site's own category page");
});

test("a block without a look (Your site's cards) honors the choice too", () => {
  const s = iaSampleSite();
  s.pages.push({ ...s.pages[0], id: "plain", title: "Plain", meta: { slug: "plain" }, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "w", type: "posts", content: { posts: [], source: "latest" }, options: { count: 24, query_include: "category:build-your-business" } }] }] }] });
  const f = compileForPublish(s, { extraPages: (x) => withPostPages(x, CONTENT) });
  assert.deepEqual([...new Set([...f["plain/index.html"].matchAll(/href="\/articles\/(post-\d+)\/"/g)].map((m) => m[1]))].sort(), want((p) => has(p, "build-your-business")));
});

test("the cards carry their pieces (each category's and tag's own address) for the widget's own query", () => {
  const cards = cardsFrom([{ title: "a", categories: [{ name: "Brandon's Take", slug: "brandons-take" }], tags: [{ name: "ARION", slug: "arion" }] }, { title: "b", category: "Lawn Care", tags: ["Spring"] }]);
  assert.deepEqual(cards[0].terms, ["category:brandons-take", "tag:arion"]);
  assert.deepEqual(cards[1].terms, ["category:lawn-care", "tag:spring"]);
  assert.deepEqual(queryPosts(cards, { categories: [], orderby: "date", order: "DESC", scope: scopeOf({ query_include: "tag:arion" }) }).map((c) => c.title), ["a"]);
});

/* -- 3. the picker's list, counts and the live line ------------------------------------------------ */
const STATE = {
  landings: LANDINGS,
  terms: TERMS.map((t, i) => ({ termId: `T${i}`, kind: t.kind, name: t.name, slug: t.slug, description: null, posts: 0 })),
  posts: [...POSTS.map((p) => ({ postId: p.postId, landingId: p.landingId, status: "published", trashed: false, termIds: [...p.categories, ...p.tags].map((t) => `T${TERMS.findIndex((x) => x.slug === t.slug)}`) })),
    { postId: "D1", landingId: "L1", status: "draft", trashed: false, termIds: ["T0"] }, { postId: "X1", landingId: "L1", status: "published", trashed: true, termIds: ["T0"] }],
  landingLimit: null,
};
const DATA = queryData(STATE);

test("the pop-up lists categories then tags, the most used first, counted on the chosen landing page (live posts only)", () => {
  const items = pickerItems(DATA, "articles");
  assert.deepEqual(items.map((i) => `${i.kind}:${i.name}:${i.posts}`), ["category:Brandon's Take:16", "category:Finance:10", "category:Build Your Business:6", "category:How-To & Resources:0", "tag:SPARK:5", "tag:ARION:4"]);
  assert.deepEqual(pickerItems(DATA, "").find((i) => i.id === "tag:arion").posts, 9, "Every landing page counts them all");
  assert.deepEqual(pickerItems(DATA, "articles", "tag").map((i) => i.name), ["SPARK", "ARION"]);
  assert.deepEqual(pickerItems(DATA, "articles", "both", "fin").map((i) => i.name), ["Finance"]);
  assert.deepEqual(landingChoices(DATA).map((c) => c.label), ["Articles (/articles/)", "How-to (/how-to/)", "Every landing page"]);
  assert.deepEqual(addPieces(["category:finance"], ["category:finance", "tag:arion"]), ["category:finance", "tag:arion"]);
  assert.equal(pieceName(DATA, "category:brandons-take"), "Brandon's Take");
});

test("the live line counts what the choice holds", () => {
  assert.equal(countFor(DATA, readQuery("landing:articles", {})), 32);
  assert.equal(countFor(DATA, readQuery("landing:articles", { query_exclude: "tag:arion" })), 28);
  assert.equal(countFor(DATA, readQuery("latest", { query_include: "category:finance,tag:spark", query_match: "all" })), 5);
  assert.equal(countLine(73, { posts_per_page: 12, orderby: "date", order: "DESC" }), "This page will show about 73 posts, newest first, 12 per page.");
  assert.equal(countLine(1, { posts_per_page: 9, order: "ASC" }), "This page will show about 1 post, oldest first, 9 per page.");
});

/* -- 4. the drawing: the mockup's words, through react-dom/server -------------------------------- */
const draw = (source, options = {}, initialOpen = null) => ui.render(ui.PostsQueryPicker, { source, options: { posts_per_page: 12, ...options }, data: DATA, onChange: () => {}, initialOpen });
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("the Query panel draws as the mockup: Show posts from, Include, Leave out, A post shows when it has, the live line", () => {
  const h = draw("landing:articles");
  assert.match(h, /<option value="articles" selected="">Articles \(\/articles\/\)<\/option>/, "landing:articles opens with Articles chosen");
  assert.match(h, /<option value="">Every landing page<\/option>/);
  const t = text(h);
  for (const w of ["Show posts from", "Include", "+ Add", "Empty means every post on the landing page.", "Leave out", "A post shows when it has", "Any of the included pieces", "All of the included pieces", "This page will show about 32 posts , newest first, 12 per page."]) assert.ok(t.includes(w), w);
  assert.equal((t.match(/None/g) || []).length, 2, "Include and Leave out are empty");
  const old = draw("category:brandons-take");
  assert.match(old, /<option value="" selected="">Every landing page<\/option>/, "an older category source opens on Every landing page");
  assert.match(old, /data-piece="category:brandons-take"[^>]*><b[^>]*>Brandon&#x27;s Take<\/b><button type="button" aria-label="Remove Brandon&#x27;s Take"/);
});

test("the pop-up draws as the mockup: Both / Categories / Tags, search, Select all shown, N selected, the list with counts, Cancel / Add selected", () => {
  const t = text(draw("landing:articles", {}, "include"));
  for (const w of ['Add to "Include"', "Tick several, then Add", "Both", "Categories", "Tags", "Select all shown", "0 selected", "Brandon's Take Category", "16 posts", "SPARK Tag", "5 posts", "Cancel", "Add selected"]) assert.ok(t.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').includes(w), w);
  assert.match(draw("landing:articles", {}, "exclude"), /Add to &quot;Leave out&quot;/);
});

test("Website Studio draws the picker in place of the typed Fill from box (Query once the block has a look)", () => {
  const b = readFileSync(path.join(ROOT, "src/design/ui/DesignBuilder.tsx"), "utf8");
  assert.match(b, /k === "source"\) return w\.options\?\.post_skin \? null : \(\s*<PostsQueryPicker/);
  assert.match(b, /sec === "Query" && \(\s*<PostsQueryPicker/);
  assert.match(b, /!\(w\.type === "posts" && mode === "website" && \/\^query_\/\.test\(k\)\)/, "the three options are not drawn twice as typed boxes");
  assert.match(readFileSync(path.join(ROOT, "src/arion/sites/blogGuide.ts"), "utf8"), /query: queryData\(state\)/);
});
