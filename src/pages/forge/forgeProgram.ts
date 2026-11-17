/**
 * forgeProgram.ts — the screen rules for HESTIA's program reports, the board
 * one-pager, payments on assistance and the yearly-limit warning (Phase 3,
 * stream P: scope D12-D16).
 *
 * THE API DECIDES THE NUMBERS; THIS ONLY DECIDES HOW THEY READ. forge-api
 * works out every figure, total and sentence (lib/programReports.js); what is
 * decided here is how a cell is written (money as $1,234.00, a date as
 * Oct 10, 2026, "Fewer than 5" left as words), what a filter starts at, what
 * a payments tab says above its rows, when the Assistance form asks the API
 * about the yearly limit, and how a "Save anyway" question is recognised.
 *
 * Pure: only type imports, no React, no import.meta.env, so every rule is
 * tested directly (test/forge-program.test.mjs).
 */
import type {
  BoardLine, CapCheck, ReportColumnDef, ReportColumnKind, ReportFilterDef, ReportResult,
} from '../../lib/forgeApi';

/* ------------------------------------------------------------ cell words */

const MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const DAY = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** "$1,234.00". */
export const moneyText = (v: unknown): string => {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !Number.isFinite(n) ? '' : MONEY.format(n);
};

/** "Oct 10, 2026", from a 'YYYY-MM-DD' calendar date, never shifted by a time zone. */
export const dayText = (v: unknown): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? ''));
  if (!m) return '';
  return DAY.format(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))));
};

/**
 * What a report cell says, from its column's kind. A count that is words
 * ("Fewer than 5", "Not shown") is left as the words; blank is blank (the
 * table draws a dash, the file leaves the cell empty).
 */
export function reportCellText(kind: ReportColumnKind, value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string' && (kind === 'count' || kind === 'number') && !/^-?\d+(\.\d+)?$/.test(value)) return value;
  switch (kind) {
    case 'money': return moneyText(value);
    case 'date': return dayText(value);
    case 'count': return Number(value).toLocaleString('en-US');
    case 'number': return Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
    default: return String(value);
  }
}

/** Money, counts and numbers line up on the right. */
export const rightAligned = (kind: ReportColumnKind) => kind === 'money' || kind === 'count' || kind === 'number';

/** The columns a program report declares, or null for an older report (which names columns only). */
export const programColumns = (r: Pick<ReportResult, 'columnDefs'> | null): ReportColumnDef[] | null =>
  r?.columnDefs?.length ? r.columnDefs : null;

/** The total line's cells, in the columns' order: words for the first, figures where there are totals. */
export function totalCells(r: Pick<ReportResult, 'columnDefs' | 'totals'>): string[] | null {
  if (!r.totals || !r.columnDefs?.length) return null;
  return r.columnDefs.map((c, i) => {
    const v = r.totals?.values?.[c.key];
    if (i === 0) return typeof v === 'string' && v ? v : r.totals?.label ?? 'Total';
    return v === undefined || typeof v === 'string' ? '' : reportCellText(c.kind, v);
  });
}

/** A row that is itself a total (people served: "All counties"), drawn in bold. */
export const isTotalRow = (row: Record<string, unknown>) => row.is_total === true;

/* --------------------------------------------------------------- filters */

/** The filters a program report starts with: each one's default, as text for a form control. */
export function initialFilters(defs: ReportFilterDef[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of defs ?? []) out[d.key] = d.default === null || d.default === undefined ? '' : String(d.default);
  return out;
}

/** Are the filters still at their defaults? ("Back to the defaults" is offered only when not.) */
export function filtersAtDefaults(defs: ReportFilterDef[] | undefined, values: Record<string, string>): boolean {
  const start = initialFilters(defs);
  return Object.keys({ ...start, ...values }).every((k) => (start[k] ?? '') === (values[k] ?? ''));
}

/* --------------------------------------------------------- the one-pager */

/** A line of the board one-pager, written by its kind ("Hours given" is already words). */
export const boardLineText = (line: BoardLine): string =>
  reportCellText(line.kind, line.value) || (line.kind === 'money' ? '$0.00' : line.kind === 'count' ? '0' : '');

/**
 * The one-pager's buttons: none while it loads (a button that appears as a
 * page loads moves under the cursor), then Download PDF beside Print.
 */
export function boardActions(summary: unknown): { print: boolean; downloadPdf: boolean } {
  const ready = Boolean(summary);
  return { print: ready, downloadPdf: ready };
}

/** The reader's time zone, for "Generated …" in a file the API makes and the date in its name. */
export function readerTimeZone(): string | undefined {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined; } catch { return undefined; }
}

/**
 * "Oct 10, 2026 at 4:35 PM": a moment, on the reader's clock (or in
 * `timeZone`), in the words the screens use for a day. '' for anything that
 * is not a moment. A zone the browser does not know falls back to its own.
 */
export function momentText(v: unknown, timeZone?: string): string {
  if (v === null || v === undefined || v === '') return '';
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) return '';
  const format = (zone: string | undefined) => {
    const z = zone ? { timeZone: zone } : {};
    const day = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', ...z }).format(d);
    const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', ...z }).format(d);
    /* Newer browsers put a narrow no-break space before AM/PM. */
    return `${day} at ${time}`.replace(/[\u202f\u00a0]/g, ' ');
  };
  try { return format(timeZone); } catch { return format(undefined); }
}

/** "Prepared Oct 10, 2026 at 4:35 PM." under the one-pager; nothing when the moment is missing. */
export function boardPreparedText(generatedAt: unknown, timeZone?: string): string {
  const m = momentText(generatedAt, timeZone);
  return m ? `Prepared ${m}.` : '';
}

/* -------------------------------------------------------------- payments */

/**
 * What an award's Payments tab says above its rows: what has been paid of
 * what was awarded, and what is left (or by how much it went past). The rows
 * are the tab's own (archived payments are not in them).
 */
export function paymentsSummary(rows: Array<Record<string, unknown>>): string {
  if (!rows.length) return 'No payments recorded yet.';
  const cents = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) : 0);
  const paid = rows.reduce((s, r) => s + cents(r.amount), 0);
  const n = `${rows.length} ${rows.length === 1 ? 'payment' : 'payments'}`;
  const award = rows[0].award_amount;
  if (award === null || award === undefined || award === '') {
    return `${MONEY.format(paid / 100)} paid in ${n}. This award has no amount recorded.`;
  }
  const left = cents(award) - paid;
  const tail = left > 0 ? `${MONEY.format(left / 100)} still to pay.`
    : left === 0 ? 'Paid in full.' : `${MONEY.format(-left / 100)} more than the award.`;
  return `${MONEY.format(paid / 100)} paid of ${MONEY.format(cents(award) / 100)} awarded, in ${n}. ${tail}`;
}

/* ------------------------------------------------------------ "Save anyway" */

/**
 * The API asks to be confirmed, rather than refusing, with an error code that
 * starts "confirm_" (a payment beyond its award). The form then offers "Save
 * anyway", which sends that same code back as `confirm`. Anything else is an
 * ordinary refusal. Takes the error the form caught.
 */
export function confirmCodeOf(err: unknown): string | null {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^confirm_[a-z_]+$/.test(code) ? code : null;
}

/* ------------------------------------------------------- the yearly limit */

/**
 * What to ask the API about the yearly limit for the form being filled in, or
 * null while there is not enough to ask (no client, no award, no amount yet).
 * An award is checked on its start date; a payment on the day it was paid.
 * When editing, the record itself is left out of what is already counted.
 */
export function capQuery(
  entity: string, values: Record<string, unknown>, editingId: string | number | null,
): Record<string, string> | null {
  const amount = String(values.value_amount ?? values.amount ?? '').trim();
  if (!amount || !(Number(amount.replace(/[$,\s]/g, '')) > 0)) return null;
  if (entity === 'assistance') {
    const client = String(values.client_id ?? '').trim();
    if (!client) return null;
    return {
      kind: 'award', client_id: client, amount, on: String(values.start_date ?? '').slice(0, 10),
      ...(editingId !== null && editingId !== undefined ? { exclude_assistance_id: String(editingId) } : {}),
    };
  }
  if (entity === 'assistance_payments') {
    const award = String(values.assistance_id ?? '').trim();
    if (!award) return null;
    return {
      kind: 'payment', assistance_id: award, amount, on: String(values.paid_on ?? '').slice(0, 10),
      ...(editingId !== null && editingId !== undefined ? { exclude_payment_id: String(editingId) } : {}),
    };
  }
  return null;
}

/** The warning to show under the form, or null: only when the amount takes the client past the limit. */
export const capWarningText = (check: CapCheck | null | undefined): string | null =>
  (check?.applies && check.over && check.message) ? check.message : null;

/* ------------------------------------------------------------------ files */

/**
 * A program report as a file: the same columns, headings and words as the
 * table (money $1,234.00, dates Oct 10, 2026), with the total line last when
 * the report has one — so the file agrees with the screen it came from.
 */
export function programCsvRows(r: Pick<ReportResult, 'columnDefs' | 'data' | 'totals'>): {
  columns: Array<{ key: string; label: string }>; rows: Array<Record<string, string>>;
} {
  const defs = r.columnDefs ?? [];
  const rows = (r.data ?? []).map((row) => Object.fromEntries(
    defs.map((c) => [c.key, reportCellText(c.kind, (row as Record<string, unknown>)[c.key])]),
  ));
  const total = totalCells(r);
  if (total) rows.push(Object.fromEntries(defs.map((c, i) => [c.key, total[i]])));
  return { columns: defs.map((c) => ({ key: c.key, label: c.label })), rows };
}

/* -------------------------------------------- the yearly limit's settings */

/** The limit's four settings as the Organization Setup card edits them (text for the amount box). */
export interface CapDraft { on: boolean; amount: string; year: 'calendar' | 'fiscal'; counts: 'awarded' | 'paid' }

/** The card's starting values, from the organization's settings: the scope's defaults where none are stored. */
export function capDraftFrom(settings: Record<string, unknown> | null | undefined): CapDraft {
  const amount = Number(settings?.assistance_cap_amount);
  return {
    on: settings?.assistance_cap_on === true,
    amount: Number.isFinite(amount) && amount > 0 ? amount.toFixed(2) : '2500.00',
    year: settings?.assistance_cap_year === 'fiscal' ? 'fiscal' : 'calendar',
    counts: settings?.assistance_cap_counts === 'paid' ? 'paid' : 'awarded',
  };
}

/** What the card sends: all four, so what is saved is exactly what the card shows. */
export const capPayload = (d: CapDraft) => ({
  assistance_cap_on: d.on,
  assistance_cap_amount: d.amount.trim(),
  assistance_cap_year: d.year,
  assistance_cap_counts: d.counts,
});

/** Has the card been changed since it was last read or saved? */
export const capChanged = (d: CapDraft, settings: Record<string, unknown> | null | undefined) =>
  JSON.stringify(d) !== JSON.stringify(capDraftFrom(settings));

/** The one notice after the card saves, saying what the limit now is. */
export function capSavedText(saved: Record<string, unknown>): string {
  const d = capDraftFrom(saved);
  if (!d.on) return 'Saved. The yearly limit is off: no Assistance form warns, and the limit report says it is off.';
  const year = d.year === 'fiscal' ? 'fiscal year' : 'calendar year';
  const what = d.counts === 'paid' ? 'payments made' : 'assistance awarded';
  return `Saved. The yearly limit is on: ${moneyText(Number(d.amount))} per client per ${year}, counting ${what}. `
    + (d.counts === 'paid' ? 'A payment form warns when a payment would go past it.' : 'The Assistance form warns when an award would go past it.');
}

/* ------------------------------------- scheduled emails (stream E, merged) */

/**
 * The filters a scheduled email of a program report keeps (stream E's
 * Scheduled emails, merged at integration, 10 Oct 2026): only those moved
 * off their defaults. A default is worked out again on every send ("From" the
 * first of this year, "To" today), so a schedule saved at the defaults keeps
 * reporting the current period, never the day it was saved. A report that
 * describes no filters (the older reports) keeps every filter on the screen.
 */
export function scheduleFilters(
  defs: ReportFilterDef[] | undefined, filters: Record<string, string>,
): Record<string, string> {
  if (!defs?.length) return filters;
  const start = initialFilters(defs);
  return Object.fromEntries(Object.entries(filters).filter(([k, v]) => (v ?? '') !== '' && (v ?? '') !== (start[k] ?? '')));
}

/**
 * What a scheduled program report's filters say, in words: the ones it keeps
 * by their labels and values ("Count by Quarter · From Jan 1, 2025"), and that
 * the rest start where the report starts them on the day each email is made.
 */
export function programScheduleFiltersWords(defs: ReportFilterDef[], kept: Record<string, string>,
  names: Record<string, string> = {}): string {
  const words = Object.entries(kept ?? {})
    .filter(([, v]) => String(v ?? '').trim() !== '')
    .map(([k, v]) => {
      const d = defs.find((x) => x.key === k);
      if (!d) return null;
      /* A donor no longer among the report's choices (no rows now) reads by
         the name the API read from the record, never by its number. */
      const value = d.type === 'choice' ? (d.choices?.find((c) => String(c.value) === String(v))?.label ?? names[k] ?? String(v))
        : d.type === 'date' ? (dayText(v) || String(v))
          : String(v);
      return `${d.label} ${value}`;
    })
    .filter((x): x is string => Boolean(x));
  return words.length
    ? `With the filters: ${words.join(' · ')}. The others start where the report starts them, on the day each email is made.`
    : "With the report's starting filters, worked out on the day each email is made.";
}
