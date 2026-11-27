// postCounts.ts - how many posts are live, scheduled and drafts. A post saved as "published" with a date
// that has not come yet is Scheduled: visitors do not see it, so it is never counted as Published
// (Website > Posts chips and the Website > Overview Posts tile read this one rule).
export interface CountablePost { status: string; trashed?: boolean | null; publishedAt?: string | null }

export function isScheduledPost(p: CountablePost, now: number = Date.now()): boolean {
  return p.status === 'published' && !!p.publishedAt && new Date(p.publishedAt).getTime() > now;
}

export function postCounts(posts: CountablePost[], now: number = Date.now()) {
  const kept = posts.filter((p) => !p.trashed);
  return {
    all: kept.length,
    published: kept.filter((p) => p.status === 'published' && !isScheduledPost(p, now)).length,
    scheduled: kept.filter((p) => isScheduledPost(p, now)).length,
    drafts: kept.filter((p) => p.status === 'draft').length,
    trash: posts.length - kept.length,
  };
}
