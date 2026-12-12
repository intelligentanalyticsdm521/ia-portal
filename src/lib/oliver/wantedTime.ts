// wantedTime.ts: "I want 10:00 AM on the day with the most open times" (Codex r5, 9 Dec 2026, find-open-days-and-schedule:
// three days tied on the top count, 10:00 AM was on none of them, and the dialog only said "outside working hours").
// PURE. It reads the same /schedule/slots answers the picker already holds and says, per day, the REAL reason a wanted
// time is not bookable (booked, whose job; outside working hours, with the hours; not on the slot grid) and the nearest
// bookable times. Times are read in the browser's own zone, the way the picker prints them.
import { nearestOpenTimes, openTimes, type PickerSlot } from "./slotPicker";
import { insideWorkingHours, type DayBooking } from "./typedTimeCheck";

export interface WantedDay { slots: PickerSlot[]; bookings?: DayBooking[]; increment_minutes?: number }

const ms = (s: string) => Date.parse(s);
export const clockOf = (isoOrMs: string | number) =>
  new Date(isoOrMs).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const shortDay = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short" });

/** The days tied for the most open times (days with none never count). `days` are the visible days that are not past. */
export function bestDays<T extends { day: Date; open: number }>(days: T[]): { best: T[]; count: number } | null {
  const live = days.filter((d) => d.open > 0);
  if (!live.length) return null;
  const count = Math.max(...live.map((d) => d.open));
  return { best: live.filter((d) => d.open === count), count };
}

/** "Most open: Mon, Wed, Thu, 13 each" (one day: "Most open: Wed, 18 times"). */
export function mostOpenLine(days: Date[], count: number): string {
  const names = days.map(shortDay);
  return days.length === 1 ? `Most open: ${names[0]}, ${count} times` : `Most open: ${names.join(", ")}, ${count} each`;
}

/** Phone: one line above the week strip (Codex phone r10, clarity 3). */
export function bestDayLine(days: Date[], count: number, week: string = "this week"): string {
  if (!days.length || count <= 0) return `No open day ${week === "this week" ? "this week" : `in ${week}`}`;
  const when = week === "this week" ? "this week" : week;
  return days.length === 1 ? `Best day ${when}: ${shortDay(days[0])} (${count} open)` : `Best days ${when}: ${days.map(shortDay).join(", ")} (${count} open each)`;
}

/** The wanted clock time ("10:00") on a calendar day, as an instant in the browser's zone. */
export function wantedStartOn(day: Date, hhmm: string): Date | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || "");
  if (!m) return null;
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(m[1]), Number(m[2]), 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

export type WantedWhy =
  | { kind: "open"; slot: PickerSlot }
  | { kind: "booked"; by: string; at: string }
  | { kind: "outside_hours"; opens: string; closes: string }
  | { kind: "off_grid"; before: string | null; after: string | null; step: number };

export interface WantedAnswer { why: WantedWhy; text: string; nearest: PickerSlot[] }

/** Why a wanted start is or is not bookable on this day, in words, with the nearest bookable times (never the wanted one). */
export function explainWantedTime(startUtc: string, durationMin: number, day: WantedDay): WantedAnswer {
  const s = ms(startUtc), e = s + durationMin * 60000;
  const all = [...day.slots].sort((a, b) => a.startUtc.localeCompare(b.startUtc));
  const nearest = nearestOpenTimes(all, startUtc, 3);
  const exact = all.find((x) => ms(x.startUtc) === s);
  const label = clockOf(s);
  if (exact?.available) return { why: { kind: "open", slot: exact }, text: `${label} is open.`, nearest: [] };
  if (exact) {
    const b = (day.bookings || []).find((x) => s < ms(x.endUtc) && e > ms(x.startUtc));
    const by = b ? b.label : "another job";
    const at = b ? clockOf(b.startUtc) : label;
    return { why: { kind: "booked", by, at }, text: b ? `${label} is booked: ${by}'s ${at} job.` : `${label} is booked.`, nearest };
  }
  if (!all.length) return { why: { kind: "outside_hours", opens: "", closes: "" }, text: `${label} is outside working hours: closed that day.`, nearest };
  const opens = clockOf(all[0].startUtc), closes = clockOf(all[all.length - 1].endUtc);
  if (!insideWorkingHours(all, s, e)) {
    return { why: { kind: "outside_hours", opens, closes }, text: `${label} is outside working hours (${opens} to ${closes}).`, nearest };
  }
  // Inside the hours but not a start the grid offers (it is neither open nor booked): name the grid times either side.
  const step = day.increment_minutes && day.increment_minutes > 0 ? day.increment_minutes : 30;
  const starts = all.map((x) => ms(x.startUtc));
  const before = [...starts].reverse().find((x) => x < s);
  const after = starts.find((x) => x > s);
  const b = before === undefined ? null : clockOf(before), a = after === undefined ? null : clockOf(after);
  const every = step === 30 ? "the half hour" : step === 60 ? "the hour" : `every ${step} minutes`;
  const pair = [b, a].filter(Boolean).join(" or ");
  return { why: { kind: "off_grid", before: b, after: a, step }, text: `${label} is not a start time here: times start on ${every}${pair ? `: ${pair}` : ""}.`, nearest };
}
