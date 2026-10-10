/**
 * ForgeBoardSummaryPage — the board one-pager (Phase 3, stream P: scope D16).
 *
 * A fixed page for the board: people served, active assistance and services,
 * committed against paid, the funding pipeline, funder reports due and
 * volunteer hours, for the year to date. forge-api works out every figure and
 * sentence (GET /forge/board-summary); this page lays them out and prints.
 * A section whose feature the organisation has turned off says so in words —
 * it never shows a zero as if it were real.
 *
 * Printing: the browser's own Print (which also saves a PDF). Everything but
 * the sheet is hidden on paper. SEAM FOR STREAM X: a "Download PDF" button
 * belongs beside Print once X's renderer draws the same sections.
 *
 * Board members and read-only members open it: it holds no demographic field.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBoardSummary, type BoardSection, type BoardSummary } from '../../lib/forgeApi';
import { Button, Card, ForgeLayout } from './ForgeLayout';
import { describeError, useForgeApi } from './useForge';
import { boardLineText, reportCellText, rightAligned } from './forgeProgram';
import { screenRoute } from './forgeSoftware';

/* On paper only the sheet: the menu, the header card and the buttons stay on screen. */
const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #forge-board-sheet, #forge-board-sheet * { visibility: visible !important; }
  #forge-board-sheet { position: absolute; left: 0; top: 0; width: 100%; }
  #forge-board-sheet .forge-no-print { display: none !important; }
}
/* The sheet's own heading is for the paper: on screen the page header already
   says it, and saying it twice read as two pages (clicked, 10 Oct 2026). */
@media screen {
  #forge-board-sheet .forge-print-only { display: none; }
}`;

function Section({ s }: { s: BoardSection }) {
  return (
    <div className="break-inside-avoid rounded-xl border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
      {s.lines && s.lines.length > 0 && (
        <dl className="mt-3 space-y-1.5">
          {s.lines.map((l) => (
            <div key={l.label} className="flex items-baseline justify-between gap-4 text-sm">
              <dt className="text-slate-600">{l.label}</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{boardLineText(l)}</dd>
            </div>
          ))}
        </dl>
      )}
      {s.table && s.table.rows.length > 0 && (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              {s.table.columnDefs.map((c) => (
                <th key={c.key} className={`py-1.5 pr-3 font-semibold ${rightAligned(c.kind) ? 'text-right' : ''}`}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {s.table.rows.map((row, i) => (
              <tr key={i}>
                {s.table!.columnDefs.map((c) => (
                  <td key={c.key} className={`py-1.5 pr-3 text-slate-700 ${rightAligned(c.kind) ? 'text-right tabular-nums' : ''}`}>
                    {reportCellText(c.kind, row[c.key]) || '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {/* Said once, in place of the figures: the feature is off, or there is nothing to list. */}
      {s.off && <p className="mt-3 text-sm text-slate-600">{s.off}</p>}
      {!s.off && s.empty && <p className="mt-3 text-sm text-slate-600">{s.empty}</p>}
    </div>
  );
}

export function ForgeBoardSummaryPage() {
  const { ready, withParams } = useForgeApi();
  const [summary, setSummary] = useState<BoardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    withParams(getBoardSummary)
      .then((s) => { if (!cancelled) { setSummary(s); setError(null); } })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the board summary')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams]);

  return (
    <ForgeLayout
      title="Board summary"
      subtitle={summary ? summary.period.label : 'One page for the board: who you served, what you committed and paid, and what is coming due.'}
      loading={loading}
      loadingLabel="Loading the board summary…"
      error={error}
      /* Nothing to press until there is something to print (clicked, 10 Oct:
         buttons that appear as a page loads move under the cursor). */
      actions={summary ? (
        <>
          <Link to={screenRoute('hestia', 'reports')} className="text-sm font-medium text-slate-600 underline underline-offset-2">
            Back to Reports
          </Link>
          <Button variant="primary" onClick={() => window.print()}>Print</Button>
        </>
      ) : undefined}
    >
      <style>{PRINT_CSS}</style>
      {summary && (
        <Card>
          <div id="forge-board-sheet" className="space-y-5">
            <div className="forge-print-only">
              <h2 className="text-lg font-semibold text-slate-900">{summary.title}</h2>
              <p className="text-sm text-slate-600">{summary.period.label}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {summary.sections.map((s) => <Section key={s.key} s={s} />)}
            </div>
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">How these are counted</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                {summary.basis.map((b) => <li key={b}>{b}</li>)}
              </ul>
              <p className="mt-3 text-xs text-slate-400">Prepared {new Date(summary.generatedAt).toLocaleString()}.</p>
            </div>
          </div>
        </Card>
      )}
    </ForgeLayout>
  );
}

export default ForgeBoardSummaryPage;
