/**
 * arion/sites/blogGuide.ts — what Website Studio hands IDA's blog page guide
 * (design/ui/PostsGuide.tsx) on a website's page: the blog page it is (arion-api
 * landing page), the business's own facts for IDA's suggestions, SPARK's lists
 * for the Subscribe bar, and the save that makes the blog page with its look
 * and its categories and tags (approved mockups 11 and 12 Nov 2026).
 */
import { useEffect, useMemo, useState } from 'react';
import { useSiteOps, type PostsState, type SiteOps } from './siteOpsApi';
import { useLumenApi } from '../../hooks/useLumenApi';
import { headerFactsOf } from '../../design/widgets/site';
import { regionsFor } from '../../design/siteParts';
import type { DesignSite } from '../../design/schema';
import type { BusinessFacts, Kind, Opts, PostsGuideHost } from '../../design/postsGuide';
import type { QueryData } from '../../design/postsQueryPicker';

/** Pages that are not something the business offers. */
const NOT_A_SERVICE = /^(home|about|about us|contact|contact us|blog|news|newsletter|our work|portfolio|privacy|privacy policy|terms|faq|faqs|reviews|testimonials|careers|jobs|book|book now|gallery|thank you|thanks|404|lost\??)$/i;

/** The business's own facts IDA's suggestions read (never AI): its posts, writers, what it offers, its phone and booking page. */
export function blogFacts(site: DesignSite | null, state: Pick<PostsState, 'posts'> | null, business: string, booking?: string | null): Omit<BusinessFacts, 'kind' | 'categories'> {
  const posts = (state?.posts ?? []).filter((p) => !p.trashed);
  const authors = new Set(posts.map((p) => String(p.authorName ?? '').trim().toLowerCase()).filter(Boolean));
  const services = site ? site.pages.slice(1).map((d) => String(d.title ?? '').trim()).filter((t) => t && !NOT_A_SERVICE.test(t)).slice(0, 8) : [];
  const header = site && site.pages[0] ? regionsFor(site, site.pages[0]).header?.sections ?? [] : [];
  const phone = headerFactsOf(header).phone;
  return { business, postCount: posts.length, authors: authors.size, services, sparkLists: [], ...(phone ? { phone } : {}), booking: booking ?? null };
}

/** Create blog page / Save: the landing page with its look, then any category or tag the website does not have yet. */
export async function saveBlogPage(
  ops: Pick<SiteOps, 'createLanding' | 'updateLanding' | 'createTerm'>, siteId: string, state: Pick<PostsState, 'landings' | 'terms'> | null,
  input: { landingId: string | null; name: string; slug: string; kind: Kind; look: { options: Opts; content?: Record<string, unknown> }; categories: string[]; tags: string[] },
): Promise<{ landingId: string; slug: string }> {
  const old = input.landingId ? state?.landings.find((l) => String(l.landingId).toLowerCase() === String(input.landingId).toLowerCase()) : null;
  const body = { name: input.name, slug: input.slug, kind: input.kind, intro: old?.intro ?? null, look: input.look };
  const saved = input.landingId ? await ops.updateLanding(siteId, input.landingId, body) : await ops.createLanding(siteId, body);
  const have = new Set((state?.terms ?? []).map((t) => `${t.kind}:${t.name.trim().toLowerCase()}`));
  for (const [kind, names] of [['category', input.categories], ['tag', input.tags]] as const) {
    for (const name of names) {
      if (have.has(`${kind}:${name.trim().toLowerCase()}`)) continue;
      try { await ops.createTerm(siteId, { kind, name }); } catch (e) { if (!/already/i.test(String((e as Error).message))) throw e; }
    }
  }
  return { landingId: String(saved.landingId ?? input.landingId), slug: String(saved.slug ?? input.slug) };
}

/** The Query picker's list from the website's posts: landing pages, categories and tags, and each published post's pieces. */
export function queryData(state: Pick<PostsState, 'landings' | 'posts' | 'terms'> | null): QueryData | null {
  if (!state) return null;
  const slugOf = new Map(state.landings.map((l) => [String(l.landingId).toLowerCase(), l.slug]));
  const byId = new Map(state.terms.map((t) => [String(t.termId).toLowerCase(), t]));
  return {
    landings: state.landings.map((l) => ({ name: l.name, slug: l.slug })),
    terms: state.terms.map((t) => ({ kind: t.kind, name: t.name, slug: t.slug })),
    posts: state.posts.filter((p) => p.status === 'published' && !p.trashed).map((p) => ({
      landing: slugOf.get(String(p.landingId).toLowerCase()) ?? '',
      terms: (p.termIds ?? []).map((id) => byId.get(String(id).toLowerCase())).filter((t): t is NonNullable<typeof t> => !!t).map((t) => `${t.kind}:${t.slug}`),
    })),
  };
}

/**
 * The guide's host for one Website Studio page. Null until the website's posts
 * are read (the guide then works without Create, setting the widget only).
 */
export function useBlogGuideHost(p: { siteId: string | null | undefined; site: DesignSite | null; pageIndex: number; business: string; booking?: string | null; openOn?: string | null; backToPost?: (() => void) | null; on: boolean }): PostsGuideHost | null {
  const ops = useSiteOps();
  const lumen = useLumenApi();
  const [state, setState] = useState<PostsState | null>(null);
  const { siteId, on } = p;
  useEffect(() => {
    if (!on || !siteId) return;
    let live = true;
    ops.postsState(siteId).then((s) => { if (live) setState(s); }, () => { if (live) setState(null); });
    return () => { live = false; };
  }, [ops, siteId, on]);
  const slug = String(p.site?.pages[p.pageIndex]?.meta?.slug ?? '').replace(/^\/+|\/+$/g, '').toLowerCase();
  return useMemo(() => {
    if (!on || !siteId) return null;
    const landing = state?.landings.find((l) => l.slug.toLowerCase() === slug) ?? null;
    return {
      landing: landing ? { landingId: String(landing.landingId), name: landing.name, slug: landing.slug, kind: landing.kind } : null,
      terms: { categories: (state?.terms ?? []).filter((t) => t.kind === 'category').map((t) => t.name), tags: (state?.terms ?? []).filter((t) => t.kind === 'tag').map((t) => t.name) },
      facts: blogFacts(p.site, state, p.business, p.booking),
      sparkLists: async () => {
        // The LUMEN client hands back the list itself (it unwraps { data }).
        const r = await lumen.get<Array<{ name?: string }>>('/api/v1/tags');
        return (Array.isArray(r) ? r : []).map((t) => String(t?.name ?? '')).filter(Boolean);
      },
      makeSparkList: async (name: string) => { await lumen.post('/api/v1/tags', { name }); },
      save: async (input) => {
        const r = await saveBlogPage(ops, siteId, state, input);
        // Read again: the blog page and its categories now exist.
        ops.postsState(siteId).then(setState, () => {});
        return r;
      },
      backToPost: p.backToPost ?? null,
      openOn: p.openOn ?? null,
      query: queryData(state),
    } satisfies PostsGuideHost;
  }, [on, siteId, state, slug, p.site, p.business, p.booking, p.backToPost, p.openOn, lumen, ops]);
}
