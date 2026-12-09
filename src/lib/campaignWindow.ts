// lib/campaignWindow.ts — what the campaign window and the Campaigns list say
// about a campaign's status, its sends and its revisions (27 Oct 2026,
// SCOPE_CAMPAIGNS_AND_SENDS_2026-10-27, register D-CAMPAIGN-SENDS-DESIGN).
//
// Brandon, 27 Oct 2026: "I need to be able to see each send of the leads
// campaign. I don't understand why it just says draft ... I just want to see if
// anyone has opened or clicked my email ... would we just keep the most recent
// campaign on top and then you open it and you can see total stats, plus each
// send? ... Then we can track revisions."
//
// LUMEN answers (routes/campaigns.js): GET /campaigns/:id (totals, versions,
// the A/B verdict), GET /campaigns/:id/sends, GET /campaigns/:id/sends/:id
// (the copies), GET /campaigns/:id/sends/:id/recipients, GET
// /campaigns/:id/revisions, PATCH /campaigns/:id/status. These helpers only
// turn those answers into words. PURE.

export type Lifecycle = "draft" | "ready" | "archived";

export const LIFECYCLE_WORDS: Record<Lifecycle, string> = { draft: "Draft", ready: "Ready", archived: "Archived" };

/** Send statuses that mean the campaign was sent or set up to send (LUMEN lib/campaignSends SENT_STATUSES). */
const SENT_STATUSES = ["sent", "sending", "scheduled", "paused", "failed"];

/**
 * The status a row shows, by LUMEN's rule (effectiveLifecycle): archived stays
 * archived; anything that went out is Ready, never Draft; a list from before
 * the status existed is worked out the same way.
 */
export function lifecycleOf(c: { lifecycle_status?: string | null; status?: string | null; sent_count?: number | null; pair_totals?: { sent_count?: number | null } | null; total_sent?: number | null }): Lifecycle {
  const s = String(c.lifecycle_status || "").toLowerCase();
  if (s === "archived") return "archived";
  if (s === "ready") return "ready";
  const sent = Number(c.sent_count || 0) > 0 || Number(c.pair_totals?.sent_count || 0) > 0 || Number(c.total_sent || 0) > 0
    || SENT_STATUSES.includes(String(c.status || "").toLowerCase());
  return sent ? "ready" : "draft";
}

/** The status badge's look: the page's existing badge colors. */
export function lifecycleBadgeClass(l: Lifecycle): string {
  return l === "ready" ? "bg-green-100 text-green-700" : l === "archived" ? "bg-slate-200 text-slate-600" : "bg-gray-100 text-gray-600";
}

/** The small line under a Ready badge for a one-off send in flight. */
export function sendStateNote(c: { status?: string | null; scheduled_at?: string | null }): string | null {
  const s = String(c.status || "").toLowerCase();
  if (s === "scheduled") return c.scheduled_at ? `Scheduled for ${new Date(c.scheduled_at).toLocaleString()}` : "Scheduled";
  if (s === "sending") return "Sending now";
  if (s === "failed") return "The last send failed";
  return null;
}

/** The status moves the window offers, by the status it has and whether it went out. */
export function lifecycleActions(l: Lifecycle, hasSends: boolean): Array<{ to: Lifecycle; label: string; tone: "primary" | "plain" }> {
  if (l === "draft") return [{ to: "ready", label: "Mark ready", tone: "primary" }, { to: "archived", label: "Archive", tone: "plain" }];
  if (l === "ready") return hasSends ? [{ to: "archived", label: "Archive", tone: "plain" }] : [{ to: "draft", label: "Back to draft", tone: "plain" }, { to: "archived", label: "Archive", tone: "plain" }];
  return [{ to: hasSends ? "ready" : "draft", label: "Restore", tone: "primary" }];
}

/** Used by: the journeys that send it, by name ("(paused)" when not on), or "—". */
export function usedByText(journeys: Array<{ name: string; status?: string | null }> | undefined | null): string {
  const js = journeys || [];
  if (!js.length) return "—";
  return js.map((j) => (j.status && j.status !== "active" ? `${j.name} (${j.status})` : j.name)).join(", ");
}

/** "8%" / "Not tracked" / "—": a rate of what was sent, never a false 0%. */
export function rateText(count: number, sent: number, tracked: number | null): string {
  if (!sent) return "—";
  if (tracked === 0) return "Not tracked";
  return `${Math.round((count / sent) * 100)}%`;
}

/** A send's day: "Tue, Oct 27" from the business-local YYYY-MM-DD. */
export function sendDayText(day: string | null, fallbackAt?: string | null): string {
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  }
  if (fallbackAt) return new Date(fallbackAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return "—";
}

export interface SendRow {
  id: number;
  source: "one_off" | "scheduled" | "journey" | "earlier";
  flow_name: string | null;
  send_day: string | null;
  started_at: string | null;
  last_sent_at: string | null;
  people: number;
  sent: number;
  opened: number;
  clicked: number;
  bounced: number;
  replied?: number;
  unsubscribed: number;
  tracked: number;
  open_rate: number | null;
  click_rate: number | null;
  versions: Array<{ variant: "A" | "B" | null; campaign_id: number; sent: number; opened: number; clicked: number; tracked: number; open_rate: number | null }>;
}

/** Where a send came from, in words. */
export function sendSourceText(s: Pick<SendRow, "source" | "flow_name">): string {
  if (s.source === "journey") return s.flow_name ? `Journey: ${s.flow_name}` : "A journey";
  if (s.source === "scheduled") return "Scheduled send";
  if (s.source === "earlier") return "Earlier sends (before sends were kept one by one)";
  return "One-off send";
}

/** "New Leads - Email 1 · Tue, Oct 27 · Leads Marketing · 50 people" (the scope's own line). */
export function sendTitle(campaignName: string, s: SendRow): string {
  const parts = [campaignName, s.source === "earlier" ? "Earlier sends" : sendDayText(s.send_day, s.started_at)];
  if (s.source === "journey" && s.flow_name) parts.push(s.flow_name);
  else if (s.source !== "earlier") parts.push(s.source === "scheduled" ? "Scheduled" : "One-off");
  parts.push(`${s.people.toLocaleString()} ${s.people === 1 ? "person" : "people"}`);
  return parts.join(" · ");
}

/** "A 39 sent · 8% opened | B 11 sent · 9% opened". */
export function versionsLine(versions: Array<{ variant: string | null; sent: number; opened: number; tracked: number }>): string {
  return versions.filter((v) => v.variant).map((v) => {
    const rate = rateText(v.opened, v.sent, v.tracked);
    return `${v.variant} ${v.sent.toLocaleString()} sent · ${rate === "Not tracked" ? "opens not tracked" : rate === "—" ? "nothing sent" : `${rate} opened`}`;
  }).join(" | ");
}

/** The note under a copy kept by the backfill. */
export function copyNote(copySource: string | null | undefined): string | null {
  if (copySource === "backfill_current") return "This copy was taken on Oct 27, 2026, when sends started being kept, from the campaign as it was then. It may differ from what went out if the campaign was changed after this send.";
  if (copySource === "backfill_exact") return "This copy was taken on Oct 27, 2026, when sends started being kept. The campaign had not changed since this send, so it is what went out.";
  return null;
}

export interface RevisionRow {
  id: number;
  campaign_id: number;
  variant: "A" | "B" | null;
  revision_no: number;
  kind: "baseline" | "created" | "edited" | "status";
  fields_words: string;
  note: string | null;
  subject: string | null;
  content_html: string | null;
  changed_by: string | null;
  changed_by_name: string | null;
  changed_by_organization: string | null;
  changed_at: string;
}

/** One revision in words: what happened and who did it. */
export function revisionLine(r: RevisionRow): { what: string; who: string } {
  const version = r.variant ? `Version ${r.variant}: ` : "";
  const what = r.kind === "created" ? `${version}Created`
    : r.kind === "baseline" ? `${version}As it stood when revisions started being kept`
    : r.kind === "status" ? `${version}${r.note || "Status changed"}`
    : `${version}Changed ${r.fields_words || "the campaign"}`;
  const person = r.changed_by_name || r.changed_by || null;
  const who = person && r.changed_by_organization ? `${r.changed_by_organization}: ${person}` : person || (r.kind === "baseline" ? "" : "Someone on your team");
  return { what, who };
}

/** The campaign's totals across every send (LUMEN GET /campaigns/:id totals). */
export interface CampaignTotals {
  people: number;
  sent: number;
  delivered: number;
  bounced: number;
  opened: number;
  clicked: number;
  replied?: number;
  unsubscribed: number;
  tracked: number;
  open_rate: number | null;
  click_rate: number | null;
  last_sent_at?: string | null;
}

/** The line under the Totals tiles when Delivered is "Not reported yet": what it does and does not change. null otherwise. */
export function deliveryNote(t: CampaignTotals): string | null {
  return t.sent > 0 && !t.delivered && !t.bounced
    ? "Delivery not reported yet. Your mail service has not sent its delivery report for this campaign, so Delivered is blank, not 0. It does not change Opened or Clicked: SPARK counts those itself, as people, so they are right with or without a delivery report."
    : null;
}

/**
 * The Totals tiles, in the scope's order: sent, delivered, bounced, opened,
 * clicked, replied, unsubscribed. Opens and clicks carry their rate, and say
 * "Not tracked" when no email carried tracking (never a false 0).
 */
export const DELIVERY_NOT_REPORTED_HINT = "Delivery not reported yet. The mail service tells us about each delivery by a webhook after the send, and none has arrived for this campaign. Sent is the count we handed to the mail service.";

/**
 * The words beside a zero Opened or Clicked (Codex nov r2, trust 3: "10 sent, 0 opens" with delivery not reported read as
 * no engagement). Not tracked: say so plainly. Tracked but no delivery report: a zero cannot tell unread from undelivered.
 * Anything else (a delivery report exists, or the count is above zero): no words.
 */
export const OPENS_NOT_TRACKED_NOTE = "Opens and clicks aren't tracked for this send method, so these zeros are not a result.";
export const ZERO_WITHOUT_DELIVERY_NOTE = "0 with no delivery report: it cannot tell unread from not delivered.";
export function zeroCaption(t: CampaignTotals, count: number): string | null {
  if (t.sent <= 0) return null;
  if (t.tracked === 0) return "Not tracked for this send method";
  if (count === 0 && !t.delivered && !t.bounced) return ZERO_WITHOUT_DELIVERY_NOTE;
  return null;
}

export function totalsTiles(t: CampaignTotals): Array<{ label: string; value: string; hint?: string; caption?: string }> {
  const untracked = t.sent > 0 && t.tracked === 0;
  // 10 sent and 0 delivered with nothing from the mail service is "not reported", never a 0 that reads as 10 failures.
  const deliveryUnreported = t.sent > 0 && !t.delivered && !t.bounced;
  const withRate = (count: number, rate: number | null) => (untracked ? "Not tracked" : rate == null ? count.toLocaleString() : `${count.toLocaleString()} (${Math.round(rate)}%)`);
  return [
    { label: "Sent", value: t.sent.toLocaleString() },
    { label: "Delivered", value: deliveryUnreported ? "Not reported yet" : t.delivered.toLocaleString(), hint: deliveryUnreported ? DELIVERY_NOT_REPORTED_HINT : "Delivery is reported by the mail service; a mailbox send does not report it." },
    { label: "Bounced", value: t.bounced.toLocaleString() },
    { label: "Opened", value: withRate(t.opened, t.open_rate), hint: "People, not opens: a click counts as an open. Mail-scanner opens are left out.", caption: zeroCaption(t, t.opened) ?? undefined },
    { label: "Clicked", value: withRate(t.clicked, t.click_rate), hint: "People who clicked a link. Mail-scanner clicks are left out.", caption: zeroCaption(t, t.clicked) ?? undefined },
    { label: "Replied", value: Number(t.replied || 0).toLocaleString() },
    { label: "Unsubscribed", value: t.unsubscribed.toLocaleString() },
  ];
}
