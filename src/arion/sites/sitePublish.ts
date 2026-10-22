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
}

/** Compile a whole site to the files a publish sends. Same compiler as the builder's preview. */
export function compileForPublish(siteRaw: DesignSite, o: CompileForPublishOptions = {}): Record<string, string> {
  let site = normalizeSite(siteRaw);
  if (o.origin) site = { ...site, origin: o.origin.replace(/\/+$/, '') };
  if (o.extraPages) site = o.extraPages(site);
  const out = compileSite(site, { kit: o.kit, formAction: o.formAction });
  return out.files;
}

const LOCAL_FILE_RE = /(?:src|href|srcset)="(\/[^"#?\s]+\.(?:svg|png|jpe?g|webp|avif|gif|ico|woff2?))"/gi;

/**
 * Pictures the pages name by a path on THIS app (the builder's sample uses
 * /design-sample/...): fetched here and published with the site, so the
 * website does not point back at the Portal. Media from the media library
 * are full addresses and are left alone.
 */
export async function withLocalMedia(files: Record<string, string>, fetchImpl: typeof fetch = fetch): Promise<Record<string, string | { base64: string }>> {
  const out: Record<string, string | { base64: string }> = { ...files };
  const wanted = new Set<string>();
  for (const [path, body] of Object.entries(files)) {
    if (!path.endsWith('.html')) continue;
    for (const m of body.matchAll(LOCAL_FILE_RE)) wanted.add(m[1]);
  }
  for (const p of wanted) {
    const rel = p.replace(/^\/+/, '');
    if (out[rel] || rel.startsWith('assets/')) continue;
    try {
      const res = await fetchImpl(p);
      if (!res.ok) continue;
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
