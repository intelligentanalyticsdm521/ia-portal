/**
 * arion/sites/sitePublish.ts — turning the Design Builder's site into the
 * files a publish sends (SCOPE_ARION_REDESIGN step 5, piece 2).
 *
 * THE SEAM WITH THE BUILDER. The builder (src/design, another workstream)
 * owns the engine and the compiler; this file only CALLS compileSite() and
 * never changes what it makes. Where the site comes from:
 *   - the website's saved design on the platform (piece 3, staging and
 *     production each have one), and until a site has one,
 *   - the builder's own autosave in this browser, under the key the builder
 *     itself writes (DesignBuilderDoor: ia.design.site.v1:<business>:<site>).
 * The compiled files go to arion-api POST /arion/sites/:id/publish, which
 * adds tracking and the host files and sends them to the target.
 */
import { compileSite } from '../../design/compile';
import { withPostPages } from './postPages';
import type { SiteOps } from './siteOpsApi';
import { normalizeSite, type DesignSite } from '../../design/schema';
import type { BrandKit } from '../../lib/brandKit';
import type { SiteFile, SiteIcon } from '../../design/siteIcon';

/** The builder's autosave key (written by src/design/ui/DesignBuilderDoor.tsx). */
export function builderStorageKey(businessId: string, siteId: string): string {
  return `ia.design.site.v1:${businessId}:${siteId}`;
}

/** The site the builder saved in this browser, or null. */
export function readBuilderSite(businessId: string | null | undefined, siteId: string | null | undefined): DesignSite | null {
  if (!businessId || !siteId) return null;
  try {
    const raw = localStorage.getItem(builderStorageKey(businessId, siteId));
    return raw ? normalizeSite(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export interface CompileForPublishOptions {
  kit?: BrandKit;
  /** The public address of the environment ("https://example.org"), for the sitemap and canonical links. */
  origin?: string | null;
  /** Where the site's forms post (piece 4: our public form route). */
  formAction?: string;
  /** Pages added before compiling (piece 5: posts and landing pages). */
  extraPages?: (site: DesignSite) => DesignSite;
  /** The business's Brand kit icon, for a site with no Site icon of its own (design/ui/useBrandIcon). */
  brandIcon?: SiteIcon | null;
}

/**
 * Every published website has its own 404 page (piece 6): the one the owner
 * built at /404/, else this one in the site's theme (a heading, a line, the
 * way home, the latest posts). Kept out of the sitemap. arion-api serves it at
 * every missing address and reports what was missed (transforms.js withNotFoundPage).
 */
export function withNotFoundDefault(site: DesignSite): DesignSite {
  if (site.pages.some((d) => String(d.meta?.slug ?? '').replace(/^\/+|\/+$/g, '') === '404')) return site;
  const w = (id: string, type: string, content: Record<string, unknown>, options?: Record<string, string | number | boolean>) => ({ id, type, content, ...(options ? { options } : {}) });
  const page = {
    schema: 'ia-design', version: 1, mode: 'website', id: 'not-found', title: 'Page not found', theme: site.theme,
    meta: { slug: '404', noindex: true },
    sections: [
      { id: 'nf-1', width: 'narrow', columns: [{ id: 'nf-1-c1', widgets: [
        w('nf-h', 'heading', { text: 'We could not find that page' }, { level: 'h1' }),
        w('nf-t', 'text', { body: '<p>It may have moved, or the address may have a typo.</p>' }),
        w('nf-b', 'button', { label: 'Go to the home page', link: { href: '/' } }),
      ] }] },
      { id: 'nf-2', columns: [{ id: 'nf-2-c1', widgets: [w('nf-p', 'posts', { posts: [], source: 'latest' }, { count: 3, columns: 3 })] }] },
    ],
  };
  return normalizeSite({ ...site, pages: [...site.pages, page] });
}

/** Compile a whole site to the files a publish sends. Same compiler as the builder's preview. */
export function compileForPublish(siteRaw: DesignSite, o: CompileForPublishOptions = {}): Record<string, SiteFile> {
  let site = normalizeSite(siteRaw);
  if (o.origin) site = { ...site, origin: o.origin.replace(/\/+$/, '') };
  site = withNotFoundDefault(site);
  if (o.extraPages) site = o.extraPages(site);
  const out = compileSite(site, { kit: o.kit, formAction: o.formAction, ...(o.brandIcon ? { brandIcon: o.brandIcon } : {}) });
  return out.files;
}

const LOCAL_FILE_RE = /(?:src|href|srcset)="(\/[^"#?\s]+\.(?:svg|png|jpe?g|webp|avif|gif|ico|woff2?))"/gi;

/**
 * Pictures the pages name by a path on THIS app (the builder's sample uses
 * /design-sample/...): fetched here and published with the site, so the
 * website does not point back at the Portal. Media from the media library
 * are full addresses and are left alone.
 */
export async function withLocalMedia(files: Record<string, SiteFile>, fetchImpl: typeof fetch = fetch): Promise<Record<string, SiteFile>> {
  const out: Record<string, SiteFile> = { ...files };
  const wanted = new Set<string>();
  for (const [path, body] of Object.entries(files)) {
    if (!path.endsWith('.html') || typeof body !== 'string') continue;
    for (const m of body.matchAll(LOCAL_FILE_RE)) wanted.add(m[1]);
  }
  for (const p of wanted) {
    const rel = p.replace(/^\/+/, '');
    // media/ is the pictures arion-api keeps for the site (it adds them at publish).
    if (out[rel] || rel.startsWith('assets/') || rel.startsWith('media/')) continue;
    try {
      const res = await fetchImpl(p);
      if (!res.ok) continue;
      // An app answers an address it does not have with its own page (200, HTML): that is not a picture.
      const type = String(res.headers?.get?.('content-type') ?? '').toLowerCase();
      if (type && !/^(image\/|font\/|application\/(font|x-font|vnd\.ms-fontobject))/.test(type)) continue;
      const buf = new Uint8Array(await res.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      out[rel] = { base64: btoa(bin) };
    } catch { /* a missing picture is not a failed publish */ }
  }
  return out;
}

/**
 * The website's posts, ready to add before compiling (piece 5). If they cannot
 * be read, the publish stops: a publish without them would take every post
 * page off the live website (a publish removes files it no longer sends).
 */
export async function postsStep(ops: Pick<SiteOps, 'postsForPublish'>, siteId: string): Promise<(s: DesignSite) => DesignSite> {
  let content;
  try {
    content = await ops.postsForPublish(siteId);
  } catch (e) {
    throw new Error(`Your posts could not be read, so nothing was published. Try again in a moment. (${(e as Error).message})`);
  }
  return (s: DesignSite) => withPostPages(s, content);
}

/**
 * ONE publish (the Publish bar, and Publish with the newsletter on a post on
 * the Newsletters page, 17 Nov 2026): the site's posts compiled with it, the
 * environment's public address, the files the pages name on this app, then
 * arion-api's publish. Same compiler as the builder's preview.
 */
export async function compileAndPublish(
  ops: Pick<SiteOps, 'postsForPublish' | 'publishing' | 'publish'>,
  o: { siteId: string; env: 'production' | 'staging'; site: DesignSite; kit?: BrandKit; brandIcon?: SiteIcon | null; origin?: string | null; formAction?: string; extraPages?: (s: DesignSite) => DesignSite; label?: string; published?: Record<string, string> },
): Promise<Awaited<ReturnType<SiteOps['publish']>>> {
  const siteId = o.siteId;
  // The website's posts are compiled with it (piece 5); a caller's own extra pages first.
  const addPosts = await postsStep(ops, siteId);
  const extraPages = (x: DesignSite) => addPosts(o.extraPages ? o.extraPages(x) : x);
  // The environment's public address: the sitemap, robots.txt and canonical links (piece 6).
  const address = o.origin ?? await originFor(ops, siteId, o.env);
  const files = compileForPublish(o.site, { kit: o.kit, brandIcon: o.brandIcon ?? null, origin: address, formAction: o.formAction, extraPages });
  const withMedia = await withLocalMedia(files);
  return ops.publish(siteId, o.env, withMedia, o.label || undefined, publishSnapshot(o, address));
}

/** What a publish was made of (the design, the kit, the icon, the address), kept with the release. */
export interface PublishSnapshot { v: 1; site: DesignSite; kit: BrandKit | null; brandIcon: SiteIcon | null; origin: string | null; formAction: string | null; /** When each page, header or footer last went live (Pages draft + Publish, 9 Dec 2026). */ published?: Record<string, string> }

/**
 * THE SNAPSHOT (D-NEWSLETTER-STUDIO-POST-WAITS-FOR-PUBLISH, 20 Nov 2026): a live publish keeps what it was
 * compiled from, so a scheduled post (a blog post at its date, a newsletter issue at its website time)
 * goes live on arion-api with the pages as they were LAST PUBLISHED plus the posts due, never the pages
 * the owner is still changing ("Your website only changes when you press Publish"; since 9 Dec 2026 Publish is per page). None when a
 * caller adds pages of its own (they cannot be made again on the server): the server then refuses a
 * scheduled publish once the pages change, and says so.
 */
export function publishSnapshot(o: { env: string; site: DesignSite; kit?: BrandKit; brandIcon?: SiteIcon | null; formAction?: string; extraPages?: unknown; published?: Record<string, string> }, origin: string | null): PublishSnapshot | undefined {
  if (o.env !== 'production' || o.extraPages) return undefined;
  return { v: 1, site: o.site, kit: o.kit ?? null, brandIcon: o.brandIcon ?? null, origin: origin ?? null, formAction: o.formAction ?? null, ...(o.published ? { published: o.published } : {}) };
}

/**
 * The public address of an environment (piece 6: the sitemap, robots.txt and
 * canonical links need it): the host's address IA set for that environment,
 * else (production) the website's own domain. Null when neither is known.
 */
export async function originFor(ops: Pick<SiteOps, 'publishing'>, siteId: string, env: 'production' | 'staging', domain?: string | null): Promise<string | null> {
  try {
    const st = await ops.publishing(siteId);
    const t = st.targets.find((x) => x.env === env);
    if (t?.publicUrl) return t.publicUrl.replace(/\/+$/, '');
  } catch { /* fall back to the domain */ }
  return env === 'production' && domain ? `https://${String(domain).replace(/^https?:\/\//, '').replace(/\/+$/, '')}` : null;
}
