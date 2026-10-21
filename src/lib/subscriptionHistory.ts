// "Your subscriptions" on Settings > Plan & Pricing: every subscription the
// business has had, active and ended, with what it covers, what it costs, its
// period and where it stands.
//
// Brandon, 20 Oct 2026: "the tenant should just be linked to active
// subscriptions or cancelled subscriptions. They should be able to see their
// full history of subscriptions ... They are the same client under my agency
// and just have 2 subscriptions, an inactive one and an active one."
//
// The rows come from oliver-api GET /billing/subscriptions `history`
// (lib/subscriptionHistory.js), read from the same gather that decides what
// the business can use. This file only words them. PURE.

export type HistoryState = "active" | "ending" | "past_due" | "ended" | "paused" | "unpaid" | "payment_incomplete" | "other";

export interface SubscriptionHistoryRow {
  subscription_id: string;
  status: string;
  state: HistoryState;
  products: string[];
  amount_cents: number;
  net_cents: number;
  currency: string | null;
  interval: string | null;
  discount: { percent_off: number | null; amount_off: number | null; name: string | null } | null;
  started_at: string | null;
  period_start: string | null;
  period_end: string | null;
  ended_at: string | null;
}

const STATE_WORD: Record<HistoryState, string> = {
  active: "Active",
  ending: "Ending",
  past_due: "Payment failed",
  ended: "Cancelled",
  paused: "Paused",
  unpaid: "Payment failed",
  payment_incomplete: "Payment pending",
  other: "Not active",
};

/** "October 20, 2026" (UTC, so the date never shifts by a time zone). PURE. */
export function longDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "$1,234.00" from cents. PURE. */
export function money(cents: number, currency: string | null = "usd"): string {
  const cur = String(currency || "usd").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: cur }).format((Number(cents) || 0) / 100);
  } catch {
    return `$${((Number(cents) || 0) / 100).toFixed(2)}`;
  }
}

const PER: Record<string, string> = { month: "a month", year: "a year", week: "a week", day: "a day" };

/** What it costs, in a sentence: "$49.00 a month" / "$0.00 a year (100% off, Friends & Family)". PURE. */
export function priceLine(row: Pick<SubscriptionHistoryRow, "amount_cents" | "net_cents" | "currency" | "interval" | "discount">): string {
  const per = row.interval ? ` ${PER[row.interval] || `every ${row.interval}`}` : "";
  const net = `${money(row.net_cents, row.currency)}${per}`;
  if (!row.discount || row.net_cents === row.amount_cents) return net;
  const off = row.discount.percent_off ? `${row.discount.percent_off}% off` : `${money(row.discount.amount_off || 0, row.currency)} off`;
  return `${net} (${money(row.amount_cents, row.currency)} before ${off}${row.discount.name ? `, ${row.discount.name}` : ""})`;
}

/** When it ran, in a sentence. PURE. */
export function periodLine(row: Pick<SubscriptionHistoryRow, "state" | "started_at" | "period_start" | "period_end" | "ended_at">): string {
  const started = longDate(row.started_at);
  const end = longDate(row.period_end);
  const ended = longDate(row.ended_at);
  const from = started ? `Started ${started}` : null;
  let tail: string | null = null;
  if (row.state === "ended") tail = ended ? `cancelled ${ended}` : "cancelled";
  else if (row.state === "ending") tail = end ? `ends ${end}` : null;
  else if (row.state === "active" || row.state === "past_due") tail = end ? `renews ${end}` : null;
  if (!from) return tail ? tail.charAt(0).toUpperCase() + tail.slice(1) : "";
  return tail ? `${from}, ${tail}` : from;
}

/** The badge word for a row. PURE. */
export function stateWord(state: HistoryState): string {
  return STATE_WORD[state] || STATE_WORD.other;
}

/** Live ones first (the API sorts them; kept here so the screen never depends on it). PURE. */
export function sortHistory(rows: SubscriptionHistoryRow[]): SubscriptionHistoryRow[] {
  const live = (r: SubscriptionHistoryRow) => (r.state === "active" || r.state === "ending" || r.state === "past_due" ? 0 : 1);
  return [...(rows || [])].sort((a, b) => live(a) - live(b) || String(b.started_at || "").localeCompare(String(a.started_at || "")));
}
