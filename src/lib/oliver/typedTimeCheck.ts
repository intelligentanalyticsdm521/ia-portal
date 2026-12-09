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

/** " (7:30 AM to 5:00 PM)": the real hours, so "outside working hours" says which (Codex r5). */
function hoursNote(slots: PickerSlot[]): string {
  if (!slots.length) return " (closed that day)";
  const iv = [...slots].sort((a, b) => a.startUtc.localeCompare(b.startUtc));
  return ` (${clock(iv[0].startUtc)} to ${clock(iv[iv.length - 1].endUtc)})`;
}

export function checkTypedTime(startUtc: string, endUtc: string, day: TypedCheckInput): TypedCheck {
  const s = t(startUtc), e = t(endUtc);
  const overlaps = (day.bookings || []).filter((b) => s < t(b.endUtc) && e > t(b.startUtc));
  const outsideHours = !insideWorkingHours(day.slots, s, e);
  // The same job twice (a day with several jobs at one time) is said once, with how many more.
  const said = new Map<string, number>();
  for (const b of overlaps) { const t = `Overlaps ${b.label}'s ${clock(b.startUtc)} job`; said.set(t, (said.get(t) || 0) + 1); }
  const problems = [
    ...[...said].map(([t, n]) => (n > 1 ? `${t} (and ${n - 1} more at that time)` : t)),
    ...(outsideHours ? [`Outside working hours${hoursNote(day.slots)}`] : []),
  ];
  return { problems, overlaps, outsideHours };
}
