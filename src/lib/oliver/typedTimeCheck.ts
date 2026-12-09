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

export interface TypedStatusInput {
  typedStart: string;
  typedEnd: string;
  /** The parsed range, or null when the start is empty/invalid or the end is not after the start. */
  range: { start: Date; end: Date } | null;
  checking: boolean;
  problems: string[];
  anyway: boolean;
  /** The jobs on a day with no open time left, so "Full: 7 jobs" can be said. */
  fullJobs: number | null;
}
export interface TypedStatus { tone: "ok" | "hold" | "error" | "hint"; text: string }

const dayLabel = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const timeLabel = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/**
 * What a typed Start and End say right now (Codex money-loop r7, 9 Dec 2026, schedule-a-job: "typing a Start and End still
 * showed No time yet"). A time that registers reads "Tue, Dec 15, 9:00 AM – 11:00 AM" at once; one that is held back says why
 * and how to go on; a bad pair says what to fix. PURE.
 */
export function typedStatus(i: TypedStatusInput): TypedStatus {
  if (!i.typedStart) return { tone: "hint", text: "Type a start time; the end is optional (it follows How long)." };
  const start = new Date(i.typedStart);
  if (Number.isNaN(start.getTime())) return { tone: "error", text: "The start is not a full date and time yet." };
  if (!i.range) {
    const end = i.typedEnd ? new Date(i.typedEnd) : null;
    if (end && Number.isNaN(end.getTime())) return { tone: "error", text: "The end is not a full date and time yet." };
    return { tone: "error", text: `End is before start. Pick an end after ${timeLabel(start)}.` };
  }
  const label = `${dayLabel(i.range.start)}, ${timeLabel(i.range.start)} – ${timeLabel(i.range.end)}`;
  if (i.checking) return { tone: "hint", text: `${label}: checking it against your bookings and working hours…` };
  if (i.problems.length && !i.anyway) {
    const lead = i.fullJobs ? `Full: ${i.fullJobs} ${i.fullJobs === 1 ? "job" : "jobs"}.` : `${i.problems[0]}.`;
    return { tone: "hold", text: `${label} is not saved yet. ${lead} Pick a nearby open time or tick Book it anyway.` };
  }
  if (i.problems.length) return { tone: "ok", text: `${label}, booked anyway.` };
  return { tone: "ok", text: label };
}
