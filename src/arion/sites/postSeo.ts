/**
 * arion/sites/postSeo.ts — the SEO facts of a post, whichever way it was written.
 *
 * D-POST-SEO-IGNORES-STUDIO-BODY (readiness audit, 22 Nov 2026): a post built in
 * Website Studio keeps its words in its design (arion.site_post.design_json) and
 * its body_html stays empty, so the check read "It has 0 words" for every Studio
 * post. Here the design's sections are compiled with the builder's own compiler
 * (as the website's pages are in pageChecks.ts) and checked with the words-editor
 * body, if any.
 */
import { compilePage } from '../../design/compile';
import { normalizeDoc } from '../../design/schema';
import { factsFromPost, type SeoFacts } from './seoCheck';
import type { PostDesign } from './siteOpsApi';

type PostLike = Parameters<typeof factsFromPost>[0] & { design?: PostDesign | { sections?: unknown } | null };

/** The HTML of a post's Website Studio sections ('' when it has none or they cannot be read). */
export function studioBodyHtml(design: PostLike['design']): string {
  const sections = design && Array.isArray((design as { sections?: unknown }).sections) ? (design as { sections: unknown[] }).sections : [];
  if (!sections.length) return '';
  try {
    const page = compilePage(normalizeDoc({ schema: 'ia-design', version: 1, mode: 'website', id: 'post-seo', title: 'post', sections }));
    return /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(page.html)?.[1] ?? page.html;
  } catch {
    return '';
  }
}

/** factsFromPost with the Studio body counted. */
export function postSeoFacts(p: PostLike, slug?: string): SeoFacts {
  const studio = studioBodyHtml(p.design);
  return factsFromPost({ ...p, bodyHtml: `${p.bodyHtml || ''}${studio}` }, slug);
}
