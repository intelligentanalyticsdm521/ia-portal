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

// The calendar half (days, weeks, the month grid, the heading) is the SHARED
// file components/oliver/scheduling/calendarLib.ts, byte-identical in the
// booking site and the customer app; it is re-exported here for the owner's
// screens and their tests.
export {
  type CalendarView as PickerView, stripTime, ymd, sameDay, weekStartOf, weekDays, monthGrid, stepCursor, cursorLabel,
} from "../../components/oliver/scheduling/calendarLib";

/** The open times of a day, earliest first. */
export function openTimes(slots: PickerSlot[] | null | undefined): PickerSlot[] {
  return (slots || []).filter((s) => s.available).sort((a, b) => a.startUtc.localeCompare(b.startUtc));
}

/** The open times nearest an asked-for start, up to n, earliest first (Codex r3: the 10:00 AM slot was taken and the
 *  owner had to hunt). Ties go to the earlier time. PURE. */
export function nearestOpenTimes(slots: PickerSlot[], askedStartUtc: string, n = 3): PickerSlot[] {
  const t = new Date(askedStartUtc).getTime();
  return openTimes(slots)
    .filter((s) => s.startUtc !== askedStartUtc)
    .map((s) => ({ s, d: Math.abs(new Date(s.startUtc).getTime() - t) }))
    .sort((a, b) => a.d - b.d || a.s.startUtc.localeCompare(b.s.startUtc))
    .slice(0, n)
    .map((x) => x.s)
    .sort((a, b) => a.startUtc.localeCompare(b.startUtc));
}

/** Which of these day keys still need asking: not answered, not already on the way; a failed one only when it is picked
 *  (retryErrors). Codex money loop r2 (9 Dec 2026): the picker asked for the same day twice while clicking through days. */
export function daysToAsk(keys: string[], have: Record<string, unknown>, inflight: ReadonlySet<string>, retryErrors = false): string[] {
  return keys.filter((k) => !inflight.has(k) && (have[k] === undefined || (retryErrors && have[k] === "error")));
}

/** New answers folded into what is known: an error never replaces a good answer, so a late or failed second read cannot
 *  empty a day that was showing times. */
export function mergeDayAnswers<T>(have: Record<string, T | "error">, got: Array<readonly [string, T | "error"]>): Record<string, T | "error"> {
  const n = { ...have };
  for (const [k, v] of got) { if (v === "error" && n[k] && n[k] !== "error") continue; n[k] = v; }
  return n;
}

/** Codex phone round 2 (9 Dec 2026, Schedule and Reschedule): a day's open times in labelled groups, so they can be
 *  compared at a glance on a phone. Morning is before noon, Afternoon before 5 pm, Evening after. An empty group is
 *  left out. The groups are TimesGrid's own `groups` prop (the booking page's Morning / Afternoon grouping). */
export function groupTimesByPartOfDay<T extends { startUtc: string }>(times: T[]): Array<{ key: "morning" | "afternoon" | "evening"; label: string; times: T[] }> {
  const part = (s: string) => { const h = new Date(s).getHours(); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; };
  const defs = [
    { key: "morning" as const, label: "Morning" },
    { key: "afternoon" as const, label: "Afternoon" },
    { key: "evening" as const, label: "Evening" },
  ];
  return defs.map((d) => ({ ...d, times: times.filter((t) => part(t.startUtc) === d.key) })).filter((g) => g.times.length > 0);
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
