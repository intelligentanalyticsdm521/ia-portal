/**
 * ForgeOutboundQueue — "Waiting to send" on the Acknowledgements screen
 * (HESTIA Phase 3, stream E, scope D18).
 *
 * Nothing goes to a donor until a person here presses Send. An acknowledgement
 * issued while "Email acknowledgements to donors" is on waits in this list
 * with its words and its PDF; a staff member reads it (View), then sends it
 * (Send on its row, or Send checked) or takes it off (Discard). Board and
 * read-only members see the list but no buttons; the API refuses them too.
 *
 * Shown only while the organization has the feature on (the screen asks
 * nothing of the API while it is off). Buttons appear only once the list has
 * loaded, and are held — not hidden — while a send runs, so nothing moves
 * under the cursor. One notice per action, beside where it was pressed:
 * under the row for a row's button, under the card's buttons for the
 * ticked ones. The next action clears it.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  discardOutbound, downloadReceiptPdf, getOutbound, listOutbound, sendOutbound, type OutboundRow,
} from '../../lib/forgeApi';
import { Button, Card, EmptyState, Pill } from './ForgeLayout';
import { downloadBlob } from './forgeCsv';
import { useForgeAccess, useForgeApi, describeError } from './useForge';
import { writeAllowed } from './forgeAccess';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import {
  ackKindWords, discardNotice, keepChecked, noticeHome, queueButtons, sendNotice, type Notice,
} from './forgeEmail';

type Place = 'card' | number;

const toneClass = (t: Notice['tone']) => (t === 'ok' ? 'text-slate-600' : t === 'warn' ? 'text-amber-700' : 'text-red-600');

function NoticeLine({ notice, align = 'left' }: { notice: Notice; align?: 'left' | 'right' }) {
  return (
    <p role={notice.tone === 'ok' ? 'status' : 'alert'}
      className={`mt-2 text-xs ${toneClass(notice.tone)} ${align === 'right' ? 'text-right' : ''}`}>
      {notice.text}
    </p>
  );
}

export function ForgeOutboundQueue({ refreshKey = 0, onChanged }: { refreshKey?: number; onChanged?: () => void }) {
  const { ready, withParams } = useForgeApi();
  const access = useForgeAccess();
  const { features, loaded: featuresLoaded } = useForgeFeatures();
  const on = featuresLoaded && featureOn(features, 'donor_email');

  const [waiting, setWaiting] = useState<OutboundRow[]>([]);
  const [sent, setSent] = useState<OutboundRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ place: Place; notice: Notice } | null>(null);
  const [viewing, setViewing] = useState<OutboundRow | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!ready || !on) return;
    let cancelled = false;
    Promise.all([withParams((p) => listOutbound(p, 'waiting')), withParams((p) => listOutbound(p, 'sent'))])
      .then(([w, s]) => {
        if (cancelled) return;
        setWaiting(w);
        setSent(s.slice(0, 20));
        setChecked((cur) => keepChecked(cur, w));
        setLoaded(true);
        setLoadError(null);
      })
      .catch((err) => { if (!cancelled) setLoadError(describeError(err, 'the emails waiting to send')); console.error(err); });
    return () => { cancelled = true; };
  }, [ready, on, withParams, refreshKey, reload]);

  const names = useMemo(() => new Map(waiting.map((r) => [r.outbound_review_id, r.donor_name || r.to_name || r.to_address])), [waiting]);
  const canWrite = writeAllowed(access);
  const buttons = queueButtons({ loaded, canWrite, busy, checked: checked.size });

  const send = useCallback(async (ids: number[], place: Place) => {
    setNotice(null);
    setBusy(true);
    try {
      const results = await withParams((p) => sendOutbound(p, ids));
      setNotice({ place, notice: sendNotice(results, names) });
      setViewing(null);
      setReload((k) => k + 1);
      /* The Issued list says what happened to each receipt's email. */
      onChanged?.();
    } catch (err) {
      setNotice({ place, notice: { text: describeError(err, 'these emails'), tone: 'error' } });
      console.error(err);
    } finally {
      setBusy(false);
    }
  }, [withParams, names, onChanged]);

  const discard = useCallback(async (ids: number[], place: Place) => {
    setNotice(null);
    setBusy(true);
    try {
      const results = await withParams((p) => discardOutbound(p, ids));
      setNotice({ place, notice: discardNotice(results, names) });
      setViewing(null);
      setReload((k) => k + 1);
      onChanged?.();
    } catch (err) {
      setNotice({ place, notice: { text: describeError(err, 'these emails'), tone: 'error' } });
      console.error(err);
    } finally {
      setBusy(false);
    }
  }, [withParams, names, onChanged]);

  const view = useCallback(async (row: OutboundRow) => {
    setNotice(null);
    if (viewing?.outbound_review_id === row.outbound_review_id) { setViewing(null); return; }
    try {
      setViewing(await withParams((p) => getOutbound(p, row.outbound_review_id)));
    } catch (err) {
      setNotice({ place: row.outbound_review_id, notice: { text: describeError(err, 'this email'), tone: 'error' } });
      console.error(err);
    }
  }, [withParams, viewing]);

  const pdf = useCallback(async (row: OutboundRow) => {
    setNotice(null);
    if (!row.receipt_id || !row.receipt_no) return;
    try {
      const file = await withParams((p) => downloadReceiptPdf(p, row.receipt_id as number, row.receipt_no as string));
      downloadBlob(file.fileName, file.blob);
      setNotice({ place: row.outbound_review_id, notice: { text: `Downloaded ${file.fileName}.`, tone: 'ok' } });
    } catch (err) {
      setNotice({ place: row.outbound_review_id, notice: { text: describeError(err, 'the PDF'), tone: 'error' } });
      console.error(err);
    }
  }, [withParams]);

  if (!on) return null;

  const toggle = (id: number) => setChecked((cur) => {
    const next = new Set(cur);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const home = notice ? noticeHome(notice.place, waiting.map((r) => r.outbound_review_id)) : null;
  const allTicked = waiting.length > 0 && waiting.every((r) => r.stage !== 'waiting' || checked.has(r.outbound_review_id));
  const ids = [...checked];

  return (
    <>
      <Card
        title={loaded ? `Waiting to send (${waiting.length})` : 'Waiting to send'}
        action={buttons.show && waiting.length > 0 ? (
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-2">
              <Button onClick={() => discard(ids, 'card')} disabled={!buttons.discardChecked}>Discard checked</Button>
              <Button variant="primary" onClick={() => send(ids, 'card')} disabled={!buttons.sendChecked}>
                {busy ? 'Sending…' : `Send checked${checked.size ? ` (${checked.size})` : ''}`}
              </Button>
            </div>
            {notice && home === 'card' && <NoticeLine notice={notice.notice} align="right" />}
          </div>
        ) : undefined}
      >
        <p className="mb-3 text-xs text-slate-500">
          Nothing here reaches a donor until someone presses Send. Each email carries the acknowledgement&rsquo;s
          wording and its PDF.
        </p>
        {loadError ? (
          <p role="alert" className="text-sm text-red-600">{loadError}</p>
        ) : !loaded ? (
          <EmptyState>Loading the emails waiting to send…</EmptyState>
        ) : waiting.length === 0 ? (
          <>
            <EmptyState>Nothing is waiting to send.</EmptyState>
            {notice && home === 'card' && <NoticeLine notice={notice.notice} />}
          </>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  {buttons.show && (
                    <th className="py-2 pr-2">
                      <input type="checkbox" aria-label="Tick every email" checked={allTicked} disabled={buttons.rowsDisabled}
                        onChange={() => setChecked(allTicked ? new Set() : new Set(waiting.filter((r) => r.stage === 'waiting').map((r) => r.outbound_review_id)))} />
                    </th>
                  )}
                  {/* The address under the name, not a column of its own: with
                      it, each row's Send sat past the card's right edge at
                      1280px, behind a sideways scroll (found clicking, 10 Oct
                      2026). */}
                  <th className="py-2 pr-4 font-semibold">Donor</th>
                  <th className="py-2 pr-4 font-semibold">Acknowledgement</th>
                  <th className="py-2 pr-4 font-semibold">Added</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {waiting.map((r) => (
                  <tr key={r.outbound_review_id} className="align-top hover:bg-slate-50">
                    {buttons.show && (
                      <td className="py-2 pr-2">
                        <input type="checkbox" aria-label={`Tick the email to ${r.donor_name ?? r.to_address}`}
                          checked={checked.has(r.outbound_review_id)} disabled={buttons.rowsDisabled || r.stage !== 'waiting'}
                          onChange={() => toggle(r.outbound_review_id)} />
                      </td>
                    )}
                    <td className="py-2 pr-4">
                      <div className="font-medium text-slate-800">{r.donor_name ?? r.to_name}</div>
                      <div className="break-all text-xs text-slate-500">{r.to_address}</div>
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4 text-slate-700">
                      <span className="font-mono text-xs">{r.receipt_no}</span> · {ackKindWords(r.receipt_kind)}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4 text-slate-600">
                      {new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {r.stage === 'sending' && <span className="ml-2"><Pill tone="amber">Being sent</Pill></span>}
                    </td>
                    <td className="py-2 pr-4 text-right">
                      {/* flex-wrap: at 1024px the four buttons still pushed Send
                          past the card's edge (clicked 31 Oct, book Test 29.11);
                          wrapping keeps every button in view. */}
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button size="sm" onClick={() => view(r)}>{viewing?.outbound_review_id === r.outbound_review_id ? 'Hide' : 'View'}</Button>
                        <Button size="sm" onClick={() => pdf(r)}>PDF</Button>
                        {buttons.show && (
                          <>
                            <Button size="sm" variant="danger" onClick={() => discard([r.outbound_review_id], r.outbound_review_id)}
                              disabled={buttons.rowsDisabled || r.stage !== 'waiting'}>Discard</Button>
                            <Button size="sm" variant="primary" onClick={() => send([r.outbound_review_id], r.outbound_review_id)}
                              disabled={buttons.rowsDisabled || r.stage !== 'waiting'}>Send</Button>
                          </>
                        )}
                      </div>
                      {r.last_error && !(notice && home === r.outbound_review_id) && (
                        <p className="mt-1 max-w-xs whitespace-normal text-right text-xs text-amber-700">Last try: {r.last_error}</p>
                      )}
                      {notice && home === r.outbound_review_id && <NoticeLine notice={notice.notice} align="right" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {viewing && (
          <div className="mt-4 rounded-lg border border-slate-200">
            <div className="border-b border-slate-100 px-3 py-2 text-sm">
              <div><span className="text-slate-500">To:</span> {viewing.to_name ? `${viewing.to_name} <${viewing.to_address}>` : viewing.to_address}</div>
              <div><span className="text-slate-500">Subject:</span> {viewing.subject}</div>
              <div><span className="text-slate-500">Attached:</span> {viewing.attachment_name ?? 'the acknowledgement as a PDF'}</div>
            </div>
            {/* Exactly what goes, word for word. */}
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap px-3 py-3 text-xs leading-relaxed text-slate-700">{viewing.body_text}</pre>
          </div>
        )}
      </Card>

      {loaded && sent.length > 0 && (
        <Card title="Recently sent">
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Donor</th>
                  <th className="py-2 pr-4 font-semibold">Acknowledgement</th>
                  <th className="py-2 pr-4 font-semibold">Sent by</th>
                  <th className="py-2 pr-4 font-semibold">What happened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sent.map((r) => (
                  <tr key={r.outbound_review_id} className="align-top">
                    <td className="py-2 pr-4">
                      <div className="font-medium text-slate-800">{r.donor_name ?? r.to_name}</div>
                      <div className="break-all text-xs text-slate-500">{r.to_address}</div>
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4 font-mono text-xs text-slate-700">{r.receipt_no}</td>
                    <td className="py-2 pr-4 text-slate-600">{r.sent_by}</td>
                    <td className="py-2 pr-4 text-slate-700">{r.mail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

export default ForgeOutboundQueue;
