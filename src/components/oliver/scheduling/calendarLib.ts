// calendarLib.ts: the pure half of the ONE scheduling calendar (7 Dec 2026).
//
// SHARED FILE. This file and SchedulingCalendar.tsx beside it are byte-identical
// copies in three repos: the Portal (src/components/oliver/scheduling/), the
// booking site book.getida.ai (oliver-ops src/booking/components/scheduling/) and
// the customer app (oliver-customer-portal src/components/scheduling/). The
// Portal copy is the source: change it there, run the Portal's
// `node scripts/sync-scheduling-calendar.mjs <repo>` for each other repo, and
// update SCHEDULING_CALENDAR_SHA256 in every repo's scheduling-calendar test.
//
// Brandon, 7 Dec 2026: "the scheduler should show the calendar even if it's a
// weekly calendar and then you can switch it, then you pick a date and the
// available times show up, just like on book.getida.ai. One UI for all the
// shared pieces. All scheduling should follow the same trusted UI."
//
// PURE: no imports, no React, so every repo's node tests run it as is.

export type CalendarView = "week" | "month";

/** How many times a day has open: a number, "error" when its read failed,
 *  undefined while it loads, null when the calendar shows no count. */
export type DayCount = number | "error" | null | undefined;

/** Local midnight of a day. */
export function stripTime(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** `YYYY-MM-DD` of a local day. */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A `YYYY-MM-DD` as a local day (no time zone shift). */
export function dayOf(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function sameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Sunday of the week a day is in (the booking calendar's weeks start on Sunday). */
export function weekStartOf(d: Date): Date {
  const s = stripTime(d);
  s.setDate(s.getDate() - s.getDay());
  return s;
}

/** The seven days from a week's Sunday. */
export function weekDays(start: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/** The booking page's month grid: 42 cells (6 weeks), leading and trailing days from the next-door months. */
export function monthGrid(cursor: Date): Date[] {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  const lead = first.getDay();
  const cells: Date[] = [];
  for (let i = 0; i < lead; i++) cells.push(new Date(first.getFullYear(), first.getMonth(), -lead + i + 1));
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(first.getFullYear(), first.getMonth(), d));
  while (cells.length < 42) {
    const l = cells[cells.length - 1];
    cells.push(new Date(l.getFullYear(), l.getMonth(), l.getDate() + 1));
  }
  return cells;
}

/** Where the calendar sits for a day: its week's Sunday, or the 1st of its month. */
export function cursorFor(day: Date, view: CalendarView): Date {
  return view === "week" ? weekStartOf(day) : new Date(day.getFullYear(), day.getMonth(), 1);
}

/** Move the calendar one step: a week in week view, a month in month view. */
export function stepCursor(cursor: Date, view: CalendarView, dir: 1 | -1): Date {
  if (view === "week") return new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7 * dir);
  return new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1);
}

/**
 * The picked day after the arrow steps the calendar: the same weekday a week on, or the same date a month on
 * (the month's last day when it is shorter), moved inside the allowed days; null when the new week or month
 * holds no day that can be picked. D-CODEX-PICKER-NEXT-WEEK-KEEPS-DAY (7 Dec 2026): after Next week the
 * calendar showed Dec 13-19 while "Available times" still listed Monday, Dec 7.
 */
export function stepDay(day: Date, view: CalendarView, dir: 1 | -1, min?: Date | null, max?: Date | null): Date | null {
  let next: Date;
  if (view === "week") next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 7 * dir);
  else {
    const last = new Date(day.getFullYear(), day.getMonth() + dir + 1, 0).getDate();
    next = new Date(day.getFullYear(), day.getMonth() + dir, Math.min(day.getDate(), last));
  }
  if (inRange(next, min, max)) return stripTime(next);
  const shown = visibleDays(cursorFor(next, view), view).filter((d) => inRange(d, min, max));
  if (!shown.length) return null;
  return stripTime(dir === 1 ? shown[0] : shown[shown.length - 1]);
}

/** The calendar heading: "Dec 6 – Dec 12, 2026" for a week, "December 2026" for a month. */
export function cursorLabel(cursor: Date, view: CalendarView): string {
  if (view === "month") return cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const days = weekDays(cursor);
  const f = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${f(days[0])} – ${f(days[6])}, ${days[6].getFullYear()}`;
}

/** The days the calendar shows that belong to it: the week's seven, or the month's own days. */
export function visibleDays(cursor: Date, view: CalendarView): Date[] {
  if (view === "week") return weekDays(cursor);
  return monthGrid(cursor).filter((d) => d.getMonth() === cursor.getMonth());
}

/** A day can be picked when it is inside the first and last day allowed (either may be open). */
export function inRange(d: Date, min?: Date | null, max?: Date | null): boolean {
  const t = stripTime(d).getTime();
  if (min && t < stripTime(min).getTime()) return false;
  if (max && t > stripTime(max).getTime()) return false;
  return true;
}

/** Whether the arrow can step: the next week or month still holds a day that can be picked. */
export function canStep(cursor: Date, view: CalendarView, dir: 1 | -1, min?: Date | null, max?: Date | null): boolean {
  return visibleDays(stepCursor(cursor, view, dir), view).some((d) => inRange(d, min, max));
}

/** The words under a day in the week: "3 open", "full", "?" (could not be read), "…" (loading). */
export function countWord(c: DayCount): string {
  if (c === null) return "";
  if (c === undefined) return "…";
  if (c === "error") return "?";
  return c > 0 ? `${c} open` : "full";
}

/** "Wednesday, December 9": the day the times are for. */
export function longDay(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}
