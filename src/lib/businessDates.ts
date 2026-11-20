// Dates a business and its customer read, on the BUSINESS's clock (13 Nov 2026).
//
// Recording IDA's videos in the Central evening, a quote accepted at 8 PM read
// "Accepted Nov 14, 2026": the quote page formatted EVERY date with
// timeZone: "UTC" (the 1 Sep 2026 fix for valid_until, a day picked on the
// calendar, applied to instants as well). Two kinds of value, two readers:
//
//   formatBusinessDate  an INSTANT (accepted, sent, created, paid): its day on
//                       the business's clock (Settings > Your business > Time
//                       zone, else its address's zone), else the browser's.
//                       Never UTC.
//   formatDeadlineDay   a DEADLINE DAY (valid until, due): a day picked on the
//                       calendar is stored as midnight UTC of that day and IS
//                       that day for everyone; any other instant (a due date
//                       of "14 days from now") is its day on the business's
//                       clock. oliver-api lib/businessDay.js formatCalendarDay
//                       is the same rule for the emails and PDFs.
//
// The zone is set once per sign-in by useBusinessTimeZone (AppShell); a page
// that formats dates calls the hook so it re-renders when the zone arrives.
// Storage stays UTC.

let zone: string | null = null;
const listeners = new Set<() => void>();

/** A zone Intl knows, else null. PURE. */
export function knownZone(tz: string | null | undefined): string | null {
  const z = String(tz || '').trim();
  if (!z) return null;
  try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return z; } catch { return null; }
}

/** The business's zone for every date on the screen (null = the browser's clock). */
export function setBusinessTimeZone(tz: string | null | undefined): void {
  const next = knownZone(tz);
  if (next === zone) return;
  zone = next;
  for (const fn of listeners) fn();
}

/** The business's zone, or undefined (Intl then uses the browser's clock, never UTC). */
export function businessTimeZone(): string | undefined {
  return zone ?? undefined;
}

export function subscribeBusinessTimeZone(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A day picked on the calendar: "YYYY-MM-DD", or an instant at exactly midnight UTC. PURE. */
export function isCalendarDayValue(v: string | Date | null | undefined): boolean {
  if (v === null || v === undefined || v === '') return false;
  if (typeof v === 'string' && DAY_RE.test(v.trim())) return true;
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return false;
  return d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
}

const SHORT: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };

/** An instant's day in words on the business's clock ("Nov 13, 2026"); "—" for nothing. PURE given tz. */
export function formatBusinessDate(
  v: string | Date | null | undefined,
  opts: Intl.DateTimeFormatOptions = SHORT,
  tz: string | null | undefined = businessTimeZone(),
): string {
  if (v === null || v === undefined || v === '') return '—';
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { ...opts, timeZone: knownZone(tz) ?? undefined });
}

/** An instant's date and time on the business's clock ("Nov 13, 2026, 8:30 PM"); "—" for nothing. PURE given tz. */
export function formatBusinessDateTime(
  v: string | Date | null | undefined,
  tz: string | null | undefined = businessTimeZone(),
): string {
  if (v === null || v === undefined || v === '') return '—';
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', { ...SHORT, hour: 'numeric', minute: '2-digit', timeZone: knownZone(tz) ?? undefined });
}

/** A deadline day in words: the day picked, else the instant's day on the business's clock; "—" for nothing. PURE given tz. */
export function formatDeadlineDay(
  v: string | Date | null | undefined,
  opts: Intl.DateTimeFormatOptions = SHORT,
  tz: string | null | undefined = businessTimeZone(),
): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'string' && DAY_RE.test(v.trim())) {
    const [y, m, d] = v.trim().split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
  }
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  if (isCalendarDayValue(d)) return d.toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
  return formatBusinessDate(d, opts, tz);
}

/** The day (YYYY-MM-DD) an instant falls on, on the business's clock (the browser's without a zone). PURE given tz. */
export function businessDayIso(at: Date = new Date(), tz: string | null | undefined = businessTimeZone()): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: knownZone(tz) ?? undefined, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** The day (YYYY-MM-DD) a value means: a day picked on the calendar is that day, any other instant its day on the business's clock; '' for nothing. PURE given tz. */
export function calendarDayIso(v: string | Date | null | undefined, tz: string | null | undefined = businessTimeZone()): string {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'string' && DAY_RE.test(v.trim())) return v.trim();
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  return isCalendarDayValue(d) ? d.toISOString().slice(0, 10) : businessDayIso(d, tz);
}

/** A calendar day (YYYY-MM-DD) moved by n days, as days (no clock, no zone). PURE. */
export function addDaysIso(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n, 12));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** The last day (YYYY-MM-DD) of the month a calendar day is in. PURE. */
export function monthEndIso(day: string): string {
  const [y, m] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m, 0, 12));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** The business's yesterday (YYYY-MM-DD). PURE given tz. */
export function businessYesterdayIso(at: Date = new Date(), tz: string | null | undefined = businessTimeZone()): string {
  return addDaysIso(businessDayIso(at, tz), -1);
}
