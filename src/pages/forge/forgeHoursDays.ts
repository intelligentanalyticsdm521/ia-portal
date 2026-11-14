/**
 * forgeHoursDays.ts — Add hours > Several days (13 Nov 2026).
 *
 * Brandon's F1 question: "should we allow for multiple days to be worked so
 * they can do multiple entries at 1 time". Approved mockup:
 * knowledge-base/walks/MOCKUP_HESTIA_FIXES_2026-11-13.html, tab 3.
 *
 * From and To, the weekdays ticked (Mon-Fri by default) and the hours each day
 * fill one row per matching day; each row's hours can be changed and a row
 * removed; saving makes ONE Hours entry per day (POST
 * /forge/volunteer_hours/batch), so the volunteer's total, the Overview tile
 * and the reports work as they do for entries made one at a time.
 *
 * Every row is held to the rules of one entry (more than 0, at most 24, not in
 * the future) and a refusal names the day in words. The API holds the same
 * rules (forge-api lib/peopleRules.js checkHoursBatch); these say it beside
 * the row before anything is sent.
 *
 * Pure: no React, no clock of its own (today is passed in).
 */
import { formatHours } from './forgePeople';

/** The most days one save may hold (the API refuses more, in the same words). */
export const HOURS_BATCH_MAX_DAYS = 31;
/** At most one day's hours in one entry, as one entry. */
export const HOURS_MAX = 24;

/** Mon..Sun, in the order the boxes are drawn. */
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
/** Mon-Fri ticked, Sat and Sun not: the mockup's default. */
export const DEFAULT_WEEKDAYS: boolean[] = [true, true, true, true, true, false, false];

export interface DayRow { worked_on: string; hours: string }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** 'YYYY-MM-DD' -> a UTC Date, or null when it is not a real date. */
function parseDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day ?? '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === `${m[1]}-${m[2]}-${m[3]}` ? d : null;
}

/** A day as the rows show it: 'Mon, Nov 16'. */
export function dayLabel(day: string): string {
  const d = parseDay(day);
  if (!d) return day;
  return `${DAY_NAMES[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/**
 * One row per day from `from` to `to` (both included) that falls on a ticked
 * weekday, each starting with `hours`. Or a sentence saying why not.
 */
export function fillDays(from: string, to: string, weekdays: boolean[], hours: string):
  { ok: true; rows: DayRow[] } | { ok: false; message: string } {
  const a = parseDay(from);
  const b = parseDay(to);
  if (!a || !b) return { ok: false, message: 'Pick a From and a To date, then fill the days.' };
  if (a > b) return { ok: false, message: 'From is after To. Swap the two dates, then fill the days again.' };
  if (!weekdays.some(Boolean)) return { ok: false, message: 'Tick at least one day of the week, then fill the days again.' };
  const rows: DayRow[] = [];
  for (let d = new Date(a); d <= b; d.setUTCDate(d.getUTCDate() + 1)) {
    const monFirst = (d.getUTCDay() + 6) % 7;      // Mon = 0 .. Sun = 6
    if (weekdays[monFirst]) rows.push({ worked_on: d.toISOString().slice(0, 10), hours });
    if (rows.length > HOURS_BATCH_MAX_DAYS + 1) break; // enough to say "too many"
  }
  if (!rows.length) {
    return { ok: false, message: `None of the days from ${dayLabel(from)} to ${dayLabel(to)} falls on a day ticked. Tick another day or widen the dates, then fill the days again.` };
  }
  if (rows.length > HOURS_BATCH_MAX_DAYS) {
    return { ok: false, message: `That is more than ${HOURS_BATCH_MAX_DAYS} days. One save can hold at most ${HOURS_BATCH_MAX_DAYS} days; shorten the dates, then add the rest as a second set.` };
  }
  return { ok: true, rows };
}

/**
 * The first row that one entry would refuse, said in words with its day, or
 * null when every row may be saved. `today` is the person's own date
 * ('YYYY-MM-DD'); the API allows one day of grace past its own UTC today, so
 * it never refuses what this allowed.
 */
export function checkDays(rows: DayRow[], today: string): { index: number; message: string } | null {
  if (!rows.length) return { index: -1, message: 'There are no days to save. Fill the days, then save again.' };
  if (rows.length > HOURS_BATCH_MAX_DAYS) {
    return { index: -1, message: `That is ${rows.length} days. One save can hold at most ${HOURS_BATCH_MAX_DAYS} days; remove some, then add the rest as a second set.` };
  }
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const day = dayLabel(r.worked_on);
    if (!parseDay(r.worked_on)) return { index: i, message: `Day ${i + 1} has no date. Fill the days again, then save again.` };
    if (r.worked_on > today) {
      return { index: i, message: `${day}: The date worked is in the future. Record hours once they have been given, then save again.` };
    }
    const text = String(r.hours ?? '').trim();
    if (!text) return { index: i, message: `${day}: Type the hours, or remove the day, then save again.` };
    const n = Number(text);
    if (!Number.isFinite(n)) return { index: i, message: `${day}: Hours must be a number, like 2 or 1.5. Type the hours, then save again.` };
    if (n <= 0) return { index: i, message: `${day}: Hours must be more than 0. Type how long the volunteer worked, then save again.` };
    if (n > HOURS_MAX) {
      return { index: i, message: `${day}: One entry can hold at most ${HOURS_MAX} hours, the hours in a day. Split longer work into one entry per day, then save again.` };
    }
  }
  return null;
}

/** The hours in the rows that hold a number. */
export function totalHours(rows: DayRow[]): number {
  return rows.reduce((a, r) => {
    const n = Number(String(r.hours ?? '').trim());
    return String(r.hours ?? '').trim() && Number.isFinite(n) ? a + n : a;
  }, 0);
}

/**
 * The line under the rows: "5 days, 14.5 hours. Each day is its own entry (at
 * most 24 hours a day), so Ada's total, the Overview tile and the reports work
 * as today."
 */
export function daysLine(rows: DayRow[], volunteerName: string): string {
  const n = rows.length;
  const first = String(volunteerName ?? '').trim().split(/\s+/)[0];
  const whose = first ? `${first}'s` : "the volunteer's";
  return `${n} ${n === 1 ? 'day' : 'days'}, ${formatHours(totalHours(rows))}. Each day is its own entry (at most ${HOURS_MAX} hours a day), so ${whose} total, the Overview tile and the reports work as today.`;
}

/** The button: "Create 5 Hours entries", "Create 1 Hours entry". */
export function createLabel(n: number, singular = 'Hours entry'): string {
  return `Create ${n} ${n === 1 ? singular : `${singular.replace(/entry$/, 'entries')}`}`;
}

/** What the Hours tab says once they are saved. */
export function savedLine(n: number): string {
  return `${n} Hours ${n === 1 ? 'entry' : 'entries'} saved.`;
}

/** The days the boxes start on: the last 7 days up to today ('YYYY-MM-DD', the person's own date). */
export function defaultRange(today: string): { from: string; to: string } {
  const t = parseDay(today);
  if (!t) return { from: today, to: today };
  const f = new Date(t);
  f.setUTCDate(f.getUTCDate() - 6);
  return { from: f.toISOString().slice(0, 10), to: today };
}
