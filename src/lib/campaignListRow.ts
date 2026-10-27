// lib/campaignListRow.ts — what one row of SPARK -> Campaigns says (27 Oct 2026).
//
// D-CAMPAIGNS-SYSTEM-ROWS: system sends ("TRANSACTIONAL — Lead search complete
// (job N)", "Welcome — <business>") are not campaigns. LUMEN no longer writes
// them and its list leaves the old rows out; isSystemCampaign is the same rule
// here so a list from an older LUMEN still never shows them.
//
// D-CAMPAIGN-JOURNEY-VISIBILITY: a journey sends a campaign one person at a time
// and leaves it a draft, so "New Leads - Email 1" read draft / 39 / — / — after
// the journey sent it to 50 (39 A + 11 B). A row now says which journey sends
// it, its real sends (both halves when its A/B test is folded into it), the
// open rate from those sends, and the last send.

export interface CampaignJourney { flow_id: string; name: string; status: string | null }

export interface CampaignCounts {
  sent_count?: number;
  opened_count?: number;
  clicked_count?: number;
  bounced_count?: number;
  tracked_count?: number;
  last_sent_at?: string | null;
}

export interface CampaignListRowData extends CampaignCounts {
  id: number;
  name: string;
  status: string;
  sent_at?: string | null;
  recipient_list_id?: number | null;
  recipient_segment_id?: number | null;
  recipient_count?: number;
  total_sent?: number;
  total_opened?: number;
  journeys?: CampaignJourney[];
  pair_totals?: CampaignCounts;
}

/** A row a system send wrote (LUMEN's lib/campaignListView.js isSystemSendRow). */
export function isSystemCampaign(c: Pick<CampaignListRowData, "name" | "status" | "recipient_list_id" | "recipient_segment_id">): boolean {
  const name = String(c.name || "");
  if (/^TRANSACTIONAL/i.test(name)) return true;
  return name.startsWith("Welcome — ") && String(c.status || "") === "sent"
    && c.recipient_list_id == null && c.recipient_segment_id == null;
}

export interface RowNumbers { sent: number; opened: number; tracked: number | null; lastSentAt: string | null }

/**
 * The numbers the row shows. `folded` = this is the A row with its B half
 * folded under it, so the test's two halves count together.
 */
export function rowNumbers(c: CampaignListRowData, folded: boolean): RowNumbers {
  const src: CampaignCounts | undefined = folded && c.pair_totals ? c.pair_totals : (c.sent_count != null ? c : undefined);
  if (!src) {
    // A list from before 27 Oct: the campaign's own counters.
    return { sent: c.total_sent ?? 0, opened: c.total_opened ?? 0, tracked: null, lastSentAt: c.sent_at ?? null };
  }
  return {
    sent: Number(src.sent_count || 0),
    opened: Number(src.opened_count || 0),
    tracked: src.tracked_count == null ? null : Number(src.tracked_count),
    lastSentAt: src.last_sent_at || c.sent_at || null,
  };
}

/** "—" before anything is sent; "Not tracked" when no send carried a message id to hang opens on. */
export function openRateText(n: RowNumbers): string {
  if (!n.sent) return "—";
  if (n.tracked === 0) return "Not tracked";
  return `${Math.round((n.opened / n.sent) * 100)}%`;
}

/** The status cell: a campaign a journey sends says so, by name. */
export function statusText(c: CampaignListRowData): { kind: "journey" | "status"; text: string } {
  const js = c.journeys || [];
  if (js.length) {
    const names = js.map((j) => (j.status && j.status !== "active" ? `${j.name} (${j.status})` : j.name)).join(", ");
    return { kind: "journey", text: `In use by ${names}` };
  }
  return { kind: "status", text: c.status };
}
