// lib/campaignListView.ts — what SPARK -> Campaigns shows, as the base list page
// (design decisions 28 Nov 2026: BASE-4 the shared table, BASE-5 status pills
// with counts and a search box, BASE-6 paging, BASE-7 sort by Name, Status and
// Last sent). Pure, so a test can ask it without drawing the page.
import type { Lifecycle } from "./campaignWindow";
import type { RowNumbers } from "./campaignListRow";

export type CampaignStatusFilter = "all" | Lifecycle | "sent";

/** The status pills, in order: All, Draft, Ready, Archived. */
export const CAMPAIGN_STATUS_PILLS: Array<{ key: CampaignStatusFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "draft", label: "Draft" },
  { key: "ready", label: "Ready" },
  { key: "sent", label: "Sent" },
  { key: "archived", label: "Archived" },
];

/** Email first, then SMS: the first pill group, as before 28 Nov. */
export const CAMPAIGN_CHANNEL_PILLS: Array<{ key: "email" | "sms"; label: string }> = [
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
];

/** Campaigns on one page of the list. */
export const CAMPAIGN_PAGE_SIZE = 25;

/** Status order for the Status column's sort: Draft, Ready, Archived. */
export const LIFECYCLE_ORDER: Record<Lifecycle, number> = { draft: 0, ready: 1, archived: 2 };

export interface ShownCampaign {
  name: string;
  subject?: string | null;
  life: Lifecycle;
  nums: RowNumbers;
}

/** How many campaigns each pill would show (the channel's rows, before search). */
export function campaignStatusCounts(rows: Array<Pick<ShownCampaign, "life"> & { nums?: Pick<RowNumbers, "lastSentAt"> }>): Record<CampaignStatusFilter, number> {
  const out: Record<CampaignStatusFilter, number> = { all: rows.length, draft: 0, ready: 0, sent: 0, archived: 0 };
  // Ready means ready to send and not sent: a campaign that went out counts under Sent, not Ready (Codex 8 Dec).
  for (const r of rows) {
    const sent = !!r.nums?.lastSentAt;
    if (!(r.life === "ready" && sent)) out[r.life] += 1;
    if (sent) out.sent += 1;
  }
  return out;
}

/** The search box matches the campaign's name or its subject, any case. */
export function campaignMatchesSearch(c: Pick<ShownCampaign, "name" | "subject">, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return `${c.name || ""} ${c.subject || ""}`.toLowerCase().includes(needle);
}

/** The rows a pill and the search box leave. */
/** A typed search looks in every status, whichever status pill is picked (Codex base-structure r2, find-spring-campaigns). */
export function searchesAllStatuses(q: string): boolean {
  return q.trim() !== "";
}

export function filterCampaigns<T extends Pick<ShownCampaign, "name" | "subject" | "life"> & { nums?: Pick<RowNumbers, "lastSentAt"> }>(rows: T[], status: CampaignStatusFilter, q: string): T[] {
  // Sent: every campaign that has gone out, the newest send first (Codex 8 Dec: "see who opened").
  const hit = (r: T) => (status === "all" || (status === "sent" ? !!r.nums?.lastSentAt : status === "ready" ? r.life === "ready" && !r.nums?.lastSentAt : r.life === status));
  const kept = rows.filter((r) => hit(r) && campaignMatchesSearch(r, q));
  return status === "sent" ? kept.sort((a, b) => (Date.parse(b.nums?.lastSentAt || "") || 0) - (Date.parse(a.nums?.lastSentAt || "") || 0)) : kept;
}

/** The Last sent column's sort value: the time, or nothing (never sent sorts last). */
export function lastSentSortValue(n: Pick<RowNumbers, "lastSentAt">): number | null {
  if (!n.lastSentAt) return null;
  const t = Date.parse(n.lastSentAt);
  return Number.isFinite(t) ? t : null;
}

/** The empty card's title when a channel has no campaigns at all. */
export function noCampaignsTitle(tab: "email" | "sms"): string {
  return tab === "email" ? "No email campaigns yet" : "No SMS campaigns yet";
}

/** The summary over the Sent list (Codex r5, 9 Dec 2026): the newest send, its numbers together. null when nothing was sent. PURE. */
export function latestSendSummary<T extends { id?: number; name: string; nums: RowNumbers }>(rows: T[]): { id: number | null; text: string } | null {
  const at = (r: T) => (r.nums.lastSentAt ? Date.parse(r.nums.lastSentAt) || 0 : 0);
  const sent = rows.filter((r) => at(r) > 0);
  if (!sent.length) return null;
  const r = [...sent].sort((a, b) => at(b) - at(a))[0];
  const date = new Date(at(r)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const n = r.nums;
  return { id: r.id ?? null, text: `Newest send: ${r.name}, ${date}. ${n.sent.toLocaleString()} sent, ${n.opened.toLocaleString()} opened, ${n.clicked.toLocaleString()} clicked.` };
}

/** The pill Campaigns opens on: Sent when anything has been sent (newest first, no filter click), else All. */
export function openingStatus(counts: Record<CampaignStatusFilter, number>): CampaignStatusFilter {
  return counts.sent > 0 ? "sent" : "all";
}
