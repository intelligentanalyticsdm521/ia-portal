/**
 * arion/sites/useNewsletterPost.ts — the actions behind a post on the
 * Newsletters page (Newsletter from a post, approved 17 Nov 2026; the pure
 * parts and the reasons are in ./newsletterPost.ts):
 *
 *   box(siteId, post)          the post's Newsletter box (LUMEN GET /newsletters/for-post)
 *   sync(siteId, domain, post, landing, live)
 *                              the post's issue made or updated from the post
 *                              (its email made by code; POST /newsletters/from-post)
 *   publishWithNewsletter(...) the post published, the website published now
 *                              (question 3 (b)), the issue Published
 *   refresh(issue, post)       Newsletter Studio's Refresh from the post
 *   sendTest(issueId)          the issue's email to the person signed in
 */
import { useCallback, useMemo } from 'react';
import { useLumenApi } from '../../hooks/useLumenApi';
import { useSparkApi } from '../../hooks/useSparkApi';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { isSvgLogo, type BusinessDetails } from '../../design/email/newsletterStart';
import { loadBrandIcon } from '../../design/ui/useBrandIcon';
import { useSiteOps, type PostLanding, type SitePost, type SiteTerm } from './siteOpsApi';
import { accountDesign } from './siteEnv';
import { compileAndPublishChecked } from './publishChecked';
import { planFor, readLive } from './useLivePublisher';
import { useBuilderBusinessId } from './SitePublishBar';
import {
  buildPostEmail, fromPostBody, postAssetIds, postBodyHtml, postHash, postInputOf, postUrl, publishedWords, readFromPost, type ForPost,
} from './newsletterPost';

/** arion-api's public media address for a site's kept pictures (the post editor shows them from there). */
export function mediaBaseOf(siteId: string): string {
  return `${String(import.meta.env.VITE_ARION_API_BASE_URL || '').replace(/\/$/, '')}/public/site-media/${siteId}`;
}

export function useNewsletterPost() {
  const lumen = useLumenApi();
  /* Newsletter Studio's own client (the envelope kept): from-post answers { data, created, followed, skipped }
     and the LUMEN client's unwrap would drop the siblings (test/no-double-unwrap.test.mjs). */
  const spark = useSparkApi();
  const ops = useSiteOps();
  const { kit } = useBrandKit();
  const businessId = useBuilderBusinessId();

  const unwrap = <T,>(r: unknown): T => ((r as { data?: T })?.data ?? r) as T;

  const box = useCallback(async (post: Pick<SitePost, 'postId' | 'source'> & { sourceRef?: string | null } | null): Promise<ForPost> => {
    const q = new URLSearchParams();
    if (post?.postId) q.set('site_post_id', String(post.postId));
    if (post?.source === 'wordpress' && post.sourceRef) q.set('source_ref', String(post.sourceRef));
    return unwrap<ForPost>(await spark.get(`/api/v1/newsletters/for-post${q.toString() ? `?${q}` : ''}`));
  }, [spark]);

  /** The post as the issue's email (code: webFormat.postToEmail + finishEmail), with its version. */
  const emailOf = useCallback(async (siteId: string, post: SitePost, url: string | null, issue: number) => {
    const ids = postAssetIds(post);
    const resolve = async (asked: string[]) => {
      type R = { urls?: Record<string, string> };
      const r = await lumen.post<{ data?: R } & R>('/api/v1/email-studio/image-urls', { asset_ids: asked });
      return r?.data?.urls ?? r?.urls ?? {};
    };
    const urls = ids.length ? await resolve(ids).catch(() => ({} as Record<string, string>)) : {};
    const mediaBase = mediaBaseOf(siteId);
    const html = postBodyHtml(post, mediaBase, urls);
    // Inboxes do not show an SVG logo: LUMEN turns it into a PNG (code), as Newsletter Studio does.
    let k = kit;
    if (isSvgLogo(k.logo_url)) {
      const r = await lumen.post<{ data?: { url?: string }; url?: string }>('/api/v1/email-studio/logo-png', {}).catch(() => null);
      const png = r?.data?.url ?? r?.url ?? null;
      if (png) k = { ...kit, logo_url: png };
    }
    const business = await spark.get('/api/v1/newsletters/business').then((r) => unwrap<BusinessDetails>(r)).catch(() => null);
    const email = await buildPostEmail({ post, html, url, businessName: business?.business_name || '', issue, kit: k, business, mediaBase, resolve });
    return { email, hash: postHash(post.title, post.excerpt, html) };
  }, [kit, lumen, spark]);

  /** Every save of a post on the Newsletters page: its issue made or updated (the email follows the post until edited). */
  const sync = useCallback(async (siteId: string, domain: string | null, post: SitePost, landing: PostLanding, live = false) => {
    const before = await box(post);
    const n = before.issue?.issue_number ?? before.number;
    const url = postUrl(domain, landing.slug, post.slug);
    const { email, hash } = await emailOf(siteId, post, url, n);
    const out = readFromPost(await spark.post('/api/v1/newsletters/from-post', fromPostBody({ siteId, post, url, hash, email, live })));
    return { ...out, box: await box(post).catch(() => before) };
  }, [box, emailOf, spark]);

  /**
   * Put the website live with this post on it (question 3 (b)): the posts, with the pages AS THEY ARE LIVE
   * (Pages draft + Publish, 9 Dec 2026: a draft page or a page's unpublished changes never go out with a post).
   */
  const publishWebsite = useCallback(async (siteId: string) => {
    const site = await accountDesign(ops, businessId, siteId, 'production');
    if (!site || !site.pages?.length) throw new Error('your website has no pages to publish yet (Website, Pages, + New page)');
    const plan = planFor(site, await readLive(ops, siteId), { kind: 'republish' }, new Date().toISOString());
    if (plan.problem) throw new Error(plan.problem.replace(/\.$/, ''));
    return compileAndPublishChecked(ops, { siteId, env: 'production', site: plan.site, kit, brandIcon: await loadBrandIcon(lumen.get, kit), label: 'Publish with the newsletter', published: plan.published });
  }, [ops, businessId, kit, lumen]);

  /**
   * Publish with the newsletter: the post published (its date kept, else now),
   * the website published now so the post is live, the issue Published (in the
   * queue for its email time). Answers the words to show.
   */
  const publishWithNewsletter = useCallback(async (siteId: string, domain: string | null, post: SitePost, landing: PostLanding, terms: SiteTerm[]): Promise<string> => {
    const at = post.status === 'published' && post.publishedAt ? post.publishedAt : new Date().toISOString();
    await ops.updatePost(siteId, post.postId, postInputOf(post, terms, 'published', at));
    const dated = new Date(at).getTime() > Date.now() ? new Date(at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : null;
    let live = false; let failed: string | null = null;
    try { await publishWebsite(siteId); live = !dated; } catch (e) { failed = (e as Error).message || 'try again'; }
    const full = await ops.getPost(siteId, post.postId);
    const out = await sync(siteId, domain, full, landing, live);
    if (out.skipped === 'sent') return `Your post is published. Issue #${out.row?.issue_number} was already sent, so its email does not change.`;
    return publishedWords({ issue: out.row?.issue_number ?? out.box.number, live, failed, dated, box: out.box, followed: out.followed });
  }, [ops, publishWebsite, sync]);

  /** Newsletter Studio's Refresh from the post: the post's email back on the issue, and it follows the post again. */
  const refresh = useCallback(async (issue: { id: number; issue_number: number; site_id: string; site_post_id: string; wp_post_url?: string | null }) => {
    const post = await ops.getPost(issue.site_id, issue.site_post_id);
    const { email, hash } = await emailOf(issue.site_id, post, issue.wp_post_url ?? null, issue.issue_number);
    await spark.post(`/api/v1/newsletters/${issue.id}/refresh-from-post`, fromPostBody({ siteId: issue.site_id, post, url: issue.wp_post_url ?? null, hash, email }));
    return `Issue #${issue.issue_number}'s email is made from its post again, and follows the post from now on.`;
  }, [ops, emailOf, spark]);

  const sendTest = useCallback(async (issueId: number) => {
    const r = await spark.post<{ data?: { message?: string } }>(`/api/v1/newsletters/${issueId}/test-send`, {});
    return r?.data?.message || 'Sent to your inbox.';
  }, [spark]);

  return useMemo(() => ({ box, sync, publishWithNewsletter, refresh, sendTest }), [box, sync, publishWithNewsletter, refresh, sendTest]);
}
