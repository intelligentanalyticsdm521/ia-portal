/**
 * forgeEmail.ts — what HESTIA's email screens say and when their buttons show
 * (Phase 3, stream E, scope D18/D19). Pure, so every sentence and rule is
 * tested (test/forge-email.test.mjs).
 *
 *   Waiting to send   donor acknowledgements wait here until a person presses
 *                     Send; the notices after Send, Discard and "Add to
 *                     Waiting to send", one per action, in their own words
 *   Scheduled emails  a report emailed every week, month or quarter to people
 *                     in the organization: the form's rules (the API checks
 *                     the same, and refuses anyone outside the organization),
 *                     the schedule as a sentence, and the notices after Save,
 *                     Run now and Stop
 *   Organization Setup  the time zone a schedule's hour is on
 */
import type {
  OutboundResult, OutboundRow, OutboundSkip, ReceiptGenerateResult, ReportRunOutcome,
  ScheduleCadence, ScheduleFormat,
} from '../../lib/forgeApi';

export type Notice = { text: string; tone: 'ok' | 'warn' | 'error' };

const joinAnd = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ============================================================ Waiting to send */

/**
 * Action buttons render only once the list they act on has loaded (a click
 * meant for one button must never land on another that appeared under the
 * cursor), only for a role that can send, and are held while a send runs.
 */
export function queueButtons({ loaded, canWrite, busy, checked }: {
  loaded: boolean; canWrite: boolean; busy: boolean; checked: number;
}): { show: boolean; sendChecked: boolean; discardChecked: boolean; rowsDisabled: boolean } {
  const show = loaded && canWrite;
  return { show, sendChecked: show && !busy && checked > 0, discardChecked: show && !busy && checked > 0, rowsDisabled: busy };
}

/**
 * What an issued receipt's row says about its email (found clicking and by the
 * Wave 3 verifier, 10 Oct 2026):
 *   - nothing until the organization's switches have loaded, so nothing
 *     appears later beside View and PDF (the screen draws it to their left,
 *     so even then they never move);
 *   - its live email in words, "Waiting to send", "Being sent" or "Emailed
 *     Oct 10, 2026", never a button that could only be refused (one live
 *     email per receipt);
 *   - the button only for an issued receipt with an address, no live email,
 *     the switch on and a role that can send.
 */
export function issuedEmailAction({ featuresLoaded, emailOn, canWrite, issued, hasAddress, stage, emailedAt }: {
  featuresLoaded: boolean; emailOn: boolean; canWrite: boolean; issued: boolean; hasAddress: boolean;
  stage: 'waiting' | 'sending' | 'sent' | null | undefined; emailedAt?: string | null;
}): { kind: 'none' } | { kind: 'words'; text: string } | { kind: 'button' } {
  if (!featuresLoaded) return { kind: 'none' };
  if (stage === 'waiting') return { kind: 'words', text: 'Waiting to send' };
  if (stage === 'sending') return { kind: 'words', text: 'Being sent' };
  if (stage === 'sent') {
    const d = emailedAt ? new Date(emailedAt) : null;
    return { kind: 'words', text: d && !Number.isNaN(d.getTime())
      ? `Emailed ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'Emailed' };
  }
  if (emailOn && canWrite && issued && hasAddress) return { kind: 'button' };
  return { kind: 'none' };
}

/**
 * Where a notice is drawn: on its row while the row is still listed, else in
 * the card. A row's Send moves it to Recently sent, and its notice went with
 * it, so the press said nothing (found clicking, 10 Oct 2026).
 */
export function noticeHome(place: 'card' | number, listed: ReadonlyArray<number>): 'card' | number {
  return place !== 'card' && !listed.includes(place) ? 'card' : place;
}

/** The ticked ids still on the list after it reloads; anything sent or gone is unticked. */
export function keepChecked(checked: ReadonlySet<number>, rows: ReadonlyArray<Pick<OutboundRow, 'outbound_review_id' | 'stage'>>): Set<number> {
  const waiting = new Set(rows.filter((r) => r.stage === 'waiting').map((r) => r.outbound_review_id));
  return new Set([...checked].filter((id) => waiting.has(id)));
}

const who = (names: Map<number, string>, id: number) => names.get(id) || 'this donor';

/**
 * The one notice after Send (one row or every ticked one). `names` maps a row
 * to its donor's name. "Sent" means handed to the mail service; a donor who
 * unsubscribed is "not sent", with the reason the API gave.
 */
export function sendNotice(results: OutboundResult[], names: Map<number, string>): Notice {
  const handed = results.filter((r) => r.result === 'sent' && r.outbox_result !== 'suppressed');
  const missed = results.filter((r) => !(r.result === 'sent' && r.outbox_result !== 'suppressed'));
  const parts: string[] = [];
  if (handed.length === 1) {
    parts.push(`Sent the acknowledgement for ${who(names, handed[0].id)} to the mail service. It goes out within a few minutes.`);
  } else if (handed.length > 1) {
    parts.push(`Sent ${handed.length} acknowledgements to the mail service. They go out within a few minutes.`);
  }
  for (const r of missed) {
    const why = String(r.message ?? 'It was not sent.').replace(/^Not sent: /, '');
    parts.push(`Not sent to ${who(names, r.id)}: ${why.charAt(0).toLowerCase()}${why.slice(1)}`);
  }
  if (!parts.length) return { text: 'Nothing was ticked, so nothing was sent.', tone: 'warn' };
  return { text: parts.join(' '), tone: missed.length === 0 ? 'ok' : handed.length ? 'warn' : 'error' };
}

export function discardNotice(results: OutboundResult[], names: Map<number, string>): Notice {
  const done = results.filter((r) => r.result === 'discarded');
  const not = results.filter((r) => r.result !== 'discarded');
  const parts: string[] = [];
  if (done.length === 1) parts.push(`Discarded the email for ${who(names, done[0].id)}. It was not sent.`);
  else if (done.length > 1) parts.push(`Discarded ${done.length} emails. None of them was sent.`);
  for (const r of not) parts.push(`${who(names, r.id)}: ${r.message ?? 'not discarded.'}`);
  return { text: parts.join(' ') || 'Nothing was ticked, so nothing was discarded.', tone: not.length ? 'warn' : 'ok' };
}

/** After "Add to Waiting to send" on one issued acknowledgement. */
export function queuedNotice(r: { queued: Array<{ to: string }>; skipped: OutboundSkip[] }): Notice {
  if (r.queued.length) return { text: `Added to Waiting to send, for ${r.queued[0].to}. Nothing is sent until someone presses Send.`, tone: 'ok' };
  return { text: r.skipped[0]?.message ?? 'It could not be added.', tone: r.skipped[0]?.reason === 'already_waiting' ? 'warn' : 'error' };
}

/**
 * The one notice after Issue. Without email it is the old sentence; with email
 * on, it also says what now waits to be sent and who could not be emailed.
 */
export function issueNotice(r: Pick<ReceiptGenerateResult, 'generated' | 'skipped' | 'email'>, year: number): string {
  if (r.generated === 0) return `Nothing new to issue for ${year}.`;
  const base = `Issued ${plural(r.generated, 'receipt')}${r.skipped ? `, skipped ${r.skipped} already receipted` : ''}.`;
  const e = r.email;
  if (!e) return base;
  if (e.failed) return `${base} ${e.message ?? ''}`.trim();
  const noAddress = e.skipped.filter((s) => s.reason === 'no_address' || s.reason === 'bad_address');
  const parts = [base];
  if (e.queued) parts.push(`${e.queued === 1 ? '1 is' : `${e.queued} are`} waiting to send, under Waiting to send.`);
  if (noAddress.length) {
    const names = noAddress.map((s) => s.donor_name || 'a donor');
    parts.push(`${joinAnd(names)} ${noAddress.length === 1 ? 'has' : 'have'} no usable email address: download ${noAddress.length === 1 ? 'that' : 'those'} PDF${noAddress.length === 1 ? '' : 's'} and post ${noAddress.length === 1 ? 'it' : 'them'}.`);
  }
  return parts.join(' ');
}

/** "Per gift" / "Annual statement" — what kind of acknowledgement a row carries. */
export const ackKindWords = (k: OutboundRow['receipt_kind']) => (k === 'year_end' ? 'Annual statement' : 'Per gift');

/* ============================================================ Scheduled emails */

export const FORMAT_CHOICES: Array<{ value: ScheduleFormat; label: string }> = [
  { value: 'xlsx', label: 'Excel' }, { value: 'pdf', label: 'PDF' }, { value: 'csv', label: 'CSV' },
];
export const CADENCE_CHOICES: Array<{ value: ScheduleCadence; label: string }> = [
  { value: 'weekly', label: 'Every week' }, { value: 'monthly', label: 'Every month' }, { value: 'quarterly', label: 'Every quarter' },
];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 1 -> "1st", 22 -> "22nd", 13 -> "13th". */
export function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
}

/** 8 -> "8 AM", 0 -> "12 AM (midnight)", 12 -> "12 PM (noon)". */
export function hourWords(h: number): string {
  if (h === 0) return '12 AM (midnight)';
  if (h === 12) return '12 PM (noon)';
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

export const HOUR_CHOICES = Array.from({ length: 24 }, (_, h) => ({ value: h, label: hourWords(h) }));
export const MONTH_DAY_CHOICES = Array.from({ length: 28 }, (_, i) => ({ value: i + 1, label: ordinal(i + 1) }));

/** The time zones Organization Setup offers, in words. Empty = the default, Central time. */
export const TIME_ZONES: Array<{ value: string; label: string }> = [
  { value: 'America/New_York', label: 'Eastern time' },
  { value: 'America/Chicago', label: 'Central time' },
  { value: 'America/Denver', label: 'Mountain time' },
  { value: 'America/Phoenix', label: 'Arizona time (no daylight saving)' },
  { value: 'America/Los_Angeles', label: 'Pacific time' },
  { value: 'America/Anchorage', label: 'Alaska time' },
  { value: 'Pacific/Honolulu', label: 'Hawaii time' },
];

/** "Central time"; an unfamiliar zone by its own name; nothing set is Central time. */
export function zoneWords(tz: string | null | undefined): string {
  if (!tz) return 'Central time';
  const known = TIME_ZONES.find((z) => z.value === tz);
  return known ? known.label.replace(/ \(.*\)$/, '') : tz.replace(/_/g, ' ');
}

export function quarterMonths(fiscalStartMonth = 1): number[] {
  const s = fiscalStartMonth >= 1 && fiscalStartMonth <= 12 ? fiscalStartMonth : 1;
  return [0, 3, 6, 9].map((k) => ((s - 1 + k) % 12) + 1).sort((a, b) => a - b);
}

export interface ScheduleForm {
  file_format: ScheduleFormat;
  cadence: ScheduleCadence;
  day_of_week: number;
  day_of_month: number;
  /** '' until a time is chosen. */
  send_hour: number | '';
  recipients: string[];
}

export const emptyScheduleForm = (): ScheduleForm => ({
  file_format: 'xlsx', cadence: 'monthly', day_of_week: 1, day_of_month: 1, send_hour: 8, recipients: [],
});

/** The form as a sentence, the same words the API uses: "Every Monday at 8 AM Central time". */
export function describeScheduleForm(f: Pick<ScheduleForm, 'cadence' | 'day_of_week' | 'day_of_month' | 'send_hour'>, tz?: string | null, fiscalStartMonth = 1): string {
  const at = f.send_hour === '' ? '' : ` at ${hourWords(Number(f.send_hour))} ${zoneWords(tz)}`;
  if (f.cadence === 'weekly') return `Every ${WEEKDAYS[f.day_of_week - 1] ?? 'week'}${at}`;
  if (f.cadence === 'quarterly') return `On the ${ordinal(f.day_of_month)} of ${joinAnd(quarterMonths(fiscalStartMonth).map((m) => MONTHS[m - 1]))}${at}`;
  return `On the ${ordinal(f.day_of_month)} of every month${at}`;
}

/** What is wrong with the form before it is sent, said beside Save: { field, message } or null. */
export function checkScheduleForm(f: ScheduleForm): { field: keyof ScheduleForm; message: string } | null {
  if (!f.recipients.length) return { field: 'recipients', message: 'Tick at least one person to send it to, then save again.' };
  if (f.send_hour === '') return { field: 'send_hour', message: 'Choose the time of day it goes out, then save again.' };
  if (f.cadence === 'weekly' && !(f.day_of_week >= 1 && f.day_of_week <= 7)) return { field: 'day_of_week', message: 'Choose the day of the week it goes out, then save again.' };
  if (f.cadence !== 'weekly' && !(f.day_of_month >= 1 && f.day_of_month <= 28)) return { field: 'day_of_month', message: 'Choose a day from the 1st to the 28th, then save again.' };
  return null;
}

/** The body the API is sent: only the day that applies to the cadence. */
export function scheduleBody(reportKey: string, filters: Record<string, string>, f: ScheduleForm) {
  const kept = Object.fromEntries(Object.entries(filters).filter(([, v]) => String(v ?? '').trim() !== ''));
  return {
    report_key: reportKey,
    filters: kept,
    file_format: f.file_format,
    cadence: f.cadence,
    day_of_week: f.cadence === 'weekly' ? f.day_of_week : null,
    day_of_month: f.cadence === 'weekly' ? null : f.day_of_month,
    send_hour: Number(f.send_hour),
    recipients: [...new Set(f.recipients)],
  };
}

/** "Filters: Year 2026 · Status Active", or that it sends every row. A
    donor, campaign or fund reads by the name the API read from the record. */
export function scheduleFiltersWords(filters: Record<string, string>, label: (k: string) => string,
  names: Record<string, string> = {}): string {
  const kept = Object.entries(filters).filter(([, v]) => String(v ?? '').trim() !== '');
  return kept.length ? `With the filters: ${kept.map(([k, v]) => `${label(k)} ${names[k] ?? v}`).join(' · ')}` : 'No filters: every row.';
}

export const scheduleSavedNotice = (r: { next_run_words: string }): Notice =>
  ({ text: `Saved. The first email goes ${r.next_run_words}.`, tone: 'ok' });

export const scheduleChangedNotice = (r: { next_run_words: string }): Notice =>
  ({ text: `Saved. The next email goes ${r.next_run_words}.`, tone: 'ok' });

/**
 * A saved schedule in the form, to change it (11 Oct; until then a schedule
 * could only be stopped and made again). Each recipient is ticked as the
 * member list spells their id. Someone no longer in the organization, or
 * whose HESTIA access is off, can't be kept (the API refuses them), so they
 * are left off and `dropped` names them for the form to say.
 */
export function scheduleFormFrom(
  s: { file_format: ScheduleFormat; cadence: ScheduleCadence; day_of_week: number | null; day_of_month: number | null; send_hour: number;
    recipients: Array<{ user_id: string; name: string | null; still_member: boolean; hestia_access?: boolean }> },
  members: Array<{ user_id: string }>,
): { form: ScheduleForm; dropped: string[] } {
  const idOf = new Map(members.map((m) => [String(m.user_id).toUpperCase(), m.user_id]));
  const keep = s.recipients.filter((r) => r.still_member && r.hestia_access !== false && idOf.has(String(r.user_id).toUpperCase()));
  const dropped = s.recipients.filter((r) => !keep.includes(r)).map((r) => r.name || 'someone no longer in your organization');
  return {
    form: {
      file_format: s.file_format,
      cadence: s.cadence,
      day_of_week: s.day_of_week ?? 1,
      day_of_month: s.day_of_month ?? 1,
      send_hour: s.send_hour,
      recipients: keep.map((r) => idOf.get(String(r.user_id).toUpperCase()) as string),
    },
    dropped,
  };
}

/** What the form says about people a change takes off the list. */
export function droppedWords(names: string[]): string | null {
  if (!names.length) return null;
  return `${joinAnd(names)} can't get it any more (no longer in your organization, or their HESTIA access is off), so saving takes them off this schedule.`;
}

/** Do two sets of filters say the same thing (blanks ignored)? */
export function sameFilters(a: Record<string, string>, b: Record<string, string>): boolean {
  const kept = (f: Record<string, string>) => Object.entries(f ?? {}).filter(([, v]) => String(v ?? '').trim() !== '')
    .map(([k, v]) => `${k}=${String(v).trim()}`).sort().join('&');
  return kept(a) === kept(b);
}

export function runNowNotice(r: { outcome: ReportRunOutcome; summary: string }): Notice {
  return { text: r.summary, tone: r.outcome === 'sent' ? 'ok' : r.outcome === 'partly_sent' ? 'warn' : 'error' };
}

export const stoppedNotice = (): Notice => ({ text: 'Stopped. Nothing more will be sent on this schedule; what it sent stays on record.', tone: 'ok' });

/** A run still marked running this long after it started did not finish (the process stopped). */
export const RUN_STALE_MINUTES = 10;

/**
 * "Last run Oct 12, 2026 at 8:00 AM Central time: Sent to Avery Rasmussen."
 * A run in progress has no result yet: "Sending now (started …)." — and one
 * still in progress long after it started stopped part way, said so rather
 * than "null" (Wave 3 verifier). A scheduled send that stopped is finished
 * by HESTIA on its next check (forge-api lib/reportSchedules.js, 11 Oct);
 * a Run now that stopped is not, so the person is told to press it again.
 */
export function lastRunWords(
  last: { outcome?: ReportRunOutcome; summary: string | null; started_words: string; started_at?: string; trigger: 'schedule' | 'run_now' } | null,
  now: Date = new Date(),
): string {
  if (!last) return 'Not sent yet.';
  if (!last.summary) {
    const started = last.started_at ? new Date(last.started_at).getTime() : NaN;
    const stale = Number.isFinite(started) && now.getTime() - started > RUN_STALE_MINUTES * 60_000;
    if (last.outcome === 'running' && !stale) return `Sending now (started ${last.started_words}).`;
    return last.trigger === 'schedule'
      ? `A send started ${last.started_words} stopped part way. HESTIA finishes it within a few minutes, sending only to the people it missed.`
      : `A send started ${last.started_words} didn't finish, so some people on the list may not have had it. Press Run now to send it again.`;
  }
  return `${last.trigger === 'run_now' ? 'Last run by hand' : 'Last run'} ${last.started_words}: ${last.summary}`;
}

/**
 * "Avery Rasmussen and Dana Gallagher"; someone who left, or whose HESTIA
 * access an administrator turned off, is said so (the API skips them).
 */
export function recipientsWords(people: Array<{ name: string | null; still_member: boolean; hestia_access?: boolean }>): string {
  return joinAnd(people.map((p) => {
    if (!p.still_member) return 'someone no longer in your organization (skipped)';
    const name = p.name || 'someone';
    return p.hestia_access === false ? `${name} (HESTIA access turned off: skipped)` : name;
  }));
}

/**
 * Who a schedule can be sent to: the organization's members, less anyone
 * whose HESTIA access an administrator turned off (the API refuses them by
 * name; the list does not offer them). A list that does not say is offered
 * as it is, and the API decides.
 */
export function recipientChoices<M extends { hestia_access?: boolean }>(members: M[]): M[] {
  return members.filter((m) => m.hestia_access !== false);
}
