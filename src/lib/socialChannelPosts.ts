/**
 * lib/socialChannelPosts.ts: the posts this month, grouped by channel, for Social channels (Codex phone r7, 9 Dec 2026:
 * the mulch post was found by leaving Social channels for the Hub). Each channel lists its posts as rows that open the post
 * in the Hub; posts with no network picked get their own group. PURE.
 */
export interface ChannelPost { id: string; body: string; status: string; when: string | null; platforms: string[] }

/** The Hub address that opens one post. */
export function postHref(id: string): string {
  return `/app/services/my_brand_calendar?post=${encodeURIComponent(id)}`;
}

/** Rows from LUMEN's posts list (post_id / body_default / targets[]) as the channel rows read them. */
export function channelPostsFrom(rows: unknown): ChannelPost[] {
  const arr = Array.isArray(rows) ? rows : ((rows as { data?: unknown[] } | null)?.data ?? []);
  return (arr as Array<Record<string, unknown>>).map((r) => {
    const targets = (r.targets as Array<{ platform: string }> | undefined) || [];
    return {
      id: String(r.post_id ?? r.id ?? ""),
      body: String(r.body_default ?? r.body ?? ""),
      status: String(r.status ?? ""),
      when: ((r.scheduled_for ?? r.published_at ?? r.created_at) as string | null) ?? null,
      platforms: Array.isArray(r.platforms) ? (r.platforms as string[]) : targets.length ? targets.map((t) => t.platform) : Object.keys((r.per_platform_body as Record<string, string> | null) || {}),
    };
  }).filter((p) => p.id);
}

/** True when the post's date is in the month of `now` (UTC). */
export function inThisMonth(when: string | null, now: number = Date.now()): boolean {
  const t = Date.parse(String(when || ""));
  if (!Number.isFinite(t)) return false;
  const a = new Date(t), b = new Date(now);
  return a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
}

export function postsOnChannel(posts: ChannelPost[], platform: string, now: number = Date.now()): ChannelPost[] {
  return posts.filter((p) => inThisMonth(p.when, now) && p.platforms.map((x) => x.toLowerCase()).includes(platform.toLowerCase()));
}

/** The channel's newest posts of any month (newest first), for a channel with none this month. */
export function latestOnChannel(posts: ChannelPost[], platform: string, n = 3): ChannelPost[] {
  const t = (p: ChannelPost) => { const v = Date.parse(String(p.when || "")); return Number.isFinite(v) ? v : 0; };
  return posts.filter((p) => p.platforms.map((x) => x.toLowerCase()).includes(platform.toLowerCase())).sort((a, b) => t(b) - t(a)).slice(0, n);
}

export function postsWithNoNetwork(posts: ChannelPost[], now: number = Date.now()): ChannelPost[] {
  return posts.filter((p) => inThisMonth(p.when, now) && p.platforms.length === 0);
}
