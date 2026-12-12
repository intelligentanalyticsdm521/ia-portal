// lib/socialLimits.ts - the header meters on Social Hub and Canvas Studio (RR-a5.1 and PBP-54, design
// decisions 28 Nov 2026: "The SPARK chips leave Social Hub and Canvas Studio and stay on SPARK pages; in
// their place the page's own limits: networks connected and posts this month.").
//
//   Networks           the social networks connected now (platform-api social-oauth connections, active ones,
//                      one per network: lib/planStatus.ts usedFromConnections) over the plan's number
//                      (feature my_brand_social_networks .limit; none = the count alone)
//   Posts this month   the posts made since the 1st (LUMEN my-brand social posts: lib/planStatus.ts
//                      usedFromPosts) over the plan's number (feature my_brand_social_posts_month .limit)
//   View plan          Plan & Pricing at the ARION card (lib/planLimit.ts planPricingHref)
//
// A meter that could not be read is left out (never a made-up 0). PURE.
import { planPricingHref } from "./planLimit";

export interface SocialMeter {
  key: "networks" | "posts";
  label: string;
  used: number;
  /** null = the plan has no number for it. */
  limit: number | null;
  hover: string;
  /** The days a count covers, named beside it ("Dec 1–9"): the posts meter only. */
  range?: string;
}

export const SOCIAL_LIMITS_HREF = planPricingHref("arion");
export const NETWORKS_LABEL = "Networks";
export const POSTS_LABEL = "Posts this month";

/** A plan number from a feature answer's limit (a whole number of 1 or more), else null. PURE. */
export function planNumber(limit: unknown): number | null {
  const n = Number(limit);
  return limit != null && limit !== "" && Number.isInteger(n) && n >= 1 ? n : null;
}

/** The meters to show, in order; one that was not read is left out. PURE. */
export function socialMeters(r: { networksUsed: number | null; networksLimit: unknown; postsUsed: number | null; postsLimit: unknown }, now: number = Date.now()): SocialMeter[] {
  const out: SocialMeter[] = [];
  if (r.networksUsed != null) {
    const limit = planNumber(r.networksLimit);
    out.push({
      key: "networks", label: NETWORKS_LABEL, used: r.networksUsed, limit,
      hover: limit == null
        ? `${r.networksUsed} social network${r.networksUsed === 1 ? "" : "s"} connected. Your plan has no limit on how many you connect.`
        : `${r.networksUsed} of the ${limit} social network${limit === 1 ? "" : "s"} your plan connects.`,
    });
  }
  if (r.postsUsed != null) {
    const limit = planNumber(r.postsLimit);
    out.push({
      // The counted range is named (Codex phone regrade, 9 Dec 2026): "Posts this month (Dec 1-9)" over the 0.
      key: "posts", label: POSTS_LABEL, range: monthRangeShort(now), used: r.postsUsed, limit,
      hover: limit == null
        ? `${r.postsUsed} social post${r.postsUsed === 1 ? "" : "s"} made ${monthRangeLong(now)}. Your plan has no monthly limit.`
        : `${r.postsUsed} of the ${limit} social posts a month your plan includes (counted ${monthRangeLong(now)}).`,
    });
  }
  return out;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Dec 1–9": the days the "Posts this month" count covers (the 1st to today, UTC like monthStartYmd). PURE. */
export function monthRangeShort(now: number = Date.now()): string {
  const d = new Date(now);
  const m = MONTHS[d.getUTCMonth()].slice(0, 3);
  return d.getUTCDate() === 1 ? `${m} 1` : `${m} 1–${d.getUTCDate()}`;
}

/** "December 1–9": the same range in full. PURE. */
export function monthRangeLong(now: number = Date.now()): string {
  const d = new Date(now);
  const m = MONTHS[d.getUTCMonth()];
  return d.getUTCDate() === 1 ? `${m} 1` : `${m} 1–${d.getUTCDate()}`;
}

/** True when a date is on or after the 1st of this month (UTC): the posts the default list keeps; earlier ones sit behind "Show earlier". PURE. */
export function isThisMonthOrLater(date: string | null | undefined, now: number = Date.now()): boolean {
  const t = Date.parse(String(date || ""));
  if (!Number.isFinite(t)) return true;
  return t >= Date.parse(`${monthStartYmd(now)}T00:00:00Z`);
}

/** The 1st of this month (UTC), as LUMEN's posts list reads it (?from=YYYY-MM-DD). PURE. */
export function monthStartYmd(now: number = Date.now()): string {
  const d = new Date(now);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

export type MonthChip = "scheduled" | "published" | "failed";
export interface MonthCounts { total: number; scheduled: number; posted: number; failed: number }

/** This month's posts by status for the Social Hub's phone strip (Codex phone r5, 9 Dec 2026). A post counts in the month of its date (UTC). PURE. */
export function monthStatusCounts(posts: Array<{ status: string; scheduled_for?: string | null; published_at?: string | null; created_at?: string | null }>, now: number = Date.now()): MonthCounts {
  const d = new Date(now);
  const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
  const out: MonthCounts = { total: 0, scheduled: 0, posted: 0, failed: 0 };
  for (const p of posts) {
    const t = Date.parse(String(p.scheduled_for || p.published_at || p.created_at || ""));
    if (!Number.isFinite(t)) continue;
    const pd = new Date(t);
    if (`${pd.getUTCFullYear()}-${pd.getUTCMonth()}` !== key) continue;
    out.total++;
    if (p.status === "scheduled") out.scheduled++;
    else if (p.status === "published") out.posted++;
    else if (p.status === "failed") out.failed++;
  }
  return out;
}

// -- Media Studio's own meter (D-PBP-S5-MEDIA-METERS, 29 Nov 2026) ------------------------------------------------
// Media Studio showed SPARK's EMAILS / SMS / CONTACTS / LEAD INBOX / LEAD GEN, and no storage, while its own limit is
// storage (arion_storage: 1 GB Free, 10 GB Standard, 50 GB Pro, 200 GB Business; every upload counts, a note shows at
// 80%). The meter is that existing limit and its existing reader (arion-api GET /arion/sites/storage, the one Ask IDA's
// "how much storage do I have" reads): no new number, no new price.

export interface StorageMeter {
  key: "storage";
  label: string;
  /** GB used, to one decimal. */
  used: number;
  /** The plan's GB, or null when it has none. */
  limit: number | null;
  hover: string;
}

export const STORAGE_LABEL = "Storage (GB)";
const GB = 1024 ** 3;

/** The storage meter from arion-api's storage answer ({ data: { usedBytes, limitGb } }); null when it was not read. PURE. */
export function storageMeter(body: unknown): StorageMeter | null {
  const o = (body && typeof body === "object" && "data" in (body as Record<string, unknown>) ? (body as { data: unknown }).data : body) as Record<string, unknown> | null;
  const bytes = Number(o?.usedBytes ?? o?.used_bytes);
  if (!o || o.usedBytes == null && o.used_bytes == null || !Number.isFinite(bytes) || bytes < 0) return null;
  // Under 1 GB the meter keeps two decimals (never "0" for a library that holds something: 41 MB read 0 on :5173).
  const gb = bytes / GB;
  const used = gb >= 1 ? Math.round(gb * 10) / 10 : bytes > 0 ? Math.max(0.01, Math.round(gb * 100) / 100) : 0;
  const said = gb >= 1 ? `${used} GB` : `${Math.max(bytes > 0 ? 0.1 : 0, Math.round(bytes / 1024 ** 2 * 10) / 10)} MB`;
  const lim = Number(o.limitGb ?? o.limit_gb);
  const limit = o.limitGb == null && o.limit_gb == null ? null : Number.isFinite(lim) && lim > 0 ? lim : null;
  return {
    key: "storage", label: STORAGE_LABEL, used, limit,
    hover: limit == null
      ? `${said} of pictures, videos and website files kept. Your plan has no storage limit.`
      : `${said} of the ${limit} GB your plan keeps (pictures, videos and website files). A note shows at 80%.`,
  };
}
