/**
 * arion/sites/postPages.ts — a website's posts, compiled like its pages
 * (SCOPE_ARION_REDESIGN step 5, piece 5: "posts on the platform, compiled like
 * pages"). Pure: the site the Design Builder made plus the platform's live
 * posts in, the same site with these added out, before compileSite():
 *
 *   /<landing>/                 each landing page: its name, intro and its posts
 *   /<landing>/page/2/ ...      more of them, 12 at a time
 *   /<landing>/<post>/          each post: category and date, title, picture,
 *                               the body, its tags, three more from the landing page
 *   /category/<slug>/           every category and tag a live post uses
 *   /tag/<slug>/
 *
 * Every Posts widget on the builder's own pages is filled from the same posts
 * ("Fill from": latest, or landing:<slug>, category:<slug>, tag:<slug>). A page
 * the owner built at a landing page's own address is kept (it is the owner's
 * design of that page); its Posts widgets are filled like any other.
 *
 * Only the builder's own widgets are used (heading, text, image, button, posts),
 * so the look is the site's theme; a post's body is split at its pictures into
 * text and image widgets (the builder's rich text keeps words and links only).
 * Nothing in src/design is changed.
 */
import { normalizeSite, type DesignDoc, type DesignSite, type ImageValue, type PartChoice, type Section, type SlotRecord, type SlotValue, type WidgetNode } from '../../design/schema';
import { mapChrome } from '../../design/siteParts';
import { hash8 } from '../../design/html';
import type { PostsForPublish, PublishedPost, PostLanding, PostLook } from './siteOpsApi';
import { cardsFrom, filterTabs, inScope, planBlogPages, scopeOf } from '../../design/postsQuery';

export const PER_PAGE = 12;
const MORE = 3;

type Term = { kind: 'category' | 'tag'; name: string; slug: string; description: string | null };

const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s: string) => escText(s).replace(/"/g, '&quot;');

/** "October 22, 2026", the same everywhere (UTC). */
export function postDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
}

/** Where a post lives on the website. */
export function postPath(landing: Pick<PostLanding, 'slug'>, post: Pick<PublishedPost, 'slug'>): string {
  return `/${landing.slug}/${post.slug}/`;
}

/** Ids: stable for the same content, so a publish of the same posts sends the same files. */
function ids(prefix: string) {
  let n = 0;
  return () => `${prefix}-${++n}`;
}

const heading = (id: string, text: string, level = 'h1'): WidgetNode => ({ id, type: 'heading', content: { text }, options: { level } });
const text = (id: string, body: string): WidgetNode => ({ id, type: 'text', content: { body } });
const button = (id: string, label: string, href: string, variant = 'outline'): WidgetNode => ({ id, type: 'button', content: { label, link: { href } }, options: { variant } });
const imageW = (id: string, img: ImageValue, caption = ''): WidgetNode => ({ id, type: 'image', content: caption ? { image: img, caption } : { image: img } });
const postsW = (id: string, cards: SlotRecord[], count: number, columns = 3): WidgetNode => ({ id, type: 'posts', content: { posts: cards, source: 'page' }, options: { columns, count } });
const section = (id: string, widgets: WidgetNode[], width: Section['width'] = 'contained'): Section => ({ id, width, columns: [{ id: `${id}-c1`, widgets }] });

function attrOf(tag: string, name: string): string | null {
  const m = new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i').exec(tag);
  return m ? m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : null;
}

function imgValue(tag: string): ImageValue | null {
  const src = attrOf(tag, 'src');
  if (!src) return null;
  const w = Number(attrOf(tag, 'width'));
  const h = Number(attrOf(tag, 'height'));
  return { src, alt: attrOf(tag, 'alt') || '', ...(w > 0 ? { width: w } : {}), ...(h > 0 ? { height: h } : {}) };
}

/** A post body (cleaned HTML from the platform) as the builder's text and image widgets, in order. */
export function splitBody(html: string, nextId: () => string): WidgetNode[] {
  const out: WidgetNode[] = [];
  const re = /<figure>([\s\S]*?)<\/figure>|<img\b[^>]*>/gi;
  let last = 0;
  const pushText = (chunk: string) => { if (chunk.replace(/<[^>]+>/g, '').trim()) out.push(text(nextId(), chunk.trim())); };
  for (let m = re.exec(html); m; m = re.exec(html)) {
    pushText(html.slice(last, m.index));
    if (m[1] !== undefined) {
      const tag = /<img\b[^>]*>/i.exec(m[1]);
      const img = tag ? imgValue(tag[0]) : null;
      const cap = /<figcaption>([\s\S]*?)<\/figcaption>/i.exec(m[1]);
      if (img) out.push(imageW(nextId(), img, cap ? cap[1].replace(/<[^>]+>/g, '').trim() : ''));
      else pushText(m[1]);
    } else {
      const img = imgValue(m[0]);
      if (img) out.push(imageW(nextId(), img));
    }
    last = re.lastIndex;
  }
  pushText(html.slice(last));
  return out;
}

/** About how long a post takes to read (238 words a minute, the plugin's own number). */
export function readTime(post: Pick<PublishedPost, 'bodyHtml' | 'design'>): string {
  const studio = post.design?.sections?.length ? JSON.stringify(post.design.sections).replace(/"[a-z]+":/gi, ' ') : '';
  const words = `${(post.bodyHtml || '').replace(/<[^>]+>/g, ' ')} ${studio.replace(/<[^>]+>|[{}[\]",]/g, ' ')}`.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 238))} min read`;
}

function card(post: PublishedPost, landing: PostLanding | undefined): SlotRecord {
  const rec: SlotRecord = {
    title: post.title,
    excerpt: post.excerpt || '',
    link: { href: landing ? postPath(landing, post) : '#' },
    category: post.categories[0]?.name || '',
    date: postDate(post.publishedAt),
    // What the Posts widget's looks show on a card (design/widgets/posts.ts): every category, tags, the author, read time, the dates, the kind of page.
    categories: post.categories.map((c) => ({ name: c.name, slug: c.slug })),
    tags: post.tags.map((t) => ({ name: t.name, slug: t.slug })),
    author: post.authorName || '',
    readTime: readTime(post),
    iso: post.publishedAt ? String(post.publishedAt).slice(0, 10) : '',
    modified: post.updatedAt ? String(post.updatedAt).slice(0, 10) : '',
    kind: landing?.kind ?? '',
  };
  if (post.image?.src) rec.image = { src: post.image.src, alt: post.image.alt || '', ...(post.image.width ? { width: post.image.width } : {}), ...(post.image.height ? { height: post.image.height } : {}) };
  return rec;
}

/** A post's categories and tags as the Query picker names them. */
const termsOf = (p: PublishedPost) => [...p.categories.map((c) => `category:${c.slug}`), ...p.tags.map((t) => `tag:${t.slug}`)];
/** The posts a widget's Query picker lets through (Include, Leave out, Any or All). */
const scoped = (list: PublishedPost[], options: Record<string, unknown> | undefined) => {
  const q = scopeOf(options ?? {});
  return list.filter((p) => inScope(termsOf(p), q));
};
/** A look's options without its Query picker choice (a category page, related posts: every post of theirs). */
const unscoped = <T extends Record<string, unknown>>(o: T): T => ({ ...o, query_include: '', query_exclude: '', query_match: 'any' });

const newest = (a: PublishedPost, b: PublishedPost) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));

/** What a generated page is, for the header and footer rules (design/siteParts.ts): a post, or a blog list. */
type Target = { type: 'post'; id: string } | { type: 'blog' };

function page(site: DesignSite, slug: string, title: string, sections: Section[], meta: DesignDoc['meta'] = {}, target: Target = { type: 'blog' }, parts?: PartChoice): DesignDoc {
  return { schema: 'ia-design', version: 1, mode: 'website', id: `pp-${hash8(slug)}`, title, theme: site.theme, meta: { ...meta, slug }, sections, ext: { target }, ...(parts && (parts.header || parts.footer) ? { parts } : {}) };
}

/**
 * A blog page's look: the Posts widget the owner set up on the page at the
 * blog's own address in Website Studio (the truth, so a change in All settings
 * is never out of step), else the look kept on the landing page (arion-api
 * look_json, migration 140), else none (the plain pages, as before).
 */
export function lookFor(site: DesignSite, landing: Pick<PostLanding, 'slug' | 'look'>): PostLook | null {
  const slug = landing.slug.toLowerCase();
  for (const d of site.pages) {
    if (String(d.meta?.slug ?? '').replace(/^\/+|\/+$/g, '').toLowerCase() !== slug) continue;
    let found: WidgetNode | null = null;
    const see = (w: WidgetNode) => { if (!found && w.type === 'posts' && w.options?.post_skin) found = w; for (const c of w.children ?? []) see(c); };
    for (const sec of d.sections) for (const c of sec.columns) for (const w of c.widgets) see(w);
    if (found) {
      const w = found as WidgetNode;
      return { options: { ...(w.options ?? {}) }, ...(w.content?.hero_bg_image ? { content: { hero_bg_image: w.content.hero_bg_image } } : {}) };
    }
  }
  return landing.look?.options?.post_skin ? landing.look : null;
}

/** The facts a Stats strip may show, counted from the live posts (views, comments and subscribers are not counted here: never made up). */
function statsOf(posts: PublishedPost[], now: Date): Record<string, number> {
  const t = now.getTime();
  const dates = posts.map((p) => new Date(p.publishedAt || '').getTime()).filter((n) => Number.isFinite(n));
  const cats = new Set(posts.flatMap((p) => p.categories.map((c) => c.slug)));
  return {
    post_count: posts.length,
    post_count_month: dates.filter((d) => t - d <= 31 * 86400000).length,
    category_count: cats.size,
    days_publishing: dates.length ? Math.max(0, Math.floor((t - Math.min(...dates)) / 86400000)) : 0,
  };
}

/** A Posts widget in the blog's look, holding these posts (`page`: which of how many, for the page numbers). */
function lookW(id: string, look: PostLook, cards: SlotRecord[], extra: Record<string, SlotValue | unknown> = {}, options: Record<string, string | number | boolean> = {}): WidgetNode {
  return { id, type: 'posts', content: { ...(look.content ?? {}), posts: cards, source: 'page', ...extra } as WidgetNode['content'], options: { ...look.options, ...options } };
}

/** The blog's own pages in its look: page 1 (unless the owner built it in Website Studio) and page 2 on, as the widget pages them. */
function lookPages(site: DesignSite, base: string, title: string, posts: PublishedPost[], landingOf: (p: PublishedPost) => PostLanding | undefined, look: PostLook, facts: Record<string, unknown>, meta: DesignDoc['meta'] = {}, hero?: (title: string, next: () => string) => Section, listing?: Listing, active = ''): DesignDoc[] {
  const cards = posts.map((p) => card(p, landingOf(p)));
  const plan = planBlogPages(cards, look.options);
  return plan.pages.map((chunk, i) => {
    const slug = i === 0 ? base : `${base}/page/${i + 1}`;
    const next = ids(`pp-${hash8(slug)}`);
    const x = listing ? listingPatch(listing, listing.listingPaths, look.options, active, i + 1, plan.pages.length, base) : null;
    const w = lookW(next(), look, i === 0 ? cards : chunk, { ...facts, page: { n: i + 1, of: plan.pages.length, base: `/${base}/` }, ...(x?.content ?? {}) }, x?.options ?? {});
    const named = i === 0 ? title : `${title}, page ${i + 1}`;
    const list: Section = { ...section(next(), [w]), width: 'contained' };
    return page(site, slug, named, hero ? [hero(named, next), list] : [list], i === 0 && !listing?.noindexFirst ? meta : { ...meta, noindex: true });
  });
}

/**
 * A list's topic pages (D-POSTS-FILTER-TABS-PAGE-ONLY, Brandon 17 Nov 2026: "if I search for a category it
 * should show me all of those in that category and then switch to the pages view so I can see multiple pages
 * of just that topic", and "when I hit older articles the category filter goes away"). A Posts widget with a
 * look and its filter bar on gets, beside its own page (/<page>/):
 *
 *   /<page>/page/2/ ...                         the rest of All, in the same look, with the same filter bar
 *   /<page>/category/<slug>/ (+ /page/2/ ...)   every post of one topic that the widget's Fill from holds
 *
 * and every tab on every one of those pages is a link to its topic's pages (All to /<page>/), so a tab always
 * shows every post in that topic, never only the ones that happen to be on the page. Kept out of search
 * (the site-wide /category/<slug>/ pages are the ones search finds).
 */
type Listing = { base: string; tabs: { name: string; href: string }[]; listingPaths: Set<string>; noindexFirst?: boolean };

/** The categories a list's filter bar has tabs for (the widget's own rule: filterTabs over all of its posts), with each one's address. */
function listingOf(base: string, posts: PublishedPost[], cards: SlotRecord[], options: Record<string, unknown>, listingPaths: Set<string>): Listing | null {
  const cats = String(options.category_ids ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const names = filterTabs(cardsFrom(planBlogPages(cards, options as Record<string, string | number | boolean>).pages.flat()), cats);
  if (names.length < 2) return null;
  const slugOf = new Map<string, string>();
  for (const p of posts) for (const c of p.categories) if (c.name && c.slug && !slugOf.has(c.name)) slugOf.set(c.name, c.slug);
  const tabs = names.filter((n) => slugOf.has(n)).map((n) => ({ name: n, href: `/${base}/category/${slugOf.get(n)}/` }));
  return tabs.length >= 2 ? { base, tabs, listingPaths } : null;
}

/** The filter bar's links for one page of a list, and its Older link moved along the list (or gone on the last page). */
function listingPatch(l: Listing | null, listingPaths: Set<string>, options: Record<string, unknown>, active: string, n: number, of: number, at: string): { content: Record<string, unknown>; options: Record<string, string | number | boolean> } {
  const content = l ? { filterLinks: { all: dirOf(l.base), active, tabs: l.tabs } } : {};
  // Page numbers on every page publish makes (page 2 on, and every topic page) even when the block's More posts
  // is None, so no page is a dead end (Brandon 17 Nov 2026: "there is no like back to page one or anything or
  // even a way to get to page three it's just stuck on page two"). The owner's own page 1 stays as set.
  const own = n === 1 && (!l || at === l.base);
  const nav: Record<string, string> = !own && of > 1 && String(options.pagination_type ?? 'numbers') === 'none' ? { pagination_type: 'numbers' } : {};
  const link = String(options.archive_link ?? '').trim();
  const m = /^\/([^?#]+?)\/(?:page\/\d+\/?)?$/.exec(link);
  // An Older link into a blog list (this one, or the blog page it is filled from) goes to the next page of the list you are on.
  if (!m || !listingPaths.has(m[1].toLowerCase())) return { content, options: nav };
  return { content, options: { ...nav, archive_link: n < of ? `${dirOf(at)}page/${n + 1}/` : '' } };
}

/** A page's address as a folder ("" is the home page). */
const dirOf = (at: string) => (at ? `/${at}/` : '/');
/** Page n of a list at `at` ("articles/page/2", or "page/2" on the home page). */
const pageSlug = (at: string, n: number) => (n <= 1 ? at : at ? `${at}/page/${n}` : `page/${n}`);

/** The block shows page numbers or Load more (its More posts is not None). */
const paginates = (o: Record<string, unknown> | undefined) => !!o?.post_skin && String(o.pagination_type ?? 'numbers') !== 'none';

/** Every widget in a list of sections, inner ones too. */
function eachWidget(list: Section[], fn: (w: WidgetNode) => void) {
  const see = (w: WidgetNode) => { fn(w); for (const c of w.children ?? []) see(c); };
  for (const sec of list) for (const c of sec.columns) for (const w of c.widgets) see(w);
}

/** The sections with one widget (by id) given new content and options. */
function swapWidget(list: Section[], id: string, content: Record<string, unknown>, options: Record<string, string | number | boolean>): Section[] {
  const map = (ws: WidgetNode[]): WidgetNode[] => ws.map((w) => (w.id === id
    ? { ...w, content: { ...w.content, ...content } as WidgetNode['content'], options: { ...(w.options ?? {}), ...options } }
    : w.children ? { ...w, children: map(w.children) } : w));
  return list.map((sec) => ({ ...sec, columns: sec.columns.map((c) => ({ ...c, widgets: map(c.widgets) })) }));
}

/** A Posts widget with a look and its filter bar on (on unless switched off, as the widget reads it). */
const filterOn = (o: Record<string, unknown> | undefined) => !!o?.post_skin && (o.filter_bar === undefined || o.filter_bar === true || o.filter_bar === 'yes' || o.filter_bar === 'true');

/**
 * The blog landing page's own page title section (its first section, when it holds the page's H1), for its
 * category and tag pages: the same look and effects as the landing page, headed by the category's name and
 * its description (Brandon 15 Nov 2026: every page's hero carries the site's effects; the IA site's 30
 * category and tag pages drew the Posts widget's boxed title instead).
 */
export function landingHero(site: DesignSite, slug: string): Section | null {
  const want = slug.replace(/^\/+|\/+$/g, '').toLowerCase();
  const d = site.pages.find((x) => String(x.meta?.slug ?? '').replace(/^\/+|\/+$/g, '').toLowerCase() === want);
  const first = d?.sections[0];
  if (!first || first.columns.length !== 1) return null;
  const ws = first.columns[0].widgets;
  if (ws.some((w) => w.type === 'posts')) return null;
  return ws.some((w) => w.type === 'heading' && w.options?.level === 'h1') ? first : null;
}

/** That section with fresh ids, the H1 saying `title` (plain words: the heading widget escapes them; no highlight) and the line under it saying `sub` (or gone). */
export function heroWith(hero: Section, title: string, sub: string, next: () => string): Section {
  const fresh = <T,>(v: T): T => {
    if (Array.isArray(v)) return v.map(fresh) as T;
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, k === 'id' && typeof x === 'string' ? next() : fresh(x)])) as T;
    return v;
  };
  const out = fresh(hero);
  const col = out.columns[0];
  const at = col.widgets.findIndex((w) => w.type === 'heading' && w.options?.level === 'h1');
  const h = col.widgets[at];
  const opts = Object.fromEntries(Object.entries(h.options ?? {}).filter(([k]) => !/^hl/.test(k)));
  col.widgets[at] = { ...h, content: { ...(h.content ?? {}), text: title }, options: opts as WidgetNode['options'] };
  const line = col.widgets[at + 1];
  if (line?.type === 'text') {
    if (sub) col.widgets[at + 1] = { ...line, content: { ...(line.content ?? {}), body: `<p>${escText(sub)}</p>` } };
    else col.widgets.splice(at + 1, 1);
  }
  return { ...out, label: 'Page title' };
}

/** A list of posts over as many pages as it takes (12 a page), with Newer / Older buttons. */
function listPages(site: DesignSite, base: string, title: string, intro: string | null, posts: PublishedPost[], landingOf: (p: PublishedPost) => PostLanding | undefined, meta: DesignDoc['meta'] = {}): DesignDoc[] {
  const chunks: PublishedPost[][] = [];
  for (let i = 0; i < Math.max(1, posts.length); i += PER_PAGE) chunks.push(posts.slice(i, i + PER_PAGE));
  return chunks.map((chunk, i) => {
    const slug = i === 0 ? base : `${base}/page/${i + 1}`;
    const next = ids(`pp-${hash8(slug)}`);
    const top = [heading(next(), i === 0 ? title : `${title}, page ${i + 1}`)];
    if (intro && i === 0) top.push(text(next(), `<p>${escText(intro)}</p>`));
    const sections = [section(next(), top), section(next(), [postsW(next(), chunk.map((p) => card(p, landingOf(p))), PER_PAGE)])];
    const nav: WidgetNode[] = [];
    if (i > 0) nav.push(button(next(), 'Newer posts', i === 1 ? `/${base}/` : `/${base}/page/${i}/`));
    if (i < chunks.length - 1) nav.push(button(next(), 'Older posts', `/${base}/page/${i + 2}/`));
    if (nav.length) sections.push({ ...section(next(), nav), columns: [{ id: `${slug}-nav`, layout: 'row', widgets: nav }] });
    return page(site, slug, i === 0 ? title : `${title}, page ${i + 1}`, sections, i === 0 ? meta : { ...meta, noindex: true });
  });
}

/** Fill every Posts widget on the builder's own pages from the platform's posts (a widget with a look also gets the Stats strip's counts and the day). */
function fillWidgets(nodes: WidgetNode[], pick: (source: string) => PublishedPost[] | null, landingOf: (p: PublishedPost) => PostLanding | undefined, facts: Record<string, unknown> = {}): WidgetNode[] {
  return nodes.map((w) => {
    const children = w.children ? fillWidgets(w.children, pick, landingOf, facts) : undefined;
    // The Posts carousel (Elementor's Loop Carousel, 26 Nov 2026) fills from the same posts, the same way.
    if (w.type !== 'posts' && w.type !== 'posts-carousel') return children ? { ...w, children } : w;
    const source = typeof w.content.source === 'string' && w.content.source ? w.content.source : 'latest';
    const picked = pick(source);
    if (!picked) return w;
    const chosen = scoped(picked, w.options);
    return { ...w, content: { ...w.content, posts: chosen.map((p) => card(p, landingOf(p))), ...(w.options?.post_skin ? facts : {}) } as WidgetNode['content'] };
  });
}
function fillSections(list: Section[], pick: (source: string) => PublishedPost[] | null, landingOf: (p: PublishedPost) => PostLanding | undefined, facts: Record<string, unknown> = {}): Section[] {
  return list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: fillWidgets(c.widgets, pick, landingOf, facts) })) }));
}

/**
 * A post's page in its blog's look (approved flow, 11 Nov 2026: "Post page in
 * the blog's skin (breadcrumb, category links, tag pills, share, author box,
 * related posts, side column)"): the page wears the blog's skin, light or dark
 * and Simple, Classic or Bold (or the site's own colors when the blog uses
 * them); the body sits beside a side column with the author and more posts.
 */
function lookPostSections(site: DesignSite, l: PostLanding, p: PublishedPost, mine: PublishedPost[], look: PostLook, next: () => string, facts: Record<string, unknown>): Section[] {
  const crumbs: WidgetNode = { id: next(), type: 'breadcrumbs', content: { items: [{ label: 'Home', link: { href: '/' } }, { label: l.name, link: { href: `/${l.slug}/` } }, { label: p.title }] } };
  const metaBits = [
    ...p.categories.map((c) => `<a href="/category/${escAttr(c.slug)}/">${escText(c.name)}</a>`),
    escText(postDate(p.publishedAt)),
    ...(p.authorName ? [`by ${escText(p.authorName)}`] : []),
    escText(readTime(p)),
  ].filter(Boolean);
  const top: WidgetNode[] = [crumbs, text(next(), `<p><small>${metaBits.join(' · ')}</small></p>`), heading(next(), p.title)];
  if (p.image?.src) top.push(imageW(next(), { src: p.image.src, alt: p.image.alt || '', ...(p.image.width ? { width: p.image.width } : {}), ...(p.image.height ? { height: p.image.height } : {}) }));
  const studio = Array.isArray(p.design?.sections) && p.design!.sections.length ? p.design!.sections : null;
  const body: WidgetNode[] = studio ? [] : splitBody(p.bodyHtml || '', next);
  const after: WidgetNode[] = [];
  // Tag pills: each tag is a small outline button to its tag page.
  if (p.tags.length) after.push({ id: next(), type: 'buttons', content: { items: p.tags.map((t) => ({ label: `#${t.name}`, link: { href: `/tag/${t.slug}/` }, variant: 'outline' })) }, options: { size: 'sm' } });
  // Share: only with the website's own address (a share needs the whole address).
  const origin = String(site.origin ?? '').replace(/\/+$/, '');
  if (origin) {
    const url = encodeURIComponent(`${origin}/${l.slug}/${p.slug}/`);
    after.push(text(next(), '<p><strong>Share this post</strong></p>'));
    after.push({ id: next(), type: 'social-icons', content: { links: [
      { network: 'facebook', link: { href: `https://www.facebook.com/sharer/sharer.php?u=${url}`, newTab: true } },
      { network: 'linkedin', link: { href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`, newTab: true } },
    ] } });
  }
  // The author box and the side column.
  const side: WidgetNode[] = [];
  if (p.authorName) side.push(text(next(), `<p><strong>Written by ${escText(p.authorName)}</strong></p>${site.name ? `<p>${escText(site.name)}</p>` : ''}`));
  const more = mine.filter((x) => x !== p).slice(0, MORE);
  const plain = { show_hero: false, show_featured: false, filter_bar: false, show_stats: false, show_subscribe: false, show_footer_cta: false, pagination_type: 'none', archive_link: '', query_include: '', query_exclude: '', query_match: 'any' };
  if (more.length) {
    side.push(heading(next(), `More from ${l.name}`, 'h2'));
    side.push(lookW(next(), look, more.map((x) => card(x, l)), facts, { ...plain, post_skin: 'dispatch', columns: '1', posts_per_page: MORE, show_excerpt: false, show_tags: false }));
  }
  const sections: Section[] = [section(next(), top, 'narrow')];
  if (studio) {
    sections.push(...studio);
    if (after.length || side.length) sections.push({ id: next(), width: 'contained', columns: [{ id: next(), span: 2, widgets: after }, { id: next(), span: 1, widgets: side }] });
  } else {
    sections.push({ id: next(), width: 'contained', columns: [{ id: next(), span: 2, widgets: [...body, ...after] }, { id: next(), span: 1, widgets: side.length ? side : [text(next(), `<p><a href="/${escAttr(l.slug)}/">More from ${escText(l.name)}</a></p>`)] }] });
  }
  // Related posts under the post, in the blog's own look.
  if (more.length) sections.push(section(next(), [heading(next(), 'You might also like', 'h2'), lookW(next(), look, more.map((x) => card(x, l)), facts, { ...plain, posts_per_page: MORE, columns: '3' })]));
  return sections;
}

/** The page theme a post wears: the blog's skin, unless the blog uses the site's own colors. */
function lookTheme(site: DesignSite, look: PostLook): DesignDoc['theme'] {
  const o = look.options;
  if (o.use_site_colors === true || o.use_site_colors === 'yes') return site.theme;
  const skin = String(o.post_skin || site.theme?.skin || 'signal');
  const scheme = o.post_theme === 'dark' ? 'dark' : 'light';
  const preset = o.post_preset === 'simple' || o.post_preset === 'bold' ? o.post_preset : 'classic';
  return { skin, scheme, preset, useBrandColors: site.theme?.useBrandColors };
}

/**
 * The site with its posts. `content` is arion-api's GET /site-posts/publish
 * (only live posts). With no landing pages and no posts the site comes back as
 * it was, but its Posts widgets are emptied (never a sample card on a live site).
 */
export function withPostPages(siteIn: DesignSite, content: PostsForPublish | null | undefined, now: Date = new Date()): DesignSite {
  const site = normalizeSite(siteIn);
  const landings = content?.landings ?? [];
  const posts = [...(content?.posts ?? [])].sort(newest);
  const terms: Term[] = content?.terms ?? [];
  const landingById = new Map(landings.map((l) => [String(l.landingId).toLowerCase(), l]));
  const landingOf = (p: PublishedPost) => landingById.get(String(p.landingId).toLowerCase());
  const has = (p: PublishedPost, kind: 'category' | 'tag', slug: string) => (kind === 'category' ? p.categories : p.tags).some((t) => t.slug === slug);

  const pick = (source: string): PublishedPost[] | null => {
    if (source === 'page') return null; // a list this file made: already filled
    if (source === 'latest') return posts;
    const [kind, slug] = source.split(':');
    if (kind === 'landing') return posts.filter((p) => landingOf(p)?.slug === slug);
    if (kind === 'category' || kind === 'tag') return posts.filter((p) => has(p, kind, slug));
    return posts;
  };

  const ownSlugs = new Set(site.pages.map((d, i) => (i === 0 ? '' : String(d.meta?.slug ?? d.id).replace(/^\/+|\/+$/g, '').toLowerCase())));
  // What a Posts widget with a look may show: the Stats strip's counts and the day (for Days listed).
  const facts: Record<string, unknown> = { stats: statsOf(posts, now), today: now.toISOString().slice(0, 10) };
  const pages: DesignDoc[] = site.pages.map((d) => ({ ...d, sections: fillSections(d.sections, pick, landingOf, facts) }));
  const taken = new Set<string>();
  const add = (d: DesignDoc) => { const at = String(d.meta?.slug ?? ''); if (!ownSlugs.has(at) && !taken.has(at)) pages.push(d); };
  const looks = new Map(landings.map((l) => [l, lookFor(site, l)]));
  // Where an Older link may point and still be "this list" (the blog pages' own addresses).
  const blogPaths = new Set(landings.map((l) => l.slug.toLowerCase()));

  // The owner's own pages whose Posts widget has a look and pages (page numbers or Load more) or its filter bar
  // on: the rest of the list (/<page>/page/N/, which its page numbers link to; 17 Nov 2026 they were 404s on
  // every page but a blog page's own) and, with the filter bar, its topic pages; each a copy of the page with
  // that widget holding its share (see Listing). The home page gets its page 2 on, never topic pages
  // (/category/<slug>/ is the site's own category page there); its tabs show and hide as before.
  for (let i = 0; i < site.pages.length; i++) {
    const d = pages[i];
    const base = i === 0 ? '' : String(d.meta?.slug ?? '').replace(/^\/+|\/+$/g, '');
    if (i > 0 && !base) continue;
    let found: WidgetNode | null = null;
    eachWidget(d.sections, (x) => { if (!found && x.type === 'posts' && (paginates(x.options) || (i > 0 && filterOn(x.options)))) found = x; });
    if (!found) continue;
    const lw = found as WidgetNode;
    const options = (lw.options ?? {}) as Record<string, string | number | boolean>;
    const chosen = scoped(pick(typeof lw.content.source === 'string' && lw.content.source ? lw.content.source : 'latest') ?? [], options);
    if (!chosen.length) continue;
    const paths = new Set([...blogPaths, base.toLowerCase()].filter(Boolean));
    const listing = i > 0 && filterOn(options) ? listingOf(base, chosen, chosen.map((p) => card(p, landingOf(p))), options, paths) : null;
    if (!listing && !paginates(options)) continue;
    const copies = (at: string, list: PublishedPost[], active: string, title: string): DesignDoc[] => {
      const all = list.map((p) => card(p, landingOf(p)));
      const plan = planBlogPages(all, options);
      return plan.pages.map((chunk, k) => {
        const slug = pageSlug(at, k + 1);
        const x = listingPatch(listing, paths, options, active, k + 1, plan.pages.length, at);
        const sections = swapWidget(d.sections, lw.id, { posts: k === 0 ? all : chunk, page: { n: k + 1, of: plan.pages.length, base: dirOf(at) }, ...x.content }, x.options);
        const named = k === 0 ? title : `${title}, page ${k + 1}`;
        const meta: NonNullable<DesignDoc['meta']> = { ...(d.meta ?? {}), slug, noindex: true };
        delete meta.title; delete meta.canonical; delete meta.parent;
        return { ...d, id: `pp-${hash8(slug)}`, title: named, meta, sections };
      });
    };
    const [first, ...rest] = copies(base, chosen, '', d.title);
    pages[i] = { ...d, sections: first.sections };
    const keep = (c: DesignDoc) => { const at = String(c.meta?.slug); if (!ownSlugs.has(at.toLowerCase()) && !taken.has(at)) { pages.push(c); taken.add(at); } };
    for (const c of rest) keep(c);
    for (const t of listing?.tabs ?? []) {
      for (const c of copies(t.href.replace(/^\/+|\/+$/g, ''), chosen.filter((p) => p.categories.some((x) => x.name === t.name)), t.name, `${d.title}: ${t.name}`)) keep(c);
    }
  }

  for (const l of landings) {
    const mine = posts.filter((p) => landingOf(p) === l);
    const look = looks.get(l) ?? null;
    // A blog page with a look: its pages are drawn by the Posts widget in that look (page 1 is the owner's Studio page when there is one).
    // A blog page drawn from its look with the filter bar on: the same topic pages (see Listing). An owner's page at its address had them made above.
    const listing = look && filterOn(look.options) && !ownSlugs.has(l.slug.toLowerCase())
      ? listingOf(l.slug, mine, mine.map((p) => card(p, l)), look.options, blogPaths) : null;
    const lists = look
      ? lookPages(site, l.slug, l.name, mine, landingOf, look, facts, { description: l.intro || undefined }, undefined, listing ?? undefined)
      : listPages(site, l.slug, l.name, l.intro, mine, landingOf, { description: l.intro || undefined });
    for (const d of lists) add(d);
    if (look && listing) {
      for (const t of listing.tabs) {
        const list = mine.filter((p) => p.categories.some((x) => x.name === t.name));
        for (const d of lookPages(site, t.href.replace(/^\/+|\/+$/g, ''), `${l.name}: ${t.name}`, list, landingOf, look, facts, { description: l.intro || undefined }, undefined, { ...listing, noindexFirst: true }, t.name)) add(d);
      }
    }
    for (const p of mine) {
      const slug = `${l.slug}/${p.slug}`;
      const next = ids(`pp-${hash8(slug)}`);
      if (look) {
        const doc = page(site, slug, p.seoTitle || p.title, lookPostSections(site, l, p, mine, look, next, facts), {
          description: p.seoDescription || p.excerpt || undefined,
          ...(p.image?.src ? { image: p.image.src } : {}),
          ...(p.noindex ? { noindex: true } : {}),
        }, { type: 'post', id: String(p.postId) }, p.design?.parts);
        add({ ...doc, theme: lookTheme(site, look) });
        continue;
      }
      const metaBits = [
        ...p.categories.map((c) => `<a href="/category/${escAttr(c.slug)}/">${escText(c.name)}</a>`),
        escText(postDate(p.publishedAt)),
        ...(p.authorName ? [`by ${escText(p.authorName)}`] : []),
      ].filter(Boolean);
      const top: WidgetNode[] = [];
      if (metaBits.length) top.push(text(next(), `<p><small>${metaBits.join(' · ')}</small></p>`));
      top.push(heading(next(), p.title));
      if (p.image?.src) top.push(imageW(next(), { src: p.image.src, alt: p.image.alt || '', ...(p.image.width ? { width: p.image.width } : {}), ...(p.image.height ? { height: p.image.height } : {}) }));
      // A body built in Website Studio is its own sections (6 Nov 2026); otherwise the words editor's body, split at its pictures.
      const studio = Array.isArray(p.design?.sections) && p.design!.sections.length ? p.design!.sections : null;
      const body = studio ? [] : splitBody(p.bodyHtml || '', next);
      if (p.tags.length) body.push(text(next(), `<p>Tags: ${p.tags.map((t) => `<a href="/tag/${escAttr(t.slug)}/">${escText(t.name)}</a>`).join(', ')}</p>`));
      body.push(button(next(), `More from ${l.name}`, `/${l.slug}/`));
      const sections = studio
        ? [section(next(), top, 'narrow'), ...studio, section(next(), body, 'narrow')]
        : [section(next(), top, 'narrow'), section(next(), body, 'narrow')];
      const more = mine.filter((x) => x !== p).slice(0, MORE);
      if (more.length) sections.push(section(next(), [heading(next(), `More from ${l.name}`, 'h2'), postsW(next(), more.map((x) => card(x, l)), MORE)]));
      add(page(site, slug, p.seoTitle || p.title, sections, {
        description: p.seoDescription || p.excerpt || undefined,
        ...(p.image?.src ? { image: p.image.src } : {}),
        ...(p.noindex ? { noindex: true } : {}),
      }, { type: 'post', id: String(p.postId) }, p.design?.parts));
    }
  }
  for (const t of terms) {
    const list = posts.filter((p) => has(p, t.kind, t.slug));
    if (!list.length) continue;
    const base = `${t.kind}/${t.slug}`;
    const title = t.kind === 'category' ? t.name : `Tagged: ${t.name}`;
    // A website with one blog page in a look: its category and tag pages wear it too, headed by the category's name.
    const one = landings.length === 1 ? looks.get(landings[0]) ?? null : null;
    const onlyLook = one ? { ...one, options: unscoped(one.options) } : null;
    // When the landing page opens with its own page title section, the category page wears that instead of the widget's boxed title.
    const top = onlyLook ? landingHero(site, landings[0].slug) : null;
    const lists = onlyLook && top
      ? lookPages(site, base, title, list, landingOf, { ...onlyLook, options: { ...onlyLook.options, show_hero: false, show_featured: false } }, facts, { description: t.description || undefined }, (named, next) => heroWith(top, named, t.description || '', next))
      : onlyLook
      ? lookPages(site, base, title, list, landingOf, { ...onlyLook, options: { ...onlyLook.options, show_hero: true, hero_title: title, hero_subtitle: t.description || '', hero_eyebrow: '', show_featured: false } }, facts, { description: t.description || undefined })
      : listPages(site, base, title, t.description, list, landingOf, { description: t.description || undefined });
    for (const d of lists) add(d);
  }

  // Posts widgets in every header and footer are filled too (the old one, and each in Brand & Layout).
  return normalizeSite({
    ...mapChrome(site, (list) => fillSections(list, pick, landingOf, facts)),
    pages,
  });
}
