/**
 * design/postsQuery.ts — which posts a Posts widget shows, pure (no drawing):
 * the Query panel (categories, order, what it lists), the featured post, the
 * filter bar's tabs, the Sample cards and the blog's pages. The widget
 * (design/widgets/posts.ts) and publish (arion/sites/postPages.ts, which makes
 * page 2 on) both read it, so the two can never page differently.
 */
import type { DesignSite, SlotValue } from "./schema";
import { asImage } from "./images";

/** Pages that are not something the business offers. */
export const NOT_A_SERVICE = /^(home|about|about us|contact|contact us|blog|news|newsletter|our work|portfolio|privacy|privacy policy|terms|faq|faqs|reviews|testimonials|careers|jobs|book|book now|gallery|thank you|thanks|404|lost\??)$/i;
/** A page that lists or sells the services rather than being one ("Services" on every generated website). */
const SERVICES_HUB = /^(services|our services|what we do|service area|service areas|areas we serve|shop|store|product|products|pricing|prices)$/i;
const plainText = (v: unknown): string => String(typeof v === "string" ? v : v && typeof v === "object" && typeof (v as { text?: unknown }).text === "string" ? (v as { text: string }).text : "")
  .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/**
 * What the business offers, read from its own website (never AI): each service's own page (a generated
 * website's /services/<name>/ pages), else the services grid's cards ("Service cards": an icon box per
 * service), else the page titles that are not a standard page or the Services page itself. Series video,
 * 13 Nov 2026: reading only page titles gave one category, "Services", on every generated website. PURE.
 */
export function servicesOf(site: Pick<DesignSite, "pages"> | null | undefined, max = 12): string[] {
  if (!site || !Array.isArray(site.pages)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (v: unknown) => {
    const t = plainText(v);
    if (!t || t.length > 60 || NOT_A_SERVICE.test(t) || SERVICES_HUB.test(t) || seen.has(t.toLowerCase())) return;
    seen.add(t.toLowerCase());
    out.push(t);
  };
  for (const d of site.pages) if (/^\/*services\/[^/]+/i.test(String(d.meta?.slug ?? ""))) add(d.title);
  if (!out.length) {
    for (const d of site.pages) for (const s of d.sections ?? []) {
      if (!/^service cards$/i.test(String(s.label ?? ""))) continue;
      for (const c of s.columns ?? []) for (const w of c.widgets ?? []) if (w.type === "icon-box") add(w.content?.title);
    }
  }
  if (!out.length) for (const d of site.pages.slice(1)) add(d.title);
  return out.slice(0, max);
}

/** The 13 looks, in the plugin's order. */
export const POSTS_SKINS = ["signal", "spotlight", "dispatch", "stream", "sidebar", "showcase", "atlas", "horizon", "archive", "edition", "editorial", "magazine", "broadsheet"] as const;
export type PostsSkin = (typeof POSTS_SKINS)[number];

/** Looks with no featured spot (the plugin's skins_without_featured). */
export const SKINS_WITHOUT_FEATURED: readonly string[] = ["dispatch", "stream", "archive"];

const str = (v: unknown): string => (v === null || v === undefined ? "" : typeof v === "object" ? "" : String(v));
const on = (v: unknown) => v === true || v === "yes" || v === "true";
/** A link as the widget keeps it (an address, or { href }). */
const hrefOf = (v: unknown): string => (typeof v === "string" && v ? v : v && typeof v === "object" && typeof (v as { href?: unknown }).href === "string" && (v as { href: string }).href ? (v as { href: string }).href : "#");

/** One post as the widget holds it (postPages.ts card(), or a Sample). */
export interface PostCard {
  title: string; excerpt: string; href: string; image: ReturnType<typeof asImage>; category: string; categories: string[];
  date: string; iso: string; author: string; readTime: string; views: number; tags: string[];
  price: string; status: string; specs: string; issue: string; sample: boolean;
  /** When it last changed (ISO), for Order by: Last changed. */
  modified: string;
  /** The kind of page it lives on (blog, newsletter, portfolio), for What it lists. */
  kind: string;
  /** Its categories and tags as the Query picker names them ("category:<slug>", "tag:<slug>"). */
  terms: string[];
}

/**
 * The sample titles when the business's services are not known: about any business (series video, 13 Nov
 * 2026: a coffee shop's preview showed "Five signs your lawn needs care this season").
 */
export const SAMPLE_TITLES = [
  "Five things to know before you book", "What we learned this year", "A simple checklist before you get in touch",
  "How we price our work, in plain words", "The tools we trust, and why", "Questions our customers ask most",
  "Behind the scenes: a recent project", "When to plan your next visit", "Meet the team",
];

/** A service as it reads inside a sentence: "Tree Removal" -> "tree removal"; "HVAC repair" keeps HVAC. PURE. */
export function inSentence(service: string): string {
  return service.split(/\s+/).map((w) => (/^[A-Z][a-z'’-]*$/.test(w) ? w.toLowerCase() : w)).join(" ");
}

/** Sample titles about what the business offers (its services), then the general ones. PURE. */
export function sampleTitles(services: string[] = []): string[] {
  const list = services.map((s) => String(s || "").trim()).filter(Boolean);
  if (!list.length) return [...SAMPLE_TITLES];
  const of = (i: number) => list[i % list.length];
  const lower = (i: number) => inSentence(of(i));
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const about = [
    `Five things to know about ${lower(0)}`,
    `${cap(of(1))}: what to expect`,
    `How we price ${lower(2)}, in plain words`,
    `Questions customers ask about ${lower(3)}`,
    `${cap(of(4))}: before and after`,
    `When to book ${lower(5)}`,
  ];
  const seen = new Set<string>();
  return [...about, ...SAMPLE_TITLES].filter((t) => (seen.has(t) ? false : (seen.add(t), true)));
}

/** The sample categories the preview tops up with (never published). */
export const SAMPLE_CATEGORIES = ["Tips", "News", "Projects"];

/**
 * Sample cards for the Studio's preview, never published. `cats`: the categories the owner made, topped up
 * with sample ones (Tips, News, Projects) to at least three, so the filter bar, which shows only with two or
 * more categories, can be seen before the owner has made two (Brandon, 13 Nov 2026).
 */
export function samplePosts(count: number, cats: string[] = [], services: string[] = []): PostCard[] {
  const names = [...cats, ...SAMPLE_CATEGORIES.filter((n) => !cats.includes(n))].slice(0, Math.max(3, cats.length));
  const titles = sampleTitles(services);
  return Array.from({ length: Math.max(1, Math.min(24, count)) }, (_, i) => {
    const day = 28 - i * 3;
    return {
      title: titles[i % titles.length], excerpt: "This is a sample post so you can see the look. Your real posts take its place when they are published.",
      href: "#", image: null, category: names[i % names.length], categories: [names[i % names.length]], date: `October ${Math.max(1, day)}, 2026`, iso: `2026-10-${String(Math.max(1, day)).padStart(2, "0")}`,
      author: "Your team", readTime: `${3 + (i % 4)} min read`, views: 0, tags: i % 2 ? ["how-to"] : ["season"], price: "", status: "", specs: "", issue: String(9 - i), sample: true, modified: "", kind: "",
      terms: [`category:${slugish(names[i % names.length])}`, `tag:${i % 2 ? "how-to" : "season"}`],
    };
  });
}

/** A list of names, kept as [{ name }] (or plain words). */
const names = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : str((x as { name?: unknown } | null)?.name))).filter(Boolean) : []);

/** A list's pieces as "<kind>:<slug>" (its own slug when publish gave one, else made from the name). */
const termsIn = (v: unknown, kind: "category" | "tag"): string[] => (Array.isArray(v) ? v.map((x) => {
  const slug = typeof x === "string" ? slugish(x) : str((x as { slug?: unknown } | null)?.slug) || slugish(str((x as { name?: unknown } | null)?.name));
  return slug ? `${kind}:${slug}` : "";
}).filter(Boolean) : []);

export function cardsFrom(rows: Record<string, SlotValue | undefined>[]): PostCard[] {
  return rows.map((r) => {
    const cats = names(r.categories);
    const category = str(r.category) || cats[0] || "";
    const terms = [...(cats.length ? termsIn(r.categories, "category") : category ? [`category:${slugish(category)}`] : []), ...termsIn(r.tags, "tag")];
    return {
      title: str(r.title), excerpt: str(r.excerpt), href: hrefOf(r.link), image: asImage(r.image),
      category, categories: cats.length ? cats : category ? [category] : [], date: str(r.date), iso: str(r.iso),
      author: str(r.author), readTime: str(r.readTime), views: Number(r.views) || 0,
      tags: names(r.tags),
      price: str(r.price), status: str(r.status), specs: str(r.specs), issue: str(r.issue), sample: false,
      modified: str(r.modified), kind: str(r.kind), terms,
    };
  });
}

/**
 * The Query picker's choice (approved mockup MOCKUP_POSTS_QUERY_PICKER_2026-11-17, Brandon 17 Nov 2026: "mockup
 * approved, go with your recommendations"): Include and Leave out are categories and tags ("category:<slug>",
 * "tag:<slug>", kept comma separated in query_include / query_exclude), and a post shows when it has any (the
 * default) or all of the included pieces and none of the left-out ones. Empty Include = every post.
 */
export interface PostScope { include: string[]; exclude: string[]; match: "any" | "all" }

const pieces = (v: unknown): string[] => [...new Set(String(v ?? "").split(",").map((x) => x.trim().toLowerCase()).filter((x) => /^(category|tag):[a-z0-9][a-z0-9-]*$/.test(x)))];
/** A piece the owner wrote that is not "category:..." or "tag:..." matches nothing (an Include of it shows no post, never every post). */
const raw = (v: unknown): string[] => String(v ?? "").split(",").map((x) => x.trim()).filter(Boolean);

export function scopeOf(options: Record<string, unknown>): PostScope {
  const inc = raw(options.query_include);
  return {
    include: inc.length && !pieces(options.query_include).length ? ["none:none"] : pieces(options.query_include),
    exclude: pieces(options.query_exclude),
    match: options.query_match === "all" ? "all" : "any",
  };
}

/** Does a post with these pieces show? */
export function inScope(terms: readonly string[], q: PostScope): boolean {
  const has = new Set(terms.map((t) => t.toLowerCase()));
  if (q.exclude.some((t) => has.has(t))) return false;
  if (!q.include.length) return true;
  return q.match === "all" ? q.include.every((t) => has.has(t)) : q.include.some((t) => has.has(t));
}

/** "Every landing page" is "latest"; a landing page is "landing:<slug>"; an older saved category or tag source is that piece in Include. */
export interface QueryChoice { landing: string; include: string[]; exclude: string[]; match: "any" | "all" }

export function readQuery(source: unknown, options: Record<string, unknown>): QueryChoice {
  const src = String(source ?? "").trim() || "latest";
  const q = scopeOf(options);
  const include = q.include.filter((t) => t !== "none:none");
  const [kind, slug] = src.split(":");
  if ((kind === "category" || kind === "tag") && slug) {
    const t = `${kind}:${slug.toLowerCase()}`;
    return { landing: "", include: include.includes(t) ? include : [t, ...include], exclude: q.exclude, match: q.match };
  }
  return { landing: kind === "landing" && slug ? slug : "", include, exclude: q.exclude, match: q.match };
}

/** What a choice saves: the widget's Fill from and its three Query options. */
export function writeQuery(c: QueryChoice): { source: string; options: { query_include: string; query_exclude: string; query_match: "any" | "all" } } {
  return { source: c.landing ? `landing:${c.landing}` : "latest", options: { query_include: c.include.join(","), query_exclude: c.exclude.join(","), query_match: c.match } };
}

export const slugish = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const hashN = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** What it lists → the kind of page a platform post lives on (magazine and editorial stories are blog posts here). */
const KIND_OF_TYPE: Record<string, string> = { post: "blog", portfolio: "portfolio", newsletter: "newsletter", magazine: "blog", editorial: "blog" };

/** The order and the slice the Query panel asks for (pure, for the tests). */
export function queryPosts(all: PostCard[], q: { categories: string[]; orderby: string; order: string; postType?: string; scope?: PostScope; offset?: number }): PostCard[] {
  const want = q.categories.map(slugish).filter(Boolean);
  const kind = KIND_OF_TYPE[q.postType ?? "any"];
  let out = all.filter((p) => (!want.length || p.categories.some((c) => want.includes(slugish(c)))) && (!kind || !p.kind || p.kind === kind) && (!q.scope || inScope(p.terms ?? [], q.scope)));
  const dir = q.order === "ASC" ? -1 : 1;
  if (q.orderby === "title") out.sort((a, b) => a.title.localeCompare(b.title) * (dir === 1 ? 1 : -1));
  else if (q.orderby === "rand") out = out.map((p) => [hashN(p.title + p.href), p] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  else if (q.orderby === "comment_count") out.sort((a, b) => (b.views - a.views) * dir);
  else if (q.orderby === "modified") out.sort((a, b) => (b.modified || b.iso).localeCompare(a.modified || a.iso) * dir);
  else if (dir === -1) out.reverse(); // date / last changed: the posts arrive newest first
  // Query > Skip the first (the older widgets' Offset): after the order is applied, so it skips the first of the list the owner sees.
  const skip = Math.floor(Number(q.offset) || 0);
  return skip > 0 ? out.slice(skip) : out;
}

/** Which post the Featured block holds, or null (the plugin's get_featured_post on the posts at hand). */
export function featuredOf(posts: PostCard[], skin: string, show: boolean, mode: string, chosen: string): PostCard | null {
  if (!show || SKINS_WITHOUT_FEATURED.includes(skin) || posts.length < 2) return null;
  if (mode === "static") {
    const c = chosen.trim().toLowerCase();
    return c ? posts.find((p) => p.title.toLowerCase() === c || p.href.toLowerCase().replace(/\/$/, "").endsWith(c.replace(/\/$/, ""))) ?? null : null;
  }
  if (mode === "top_rated") return [...posts].sort((a, b) => b.views - a.views)[0] ?? null;
  return posts[0];
}

/** The categories the filter bar has tabs for: those that have posts, in order of first use; none when fewer than two. */
export function filterTabs(posts: PostCard[], only: string[]): string[] {
  const seen: string[] = [];
  for (const p of posts) for (const c of p.categories) if (c && !seen.includes(c)) seen.push(c);
  const want = only.map(slugish).filter(Boolean);
  const tabs = want.length ? seen.filter((c) => want.includes(slugish(c))) : seen;
  return tabs.length >= 2 ? tabs : [];
}

/** The defaults planBlogPages reads when the look leaves one out (the plugin's own). */
const PAGING_DEFAULTS: Record<string, string | number | boolean> = { category_ids: "", post_skin: "", orderby: "date", order: "DESC", post_type: "any", show_featured: true, featured_mode: "recent", featured_post_id: "", posts_per_page: 9 };

/**
 * The blog's pages as the widget pages them (postPages.ts makes page 2 on):
 * page 1 is the featured post and the first Posts per page; each page after
 * holds the next Posts per page. `pages[0]` is page 1's share (the widget on
 * page 1 is handed every post and takes its own share).
 */
export function planBlogPages<T extends Record<string, SlotValue | undefined>>(records: T[], options: Record<string, string | number | boolean>): { pages: T[][] } {
  const get = (k: string) => (options[k] !== undefined ? options[k] : PAGING_DEFAULTS[k] ?? "");
  const cards = cardsFrom(records);
  const byCard = new Map(cards.map((c, i) => [c, records[i]]));
  const cats = String(get("category_ids") || "").split(",").map((x) => x.trim()).filter(Boolean);
  const skin = (POSTS_SKINS as readonly string[]).includes(String(get("post_skin"))) ? String(get("post_skin")) : "signal";
  const all = queryPosts(cards, { categories: cats, orderby: String(get("orderby")), order: String(get("order")), postType: String(get("post_type") || "any"), scope: scopeOf(options), offset: Number(get("query_offset")) || 0 });
  const featured = featuredOf(all, skin, on(get("show_featured")), String(get("featured_mode") || "recent"), String(get("featured_post_id") ?? ""));
  const rest = all.filter((p) => p !== featured);
  const per = Math.max(1, Math.min(48, Number(get("posts_per_page")) || 9));
  const n = Math.max(1, Math.ceil(rest.length / per));
  const pages = Array.from({ length: n }, (_, i) => rest.slice(i * per, (i + 1) * per).map((c) => byCard.get(c)!));
  if (featured) pages[0] = [byCard.get(featured)!, ...pages[0]];
  return { pages };
}

