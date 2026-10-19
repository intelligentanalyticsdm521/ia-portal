// stellaRange — the date range the Transactions page shows (Brandon, 19 Oct
// 2026: "the cards say this month, click to filter, but clicking shows
// everything ... do the same filters we do for ARION: this month, last 30,
// last 60, this quarter, last quarter, this year").
//
// The picker is OLIVER's TimeRangeSelector (this month, last month, last 30
// and 90 days, this quarter, last quarter, this year, last year, a custom
// range), the default is this month, and the choice travels in the address
// (?range=last_quarter, or ?from=YYYY-MM-DD&to=YYYY-MM-DD for a custom one)
// so a copied link shows the same lines. PURE: no React, no fetch.
import { rangeForPreset, type RangePreset, type TimeRange } from "../../components/oliver/ui/TimeRangeSelector";

export const TXN_RANGE_DEFAULT: RangePreset = "this_month";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const PRESETS = new Set<RangePreset>([
  "today", "yesterday", "last_7_days", "last_30_days", "last_90_days", "this_month", "last_month",
  "this_quarter", "last_quarter", "this_year", "last_12_months", "last_year", "last_365_days", "all_time",
]);

/** A range picker value's instant (toISOString of a local midnight) as the local calendar day. */
export function localDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The range the address names: ?range=<preset>, or ?from=&to= (a custom range), else this month. */
export function rangeFromSearch(search: string): TimeRange {
  const q = new URLSearchParams(search || "");
  const from = q.get("from") || "";
  const to = q.get("to") || "";
  if (DAY.test(from) && DAY.test(to) && from <= to) {
    return rangeForPreset("custom", `${from}T00:00:00`, `${to}T23:59:59`);
  }
  const preset = q.get("range") || "";
  return rangeForPreset(PRESETS.has(preset as RangePreset) ? (preset as RangePreset) : TXN_RANGE_DEFAULT);
}

/** What the address says for a range: a preset by name, a custom range by its days. */
export function rangeSearchParams(r: TimeRange): Record<string, string> {
  if (r.preset === "custom") {
    const from = localDay(r.fromISO);
    const to = localDay(r.toISO);
    return from && to ? { from, to } : {};
  }
  return { range: r.preset };
}

/** The ?from=&to= the ledger API takes (posted_date, inclusive); none for all time. */
export function rangeParams(r: TimeRange): { from: string | null; to: string | null } {
  if (r.preset === "all_time") return { from: null, to: null };
  return { from: localDay(r.fromISO), to: localDay(r.toISO) };
}

/**
 * The window the money tiles total over. All time has no first day the API
 * could take, so the tiles cover everything up to today from the year 2000.
 */
export function moneyWindow(r: TimeRange, today = new Date()): { from: string; to: string } {
  const p = rangeParams(r);
  const todayDay = localDay(today.toISOString()) || "2000-01-01";
  return { from: p.from || "2000-01-01", to: p.to || todayDay };
}

/** The small line under each money tile: "this month · click to filter". */
export function rangeFooter(r: TimeRange): string {
  const words = r.preset === "custom" ? "this range" : r.label.toLowerCase();
  return `${words} · click to filter`;
}
