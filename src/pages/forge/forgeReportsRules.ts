/**
 * forgeReportsRules.ts — the pure parts of the HESTIA Reports redesign
 * (approved by Brandon 13 Nov 2026; mockup knowledge-base/walks/
 * MOCKUP_HESTIA_REPORTS_2026-11-13.html): the tabs and areas, how a KPI's
 * value and its change read, the small chart on each full report, and the
 * table's own search and sort. No React here, so every rule is tested
 * (test/forge-reports-rules.test.mjs).
 *
 * Colors (Brandon, 13 Nov: "FORGE has a brand color HESTIA does not, for now
 * we'll keep it forge"): FORGE Build Green #27AE7A is the accent and the
 * first chart series; the FORGE dark anchor #1A3A2E is for dark surfaces only
 * (the lead KPI tile, a selected tab), never a chart color; the other series
 * are the mockup's neutral slates. Red and amber only mean bad and focus.
 */
import type { DashFormat, DashKpi, ReportAreaKey } from '../../lib/forgeApi';

export const FORGE_GREEN = '#27AE7A';
export const FORGE_ANCHOR = '#1A3A2E';

/** The tabs, in the approved order: Overview first, then the four areas, then every report. */
export const REPORT_TABS: Array<{ key: ReportAreaKey | 'all'; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'programs', label: 'Programs' },
  { key: 'fundraising', label: 'Fundraising' },
  { key: 'grants', label: 'Grants' },
  { key: 'money', label: 'Money & compliance' },
  { key: 'all', label: 'All reports' },
];

export const AREA_LABEL: Record<ReportAreaKey, string> = {
  overview: 'Overview', programs: 'Programs', fundraising: 'Fundraising', grants: 'Grants', money: 'Money & compliance',
};

/** Where each report sits, as forge-api's lib/reportAreas.js says (used when an older API sends no `area`). */
export const REPORT_AREA: Record<string, Exclude<ReportAreaKey, 'overview'>> = {
  'people-served': 'programs', 'services-delivered': 'programs', demographics: 'programs', 'committed-vs-paid': 'programs',
  'assistance-limit': 'programs', 'volunteer-hours': 'programs', 'program-activity': 'programs', 'assistance-summary': 'programs',
  'people-roles': 'programs',
  'giving-summary': 'fundraising', 'donor-summary': 'fundraising', 'lybunt-sybunt': 'fundraising', 'campaign-performance': 'fundraising',
  'fund-activity': 'fundraising', 'gift-size': 'fundraising', 'recurring-health': 'fundraising', 'pledge-status': 'fundraising',
  'funder-pipeline': 'grants', 'funder-reports': 'grants',
  'receipts-due': 'money', 'statement-of-activities': 'money', 'functional-expense': 'money',
};

export const areaOfReport = (r: { key: string; area?: ReportAreaKey | null }) =>
  (r.area && r.area !== 'overview' ? r.area : REPORT_AREA[r.key]) ?? 'programs';

export const isTabKey = (v: string | null): v is ReportAreaKey | 'all' => REPORT_TABS.some((t) => t.key === v);

/* ------------------------------------------------------------- numbers */

const nf = (v: number, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

/** 1,234 / 12.3K / 1.25M — for tiles and chart labels. `tenths`: a figure under 1,000 keeps one
 *  decimal when it has one (3.5 volunteer hours is never "4"; D-HESTIA-REPORT-HOURS-ROUNDED, 20 Nov 2026). */
export function compact(v: number, tenths = false): string {
  const a = Math.abs(v);
  if (a >= 1e6) return `${nf(v / 1e6, 2)}M`;
  if (a >= 1e4) return `${nf(v / 1e3, 0)}K`;
  if (a >= 1e3) return `${nf(v / 1e3, 1)}K`;
  if (tenths && !Number.isInteger(v)) return v.toLocaleString('en-US', { maximumFractionDigits: 1 });
  return nf(Math.round(v));
}

/** A figure in its own kind: "$12.3K", "81%", "3,346 hrs", "784". Full = whole dollars, never shortened. */
export function formatValue(v: number | null | undefined, format: DashFormat, full = false): string {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  const n = Number(v);
  if (format === 'money') return full ? `$${nf(Math.round(n))}` : `$${compact(n)}`;
  if (format === 'percent') return `${nf(n, 0)}%`;
  if (format === 'hours') return `${full ? nf(n, 1) : compact(n, true)} hrs`;
  return full ? nf(n) : compact(n, true);
}

/**
 * The line under a KPI: what is off, the KPI's own note, or its change
 * against the period compared with ("▲ 14% vs same time last year"). A rise is
 * good or bad by the KPI's `up`; a percent moves in points.
 */
export function kpiChange(k: DashKpi, compareLabel: string): { text: string; tone: 'good' | 'bad' | 'flat' | null } {
  if (k.off) return { text: k.off, tone: null };
  if (k.note) return { text: k.note, tone: null };
  if (k.value === null || k.compare === null || k.compare === undefined) return { text: `No figure to compare with ${compareLabel}`, tone: null };
  const points = k.format === 'percent';
  if (!points && k.compare === 0) return { text: k.value === 0 ? `Same as ${compareLabel}` : `None ${compareLabel}`, tone: k.value === 0 ? 'flat' : null };
  const d = points ? k.value - k.compare : ((k.value - k.compare) / Math.abs(k.compare)) * 100;
  if (Math.abs(d) < 0.5) return { text: `= Same as ${compareLabel}`, tone: 'flat' };
  const good = (d > 0) === k.up;
  return { text: `${d > 0 ? '▲' : '▼'} ${nf(Math.abs(d), 0)}${points ? ' pts' : '%'} vs ${compareLabel}`, tone: good ? 'good' : 'bad' };
}

/* ------------------------------------------------- the small chart (level 3) */

type Row = Record<string, unknown>;
type MiniSpec = {
  kind: 'bars' | 'line' | 'goal';
  label: string | ((r: Row) => string);
  value?: string;
  values?: string[];
  names?: string[];
  goal?: string;
  /** Count rows instead of adding a value. */
  count?: boolean;
  top?: number;
  keepOrder?: boolean;
  /** Only the rows of the newest value of this column (the latest period or year). */
  latestBy?: string;
  /** Only the rows of the first value of this column (the first breakdown). */
  firstOf?: string;
  title: string;
};

const standingBucket = (r: Row) => {
  const s = String(r.standing ?? '');
  if (/^Sent/.test(s)) return 'Sent';
  if (/Past due|passed/i.test(s)) return 'Past due';
  if (/Due (today|tomorrow|in)/.test(s)) return 'Due in 30 days';
  return 'Later';
};

export const MINI_CHARTS: Record<string, MiniSpec> = {
  'people-served': { kind: 'bars', label: 'county', value: 'people_served', latestBy: 'period_start', title: 'People served by county, latest period' },
  'services-delivered': { kind: 'bars', label: (r) => String(r.service_type ?? r.provider_name ?? ''), value: 'services', top: 8, title: 'Services' },
  demographics: { kind: 'bars', label: 'group', value: 'people', firstOf: 'breakdown', keepOrder: true, title: 'First breakdown' },
  'committed-vs-paid': { kind: 'line', label: 'period', values: ['committed', 'paid'], names: ['Committed', 'Paid in the period'], title: 'Committed and paid' },
  'assistance-limit': { kind: 'bars', label: 'standing', count: true, title: 'Clients by standing' },
  'volunteer-hours': { kind: 'bars', label: (r) => String(r.volunteer_name ?? r.activity ?? ''), value: 'hours', top: 8, title: 'Hours given' },
  'program-activity': { kind: 'bars', label: 'service_type', value: 'service_count', top: 8, title: 'Services delivered by type' },
  'assistance-summary': { kind: 'bars', label: 'status', value: 'total_awarded', title: 'Amount awarded by status' },
  'people-roles': { kind: 'bars', label: 'roles', count: true, top: 8, title: 'People by role' },
  'giving-summary': { kind: 'bars', label: (r) => `FY${r.fiscal_year} Q${r.fiscal_quarter}`, value: 'total_raised', keepOrder: true, top: 8, title: 'Given by quarter' },
  'donor-summary': { kind: 'bars', label: 'donor_name', value: 'lifetime_total', top: 8, title: 'Top lifetime donors' },
  'lybunt-sybunt': { kind: 'bars', label: 'lapse_status', count: true, title: 'Donors by lapse status' },
  'campaign-performance': { kind: 'goal', label: 'name', value: 'raised', goal: 'goal_amount', top: 8, title: 'Raised against goal' },
  'fund-activity': { kind: 'bars', label: 'fund_name', value: 'raised_total', top: 8, title: 'Raised by fund' },
  'gift-size': { kind: 'bars', label: 'size_band', value: 'total_amount', latestBy: 'fiscal_year', keepOrder: true, title: 'Dollars by gift size, latest year' },
  'recurring-health': { kind: 'bars', label: 'status', value: 'annualised_value', title: 'A year of giving, by status' },
  'pledge-status': { kind: 'bars', label: 'donor_name', value: 'outstanding', top: 8, title: 'Still owed, by donor' },
  'funder-pipeline': { kind: 'bars', label: 'pipeline_stage', value: 'amount_applied_for', title: 'Dollars asked, by stage' },
  'funder-reports': { kind: 'bars', label: standingBucket, count: true, title: 'Reports by where they stand' },
  'receipts-due': { kind: 'bars', label: 'donor_name', value: 'amount', top: 8, title: 'Largest gifts waiting for a letter' },
  'statement-of-activities': { kind: 'bars', label: 'line_kind', value: 'amount', latestBy: 'fiscal_year', title: 'Revenue and expense, latest year' },
  'functional-expense': { kind: 'bars', label: 'functional_category', value: 'amount', latestBy: 'fiscal_year', title: 'Where each dollar went, latest year' },
};

export type MiniChart =
  | { kind: 'bars'; title: string; items: Array<{ label: string; value: number }>; money: boolean; keepOrder: boolean }
  | { kind: 'line'; title: string; labels: string[]; series: Array<{ name: string; values: number[] }>; money: boolean }
  | { kind: 'goal'; title: string; items: Array<{ label: string; value: number; goal: number }> };

/**
 * The small chart over a full report, drawn from the rows the table shows.
 * `textOf` is the table's own words for a value (a code reads as its label);
 * `kindOf` is a column's kind (money or not). Null when there is nothing to draw.
 */
export function miniChart(
  key: string, rows: Row[], textOf: (col: string, v: unknown) => string, kindOf: (col: string) => string | undefined,
  counts?: { column: string; items: Array<{ value: unknown; count: number }> } | null,
): MiniChart | null {
  const spec = MINI_CHARTS[key];
  if (!spec) return null;
  /* The table was cut at its row limit: the server counted every row (15 Nov 2026,
     People by role said Donor 523 of 657). Its counts, in the table's words. */
  if (counts && spec.kind === 'bars' && spec.count && typeof spec.label === 'string' && counts.column === spec.label) {
    let items = counts.items.map((x) => ({ label: textOf(spec.label as string, x.value) || '—', value: x.count }));
    if (!spec.keepOrder) items.sort((a, b) => b.value - a.value);
    if (spec.top) items = items.slice(0, spec.top);
    return items.length ? { kind: 'bars', title: spec.title, items, money: false, keepOrder: Boolean(spec.keepOrder) } : null;
  }
  let src = rows.filter((r) => r?.is_total !== true);
  if (spec.latestBy) {
    const newest = src.map((r) => String(r[spec.latestBy!] ?? '')).sort().pop();
    src = src.filter((r) => String(r[spec.latestBy!] ?? '') === newest);
  }
  if (spec.firstOf) {
    const first = src[0]?.[spec.firstOf];
    src = src.filter((r) => r[spec.firstOf!] === first);
  }
  if (!src.length) return null;
  const labelOf = (r: Row) => (typeof spec.label === 'function' ? spec.label(r) : textOf(spec.label, r[spec.label])) || '—';
  const num = (v: unknown) => (typeof v === 'number' ? v : Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : 0);
  if (spec.kind === 'line') {
    return {
      kind: 'line', title: spec.title, labels: src.map(labelOf),
      series: (spec.values ?? []).map((c, i) => ({ name: spec.names?.[i] ?? c, values: src.map((r) => num(r[c])) })),
      money: kindOf(spec.values?.[0] ?? '') === 'money',
    };
  }
  if (spec.kind === 'goal') {
    const items = src.map((r) => ({ label: labelOf(r), value: num(r[spec.value!]), goal: num(r[spec.goal!]) }))
      .filter((x) => x.goal > 0).sort((a, b) => b.value - a.value).slice(0, spec.top ?? 8);
    return items.length ? { kind: 'goal', title: spec.title, items } : null;
  }
  const by = new Map<string, number>();
  for (const r of src) {
    const l = labelOf(r);
    by.set(l, (by.get(l) ?? 0) + (spec.count ? 1 : num(r[spec.value!])));
  }
  let items = [...by.entries()].map(([label, value]) => ({ label, value }));
  if (!spec.keepOrder) items.sort((a, b) => b.value - a.value);
  if (spec.top) items = items.slice(0, spec.top);
  return { kind: 'bars', title: spec.title, items, money: !spec.count && kindOf(spec.value ?? '') === 'money', keepOrder: Boolean(spec.keepOrder) };
}

/* ----------------------------------------------- the table: search and sort */

/** Rows whose words contain what was typed (as the table shows them). A total line is never a match. */
export function searchRows<T extends Row>(rows: T[], q: string, textOf: (r: T) => string): T[] {
  const want = q.trim().toLowerCase();
  if (!want) return rows;
  return rows.filter((r) => r?.is_total !== true && textOf(r).toLowerCase().includes(want));
}

/** Rows by one column, numbers as numbers; a total line stays where the report put it, at the end. */
export function sortRows<T extends Row>(rows: T[], key: string | null, dir: 1 | -1): T[] {
  if (!key) return rows;
  const body = rows.filter((r) => r?.is_total !== true);
  const totals = rows.filter((r) => r?.is_total === true);
  const n = (v: unknown) => (typeof v === 'number' ? v : v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
  body.sort((a, b) => {
    const x = a[key];
    const y = b[key];
    const nx = n(x);
    const ny = n(y);
    if (nx !== null && ny !== null) return (nx - ny) * dir;
    if (x === null || x === undefined || x === '') return 1;
    if (y === null || y === undefined || y === '') return -1;
    return String(x).localeCompare(String(y)) * dir;
  });
  return [...body, ...totals];
}

/* ------------------------------------------------------- chart end labels */

/**
 * The y of each line's end label, moved apart so no two overlap (found
 * clicking, 13 Nov 2026: "$350" and "$690" drew on top of each other when the
 * two lines ended close together). Labels keep their order top to bottom, are
 * at least `gap` apart, and stay inside [top, bottom]. Returns the new y's in
 * the order given.
 */
export function spreadLabels(ys: number[], gap: number, top: number, bottom: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  const out = order.map((o) => o.y);
  for (let k = 1; k < out.length; k += 1) if (out[k] - out[k - 1] < gap) out[k] = out[k - 1] + gap;
  /* Pushed past the bottom: move the whole run back up, never above the top. */
  const over = out.length ? out[out.length - 1] - bottom : 0;
  if (over > 0) for (let k = 0; k < out.length; k += 1) out[k] -= over;
  for (let k = 0; k < out.length; k += 1) if (out[k] < top) out[k] = top;
  for (let k = 1; k < out.length; k += 1) if (out[k] - out[k - 1] < gap) out[k] = out[k - 1] + gap;
  const res = new Array<number>(ys.length);
  order.forEach((o, k) => { res[o.i] = out[k]; });
  return res;
}

/** About how wide one character of an 11-12 px chart label is. */
export const CHAR_PX = 6.2;

/**
 * A chart label in lines that fit `px` (at most `maxLines`; the last one ends
 * in … only when even that is not enough). Found clicking, 13 Nov 2026: the
 * Overview donut's legend read "Gif…", "Gra…" at 1280x720.
 */
export function wrapLabel(text: string, px: number, maxLines = 2): string[] {
  const cap = Math.max(3, Math.floor(px / CHAR_PX));
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= cap || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  const out = lines.slice(0, maxLines);
  if (lines.length > maxLines) out[maxLines - 1] = `${out[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`;
  return out.map((l) => (l.length > cap ? `${l.slice(0, cap - 1)}…` : l));
}

/* ---------------------------------------------------------------- slicers */

export type Slicers = { period: string; compare: string; county: string; program: string; fund: string; fy: string };
export const DEFAULT_SLICERS: Slicers = { period: 'ytd', compare: 'ly', county: '', program: '', fund: '', fy: '' };

export const PERIOD_CHOICES = [
  { value: 'ytd', label: 'Fiscal year to date' },
  { value: 'qtd', label: 'Quarter to date' },
  { value: 'l12', label: 'Last 12 months' },
];
export const COMPARE_CHOICES = [
  { value: 'ly', label: 'Same time last year' },
  { value: 'pp', label: 'Previous period' },
];

/** Click a bar: filter the page to it; click the same bar again: clear it. */
export function sliceBy(s: Slicers, which: 'county' | 'program' | 'fund', value: string): Slicers {
  return { ...s, [which]: s[which] === value ? '' : value };
}

/* ------------------------------------------------------------------ tokens */

/**
 * The page's colors as tokens, light first. The Portal has one (light) theme
 * today; the dark set is ready for a `.dark` or [data-theme="dark"] ancestor.
 */
export const REPORT_TOKENS_CSS = `
.forge-reports{--fr-card:#fff;--fr-ink:#0E1A22;--fr-slate:#4E5D68;--fr-mut:#6B7A84;--fr-line:#DFE5E9;--fr-hover:#F5F8F9;--fr-bg:#F3F6F7;
--fr-acc:${FORGE_GREEN};--fr-accT:#1B7F58;--fr-accS:#E4F5EC;--fr-anchor:${FORGE_ANCHOR};
--fr-d1:${FORGE_GREEN};--fr-d2:#4E5D68;--fr-d3:#8FD4B5;--fr-d4:#A9B8C4;--fr-cmp:#B7C0C7;--fr-grid:#E8EDF0;
--fr-up:#1B7F58;--fr-down:#C9482A;--fr-amb:#A86400;--fr-ambS:#FFF4DF}
.dark .forge-reports,[data-theme="dark"] .forge-reports{--fr-card:#15222A;--fr-ink:#E6EEF1;--fr-slate:#A8B6BE;--fr-mut:#8A9AA3;--fr-line:#26373F;--fr-hover:#1B2A33;--fr-bg:#0D161B;
--fr-acc:#3CC793;--fr-accT:#7FE0B8;--fr-accS:#123528;--fr-anchor:${FORGE_ANCHOR};
--fr-d1:#3CC793;--fr-d2:#A8B6BE;--fr-d3:#2F7F5E;--fr-d4:#66778A;--fr-cmp:#56646D;--fr-grid:#22313A;
--fr-up:#3CC596;--fr-down:#F08060;--fr-amb:#E8A53A;--fr-ambS:#33280F}
.forge-reports .fr-card{background:var(--fr-card);border:1px solid var(--fr-line);border-radius:10px}
.forge-reports svg text{font-family:inherit}
`;
