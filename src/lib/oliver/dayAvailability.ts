// dayAvailability.ts: THE one way a day's open times are read and counted (Codex r3, 9 Dec 2026, find-open-days-and-schedule:
// "the Schedule month calendar's counts disagree with the Schedule dialog's week picker"). The Schedule page's month
// counts and the Schedule dialog's week counts both call these two functions, so the same day with the same job length
// cannot be counted two ways. The only legitimate difference is the length: the month counts times that fit one hour
// (OPEN_COUNT_MINUTES) and the dialog counts times that fit the job, and the dialog says so when they differ.
import { openTimes, ymd, type PickerSlot } from "./slotPicker";

export interface DayAvailability {
  date?: string;
  duration_minutes?: number;
  using_default_hours?: boolean;
  /** The grid's step in minutes (30 unless the business chose another). */
  increment_minutes?: number;
  /** The day's jobs by name (a typed time is checked against these). */
  bookings?: Array<{ startUtc: string; endUtc: string; label: string }>;
  slots: PickerSlot[];
}

/** The request for one day: the browser's own offset for that day, as the booking page's engine expects. PURE. */
export function daySlotsPath(day: Date | string, minutes: number): string {
  const key = typeof day === "string" ? day : ymd(day);
  const tz = new Date(`${key}T12:00:00`).getTimezoneOffset();
  return `/schedule/slots?date=${key}&duration_minutes=${minutes}&tz_offset=${tz}`;
}

/** Read one day's availability. */
export async function fetchDayAvailability(get: <T>(path: string) => Promise<T>, day: Date | string, minutes: number): Promise<DayAvailability> {
  return get<DayAvailability>(daySlotsPath(day, minutes));
}

/** How many times are open on a day: the number every calendar prints. PURE. */
export function openCountOfDay(resp: Pick<DayAvailability, "slots"> | null | undefined): number {
  return openTimes(resp?.slots || []).length;
}
