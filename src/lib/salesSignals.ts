// salesSignals.ts — the words SPARK Sales Essentials puts on a deal (pure).
//
// SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 6, the three
// Essentials features that were sold and not built until 23 Oct 2026:
//   quote tracking   the deal's proposal: sent, opened, viewed again, gone quiet
//                    (spark_sales_quote_tracking)
//   quiet alerts     "Quiet N days" on an open deal (spark_sales_quiet_alerts)
//   booking links    a booking page put on the deal (spark_sales_booking_links)
// LUMEN answers them (GET /api/v1/deals/signals, routes/dealSignals.js), each
// only when the plan says yes; this file shapes the answer for the card and the
// Deals list. test/sales-signals.test.mjs reads exactly what the page says.
// No React, no MSAL, no import.meta.
import { splitSelectorList } from "./tourTarget";

export type QuoteState = "not_sent" | "sent" | "opened" | "viewed_again" | "gone_quiet" | "accepted" | "declined" | "unavailable";

export interface QuoteSignal {
  state: QuoteState; words: string;
  sent_at?: string | null; first_viewed_at?: string | null; last_viewed_at?: string | null;
  view_count?: number; quiet_days?: number | null; last_reply_at?: string | null;
}
export interface QuietSignal { last_activity_at: string | null; days: number | null; is_quiet: boolean; words: string | null }
export interface DealSignal { quote?: QuoteSignal | null; quiet?: QuietSignal | null }
export interface PlanAnswer { allowed: boolean; needs: string | null; undecided?: boolean }
export interface SignalFeatures { quote_tracking: PlanAnswer; quiet_alerts: PlanAnswer; booking_links: PlanAnswer }
export interface SalesSettings { quote_quiet_days: number; deal_quiet_days: number }
export interface SignalsAnswer { data: Record<string, DealSignal>; features: SignalFeatures; settings: SalesSettings }
/** One booking page a deal's link can send; `kind: "sales"` is the sales booking page (listed first). */
export interface BookingPage { booking_page_id: string; title: string; url: string; kind?: string | null }
export interface BookingLink {
  id: number; booking_page_id: string; booking_title: string | null; booking_url: string; person_email: string | null;
  sent_stage_id: number | null; booked_stage_id: number | null; sent_at: string | null; booked_at: string | null; created_at: string;
}

export const SIGNAL_WORDS = {
  bookingButton: "Booking link",
  bookingTitle: "Send a booking link",
  bookingHelp: "Your sales booking page is picked to start with. Sending it, and the person booking through it, can move this deal to the stage you choose.",
  salesPage: "your sales booking page",
  pickPage: "Booking page",
  onSend: "When it is sent, move the deal to",
  onBook: "When they book, move the deal to",
  dontMove: "Leave it where it is",
  message: "Your note (optional)",
  messagePlaceholder: "Pick a time that suits you here:",
  send: "Send it",
  sending: "Sending…",
  copy: "Copy the link",
  copied: "The link is copied and saved on this deal.",
  sentTo: (email: string) => `Booking link sent to ${email}.`,
  noPages: "You have no live booking page yet. Turn on your sales booking page in Deals > Sales settings > Your sales booking page.",
  settingsTitle: "Sales settings",
  quoteQuietLabel: "A sent proposal has gone quiet after this many days with no view or reply",
  dealQuietLabel: "A deal has gone quiet after this many days with no activity (its owner is told once)",
  saved: "Saved.",
  listView: "List",
  boardView: "Board",
} as const;

const SHORT: Record<QuoteState, string> = {
  not_sent: "Proposal not sent",
  sent: "Sent",
  opened: "Opened",
  viewed_again: "Viewed again",
  gone_quiet: "Gone quiet",
  accepted: "Accepted",
  declined: "Declined",
  unavailable: "Tracking unavailable",
};

/** "Oct 21" in the business's own calendar words. */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The proposal chip: a short label and the longer line under it. */
export function quoteChip(q: QuoteSignal | null | undefined): { label: string; detail: string; tone: "slate" | "blue" | "emerald" | "amber" | "rose" } | null {
  if (!q) return null;
  const label = SHORT[q.state] || q.words;
  const views = Number(q.view_count) || 0;
  switch (q.state) {
    case "sent": return { label, detail: q.sent_at ? `Sent ${shortDate(q.sent_at)}, not opened yet` : "Not opened yet", tone: "slate" };
    case "opened": return { label, detail: `First opened ${shortDate(q.first_viewed_at)}`, tone: "blue" };
    case "viewed_again": return { label, detail: `${views} views, last ${shortDate(q.last_viewed_at)}`, tone: "blue" };
    case "gone_quiet": return {
      label,
      detail: `No view or reply in ${q.quiet_days} ${q.quiet_days === 1 ? "day" : "days"}${views ? ` (${views} ${views === 1 ? "view" : "views"}, last ${shortDate(q.last_viewed_at)})` : ""}`,
      tone: "amber",
    };
    case "accepted": return { label, detail: "Signed", tone: "emerald" };
    case "declined": return { label, detail: "They said no", tone: "rose" };
    case "not_sent": return { label, detail: "Made, not sent yet", tone: "slate" };
    default: return { label, detail: q.words, tone: "slate" };
  }
}

/** "Quiet 9 days" on an open deal that has gone quiet, else null. */
export function quietChip(z: QuietSignal | null | undefined): string | null {
  if (!z || !z.is_quiet || z.days == null) return null;
  return `Quiet ${z.days} ${z.days === 1 ? "day" : "days"}`;
}

/** The deal ids the page asks signals for (one call per board). */
export function signalIds(deals: Array<{ id: number }>): string {
  return [...new Set((deals || []).map((d) => d.id))].slice(0, 200).join(",");
}

/** The days settings typed in: whole numbers 1 to 90, else the reason. */
export function readDaysInput(v: string): number | { error: string } {
  const n = Number(String(v).trim());
  if (!Number.isInteger(n) || n < 1 || n > 90) return { error: "Pick a number of days from 1 to 90." };
  return n;
}

/** A booking link's line in the deal's list of links. */
export function bookingLinkWords(l: BookingLink): string {
  const page = l.booking_title || "Booking page";
  if (l.booked_at) return `${page}: booked ${shortDate(l.booked_at)}`;
  if (l.sent_at) return `${page}: sent ${shortDate(l.sent_at)}${l.person_email ? ` to ${l.person_email}` : ""}, not booked yet`;
  return `${page}: link copied ${shortDate(l.created_at)}, not sent from here`;
}

/**
 * The hooks inside Sales settings (the Deals page): a Tour or Self Guided stop whose
 * first choice is one of them opens Sales settings (the SPARK Sales add-on
 * walkthrough, journeys/salesAddonJourney.ts, 2 Nov 2026). PURE.
 */
export const SALES_SETTINGS_HOOKS: readonly string[] = Object.freeze(["[data-sales-settings]", "[data-sales-booking-page]", "[data-authority-settings]", "[data-approval-settings]", "[data-rr-settings]"]);
export function wantsSalesSettings(selector: string | null | undefined): boolean {
  const first = selector ? splitSelectorList(selector)[0] : "";
  return !!first && SALES_SETTINGS_HOOKS.includes(first);
}
