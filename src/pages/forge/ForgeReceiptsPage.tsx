/**
 * ForgeReceiptsPage — the acknowledgement queue and the receipting run.
 *
 * The shape of this screen follows the shape of the obligation: what is still
 * owed an acknowledgement, why each one is owed, and by when. Generating is
 * always preview-first, because a receipt goes out over the organization's
 * name and carries a tax consequence for the person receiving it.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  downloadReceiptPdf, generateReceipts, getReceipt, listReceipts, queueAcknowledgementEmails, runReport,
  type ReceiptGenerateResult, type ReceiptRow,
} from '../../lib/forgeApi';
import { ForgeLayout, Card, Button, EmptyState, Pill } from './ForgeLayout';
import { ForgeExportButton } from './ForgeExportButton';
import { csvBlankIfDash, csvFilename, downloadBlob, downloadCsv, toCsvText } from './forgeCsv';
import { useForgeAccess, useForgeApi, describeError } from './useForge';
import { moneyExact, shortDate } from './forgeConfig';
import { receiptPdfNotice, type ReceiptPdfMessage } from './forgeReportFormat';
import { ForgeOutboundQueue } from './ForgeOutboundQueue';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import { issuedEmailAction, issueNotice, queuedNotice, type Notice } from './forgeEmail';
import { writeAllowed } from './forgeAccess';

interface DueRow {
  donation_id: number;
  tax_year: number;
  received_on: string;
  person_id: number;
  donor_name: string;
  donor_email: string | null;
  amount: number;
  non_deductible_value: number;
  deductible_amount: number;
  gift_kind: string;
  needs_written_ack: number;
  needs_quid_pro_quo_statement: number;
  reason: string;
  acknowledge_by: string;
}

/**
 * WHY this gift is owed an acknowledgement — one answer, used by the pill in the
 * table and by the export. Written once because the two must agree: a queue
 * worked from a spreadsheet and a queue worked from the screen are the same
 * queue, and "Required" means the IRS requires it.
 */
function dueReason(d: DueRow): { label: string; tone: 'slate' | 'amber' } {
  if (d.gift_kind === 'in_kind') return { label: 'Non-cash', tone: 'slate' };
  if (d.needs_quid_pro_quo_statement === 1) return { label: 'Quid pro quo', tone: 'amber' };
  if (d.needs_written_ack === 1) return { label: 'Required', tone: 'amber' };
  return { label: 'Courtesy', tone: 'slate' };
}

/**
 * Explicit columns rather than the row shape: `receipts-due` returns fourteen
 * fields and this file exists to be worked from — who, how much, why it is owed
 * and by when. The donor's email is in the file and not in the table because the
 * first thing anyone does with this list is write to them, which is the whole
 * reason exports exist.
 */
const DUE_COLUMNS = [
  { label: 'Donor', value: (d: DueRow) => d.donor_name },
  { label: 'Donor email', value: (d: DueRow) => d.donor_email ?? '' },
  { label: 'Received', value: (d: DueRow) => csvBlankIfDash(shortDate(d.received_on)) },
  { label: 'Tax year', value: (d: DueRow) => String(d.tax_year) },
  { label: 'Amount', value: (d: DueRow) => csvBlankIfDash(moneyExact(d.amount)) },
  /* Same rule as the table: the organization does not value donated property,
     so a non-cash gift carries no deductible figure — here that is an empty
     cell rather than a dash someone could mistake for a zero. */
  {
    label: 'Deductible',
    value: (d: DueRow) => (d.gift_kind === 'in_kind' ? '' : csvBlankIfDash(moneyExact(d.deductible_amount))),
  },
  { label: 'Why', value: (d: DueRow) => dueReason(d).label },
  { label: 'Needed by', value: (d: DueRow) => csvBlankIfDash(shortDate(d.acknowledge_by)) },
];

/** What was issued, in the words the screen uses for it. */
const ISSUED_COLUMNS = [
  { label: 'Number', value: (r: ReceiptRow) => r.receipt_no },
  { label: 'Donor', value: (r: ReceiptRow) => r.donor_name },
  { label: 'Donor email', value: (r: ReceiptRow) => r.donor_email ?? '' },
  { label: 'Kind', value: (r: ReceiptRow) => (r.receipt_kind === 'year_end' ? 'Annual statement' : 'Per gift') },
  { label: 'Tax year', value: (r: ReceiptRow) => (r.tax_year === null ? '' : String(r.tax_year)) },
  { label: 'Total', value: (r: ReceiptRow) => csvBlankIfDash(moneyExact(r.total_amount)) },
  /* Donated property alone: no deductible figure is stated (its wording says so). */
  { label: 'Deductible', value: (r: ReceiptRow) => (r.has_cash_gift === 0 ? '' : csvBlankIfDash(moneyExact(r.deductible_amount))) },
  /* issued_at is a timestamp, not a calendar date, so it is formatted the way
     the table formats it rather than through shortDate. */
  { label: 'Issued', value: (r: ReceiptRow) => (r.issued_at ? new Date(r.issued_at).toLocaleDateString() : '') },
];

export function ForgeReceiptsPage() {
  const { ready, withParams } = useForgeApi();
  const [due, setDue] = useState<DueRow[]>([]);
  const [issued, setIssued] = useState<ReceiptRow[]>([]);
  const [taxYear, setTaxYear] = useState(String(new Date().getFullYear()));
  const [kind, setKind] = useState<'per_gift' | 'year_end'>('per_gift');
  const [preview, setPreview] = useState<ReceiptGenerateResult | null>(null);
  const [viewing, setViewing] = useState<{ receipt_id: number; receipt_no: string; body: string } | null>(null);
  /* The last PDF asked for: on its way, downloaded, or the sentence for why
     it could not come — said once, beside the button that was pressed (the
     receipt's row, or the open receipt), and cleared by the next action. */
  const [pdfMsg, setPdfMsg] = useState<ReceiptPdfMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  /* Waiting to send re-reads on either: a reload of everything, or an Add. */
  const [queueKey, setQueueKey] = useState(0);
  /* Email (Phase 3, D18): while the organization has "Email acknowledgements
     to donors" on, an issued acknowledgement can be put in Waiting to send
     (the card below). One notice per press, on that receipt's row. */
  const { features, loaded: featuresLoaded } = useForgeFeatures();
  const emailOn = featureOn(features, 'donor_email');
  const canWrite = writeAllowed(useForgeAccess());
  const [queueMsg, setQueueMsg] = useState<{ id: number; notice: Notice; busy?: boolean } | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    /* Only the first load blanks the page ("Loading…"): a reload after Issue
       or Add replaced the whole page and left the reader at its top, away
       from the button they pressed and its notice (found clicking, 10 Oct
       2026). Later reads update the lists in place. */
    Promise.all([
      /* The report route's own default caps at 1,000 rows. That is a sensible
         default for a screen and the wrong one for an obligation: an
         acknowledgement queue that silently stops at a thousand is a queue you
         work to empty while gifts 1,001 onward stay unacknowledged — and the
         file exported from it would be short by exactly the rows nobody knew
         about. 5,000 is the route's own ceiling. */
      withParams((p) => runReport<DueRow>(p, 'receipts-due', { limit: 5000 })),
      withParams((p) => listReceipts(p)),
    ])
      .then(([d, r]) => { if (!cancelled) { setDue(d.data); setIssued(r); } })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'receipts')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, refresh]);

  /* After a Send or Discard in Waiting to send, only the Issued list is read
     again (what happened to each email), without reloading the page. */
  const [issuedReload, setIssuedReload] = useState(0);
  useEffect(() => {
    if (!ready || issuedReload === 0) return;
    let cancelled = false;
    withParams((p) => listReceipts(p))
      .then((r) => { if (!cancelled) setIssued(r); })
      .catch((err) => console.error(err));
    return () => { cancelled = true; };
  }, [ready, withParams, issuedReload]);
  const issuedChanged = useCallback(() => setIssuedReload((k) => k + 1), []);

  const run = useCallback(async (asPreview: boolean) => {
    const year = Number(taxYear);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setError('Enter a four-digit tax year.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    setPdfMsg(null);
    setQueueMsg(null);
    try {
      const r = await withParams((p) => generateReceipts(p, { taxYear: year, kind, preview: asPreview }));
      if (asPreview) {
        setPreview(r);
        if (r.receipts.length === 0) setNotice(`Nothing outstanding for ${year}.`);
      } else {
        setPreview(null);
        /* One sentence: what was issued and, with emailing on, what now
           waits to send and who has no address (forgeEmail.issueNotice). */
        setNotice(issueNotice(r, year));
        setRefresh((k) => k + 1);
      }
    } catch (err) {
      setError(describeError(err, 'the receipting run'));
      console.error(err);
    } finally {
      setBusy(false);
    }
  }, [withParams, taxYear, kind]);

  const openReceipt = useCallback(async (id: number) => {
    setPdfMsg(null);
    try {
      const r = await withParams((p) => getReceipt(p, id));
      setViewing({ receipt_id: r.receipt_id, receipt_no: r.receipt_no, body: r.body_snapshot });
    } catch (err) {
      setError(describeError(err, 'that receipt'));
      console.error(err);
    }
  }, [withParams]);

  /* An issued receipt as a PDF, printed by the API from its stored wording —
     exactly what was issued, its number included. One notice per click, on
     that receipt's row; the next click clears the last. */
  const downloadPdf = useCallback(async (r: { receipt_id: number; receipt_no: string }, place: 'row' | 'card') => {
    const id = r.receipt_id;
    setQueueMsg(null);
    setPdfMsg({ id, place, busy: true });
    try {
      const file = await withParams((p) => downloadReceiptPdf(p, id, r.receipt_no));
      downloadBlob(file.fileName, file.blob);
      setPdfMsg({ id, place, done: `Downloaded ${file.fileName}.` });
    } catch (err) {
      setPdfMsg({ id, place, error: describeError(err, `acknowledgement ${r.receipt_no} as a PDF`) });
      console.error(err);
    }
  }, [withParams]);
  /* Put one issued acknowledgement in Waiting to send (it sends nothing). */
  const queueEmail = useCallback(async (r: ReceiptRow) => {
    setPdfMsg(null);
    setQueueMsg({ id: r.receipt_id, notice: { text: 'Adding…', tone: 'ok' }, busy: true });
    try {
      const out = await withParams((p) => queueAcknowledgementEmails(p, [r.receipt_id]));
      setQueueMsg({ id: r.receipt_id, notice: queuedNotice(out) });
      /* Re-read only Waiting to send and the Issued list. */
      if (out.queued.length) { setQueueKey((k) => k + 1); setIssuedReload((k) => k + 1); }
    } catch (err) {
      setQueueMsg({ id: r.receipt_id, notice: { text: describeError(err, `acknowledgement ${r.receipt_no}`), tone: 'error' } });
      console.error(err);
    }
  }, [withParams]);
  const pdfBusy = (id: number) => Boolean(pdfMsg?.busy && pdfMsg.id === id);
  const pdfNote = (id: number, place: 'row' | 'card') => receiptPdfNotice(pdfMsg, id, place);

  /* Both queues are already in memory — the page fetched them to render them —
     so exporting reads state instead of asking the API a second question it has
     already answered. */
  const exportDue = useCallback(async () => {
    downloadCsv(
      csvFilename('acknowledgements-outstanding'),
      toCsvText(DUE_COLUMNS, due, (d, col) => col.value(d))
    );
  }, [due]);

  const exportIssued = useCallback(async () => {
    downloadCsv(
      csvFilename('acknowledgements-issued'),
      toCsvText(ISSUED_COLUMNS, issued, (r, col) => col.value(r))
    );
  }, [issued]);

  const ackCount = due.filter((d) => d.needs_written_ack === 1).length;
  const qpqCount = due.filter((d) => d.needs_quid_pro_quo_statement === 1).length;

  return (
    <ForgeLayout
      title="Acknowledgements"
      subtitle="Written acknowledgements and year-end giving statements, to the IRS rules."
      loading={loading}
      loadingLabel="Loading the acknowledgement queue…"
      error={error}
    >
      <div className="grid gap-4 sm:grid-cols-3" data-tour="forge-ack-counts">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Outstanding</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{due.length}</div>
          <div className="mt-1 text-xs text-slate-500">gifts with no acknowledgement yet</div>
        </div>
        <div className={`rounded-xl border px-4 py-3 ${ackCount ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Required by law</div>
          <div className={`mt-1 text-2xl font-semibold ${ackCount ? 'text-amber-800' : 'text-slate-900'}`}>{ackCount}</div>
          <div className="mt-1 text-xs text-slate-500">single gifts of $250 or more</div>
        </div>
        <div className={`rounded-xl border px-4 py-3 ${qpqCount ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Quid pro quo</div>
          <div className={`mt-1 text-2xl font-semibold ${qpqCount ? 'text-amber-800' : 'text-slate-900'}`}>{qpqCount}</div>
          <div className="mt-1 text-xs text-slate-500">gifts over $75 where something was received</div>
        </div>
      </div>

      <Card title="Issue acknowledgements" dataTour="forge-ack-issue-card">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-slate-600" data-tour="forge-ack-year">
            <span className="mb-1 block">Tax year</span>
            <input
              className="w-28 rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-900"
              value={taxYear}
              onChange={(e) => setTaxYear(e.target.value)}
            />
          </label>
          <label className="text-xs font-medium text-slate-600" data-tour="forge-ack-kind">
            <span className="mb-1 block">Kind</span>
            <select
              className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-900"
              value={kind}
              onChange={(e) => setKind(e.target.value as 'per_gift' | 'year_end')}
            >
              <option value="per_gift">One per gift</option>
              <option value="year_end">One annual statement per donor</option>
            </select>
          </label>
          <Button dataTour="forge-ack-preview" onClick={() => run(true)} disabled={busy}>Preview</Button>
          <Button dataTour="forge-ack-issue" variant="primary" onClick={() => run(false)} disabled={busy}>
            {busy ? 'Working…' : 'Issue'}
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Acknowledgements must reach the donor before they file: in practice by January 31.
          Preview renders the exact wording without issuing anything or using a receipt number.
        </p>
        {notice && <div className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">{notice}</div>}
      </Card>

      {/* Emails waiting for a person to press Send (shown only while the
          organization has emailing acknowledgements on). */}
      <ForgeOutboundQueue refreshKey={refresh + queueKey} onChanged={issuedChanged} />

      {preview && preview.receipts.length > 0 && (
        <Card dataTour="forge-ack-preview-card" title={`Preview: ${preview.receipts.length} acknowledgement${preview.receipts.length === 1 ? '' : 's'} would be issued`}>
          <div className="space-y-3">
            {preview.receipts.slice(0, 3).map((r, i) => (
              <details key={i} className="rounded-lg border border-slate-200" open={i === 0}>
                <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-slate-800">
                  {r.donor_name} · {moneyExact(r.total_amount)}
                  {r.gift_count && r.gift_count > 1 ? ` · ${r.gift_count} gifts` : ''}
                </summary>
                <pre className="overflow-x-auto whitespace-pre-wrap border-t border-slate-100 px-3 py-3 text-xs leading-relaxed text-slate-700">
                  {r.body}
                </pre>
              </details>
            ))}
            {preview.receipts.length > 3 && (
              <p className="text-xs text-slate-500">
                Showing the first 3 of {preview.receipts.length}. All of them use the same wording.
              </p>
            )}
          </div>
        </Card>
      )}

      <Card
        title="Outstanding"
        action={(
          <ForgeExportButton
            subject="the outstanding acknowledgements"
            disabled={due.length === 0}
            onExport={exportDue}
            onError={setError}
          />
        )}
      >
        {due.length === 0 ? (
          <EmptyState>Every gift on record has been acknowledged.</EmptyState>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Donor</th>
                  <th className="py-2 pr-4 font-semibold">Received</th>
                  <th className="py-2 pr-4 text-right font-semibold">Amount</th>
                  <th className="py-2 pr-4 text-right font-semibold">Deductible</th>
                  <th className="py-2 pr-4 font-semibold">Why</th>
                  <th className="py-2 pr-4 font-semibold">Needed by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {due.map((d) => {
                  const why = dueReason(d);
                  return (
                    <tr key={d.donation_id} className="hover:bg-slate-50">
                      <td className="py-2 pr-4 font-medium text-slate-800">{d.donor_name}</td>
                      <td className="whitespace-nowrap py-2 pr-4 text-slate-600">{shortDate(d.received_on)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-slate-700">{moneyExact(d.amount)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-slate-700">
                        {/* The organization does not value donated property, so
                            no deductible figure is shown for a non-cash gift. */}
                        {d.gift_kind === 'in_kind'
                          ? <span className="text-slate-400" title="The donor determines the value of donated property">—</span>
                          : moneyExact(d.deductible_amount)}
                      </td>
                      <td className="py-2 pr-4">
                        <Pill tone={why.tone}>{why.label}</Pill>
                      </td>
                      <td className="whitespace-nowrap py-2 pr-4 text-slate-600">{shortDate(d.acknowledge_by)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        dataTour="forge-ack-issued"
        title={`Issued (${issued.length})`}
        action={(
          <ForgeExportButton
            subject="the issued acknowledgements"
            disabled={issued.length === 0}
            onExport={exportIssued}
            onError={setError}
          />
        )}
      >
        {issued.length === 0 ? (
          <EmptyState>No acknowledgements have been issued yet.</EmptyState>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  {/* The kind under the number, and small row buttons: with the
                      email action the table overflowed the card at 1280px and
                      "Add to Waiting to send" wrapped onto three lines (found
                      clicking, 10 Oct 2026). */}
                  <th className="py-2 pr-4 font-semibold">Number</th>
                  <th className="py-2 pr-4 font-semibold">Donor</th>
                  <th className="py-2 pr-4 text-right font-semibold">Total</th>
                  <th className="py-2 pr-4 text-right font-semibold">Deductible</th>
                  <th className="py-2 pr-4 font-semibold">Issued</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issued.map((r) => (
                  <tr key={r.receipt_id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap py-2 pr-4">
                      <div className="font-mono text-xs text-slate-700">{r.receipt_no}</div>
                      <div className="text-xs text-slate-500">{r.receipt_kind === 'year_end' ? 'Annual statement' : 'Per gift'}</div>
                    </td>
                    <td className="py-2 pr-4 font-medium text-slate-800">{r.donor_name}</td>
                    <td className="py-2 pr-4 text-right tabular-nums text-slate-700">{moneyExact(r.total_amount)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums text-slate-700">
                      {/* "Deductible $0.00" for donated property said the opposite of
                          its wording, which assigns no value (found clicking, 10 Oct 2026). */}
                      {r.has_cash_gift === 0
                        ? <span className="text-slate-400" title="No value is stated for donated property">—</span>
                        : moneyExact(r.deductible_amount)}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4 text-slate-600">
                      {r.issued_at ? new Date(r.issued_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2 pr-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* The email first, left of View and PDF: whatever it shows,
                            and whenever it appears, they stay where they are
                            (Wave 3 verifier, 10 Oct 2026: it slid into PDF's place). */}
                        {(() => {
                          const a = issuedEmailAction({
                            featuresLoaded, emailOn, canWrite, issued: Boolean(r.issued_at),
                            hasAddress: Boolean(r.donor_email), stage: r.email_stage, emailedAt: r.emailed_at,
                          });
                          if (a.kind === 'words') return <span className="whitespace-nowrap text-xs text-slate-500">{a.text}</span>;
                          if (a.kind === 'button') {
                            return (
                              <Button size="sm" onClick={() => queueEmail(r)} disabled={Boolean(queueMsg?.busy && queueMsg.id === r.receipt_id)}>
                                <span className="whitespace-nowrap">Add to Waiting to send</span>
                              </Button>
                            );
                          }
                          return null;
                        })()}
                        <Button size="sm" onClick={() => openReceipt(r.receipt_id)}>View</Button>
                        {/* Only an issued receipt has a PDF: the number on it
                            must be one that was really allocated. */}
                        {r.issued_at && (
                          <Button size="sm" onClick={() => downloadPdf(r, 'row')} disabled={pdfBusy(r.receipt_id)}>
                            {pdfBusy(r.receipt_id) ? 'Preparing…' : 'PDF'}
                          </Button>
                        )}
                      </div>
                      {queueMsg?.id === r.receipt_id && !queueMsg.busy && (
                        <p
                          role={queueMsg.notice.tone === 'error' ? 'alert' : 'status'}
                          className={`mt-1 max-w-xs whitespace-normal text-right text-xs ${queueMsg.notice.tone === 'error' ? 'text-red-600' : queueMsg.notice.tone === 'warn' ? 'text-amber-700' : 'text-slate-600'}`}
                        >
                          {queueMsg.notice.text}
                        </p>
                      )}
                      {pdfNote(r.receipt_id, 'row') && (
                        <p
                          role={pdfNote(r.receipt_id, 'row')?.tone === 'error' ? 'alert' : 'status'}
                          className={`mt-1 max-w-xs whitespace-normal text-right text-xs ${pdfNote(r.receipt_id, 'row')?.tone === 'error' ? 'text-red-600' : 'text-slate-600'}`}
                        >
                          {pdfNote(r.receipt_id, 'row')?.text}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {viewing && (
        <Card
          title={`Acknowledgement ${viewing.receipt_no}`}
          action={(
            <div className="flex items-center gap-2">
              <Button onClick={() => downloadPdf(viewing, 'card')} disabled={pdfBusy(viewing.receipt_id)}>
                {pdfBusy(viewing.receipt_id) ? 'Preparing…' : 'Download PDF'}
              </Button>
              <Button onClick={() => setViewing(null)}>Close</Button>
            </div>
          )}
        >
          {pdfNote(viewing.receipt_id, 'card') && (
            <p
              role={pdfNote(viewing.receipt_id, 'card')?.tone === 'error' ? 'alert' : 'status'}
              className={`mb-3 text-xs ${pdfNote(viewing.receipt_id, 'card')?.tone === 'error' ? 'text-red-600' : 'text-slate-600'}`}
            >
              {pdfNote(viewing.receipt_id, 'card')?.text}
            </p>
          )}
          {/* Exactly what was sent, kept for the audit trail. */}
          <pre className="overflow-x-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
            {viewing.body}
          </pre>
        </Card>
      )}
    </ForgeLayout>
  );
}
