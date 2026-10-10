/**
 * ForgeReportsPage — the report catalogue and a runner for any of them.
 *
 * One page, not fourteen. The API describes each report and which filters it
 * accepts, so this screen renders whatever the backend offers; adding a report
 * server-side makes it appear here with no frontend change.
 *
 * The API also describes each report's COLUMNS (heading, kind, a code list's
 * labels — forgeReportFormat.ts), and makes the CSV, Excel and PDF files from
 * that same description, so the table and every file read the same: "Total
 * Awarded", "$1,234.00", "Oct 10, 2026", "Awaiting decision", "Yes".
 */
import { useEffect, useMemo, useState } from 'react';
import {
  listReports, runReport, type ReportResult, type ReportSummary,
} from '../../lib/forgeApi';
import { ForgeLayout, Card, Button, EmptyState, Pill } from './ForgeLayout';
import { ForgeReportDownloads } from './ForgeReportDownloads';
import { ForgeReportSchedules } from './ForgeReportSchedules';
import {
  isNumericColumn, reportCellText, reportColumns, reportDownloadsState, type ReportColumn,
} from './forgeReportFormat';
import { useForgeApi, describeError } from './useForge';

/** The three columns whose values are a state, drawn as a pill rather than text. */
const PILL_COLUMNS = new Set(['lapse_status', 'pipeline_stage', 'restriction_class']);

function renderCell(col: ReportColumn, value: unknown) {
  const text = reportCellText(col, value);
  if (text === '') return <span className="text-slate-400">—</span>;
  if (PILL_COLUMNS.has(col.key)) {
    const tone = value === 'current' || value === 'received' ? 'green'
      : value === 'LYBUNT' || value === 'awaiting_decision' || value === 'awarded_not_received' ? 'amber'
        : value === 'SYBUNT' ? 'red' : 'slate';
    return <Pill tone={tone}>{text}</Pill>;
  }
  return text;
}

const FILTER_LABEL: Record<string, string> = {
  fiscalYear: 'Fiscal year', fiscalQuarter: 'Quarter', taxYear: 'Tax year',
  calendarYear: 'Year', personId: 'Person ID', campaignId: 'Campaign ID',
  fundId: 'Fund ID', status: 'Status', lapseStatus: 'Lapse status',
  restriction: 'Restriction', stage: 'Stage', lineKind: 'Revenue or expense',
};
/** `countyName` -> "County name", for a filter this screen has no word for yet. */
const filterLabel = (f: string) => FILTER_LABEL[f]
  ?? f.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());

export function ForgeReportsPage() {
  const { ready, withParams } = useForgeApi();
  const [catalogue, setCatalogue] = useState<ReportSummary[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    withParams(listReports)
      .then((r) => {
        if (cancelled) return;
        setCatalogue(r);
        setActive((cur) => cur ?? r[0]?.key ?? null);
      })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the report list')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams]);

  useEffect(() => { setFilters({}); }, [active]);

  useEffect(() => {
    if (!ready || !active) return;
    let cancelled = false;
    setRunning(true);
    setError(null);
    withParams((p) => runReport(p, active, filters))
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((err) => { if (!cancelled) { setError(describeError(err, 'this report')); setResult(null); } console.error(err); })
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

  const columns = useMemo(() => (result ? reportColumns(result) : []), [result]);
  const activeReport = catalogue.find((r) => r.key === active);
  const downloads = reportDownloadsState({ result, active, running });

  return (
    <ForgeLayout
      title="Reports"
      subtitle="Fundraising, program and financial reporting — the questions a board, a funder and the IRS ask."
      loading={loading}
      loadingLabel="Loading reports…"
      error={error}
      actions={result && downloads.show ? (
        /* Only once a report has loaded (nothing appears under the cursor
           while the page loads), and held still while the next one runs.
           The files are made by the API from the same run, with the
           report's own checks; see ForgeReportDownloads. */
        <ForgeReportDownloads
          reportKey={result.key}
          filters={filters}
          subject="this report"
          disabled={downloads.disabled}
        />
      ) : undefined}
    >
      <div className="grid gap-6 lg:grid-cols-[16rem,1fr]">
        <div className="space-y-4">
          {grouped.map(([group, reports]) => (
            <Card key={group} title={group}>
              <ul className="-mx-2 space-y-0.5">
                {reports.map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      onClick={() => setActive(r.key)}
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

        <div className="space-y-4">
          {activeReport && (
            <Card>
              <h2 className="text-base font-semibold text-slate-900">{activeReport.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{activeReport.description}</p>

              {activeReport.filters.length > 0 && (
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  {activeReport.filters.map((f) => (
                    <label key={f} className="text-xs font-medium text-slate-600">
                      <span className="mb-1 block">{filterLabel(f)}</span>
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

          {/* Email this report on a schedule (Phase 3, D19): only while the
              organisation has scheduled report emails on. Above the table, so
              the rows arriving below never move its buttons. */}
          {activeReport && (
            <ForgeReportSchedules
              reportKey={activeReport.key}
              reportTitle={activeReport.title}
              filters={filters}
              filterLabel={filterLabel}
            />
          )}

          <Card
            title={result ? `${result.rowCount.toLocaleString()} row${result.rowCount === 1 ? '' : 's'}` : undefined}
            action={result ? (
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
            {/* What every copy of this report says about itself (the basis
                of its totals), on the screen as in the files. */}
            {result && !running && (result.notes ?? []).length > 0 && (
              <div className="mb-3 space-y-1 text-xs text-slate-600">
                {(result.notes ?? []).map((n) => <p key={n}>{n}</p>)}
              </div>
            )}
            {running ? (
              <div className="py-8 text-center text-sm text-slate-500">Running…</div>
            ) : !result || result.data.length === 0 ? (
              <EmptyState>No rows for this report yet.</EmptyState>
            ) : (
              <div className="-mx-5 overflow-x-auto px-5">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                      {columns.map((c) => (
                        <th
                          key={c.key}
                          className={`whitespace-nowrap py-2 pr-4 font-semibold ${isNumericColumn(c) ? 'text-right' : ''}`}
                        >
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.data.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        {columns.map((c) => (
                          <td
                            key={c.key}
                            className={`whitespace-nowrap py-2 pr-4 text-slate-700 ${
                              isNumericColumn(c) ? 'text-right tabular-nums' : ''
                            }`}
                          >
                            {renderCell(c, (row as Record<string, unknown>)[c.key])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </ForgeLayout>
  );
}
