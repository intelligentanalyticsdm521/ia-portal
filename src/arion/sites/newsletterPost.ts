/**
 * arion/sites/newsletterPost.ts — a post on the website's Newsletters page IS
 * an issue in SPARK Newsletter Studio (approved by Brandon 17 Nov 2026:
 * "mockup for the newsletter from a post is approved"; knowledge-base
 * scopes-and-research/SCOPE_NEWSLETTER_FROM_POST_2026-11-17.md, walks
 * MOCKUP_NEWSLETTER_FROM_POST_2026-11-17.html).
 *
 * Brandon, 17 Nov 2026: "I'd prefer the website studio and then it gets
 * converted to a newsletter email friendly version." The post is written in
 * Website Studio; its email is made from it here by CODE, never a model:
 *
 *   the post's body    Website Studio sections -> semantic HTML (webFormat
 *                      emailToWeb), or the words editor's body as it is;
 *                      pictures kept for the site at their lasting address
 *   -> the email       webFormat.postToEmail (one 600px column, the logo on
 *                      top, the unsubscribe footer, pictures at full address,
 *                      links absolute, a Read it on our website button) and
 *                      finishEmail (the compiled, inline-styled HTML and text)
 *   -> LUMEN           POST /newsletters/from-post: the issue (made, or
 *                      updated while its email follows the post)
 *
 * Every post on a Newsletter-kind page is an issue (question 2); Blog and
 * Portfolio pages never. The issue's status follows the post's: a draft post
 * is a Draft issue, a published post a Published one (question 2's Save draft /
 * Publish with the newsletter).
 *
 * QUESTION 3. Recommended (a) is server-side publishing so a dated post goes
 * live by itself; until it is built, (b): Publish with the newsletter puts the
 * post live right away (the website is published, as Publish now does) and
 * only the email waits for its time. SERVER_PUBLISH says which is on: (a) is
 * NOT built (the website's pages are compiled in the browser; see the scope's
 * build notes), so it is false and every word here says (b).
 */
import { emailToWeb, plainText, postToEmail, webHtml } from '../../design/email/webFormat';
import { finishEmail, type FinishedEmail, type ImageUrlResolver } from '../../design/email/finish';
import { withBusiness, type BusinessDetails } from '../../design/email/newsletterStart';
import { assetIdsOf } from '../../design/editOps';
import { hash8 } from '../../design/html';
import type { BrandKit } from '../../lib/brandKit';
import type { DesignDoc, DesignSite, Section } from '../../design/schema';
import type { PostLanding, PostInput, SitePost, SiteTerm } from './siteOpsApi';
import { mediaShown } from './postMedia';

/** Question 3 (a), server-side website publishing: NOT built, so (b) runs. */
export const SERVER_PUBLISH = false;

const low = (v: unknown) => String(v ?? '').toLowerCase();

/** The landing page this post lives on, when it is a Newsletter page. PURE. */
export function newsletterLandingOf(landings: PostLanding[] | null | undefined, landingId: string | null | undefined): PostLanding | null {
  return (landings ?? []).find((l) => low(l.landingId) === low(landingId) && l.kind === 'newsletter') ?? null;
}

/** A new post starts on the page it was opened for, else the first Blog page (a post is a blog post unless a Newsletters page was picked), else the first page. PURE. */
export function defaultLandingId(landings: PostLanding[] | null | undefined, initial: string | null | undefined): string {
  const all = landings ?? [];
  const named = initial ? all.find((l) => low(l.landingId) === low(initial)) : null;
  return String((named ?? all.find((l) => l.kind === 'blog') ?? all[0])?.landingId ?? '');
}

/** The words typed in a phone's short body box as post HTML: one paragraph per blank-line block, nothing else allowed through. PURE. */
export function bodyToHtml(text: string): string {
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return String(text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
}

/** The pictures a post's Studio body names by asset, at their lasting address (the signed one expires in an hour). PURE. */
export function withLastingPictures<T>(v: T, urls: Record<string, string>): T {
  const walk = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(walk);
    if (!x || typeof x !== 'object') return x;
    const o = x as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(o)) out[k] = walk(val);
    const id = typeof o.assetId === 'string' ? urls[o.assetId.toLowerCase()] : undefined;
    if (id && typeof o.src === 'string') out.src = id;
    return out;
  };
  return walk(v) as T;
}

/**
 * The post's body as HTML for the email: its Website Studio sections (or the
 * words editor's body), its kept pictures (/media/...) at the public media
 * address so an inbox can load them before the website is published. PURE.
 */
export function postBodyHtml(post: Pick<SitePost, 'title' | 'bodyHtml' | 'design'>, mediaBase: string, urls: Record<string, string> = {}): string {
  const sections = (post.design?.sections ?? []) as Section[];
  const html = sections.length
    ? webHtml(emailToWeb({ id: 'post', title: post.title, sections: withLastingPictures(sections, urls) } as unknown as DesignDoc))
    : String(post.bodyHtml || '');
  return mediaBase ? mediaShown(html, mediaBase) : html;
}

/** The asset ids a post's Studio body names (for the lasting addresses). PURE. */
export function postAssetIds(post: Pick<SitePost, 'design'>): string[] {
  return assetIdsOf({ pages: [{ sections: post.design?.sections ?? [] }] } as unknown as DesignSite);
}

/** A post's address on the website. PURE. */
export function postUrl(domain: string | null | undefined, landingSlug: string, postSlug: string): string | null {
  const host = String(domain || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return host && landingSlug && postSlug ? `https://${host}/${landingSlug}/${postSlug}/` : null;
}

/** The post's version: its title, summary and body. The issue's email follows it while they match. PURE. */
export function postHash(title: string, summary: string | null | undefined, html: string): string {
  return hash8(JSON.stringify([String(title || ''), String(summary || ''), String(html || '')]));
}

/** The post's share picture at an address an inbox can load. PURE. */
export function pictureOf(post: Pick<SitePost, 'image'>, mediaBase: string): string | null {
  const src = post.image?.src;
  if (!src) return null;
  return src.startsWith('/media/') && mediaBase ? `${mediaBase}${src}` : src;
}

/** The post as the issue's email, by code (webFormat.postToEmail + finishEmail). */
export async function buildPostEmail(o: {
  post: Pick<SitePost, 'title' | 'excerpt' | 'image'>; html: string; url: string | null; businessName: string; issue: number;
  kit: BrandKit; business?: BusinessDetails | null; mediaBase: string; resolve?: ImageUrlResolver;
}): Promise<FinishedEmail> {
  const made = postToEmail({ title: o.post.title, content_html: o.html, url: o.url, excerpt: o.post.excerpt ?? null, featured_image: pictureOf(o.post, o.mediaBase) }, o.businessName, o.issue);
  const site = o.business ? withBusiness(made.site, o.business) : made.site;
  return finishEmail(site, o.kit, o.resolve);
}

/** POST /api/v1/newsletters/from-post (and /:id/refresh-from-post). */
export interface FromPostBody {
  site_id: string; site_post_id: string; source_ref: string | null; title: string; summary: string | null; post_url: string | null;
  post_hash: string; status: 'draft' | 'published'; live: boolean;
  email: { content_html: string; content_text: string; document_json: DesignSite };
}

export function fromPostBody(o: { siteId: string; post: SitePost & { sourceRef?: string | null }; url: string | null; hash: string; email: FinishedEmail; live?: boolean }): FromPostBody {
  return {
    site_id: o.siteId, site_post_id: String(o.post.postId), source_ref: o.post.source === 'wordpress' ? (o.post.sourceRef ?? null) : null,
    title: plainText(o.post.title).trim() || o.post.title, summary: o.post.excerpt || null, post_url: o.url, post_hash: o.hash,
    status: o.post.status === 'published' ? 'published' : 'draft', live: !!o.live && o.post.status === 'published',
    email: { content_html: o.email.html, content_text: o.email.text, document_json: o.email.document_json },
  };
}

/**
 * LUMEN's answer to a post's save, read whole: { data: the issue, created, followed, skipped } (Newsletter
 * Studio's own client keeps the envelope; an unwrapping client would lose created/followed/skipped). PURE.
 */
export function readFromPost(r: unknown): { row: { id: number; issue_number: number; status?: string } | null; created: boolean; followed: boolean; skipped: string | null } {
  const o = (r && typeof r === 'object' ? r : {}) as { data?: { id: number; issue_number: number; status?: string } | null; created?: boolean; followed?: boolean; skipped?: string | null };
  return { row: o.data ?? null, created: o.created === true, followed: o.followed !== false, skipped: o.skipped ?? null };
}

/** The post's fields as a save sends them, with this status and date (categories and tags by name). PURE. */
export function postInputOf(p: SitePost, terms: SiteTerm[], status: 'draft' | 'published', publishedAt: string | null): PostInput {
  const byId = new Map(terms.map((t) => [low(t.termId), t]));
  const names = (kind: 'category' | 'tag') => p.termIds.map((id) => byId.get(low(id))).filter((t): t is SiteTerm => !!t && t.kind === kind).map((t) => t.name);
  return {
    landingId: p.landingId, title: p.title, slug: p.slug, excerpt: p.excerpt, bodyHtml: p.bodyHtml, image: p.image, status, publishedAt,
    authorName: p.authorName, seoTitle: p.seoTitle, seoDescription: p.seoDescription, focusKeyword: p.focusKeyword, noindex: p.noindex,
    categories: names('category'), tags: names('tag'),
  };
}

/* ── The post's Newsletter box (mockup step 1) ─────────────────────────────── */

/** GET /api/v1/newsletters/for-post */
export interface ForPost {
  issue: { id: number; issue_number: number; status: 'draft' | 'published' | 'sent'; published_at?: string | null; email_sent_at?: string | null; email_edited_at?: string | null; post_changed?: boolean } | null;
  number: number;
  goes_out: { web_at: string | null; email_at: string | null } | null;
  schedule_mode: string;
  delivery: 'email' | 'website' | 'both';
  web_category: string;
  web_tag: string;
  list: { id: number; name: string } | null;
  time_zone: string | null;
}

const when = (iso: string, zone: string | null | undefined) => {
  const o = (x: Intl.DateTimeFormatOptions) => { try { return new Date(iso).toLocaleString('en-US', { ...x, timeZone: zone || undefined }); } catch { return new Date(iso).toLocaleString('en-US', x); } };
  return `${o({ weekday: 'short', month: 'short', day: 'numeric' })} at ${o({ hour: 'numeric', minute: '2-digit' })}`;
};

/** What the box says: its heading and its lines (the mockup's words; question 3 (b) for the website line). PURE. */
export function newsletterBox(fp: ForPost, landing?: { name: string; slug: string } | null): { heading: string; lead: string; lines: string[]; note: string | null } {
  const n = fp.issue?.issue_number ?? fp.number;
  const sent = fp.issue?.status === 'sent';
  const lines: string[] = [];
  const web = fp.delivery !== 'email';
  const email = fp.delivery !== 'website';
  if (sent) {
    lines.push(`Email: sent${fp.issue?.email_sent_at ? ` ${when(fp.issue.email_sent_at, fp.time_zone).split(' at ')[0]}` : ''}. A sent issue does not change when its post does.`);
  } else {
    if (web) {
      if (SERVER_PUBLISH && fp.goes_out?.web_at) lines.push(`Website: ${when(fp.goes_out.web_at, fp.time_zone)}`);
      else lines.push(fp.issue?.published_at ? 'Website: live on your website' : 'Website: live as soon as you press Publish with the newsletter');
    }
    if (email) {
      const to = fp.list ? `${fp.list.name} (your email list)` : 'your email list (pick it in Newsletter settings)';
      if (fp.goes_out?.email_at) lines.push(`Email: ${when(fp.goes_out.email_at, fp.time_zone)} to ${to}`);
      else lines.push(`Email: when you press Send now in Newsletter Studio (no schedule is set), to ${to}`);
    }
  }
  const note = fp.issue?.email_edited_at && !sent
    ? (fp.issue.post_changed
      ? 'You changed this issue\'s email in Newsletter Studio, so it keeps your changes. The post changed after you edited the email: Refresh from the post there to send the post as it is now.'
      : 'You changed this issue\'s email in Newsletter Studio, so it keeps your changes when you save the post.')
    : null;
  return {
    heading: `This post is Issue #${n} of your newsletter`,
    // Name the page the post is on: a page called Blog can be the newsletter's page, and "your newsletter" alone read as another thing.
    lead: landing
      ? `This post goes on your ${landing.name} page (/${landing.slug}/), which is set up as your newsletter's page: each post there is one issue of your newsletter, shown on your website and sent by email from Newsletter Studio on your schedule.`
      : 'This post is on your Newsletters page, where each post is one issue of your newsletter. Newsletter Studio sends each one on your schedule.',
    lines,
    note,
  };
}

/** Newsletter settings' Category and Tag, for a new post on the Newsletters page (question 5: they start filled in; the post's own win). PURE. */
export function startingTerms(fp: Pick<ForPost, 'web_category' | 'web_tag'> | null, have: { categories: string[]; tags: string[] }): { categories: string[]; tags: string[] } {
  return {
    categories: have.categories.length || !fp?.web_category ? have.categories : [fp.web_category],
    tags: have.tags.length || !fp?.web_tag ? have.tags : [fp.web_tag],
  };
}

/** The words after Website Studio's Save on a post on the Newsletters page. PURE. */
export function savedWords(o: { issue: number | null | undefined; status: 'draft' | 'published'; followed: boolean; skipped?: string | null }): string {
  if (o.skipped === 'sent') return `Saved. Issue #${o.issue} was already sent, so its email does not change.`;
  if (!o.followed) return `Saved. Issue #${o.issue} keeps the email you changed in Newsletter Studio: press Refresh from the post there to send this post as it is now.`;
  return o.status === 'published'
    ? `Saved. Issue #${o.issue}'s email in Newsletter Studio now has these changes. Press Publish with the newsletter to put them on your live website.`
    : `Saved. Issue #${o.issue} stays a Draft in Newsletter Studio, its email made from this post.`;
}

/** The words after Publish with the newsletter. PURE. */
export function publishedWords(o: { issue: number; live: boolean; failed: string | null; dated?: string | null; box: ForPost | null; followed?: boolean }): string {
  const email = o.box?.goes_out?.email_at && o.box.delivery !== 'website'
    ? ` The email goes ${when(o.box.goes_out.email_at, o.box.time_zone)}${o.box.list ? ` to ${o.box.list.name}` : ''}.`
    : o.box && o.box.delivery !== 'website' ? ' The email goes when you press Send now in Newsletter Studio (no schedule is set).' : '';
  const kept = o.followed === false ? ' Its email keeps the changes you made in Newsletter Studio (Refresh from the post there to use this post as it is now).' : '';
  if (o.failed) return `Issue #${o.issue} is Published.${email}${kept} Your website did not publish (${o.failed}): press Publish now at the top of Digital Presence > Website > Posts to put the post on your live website.`;
  if (o.dated) return `Issue #${o.issue} is Published.${email}${kept} Your post is dated ${o.dated}, so it shows on your website at the first Publish after then.`;
  return `Issue #${o.issue} is Published and your post is live on your website.${email}${kept}`;
}
