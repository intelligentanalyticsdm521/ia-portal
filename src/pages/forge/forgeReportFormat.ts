/**
 * forgeReportFormat.ts — how a report's columns and values read on the
 * Reports screen, and the small rules of its downloads (HESTIA Phase 3,
 * stream X, scope D17). Pure, so every rule is tested (test/forge-report-format.test.mjs).
 *
 * THE COLUMNS COME FROM THE API. forge-api describes each column of a report
 * (`columnInfo`: heading, kind, and the labels of a code list) and renders the
 * CSV, Excel and PDF files from the same description, so the screen and every
 * file say the same thing: "Total Awarded", "$1,234.00", "Oct 10, 2026",
 * "Awaiting decision", "Yes". The formatting below is the API's
 * (lib/reportColumns.js cellText), rule for rule.
 *
 * An API that does not send columnInfo yet (the screen shipped before the API)
 * gets the screen's old name-based guess, so nothing goes blank.
 */

export type ReportColumnType =
  | 'id' | 'year' | 'yesno' | 'date' | 'datetime' | 'percent' | 'count' | 'money' | 'number' | 'choice' | 'text';

export interface ReportColumn {
  key: string;
  label: string;
  type: ReportColumnType;
  /** A code list's labels: { awaiting_decision: 'Awaiting decision' }. */
  choices?: Record<string, string>;
}

export const NUMERIC_TYPES: ReadonlySet<ReportColumnType> = new Set(['id', 'year', 'count', 'number', 'percent', 'money']);

const HEADING_ACRONYMS: Record<string, string> = {
  fy: 'FY', roi: 'ROI', irs: 'IRS', id: 'ID', lybunt: 'LYBUNT', sybunt: 'SYBUNT', ein: 'EIN',
};

/** `total_awarded` -> "Total Awarded" (the API's rule, for an older API). */
export function humanizeHeading(name: string): string {
  return name.split('_').filter(Boolean)
    .map((w) => HEADING_ACRONYMS[w.toLowerCase()] ?? (w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

const VALUE_ACRONYMS: Record<string, string> = { ach: 'ACH', ein: 'EIN', sms: 'SMS' };

/** A stored code in words; a value a person typed stays exactly as typed. */
export function humanizeCode(v: string): string {
  if (!/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(v)) return v;
  if (VALUE_ACRONYMS[v]) return VALUE_ACRONYMS[v];
  return v.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

/* The screen's old guess from a column's name, kept only for an API that
   sends no columnInfo. */
function guessType(column: string): ReportColumnType {
  if (/(^|_)id$/i.test(column)) return 'id';
  if (/(^|_)(year|quarter|month|bps)$/i.test(column)) return 'year';
  if (/_count$|^gift_count$|_served$|^donor_count$/i.test(column)) return 'count';
  if (/(percent|ratio)/i.test(column)) return 'percent';
  if (/(_on|_date|acknowledge_by)$/i.test(column)) return 'date';
  if (/(amount|total|raised|goal|cost|value|balance|outstanding|paid|deductible|fee|award|_gift$|per_dollar)/i.test(column)) return 'money';
  return 'text';
}

/**
 * The columns to show, in order: the API's description when it sent one,
 * otherwise a guess from the names. The organisation's id is never a column.
 */
export function reportColumns(result: { columns: string[]; columnInfo?: ReportColumn[] | null }): ReportColumn[] {
  if (Array.isArray(result.columnInfo) && result.columnInfo.length) {
    return result.columnInfo.filter((c) => c.key !== 'tenant_id');
  }
  return result.columns.filter((c) => c !== 'tenant_id').map((key) => ({ key, label: humanizeHeading(key), type: guessType(key) }));
}

const MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const COUNT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const SHORT_DATE = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const MOMENT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
});

/** A calendar date ('YYYY-MM-DD') as the day it is — never the day before, west of Greenwich. */
function calendarDate(v: unknown): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d;
}

const truthy = (v: unknown) => v === true || v === 1 || v === '1' || (typeof v === 'string' && v.toLowerCase() === 'true');
const finite = (v: unknown) => Number.isFinite(Number(v));

/**
 * The words one cell reads as. '' for a missing value; the table draws its
 * own dash for that.
 */
export function reportCellText(col: ReportColumn, value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  switch (col.type) {
    case 'id':
    case 'year': return String(value);
    case 'yesno': return truthy(value) ? 'Yes' : 'No';
    case 'date': {
      const d = calendarDate(value);
      return d ? SHORT_DATE.format(d) : String(value);
    }
    case 'datetime': {
      const d = new Date(String(value));
      return Number.isNaN(d.getTime()) ? String(value) : MOMENT.format(d);
    }
    case 'percent': return finite(value) ? `${Number(value).toFixed(1)}%` : String(value);
    case 'count': return finite(value) ? COUNT.format(Number(value)) : String(value);
    case 'number': return finite(value) ? NUMBER.format(Number(value)) : String(value);
    case 'money': return finite(value) ? MONEY.format(Number(value)) : String(value);
    case 'choice': {
      const s = String(value);
      if (col.choices && Object.prototype.hasOwnProperty.call(col.choices, s)) return col.choices[s];
      if (col.key === 'size_band') return s.replace(/^\d+\.\s*/, '');
      return humanizeCode(s);
    }
    default: {
      if (typeof value === 'boolean') return value ? 'Yes' : 'No';
      if (typeof value === 'number') return NUMBER.format(value);
      const s = String(value);
      return /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(s) ? humanizeCode(s) : s;
    }
  }
}

export const isNumericColumn = (col: ReportColumn) => NUMERIC_TYPES.has(col.type);

/* ---------------- downloads ---------------- */

export type ReportFormat = 'csv' | 'xlsx' | 'pdf';

/** The three files every report offers, in the order the buttons sit. */
export const REPORT_FORMATS: ReadonlyArray<{ format: ReportFormat; label: string; noun: string }> = [
  { format: 'csv', label: 'Export CSV', noun: 'CSV file' },
  { format: 'xlsx', label: 'Export Excel', noun: 'Excel file' },
  { format: 'pdf', label: 'Export PDF', noun: 'PDF' },
];

/**
 * The query an export sends: the report's filters as the screen holds them
 * (empty ones left out), the format, and the reader's time zone so "Generated
 * …" and the date in the file name are the reader's.
 */
export function reportExportQuery(
  filters: Record<string, string | number | undefined>, format: ReportFormat, timeZone?: string,
): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== '' && k !== 'format' && k !== 'tz') p.set(k, String(v));
  }
  p.set('format', format);
  if (timeZone) p.set('tz', timeZone);
  return `?${p.toString()}`;
}

/**
 * The file name the API gave (`attachment; filename="grant-pipeline-2026-10-10.pdf"`),
 * or the fallback when the header is missing or unreadable. Never a path.
 */
export function fileNameFromDisposition(header: string | null | undefined, fallback: string): string {
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header ?? '');
  let name = '';
  try { name = m ? decodeURIComponent(m[1]).trim() : ''; } catch { name = m ? m[1].trim() : ''; }
  /* The last part of anything shaped like a path, then nothing a file system
     reads specially. */
  name = (name.split(/[\\/]/).pop() ?? '').replace(/[:*?"<>|\u0000-\u001f]+/g, '-').replace(/^\.+/, '');
  return name || fallback;
}

/** `grant-pipeline` + xlsx -> `grant-pipeline-2026-10-10.xlsx`, dated the reader's day. */
export function fallbackFileName(base: string, format: ReportFormat, now: Date = new Date()): string {
  const kebab = base.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'report';
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `${kebab}-${stamp}.${format}`;
}

/**
 * The one notice a finished download leaves, in its own words: which file,
 * how many rows, and — when the report was cut at its row limit — that the
 * file is the first part only.
 */
export function downloadNotice(fileName: string, rows: number | null, truncated: boolean): string {
  const count = rows === null ? '' : rows === 0 ? ' — no rows' : ` — ${rows.toLocaleString('en-US')} row${rows === 1 ? '' : 's'}`;
  const cut = truncated ? ' This is the row limit: the report has more. Narrow it with a filter and download it again.' : '';
  return `Downloaded ${fileName}${count}.${cut}`;
}

/* ---------------- a receipt's PDF ---------------- */

/** The last receipt PDF asked for, and where its button was (the receipt's row, or the open receipt). */
export interface ReceiptPdfMessage {
  id: number;
  place: 'row' | 'card';
  busy?: boolean;
  error?: string;
  done?: string;
}

/**
 * The notice to show at one place for one receipt, or null. Said once, beside
 * the button that was pressed — never in both the row and the open receipt —
 * and not while the file is still on its way (the button says "Preparing…").
 */
export function receiptPdfNotice(
  msg: ReceiptPdfMessage | null, id: number, place: 'row' | 'card',
): { text: string; tone: 'ok' | 'error' } | null {
  if (!msg || msg.id !== id || msg.place !== place || msg.busy) return null;
  if (msg.error) return { text: msg.error, tone: 'error' };
  if (msg.done) return { text: msg.done, tone: 'ok' };
  return null;
}

/**
 * Whether the Reports screen shows its download buttons, and whether they can
 * be pressed. Nothing appears until a report has loaded (a button that
 * appears under the cursor while the page loads gets the click meant for
 * something else); after that the buttons stay put and are held while the next
 * report runs, while the result on screen is for another report, or when it
 * has no rows.
 */
export function reportDownloadsState(input: {
  result: { key: string; rowCount: number } | null; active: string | null; running: boolean;
}): { show: boolean; disabled: boolean } {
  const { result, active, running } = input;
  if (!result) return { show: false, disabled: true };
  return { show: true, disabled: running || result.key !== active || result.rowCount === 0 };
}

/**
 * The download buttons on the Reports screen, which clears its result the
 * moment another report is picked (stream P: no other report's rows under
 * this title) and when a report refuses. The buttons stay where they are,
 * held, on the last report that loaded, until the new one has loaded — never
 * gone and back under the cursor (merged at integration, 10 Oct 2026).
 * `report` is the report the buttons belong to; null until one has loaded.
 */
export function heldDownloadsState<R extends { key: string; rowCount: number }>(input: {
  result: R | null; lastLoaded: R | null; active: string | null; running: boolean;
}): { report: R | null; show: boolean; disabled: boolean } {
  const report = input.result ?? input.lastLoaded;
  /* With no result of its own on screen, the last one is never pressable. */
  const state = reportDownloadsState({ result: report, active: input.result ? input.active : null, running: input.running });
  return { report, ...state };
}
