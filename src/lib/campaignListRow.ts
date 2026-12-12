// lib/campaignListRow.ts — what one row of SPARK -> Campaigns says (27 Oct 2026).
//
// D-CAMPAIGNS-SYSTEM-ROWS: system sends ("TRANSACTIONAL — Lead search complete
// (job N)", "Welcome — <business>") are not campaigns. LUMEN no longer writes
// them and its list leaves the old rows out; isSystemCampaign is the same rule
// here so a list from an older LUMEN still never shows them.
//
// D-CAMPAIGN-JOURNEY-VISIBILITY: a journey sends a campaign one person at a time
// and leaves it a draft, so "New Leads - Email 1" read draft / 39 / — / — after
// the journey sent it to 50 (39 A + 11 B). A row now says its real sends (both
// halves when its A/B test is folded into it), the open and click rates from
// those sends, and the last send.
//
// D-CAMPAIGN-SENDS-DESIGN (27 Oct 2026): the Status column is Draft / Ready /
// Archived (lib/campaignWindow.ts lifecycleOf: a campaign that went out is never
// Draft), and the journeys that send it have their own "Used by" column
// (usedByText), so "In use by" no longer stands in for the status.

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
  /** Draft / Ready / Archived (LUMEN migration 224); absent from an older LUMEN. */
  lifecycle_status?: string | null;
  scheduled_at?: string | null;
  sent_at?: string | null;
  recipient_list_id?: number | null;
  recipient_segment_id?: number | null;
  recipient_count?: number;
  total_sent?: number;
  total_opened?: number;
  total_clicked?: number;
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

export interface RowNumbers { sent: number; opened: number; clicked: number; tracked: number | null; lastSentAt: string | null }

/**
 * The numbers the row shows. `folded` = this is the A row with its B half
 * folded under it, so the test's two halves count together.
 */
export function rowNumbers(c: CampaignListRowData, folded: boolean): RowNumbers {
  const src: CampaignCounts | undefined = folded && c.pair_totals ? c.pair_totals : (c.sent_count != null ? c : undefined);
  if (!src) {
    // A list from before 27 Oct: the campaign's own counters.
    return { sent: c.total_sent ?? 0, opened: c.total_opened ?? 0, clicked: c.total_clicked ?? 0, tracked: null, lastSentAt: c.sent_at ?? null };
  }
  return {
    sent: Number(src.sent_count || 0),
    opened: Number(src.opened_count || 0),
    clicked: Number(src.clicked_count || 0),
    tracked: src.tracked_count == null ? null : Number(src.tracked_count),
    lastSentAt: src.last_sent_at || c.sent_at || null,
  };
}

/** "—" before anything is sent; "Not tracked" when no send carried tracking to hang opens on. */
export function openRateText(n: RowNumbers): string {
  if (!n.sent) return "—";
  if (n.tracked === 0) return "Not tracked";
  return `${Math.round((n.opened / n.sent) * 100)}%`;
}

/**
 * 8 Dec 2026 (Brandon, Q13): the count beside the rate, "12 opened (25%)". Not tracked and nothing sent read as the rate
 * does. PURE.
 */
export function openedWords(n: RowNumbers): string {
  const r = openRateText(n);
  return r === "—" || r === "Not tracked" ? r : `${n.opened.toLocaleString("en-US")} opened (${r})`;
}
export function clickedWords(n: RowNumbers): string {
  const r = clickRateText(n);
  return r === "—" || r === "Not tracked" ? r : `${n.clicked.toLocaleString("en-US")} clicked (${r})`;
}

/**
 * 8 Dec 2026 (Brandon, Q15): a draft the owner's own AI app saved is named "... (From ChatGPT)" (LUMEN
 * services/drafts/handoff.js writes that chip on the name). The row shows it as a small label and the name without it. PURE.
 */
export function appOriginOf(name: string | null | undefined): { label: string | null; name: string } {
  const raw = String(name || "");
  const m = /\s*\((From [^()]{1,40})\)\s*$/.exec(raw);
  return m ? { label: m[1], name: raw.slice(0, m.index).trim() || raw } : { label: null, name: raw };
}

/**
 * 8 Dec 2026 (Codex re-test): the Status badge of a row. A campaign that went out reads "Sent" with its day; Ready means
 * ready to send and not sent. Archived stays Archived; a send in flight keeps its note. PURE.
 */
export function statusBadgeOf(
  c: { life: "draft" | "ready" | "archived"; nums: Pick<RowNumbers, "lastSentAt"> },
  inFlightNote: string | null,
): { label: string; note: string | null; sent: boolean } {
  const base = { draft: "Draft", ready: "Ready", archived: "Archived" }[c.life];
  const at = c.nums.lastSentAt && !Number.isNaN(Date.parse(c.nums.lastSentAt)) ? new Date(c.nums.lastSentAt).toLocaleDateString() : null;
  if (c.life !== "archived" && c.nums.lastSentAt) return { label: "Sent", note: inFlightNote || at, sent: true };
  return { label: base, note: inFlightNote, sent: false };
}

/** The click rate, by the same rule as the open rate. */
export function clickRateText(n: RowNumbers): string {
  if (!n.sent) return "—";
  if (n.tracked === 0) return "Not tracked";
  return `${Math.round((n.clicked / n.sent) * 100)}%`;
}

/**
 * Every campaign, not LUMEN's first page (13 Nov 2026, video series batch 2).
 *
 * GET /api/v1/campaigns answers 25 rows unless asked for more, most recently
 * sent first and never-sent campaigns after. The page read that one answer, so
 * on a business with 25 or more sent campaigns a draft just saved was on page
 * two and never showed ("there it is" could not be said). This reads every
 * page, 100 at a time, in LUMEN's order. `maxPages` only stops a runaway loop.
 */
export async function loadAllCampaigns<T>(
  get: <R>(path: string) => Promise<R>,
  opts: { perPage?: number; maxPages?: number } = {},
): Promise<T[]> {
  const perPage = opts.perPage ?? 100;
  const maxPages = opts.maxPages ?? 50;
  const out: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const raw = await get<{ data?: T[]; meta?: { total?: number; total_pages?: number } }>(
      `/api/v1/campaigns?limit=${perPage}&page=${page}`,
    );
    const rows = raw?.data || [];
    out.push(...rows);
    const total = Number(raw?.meta?.total);
    if (rows.length < perPage) break;
    if (Number.isFinite(total) && out.length >= total) break;
  }
  return out;
}
