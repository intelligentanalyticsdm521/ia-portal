// postsWords.ts - Website > Posts' words and list rules (RR-a2, design decisions 28 Nov 2026; the mockup
// walks/MOCKUP_READINESS_REDESIGNS_2026-11 screen 9 "Posts").
//
//   The status links   All | Published | Scheduled | Drafts | Trash. A post with a later date is Scheduled
//                      (postCounts.ts isScheduledPost), never Published; Scheduled shows once one exists.
//   The editor's button "Schedule for Tue 1 Dec" when the date is later, else Publish (Update for a live
//                      post; "Publish with the newsletter" on a newsletter page, as before).
//   The first post     "Your posts need a blog page": Make it and start my post (one click, IDA's
//                      suggestions) / Let me choose the look (4 steps) / Not now.
//
// PURE.
import { isScheduledPost, type CountablePost } from './postCounts';

export type PostView = 'all' | 'published' | 'scheduled' | 'drafts' | 'trash';

export const POSTS_VIEWS: ReadonlyArray<[PostView, string]> = Object.freeze([
  ['all', 'All'], ['published', 'Published'], ['scheduled', 'Scheduled'], ['drafts', 'Drafts'], ['trash', 'Trash'],
] as Array<[PostView, string]>);

/** Is this post in this view? The trash is its own view; every other view leaves trashed posts out. PURE. */
export function postViewOf(p: CountablePost, view: PostView, now: number = Date.now()): boolean {
  if (view === 'trash') return !!p.trashed;
  if (p.trashed) return false;
  if (view === 'published') return p.status === 'published' && !isScheduledPost(p, now);
  if (view === 'scheduled') return isScheduledPost(p, now);
  if (view === 'drafts') return p.status === 'draft';
  return true;
}

/** "Tue 1 Dec" in the viewer's time. PURE. */
export function shortDayWords(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}`;
}

/** The editor's Publish button. PURE. */
export function publishLabel(o: { newsletter: boolean; editingPublished: boolean; publishedAt: string | null | undefined }, now: number = Date.now()): string {
  if (o.newsletter) return 'Publish with the newsletter';
  if (o.publishedAt && new Date(o.publishedAt).getTime() > now) return `Schedule for ${shortDayWords(o.publishedAt)}`;
  return o.editingPublished ? 'Update' : 'Publish';
}

export const NEED_BLOG_WORDS = Object.freeze({
  title: 'Your posts need a blog page',
  make: 'Make it and start my post',
  choose: 'Let me choose the look (4 steps)',
  // D-PREWALK-DP-STEP-P2 (29 Nov 2026): the address is the one the click will really use (design/blogPage.ts
  // blogPageAddress), never a fixed /blog/ (null while it is read: no address is promised): a site with a page at /blog/ already got /blog-2/ under a box saying /blog/.
  body: (domain: string | null, slug: string | null = 'blog') => `IDA can make one that matches your website: ${slug === null ? 'a Blog page' : `Blog at ${domain ? `${domain}/${slug}/` : `/${slug}/`}`}, with your colors and fonts and IDA's suggestions for what it shows. Then your post opens. Or choose the look yourself in Website Studio, in four steps.`,
});
