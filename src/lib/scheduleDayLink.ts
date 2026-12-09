// scheduleDayLink.ts - Invoicing & Administration > Jobs > Schedule opened on one day (Ask IDA pass 5, 8 Dec 2026).
//
// IDA's "What jobs do I have next week, and is any day overbooked?" links the overbooked day as
// /app/services/oliver_schedule?day=2026-12-15: the Schedule shows that month with the day's own calendar open
// (components/UnifiedCalendarGrid.tsx initialDay), so all of the day's jobs show, not three and "+5 more".
//
// PURE.

/** The day asked for in a Schedule address (?day=YYYY-MM-DD, a real date), else null. */
export function dayFromSearch(search: string): string | null {
  const v = (new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("day") || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
}
