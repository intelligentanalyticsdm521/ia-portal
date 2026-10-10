/**
 * ForgeReportsPage — the report catalogue and a runner for any of them.
 *
 * One page, not fourteen. The API describes each report and which filters it
 * accepts, so this screen renders whatever the backend offers; adding a report
 * server-side makes it appear here with no frontend change.
 *
 * Phase 3 stream P (the program reports, scope D12-D16) also describes each
 * filter (a choice, a date, a list, a county typed in, with its default) and
 * each column (its heading and whether it is money, a date or a count), and
 * sends a total line, the sentences that say what was counted, and the one
 * sentence to show when there is nothing. The older reports send none of
 * that and are drawn as before. The board one-pager is opened from here.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  listReports, runReport, type ReportFilterDef, type ReportResult, type ReportSummary,
} from '../../lib/forgeApi';
import { ForgeLayout, Card, Button, EmptyState, Pill } from './ForgeLayout';
import { ForgeExportButton } from './ForgeExportButton';
import { csvBlankIfDash, csvFilename, downloadCsv, toCsvText } from './forgeCsv';
import { useForgeApi, useForgeLookups, describeError } from './useForge';
import { humanizeValue, moneyExact, shortDate } from './forgeConfig';
import {
  filtersAtDefaults, initialFilters, isTotalRow, programColumns, programCsvRows, reportCellText, rightAligned, totalCells,
} from './forgeProgram';
import { programReportsEnabled, screenRoute } from './forgeSoftware';

/**
 * How to render a column, decided by ORDERED rules rather than one regex.
 *
 * A single "does the name contain a money word" test gets two things wrong
 * that a reader notices immediately: it renders a fiscal year as "2,027",
 * and it misses average_gift / largest_gift, which are money but contain no
 * money word. Order matters here — identifiers and years are checked before
 * anything else, and counts before money.
 */
type CellKind = 'plainInt' | 'count' | 'percent' | 'money' | 'date' | 'text';

function kindOf(column: string): CellKind {
  // Years, quarters and identifiers are numbers that must never be grouped.
  if (/(^|_)(year|quarter|month|id|bps)$/i.test(column)) return 'plainInt';
  if (/_count$|^gift_count$|_served$|^donor_count$/i.test(column)) return 'count';
  if (/(percent|ratio)/i.test(column)) return 'percent';
  if (/(_on|_date|acknowledge_by)$/i.test(column)) return 'date';
  if (/(amount|total|raised|goal|cost|value|balance|outstanding|paid|deductible|fee|award|_gift$|per_dollar)/i.test(column)) return 'money';
  return 'text';
}

const humanize = (s: string) =>
  s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bFy\b/g, 'FY').replace(/\bRoi\b/g, 'ROI').replace(/\bIrs\b/g, 'IRS')
    .replace(/\bLybunt\b/g, 'LYBUNT').replace(/\bSybunt\b/g, 'SYBUNT');

/** The three columns whose values are a state, drawn as a pill rather than text. */
const PILL_COLUMNS = new Set(['lapse_status', 'pipeline_stage', 'restriction_class']);

/**
 * The TEXT of a report cell. The table draws it and the CSV writes it, so the
 * decision is made once here — otherwise the two drift and a board member's
 * spreadsheet says `with_donor_restriction` where the screen said "With donor
 * restriction", or 2027 where the screen said FY2027.
 */
function cellText(column: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (PILL_COLUMNS.has(column)) {
    const s = String(value);
    return s === 'LYBUNT' || s === 'SYBUNT' ? s : humanize(s);
  }
  switch (kindOf(column)) {
    case 'plainInt': return String(value);
    case 'count': return Number(value).toLocaleString();
    case 'percent': return `${Number(value).toFixed(1)}%`;
    case 'date': return shortDate(value);
    case 'money': return Number.isNaN(Number(value)) ? String(value) : moneyExact(value);
    default: {
      if (typeof value === 'number') return value.toLocaleString();
      const s = String(value);
      // Values stored as lower_snake_case are machine identifiers. A board
      // report should say "With donor restriction", not the column value.
      return /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(s) ? humanize(s) : s;
    }
  }
}

function renderCell(column: string, value: unknown) {
  if (value === null || value === undefined || value === '') return <span className="text-slate-400">—</span>;
  if (PILL_COLUMNS.has(column)) {
    const tone = value === 'current' || value === 'received' ? 'green'
      : value === 'LYBUNT' || value === 'awaiting_decision' || value === 'awarded_not_received' ? 'amber'
        : value === 'SYBUNT' ? 'red' : 'slate';
    return <Pill tone={tone}>{cellText(column, value)}</Pill>;
  }
  return cellText(column, value);
}

/** Numeric columns are right-aligned so a reader can compare down a column. */
const numeric = (column: string, rows: Array<Record<string, unknown>>) =>
  rows.length > 0 && rows.every((r) => r[column] === null || typeof r[column] === 'number');

const FILTER_LABEL: Record<string, string> = {
  fiscalYear: 'Fiscal year', fiscalQuarter: 'Quarter', taxYear: 'Tax year',
  calendarYear: 'Year', personId: 'Person ID', campaignId: 'Campaign ID',
  fundId: 'Fund ID', status: 'Status', lapseStatus: 'Lapse status',
  restriction: 'Restriction', stage: 'Stage', lineKind: 'Revenue or expense',
};

const CONTROL = 'w-44 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900';
/* A dropdown is as wide as its longest choice: "Near, at or over the limit"
   was cut to "Near, at or over the li" (found clicking, 10 Oct 2026). */
const CHOICE_CONTROL = CONTROL.replace('w-44', 'w-auto min-w-[11rem] max-w-full');

/** One program-report filter, drawn by what it is: a choice, a date, one of your lists, or words. */
function FilterControl({ def, value, onChange, lookups }: {
  def: ReportFilterDef;
  value: string;
  onChange: (v: string) => void;
  lookups: Record<string, { values: Array<{ id: number; value: string }> }>;
}) {
  if (def.type === 'choice') {
    return (
      <select className={CHOICE_CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        {(def.choices ?? []).map((c) => <option key={String(c.value)} value={String(c.value)}>{c.label}</option>)}
      </select>
    );
  }
  if (def.type === 'lookup') {
    const options = lookups[def.lookup ?? '']?.values ?? [];
    return (
      <select className={CHOICE_CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{def.emptyLabel ?? 'Any'}</option>
        {value && !options.some((o) => o.value === value) && <option value={value}>{humanizeValue(value)}</option>}
        {options.map((o) => <option key={o.id} value={o.value}>{humanizeValue(o.value)}</option>)}
      </select>
    );
  }
  if (def.type === 'text') return <TypedFilter def={def} value={value} onChange={onChange} />;
  return (
    <input className={CONTROL} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

/* Words typed in (a county) run the report once the typing stops, not on
   every key: each run replaces the table, and a table that reloads under the
   cursor letter by letter is the screen moving while it is used. */
function TypedFilter({ def, value, onChange }: { def: ReportFilterDef; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  useEffect(() => {
    if (text === value) return undefined;
    const t = setTimeout(() => onChange(text), 400);
    return () => clearTimeout(t);
  }, [text, value, onChange]);
  return (
    <input className={CONTROL} type="text" value={text} placeholder={def.emptyLabel ?? 'Any'} onChange={(e) => setText(e.target.value)} />
  );
}

export function ForgeReportsPage() {
  const { ready, withParams } = useForgeApi();
  const { lookups } = useForgeLookups();
  const [catalogue, setCatalogue] = useState<ReportSummary[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* A report that refuses (its feature is off, demographics are not for this
     role) says why in the report's own card, beside the list it was picked
     from — not at the top of the page. */
  const [runError, setRunError] = useState<string | null>(null);

  /* Picking a report sets its filters to that report's defaults in the same
     step, so it runs once, with the dates and choices the screen shows. */
  const choose = useCallback((key: string | null, list: ReportSummary[]) => {
    setActive(key);
    setFilters(initialFilters(list.find((r) => r.key === key)?.filterDefs));
    /* Another report's rows never sit under this one's title, not even for
       the frame before its run starts (found clicking, 10 Oct 2026). */
    setResult(null);
    setRunError(null);
  }, []);

  /* A report picked far down the list opened out of sight, at the top of the
     page, and the column beside the list stayed blank (found clicking, 10 Oct
     2026). Picking one now brings its card into view when it is above the
     screen; the first report on arrival is left where it is. */
  const reportTop = useRef<HTMLDivElement | null>(null);
  const reveal = useCallback(() => {
    requestAnimationFrame(() => {
      const el = reportTop.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    withParams(listReports)
      .then((r) => {
        if (cancelled) return;
        setCatalogue(r);
        choose(r[0]?.key ?? null, r);
      })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the report list')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, choose]);

  useEffect(() => {
    if (!ready || !active) return;
    let cancelled = false;
    setRunning(true);
    setRunError(null);
    withParams((p) => runReport(p, active, filters))
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((err) => { if (!cancelled) { setRunError(describeError(err, 'this report')); setResult(null); } console.error(err); })
      .finally(() => { if (!cancelled) setRunning(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, active, filters]);

  const grouped = useMemo(() => {
    const out = new Map<string, ReportSummary[]>();
    for (const r of catalogue) {
      if (!out.has(r.group)) out.set(r.group, []);
      out.get(r.group)!.push(r);
    }
    return [...out.entries()];
  }, [catalogue]);

  const program = programColumns(result);

  /* Built in the browser from what is already on screen, so what a board member
     receives is exactly what the staff member saw — the same column names, the
     same formatting, and no tenant_id, which the table hides.
     The writer itself is now the shared one every FORGE screen uses. The copy
     that lived here wrote no byte-order mark (accented donor names arrived in
     Excel mangled), broke lines with LF, and did nothing about a value starting
     with `=` — a report is the file most likely to be forwarded outside the
     organization, so it was the worst place to keep those three. */
  const exportCsv = useCallback(async () => {
    if (!result) return;
    if (programColumns(result)) {
      const { columns, rows } = programCsvRows(result);
      downloadCsv(csvFilename(result.title), toCsvText(columns, rows, (row, col) => row[col.key] ?? ''));
      return;
    }
    const columns = result.columns
      .filter((c) => c !== 'tenant_id')
      .map((c) => ({ key: c, label: humanize(c) }));
    downloadCsv(
      csvFilename(result.key),
      toCsvText(columns, result.data, (row, col) => csvBlankIfDash(cellText(col.key, row[col.key])))
    );
  }, [result]);

  const activeReport = catalogue.find((r) => r.key === active);
  const defs = activeReport?.filterDefs;
  const totals = result ? totalCells(result) : null;

  return (
    <ForgeLayout
      title="Reports"
      subtitle="Fundraising, program and financial reporting — the questions a board, a funder and the IRS ask."
      loading={loading}
      loadingLabel="Loading reports…"
      error={error}
      actions={(
        <ForgeExportButton
          subject="this report"
          disabled={!result || result.data.length === 0}
          onExport={exportCsv}
          onError={setError}
        />
      )}
    >
      <div className="grid gap-6 lg:grid-cols-[16rem,1fr]">
        {/* On a wide screen the list stays put, with its own scroll: picking a
            report never moves the list under the pointer (10 Oct 2026). */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
          {/* The board one-pager (stream P, D16): its own printable page. */}
          {programReportsEnabled && (
            <Card title="For the board">
              <Link
                to={screenRoute('hestia', 'board-summary')}
                className="block rounded-lg px-2 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Board summary (one page, printable)
              </Link>
            </Card>
          )}
          {grouped.map(([group, reports]) => (
            <Card key={group} title={group}>
              <ul className="-mx-2 space-y-0.5">
                {reports.map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      onClick={() => { choose(r.key, catalogue); reveal(); }}
                      className={`w-full rounded-lg px-2 py-1.5 text-left text-sm transition ${
                        active === r.key
                          ? 'bg-slate-900 font-medium text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {r.title}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        {/* min-w-0: a grid column will not shrink below its content without it,
            so a wide report pushed the whole page sideways at 1280px instead of
            scrolling inside its own card (found clicking, 10 Oct 2026). */}
        <div ref={reportTop} className="min-w-0 scroll-mt-20 space-y-4">
          {activeReport && (
            <Card>
              <h2 className="text-base font-semibold text-slate-900">{activeReport.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{activeReport.description}</p>

              {defs && defs.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  {defs.map((d) => (
                    <label key={d.key} className="text-xs font-medium text-slate-600">
                      <span className="mb-1 block">{d.label}</span>
                      <FilterControl
                        def={d}
                        value={filters[d.key] ?? ''}
                        lookups={lookups}
                        onChange={(v) => setFilters((cur) => ({ ...cur, [d.key]: v }))}
                      />
                    </label>
                  ))}
                  {!filtersAtDefaults(defs, filters) && (
                    <Button onClick={() => setFilters(initialFilters(defs))}>Back to the defaults</Button>
                  )}
                </div>
              ) : activeReport.filters.length > 0 && (
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  {activeReport.filters.map((f) => (
                    <label key={f} className="text-xs font-medium text-slate-600">
                      <span className="mb-1 block">{FILTER_LABEL[f] ?? humanize(f)}</span>
                      <input
                        className="w-40 rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-900"
                        value={filters[f] ?? ''}
                        placeholder="Any"
                        onChange={(e) => setFilters((cur) => ({ ...cur, [f]: e.target.value }))}
                      />
                    </label>
                  ))}
                  {Object.values(filters).some(Boolean) && (
                    <Button onClick={() => setFilters({})}>Clear filters</Button>
                  )}
                </div>
              )}
            </Card>
          )}

          <Card
            /* A count only when there are rows: an empty report says so once, below. */
            /* Not while the next run is going: the count and time of the
               report before it read as this one's (found clicking, 10 Oct 2026). */
            title={!running && result && result.rowCount > 0 ? `${result.rowCount.toLocaleString()} row${result.rowCount === 1 ? '' : 's'}` : undefined}
            action={!running && result ? (
              <span className="text-xs text-slate-500">
                Generated {new Date(result.generatedAt).toLocaleString()}
              </span>
            ) : undefined}
          >
            {result?.truncated && (
              // Said out loud: a silently truncated report reads as complete.
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                This report hit the row limit and is showing a partial result. Narrow it with a filter.
              </div>
            )}
            {running ? (
              <div className="py-8 text-center text-sm text-slate-500">Running…</div>
            ) : runError ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{runError}</div>
            ) : !result || result.data.length === 0 ? (
              <EmptyState>{result?.emptyMessage ?? 'No rows for this report yet.'}</EmptyState>
            ) : (
              <>
                {(result.summary ?? []).map((s) => (
                  <p key={s} className="mb-3 text-sm text-slate-700">{s}</p>
                ))}
                <div className="-mx-5 overflow-x-auto px-5">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                        {program ? program.map((c) => (
                          <th key={c.key} className={`whitespace-nowrap py-2 pr-4 font-semibold ${rightAligned(c.kind) ? 'text-right' : ''}`}>
                            {c.label}
                          </th>
                        )) : result.columns.filter((c) => c !== 'tenant_id').map((c) => (
                          <th
                            key={c}
                            className={`whitespace-nowrap py-2 pr-4 font-semibold ${
                              numeric(c, result.data) ? 'text-right' : ''
                            }`}
                          >
                            {humanize(c)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.data.map((row, i) => (
                        <tr key={i} className={`hover:bg-slate-50 ${program && isTotalRow(row) ? 'font-semibold' : ''}`}>
                          {program ? program.map((c) => (
                            <td key={c.key} className={`whitespace-nowrap py-2 pr-4 text-slate-700 ${rightAligned(c.kind) ? 'text-right tabular-nums' : ''}`}>
                              {reportCellText(c.kind, row[c.key]) || <span className="text-slate-400">—</span>}
                            </td>
                          )) : result.columns.filter((c) => c !== 'tenant_id').map((c) => (
                            <td
                              key={c}
                              className={`whitespace-nowrap py-2 pr-4 text-slate-700 ${
                                numeric(c, result.data) ? 'text-right tabular-nums' : ''
                              }`}
                            >
                              {renderCell(c, row[c])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                    {program && totals && (
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 font-semibold text-slate-900">
                          {program.map((c, i) => (
                            <td key={c.key} className={`whitespace-nowrap py-2 pr-4 ${rightAligned(c.kind) ? 'text-right tabular-nums' : ''}`}>
                              {totals[i]}
                            </td>
                          ))}
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </>
            )}
            {/* What was counted, and what was not: the status basis of every money total among it. */}
            {!running && !runError && result?.basis && result.basis.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">How this is counted</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                  {result.basis.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>
    </ForgeLayout>
  );
}
