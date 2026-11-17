/**
 * ForgeReportDownloads — Export CSV · Export Excel · Export PDF for one
 * report, as the screen is showing it (HESTIA Phase 3, stream X, scope D17).
 *
 * Every file is made by forge-api from the same run the screen shows, with the
 * report's own checks — a board member's file has what a board member's screen
 * has, a staff member limited to their own clients gets their clients — so the
 * three buttons ask the API rather than building anything here.
 *
 * Drop it beside any HESTIA report: `reportKey` and `filters` are the report
 * and the filters the screen ran it with. What a download did (or why it could
 * not) is said once, right under the buttons, and cleared when the report or
 * its filters change.
 */
import { useCallback, useEffect, useState } from 'react';
import { downloadReport } from '../../lib/forgeApi';
import { ForgeExportButton } from './ForgeExportButton';
import { downloadBlob } from './forgeCsv';
import { REPORT_FORMATS, downloadNotice, type ReportFormat } from './forgeReportFormat';
import { useForgeApi } from './useForge';

/** The reader's time zone, for "Generated …" in the file and the date in its name. */
function readerTimeZone(): string | undefined {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined; } catch { return undefined; }
}

export function ForgeReportDownloads({
  reportKey, filters, subject, disabled = false,
}: {
  reportKey: string;
  filters: Record<string, string | number | undefined>;
  /** Named in a failure: "this report", "the grant pipeline". */
  subject: string;
  /** The report is running again; the files would not match the screen yet. */
  disabled?: boolean;
}) {
  const { withParams } = useForgeApi();
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);

  /* A notice belongs to the download that made it: a new report or new
     filters clear it. */
  const filtersKey = JSON.stringify(filters);
  useEffect(() => { setMessage(null); }, [reportKey, filtersKey]);

  const run = useCallback(async (format: ReportFormat) => {
    setMessage(null);
    const file = await withParams((p) => downloadReport(p, reportKey, format, filters, readerTimeZone()));
    downloadBlob(file.fileName, file.blob);
    setMessage({ text: downloadNotice(file.fileName, file.rows, file.truncated), tone: 'ok' });
  }, [withParams, reportKey, filters]);

  return (
    <div className="flex flex-col items-end gap-1" data-tour="forge-report-export">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {REPORT_FORMATS.map(({ format, label, noun }) => (
          <ForgeExportButton
            key={format}
            label={label}
            subject={`${subject} as a ${noun}`}
            disabled={disabled}
            onExport={() => run(format)}
            onError={(text) => setMessage({ text, tone: 'error' })}
          />
        ))}
      </div>
      {message && (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={`max-w-md text-right text-xs ${message.tone === 'error' ? 'text-red-600' : 'text-slate-600'}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}

export default ForgeReportDownloads;

