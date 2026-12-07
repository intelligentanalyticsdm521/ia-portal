// slotPicker.ts — the pure half of the ONE scheduling picker (7 Dec 2026).
//
// Brandon, 7 Dec 2026 (money-loop walk): "the scheduler should show the calendar
// even if it's a weekly calendar and then you can switch it, then you pick a date
// and the available times show up, just like on book.getida.ai. One UI for all
// the shared pieces. All scheduling should follow the same trusted UI."
//
// The shape is the customers' booking page (oliver-ops src/booking/BookingPage.tsx
// + components/Calendar.tsx): a calendar, pick a date, "Available times" for that
// date as a grid of buttons. The owner's version opens on the WEEK (each day says
// how many times are open) and switches to the MONTH grid the booking page uses.
// The times come from GET /schedule/slots, the same engine as the booking page.
//
// PURE: no React, so test/shared-scheduling-picker-1207.test.mjs runs it.

export interface PickerSlot { startUtc: string; endUtc: string; available: boolean }

export type PickerView = "week" | "month";

/** Local midnight of a day. */
export function stripTime(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** `YYYY-MM-DD` of a local day (what /schedule/slots takes). */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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

/** Move the calendar one step: a week in week view, a month in month view. */
export function stepCursor(cursor: Date, view: PickerView, dir: 1 | -1): Date {
  if (view === "week") return new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7 * dir);
  return new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1);
}

/** The calendar heading: "Dec 6 – Dec 12, 2026" for a week, "December 2026" for a month. */
export function cursorLabel(cursor: Date, view: PickerView): string {
  if (view === "month") return cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const days = weekDays(cursor);
  const f = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${f(days[0])} – ${f(days[6])}, ${days[6].getFullYear()}`;
}

/** The open times of a day, earliest first. */
export function openTimes(slots: PickerSlot[] | null | undefined): PickerSlot[] {
  return (slots || []).filter((s) => s.available).sort((a, b) => a.startUtc.localeCompare(b.startUtc));
}

/** 30 minutes to 8 hours in half-hour steps (Brandon: "increments of 30 minutes"). */
export const PICKER_DURATIONS = Array.from({ length: 16 }, (_, i) => (i + 1) * 30);

export function durationLabel(m: number): string {
  return m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} hr` : `${Math.floor(m / 60)} hr ${m % 60} min`;
}

/** A quoted or prefilled length rounded onto the 30-minute grid (30 min to 8 hr). */
export function snapDuration(minutes: number | null | undefined, fallback = 60): number {
  const n = Number(minutes);
  return n > 0 ? Math.min(480, Math.max(30, Math.round(n / 30) * 30)) : fallback;
}

/** "Wed, Dec 9, 1:00 PM – 2:00 PM": what was picked, in the owner's words. */
export function pickedLabel(startIso: string, endIso?: string | null): string {
  const s = new Date(startIso);
  const day = s.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const t = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return endIso ? `${day}, ${t(s)} – ${t(new Date(endIso))}` : `${day}, ${t(s)}`;
}

/** `YYYY-MM-DDTHH:MM` local, what a typed-time box holds. */
export function localInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
