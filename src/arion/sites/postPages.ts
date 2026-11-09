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
import { normalizeSite, type DesignDoc, type DesignSite, type ImageValue, type PartChoice, type Section, type SlotRecord, type WidgetNode } from '../../design/schema';
import { mapChrome } from '../../design/siteParts';
import { hash8 } from '../../design/html';
import type { PostsForPublish, PublishedPost, PostLanding } from './siteOpsApi';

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

function card(post: PublishedPost, landing: PostLanding | undefined): SlotRecord {
  const rec: SlotRecord = {
    title: post.title,
    excerpt: post.excerpt || '',
    link: { href: landing ? postPath(landing, post) : '#' },
    category: post.categories[0]?.name || '',
    date: postDate(post.publishedAt),
  };
  if (post.image?.src) rec.image = { src: post.image.src, alt: post.image.alt || '', ...(post.image.width ? { width: post.image.width } : {}), ...(post.image.height ? { height: post.image.height } : {}) };
  return rec;
}

const newest = (a: PublishedPost, b: PublishedPost) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));

/** What a generated page is, for the header and footer rules (design/siteParts.ts): a post, or a blog list. */
type Target = { type: 'post'; id: string } | { type: 'blog' };

function page(site: DesignSite, slug: string, title: string, sections: Section[], meta: DesignDoc['meta'] = {}, target: Target = { type: 'blog' }, parts?: PartChoice): DesignDoc {
  return { schema: 'ia-design', version: 1, mode: 'website', id: `pp-${hash8(slug)}`, title, theme: site.theme, meta: { ...meta, slug }, sections, ext: { target }, ...(parts && (parts.header || parts.footer) ? { parts } : {}) };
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

/** Fill every Posts widget on the builder's own pages from the platform's posts. */
function fillWidgets(nodes: WidgetNode[], pick: (source: string) => PublishedPost[] | null, landingOf: (p: PublishedPost) => PostLanding | undefined): WidgetNode[] {
  return nodes.map((w) => {
    const children = w.children ? fillWidgets(w.children, pick, landingOf) : undefined;
    if (w.type !== 'posts') return children ? { ...w, children } : w;
    const source = typeof w.content.source === 'string' && w.content.source ? w.content.source : 'latest';
    const chosen = pick(source);
    if (!chosen) return w;
    return { ...w, content: { ...w.content, posts: chosen.map((p) => card(p, landingOf(p))) } };
  });
}
function fillSections(list: Section[], pick: (source: string) => PublishedPost[] | null, landingOf: (p: PublishedPost) => PostLanding | undefined): Section[] {
  return list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: fillWidgets(c.widgets, pick, landingOf) })) }));
}

/**
 * The site with its posts. `content` is arion-api's GET /site-posts/publish
 * (only live posts). With no landing pages and no posts the site comes back as
 * it was, but its Posts widgets are emptied (never a sample card on a live site).
 */
export function withPostPages(siteIn: DesignSite, content: PostsForPublish | null | undefined): DesignSite {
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
  const pages: DesignDoc[] = site.pages.map((d) => ({ ...d, sections: fillSections(d.sections, pick, landingOf) }));
  const add = (d: DesignDoc) => { if (!ownSlugs.has(String(d.meta?.slug ?? ''))) pages.push(d); };

  for (const l of landings) {
    const mine = posts.filter((p) => landingOf(p) === l);
    for (const d of listPages(site, l.slug, l.name, l.intro, mine, landingOf, { description: l.intro || undefined })) add(d);
    for (const p of mine) {
      const slug = `${l.slug}/${p.slug}`;
      const next = ids(`pp-${hash8(slug)}`);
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
    for (const d of listPages(site, base, t.kind === 'category' ? t.name : `Tagged: ${t.name}`, t.description, list, landingOf, { description: t.description || undefined })) add(d);
  }

  // Posts widgets in every header and footer are filled too (the old one, and each in Brand & Layout).
  return normalizeSite({
    ...mapChrome(site, (list) => fillSections(list, pick, landingOf)),
    pages,
  });
}
