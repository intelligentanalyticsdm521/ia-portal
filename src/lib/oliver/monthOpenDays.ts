// lib/oliver/monthOpenDays.ts - which days OLIVER > Schedule's month asks the open-time count for (Codex 7 Dec 2026,
// find-open-days-and-schedule: the owner opened seven Day Detail panels to compare days). PURE.
/** The one-hour open-time count the month shows: Schedule job's default length. */
export const OPEN_COUNT_MINUTES = 60;

/** The days of a month from today on, as YYYY-MM-DD (none for a month already over). PURE. */
export function monthDaysFromToday(monthStart: Date, now: Date): string[] {
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = key(now);
  const out: string[] = [];
  for (let d = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1); d.getMonth() === monthStart.getMonth(); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    if (key(d) >= today) out.push(key(d));
  }
  return out;
}
