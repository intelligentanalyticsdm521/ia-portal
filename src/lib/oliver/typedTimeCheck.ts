// typedTimeCheck.ts: a TYPED job time is checked against the day's bookings and working hours (Codex money-loop r3,
// 9 Dec 2026, schedule-a-job: the dialog said "typed times aren't checked"). PURE: the same /schedule/slots answer the
// pickers use (slots = the working-hours candidates, bookings = the day's jobs by name) is all it needs.
import type { PickerSlot } from "./slotPicker";

export interface DayBooking { startUtc: string; endUtc: string; label: string }
export interface TypedCheckInput { slots: PickerSlot[]; bookings?: DayBooking[] }
export interface TypedCheck {
  /** "Overlaps Jordan's 10:00 AM job", "Outside working hours": empty when the time is clear. */
  problems: string[];
  overlaps: DayBooking[];
  outsideHours: boolean;
}

const t = (s: string) => Date.parse(s);
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Is every minute of [start, end) inside some working-hours slot? Slots overlap each other (30-minute steps), so merge first. */
export function insideWorkingHours(slots: PickerSlot[], startMs: number, endMs: number): boolean {
  if (!slots.length) return false;
  const iv = slots.map((s) => [t(s.startUtc), t(s.endUtc)] as const).sort((a, b) => a[0] - b[0]);
  let cover = startMs;
  for (const [a, b] of iv) {
    if (a > cover) break; // a gap: closed time between two windows, or before the day opens
    if (b > cover) cover = b;
    if (cover >= endMs) return true;
  }
  return cover >= endMs;
}

export function checkTypedTime(startUtc: string, endUtc: string, day: TypedCheckInput): TypedCheck {
  const s = t(startUtc), e = t(endUtc);
  const overlaps = (day.bookings || []).filter((b) => s < t(b.endUtc) && e > t(b.startUtc));
  const outsideHours = !insideWorkingHours(day.slots, s, e);
  const problems = [
    ...overlaps.map((b) => `Overlaps ${b.label}'s ${clock(b.startUtc)} job`),
    ...(outsideHours ? ["Outside working hours"] : []),
  ];
  return { problems, overlaps, outsideHours };
}
