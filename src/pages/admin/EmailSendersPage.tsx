/**
 * pages/admin/EmailSendersPage.tsx - "Email senders" (IDA staff), screens 4 and 5 of
 * knowledge-base/walks/MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10.html (item 5.6), built 16 Nov
 * 2026 for the AWS switch (PLAN_IDA_WORK row 11.1) with the mockup's Recommended answers.
 *
 * Where: Platform admin > Email senders (/app/admin/email-senders, founder only, a Platform admin
 * tile beside Free websites; LUMEN /api/v1/email/admin/senders refuses non-staff on its own).
 *
 * Screen 4, the list: Paused (n) | Watch list (n). Business, Status (Paused / Paused by IDA /
 * Near the limit), Why (the measure, its rate and its limit), Sends (7 days), Since, Review.
 * Screen 5, one business (/app/admin/email-senders/:tenantId): its standing, bounced and spam
 * complaints since the window started, its limits (from the plan, or Set different limits),
 * "Why sending is turned back on (goes on the record)" with Turn sending back on and Keep paused
 * (an active business gets "Why sending is paused" and Pause marketing instead), and History.
 * Every action asks for a note, kept with the staff member's name. The numbers are the send
 * guard's own (iadm-webhooks send-guard.js), so this page and the send cannot disagree.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, MailWarning } from 'lucide-react';
import { useSparkApi } from '../../hooks/useSparkApi';
import { apiErrorMessage } from '../../lib/apiErrorMessage';
import {
  auditWords, num, pctWords, planShort, senderStatusWords, senderWhyWords, whenWords,
  type SenderListRow, type SendingHealth,
} from '../../lib/emailSending';

const BASE = '/app/admin/email-senders';
const btn = 'rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-60';
const primary = 'rounded-md border border-[#1D9E75] bg-[#1D9E75] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60';
const danger = 'rounded-md border border-[#B42318] bg-[#B42318] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60';

const PILL: Record<string, string> = {
  Paused: 'bg-[#FDECEA] text-[#B42318]',
  'Paused by IDA': 'bg-[#FDECEA] text-[#B42318]',
  'Near the limit': 'bg-[#FFF4D6] text-[#8A5A00]',
  'Marketing paused': 'bg-[#FDECEA] text-[#B42318]',
  'Sending normally': 'bg-[#DDF3EB] text-[#1D9E75]',
};

function Pill({ words }: { words: string }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${PILL[words] || PILL['Near the limit']}`}>{words}</span>;
}

export default function EmailSendersPage() {
  const { tenantId } = useParams<{ tenantId?: string }>();
  return tenantId ? <OneSender tenantId={tenantId} /> : <SenderList />;
}

/* ── screen 4: the list ───────────────────────────────────────────────────── */

function SenderList() {
  const { get, ready } = useSparkApi();
  const [tab, setTab] = useState<'paused' | 'watch'>('paused');
  const [rows, setRows] = useState<SenderListRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    try {
      // The watch list holds the paused ones too (paused, or warned this week); the two
      // counts come from the one answer.
      const r = await get<{ data: SenderListRow[] }>('/api/v1/email/admin/senders?status=watch');
      setRows(r?.data || []); setError(null);
    } catch (e) { setError(apiErrorMessage(e)); }
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);

  const paused = useMemo(() => (rows || []).filter((r) => r.status === 'paused'), [rows]);
  const watch = useMemo(() => (rows || []).filter((r) => r.status !== 'paused'), [rows]);
  const shown = tab === 'paused' ? paused : watch;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6" data-testid="email-senders">
      <Link to="/app/admin" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"><ChevronLeft className="h-3.5 w-3.5" />Platform admin</Link>
      <div className="rounded-lg border bg-white p-5" data-tour="email-senders-header">
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><MailWarning className="h-5 w-5 text-[#EF6C33]" />Email senders</h1>
        <p className="mt-1 text-sm text-gray-500">Businesses whose marketing email is paused for bounces or spam complaints, and the ones close to the limit. Invoices, receipts, booking and sign-in emails are never paused.</p>
      </div>
      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {!rows && !error && <div className="text-sm text-gray-500">Loading...</div>}
      {rows && (
        <div className="rounded-lg border bg-white" data-tour="email-senders-table">
          <div className="flex gap-2 border-b p-3" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'paused'} onClick={() => setTab('paused')} className={tab === 'paused' ? primary : btn}>Paused ({paused.length})</button>
            <button type="button" role="tab" aria-selected={tab === 'watch'} onClick={() => setTab('watch')} className={tab === 'watch' ? primary : btn}>Watch list ({watch.length})</button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" data-testid="email-senders-table">
              <thead className="text-left text-gray-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Business</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Why</th>
                  <th className="px-3 py-2 font-semibold">Sends (7 days)</th>
                  <th className="px-3 py-2 font-semibold">Since</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 && (
                  <tr><td colSpan={6} className="px-3 py-4 text-gray-500">{tab === 'paused' ? 'No business has its marketing email paused.' : 'No business is close to the limit this week.'}</td></tr>
                )}
                {shown.map((r) => (
                  <tr key={r.tenant_id} className="border-t align-top" data-testid="email-sender-row">
                    <td className="px-3 py-2 font-medium">{r.business_name || r.tenant_id}</td>
                    <td className="px-3 py-2"><Pill words={senderStatusWords(r)} /></td>
                    <td className="px-3 py-2">{senderWhyWords(r)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{num(r.window?.sends ?? r.pause_window_sends ?? 0)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{whenWords(r.status === 'paused' ? r.paused_at : r.warned_at, r.status === 'paused')}</td>
                    <td className="px-3 py-2"><Link to={`${BASE}/${r.tenant_id}`} className={btn}>Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── screen 5: one business ───────────────────────────────────────────────── */

function OneSender({ tenantId }: { tenantId: string }) {
  const { get, post, ready } = useSparkApi();
  const navigate = useNavigate();
  const [h, setH] = useState<SendingHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [capsOpen, setCapsOpen] = useState(false);
  const [daily, setDaily] = useState('');
  const [hourly, setHourly] = useState('');
  const [capsNote, setCapsNote] = useState('');

  const load = useCallback(async () => {
    if (!ready) return;
    try {
      const r = await get<{ data: SendingHealth }>(`/api/v1/email/admin/senders/${encodeURIComponent(tenantId)}`);
      setH(r?.data || null); setError(null);
    } catch (e) { setError(apiErrorMessage(e)); }
  }, [get, ready, tenantId]);
  useEffect(() => { load(); }, [load]);

  async function act(path: string, body: Record<string, unknown>, words: string) {
    setBusy(true); setError(null); setDone(null);
    try {
      await post(`/api/v1/email/admin/senders/${encodeURIComponent(tenantId)}/${path}`, body);
      setDone(words); setNote(''); setCapsOpen(false); setCapsNote('');
      await load();
    } catch (e) { setError(apiErrorMessage(e)); }
    finally { setBusy(false); }
  }

  const name = h?.business_name || tenantId;
  const paused = h?.status === 'paused';
  const w = h?.window;

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6" data-testid="email-sender-one">
      <Link to={BASE} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"><ChevronLeft className="h-3.5 w-3.5" />Email senders</Link>
      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {done && <div role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800">{done}</div>}
      {!h && !error && <div className="text-sm text-gray-500">Loading...</div>}
      {h && w && (
        <>
          <div className="rounded-lg border bg-white p-5 space-y-4" data-tour="email-sender-standing">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold">{name}</h1>
              <Pill words={paused ? (h.pause_metric === 'staff' ? 'Paused by IDA' : 'Marketing paused') : 'Sending normally'} />
              {h.mode !== 'enforce' && <span className="text-xs text-gray-500">This business's email is not on Amazon yet: its limits are counted, not enforced.</span>}
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold uppercase text-gray-500">Bounced since {whenWords(w.since, false)}</dt>
                <dd className="mt-0.5 font-semibold">{num(w.bounces)} of {num(w.sends)} ({pctWords(w.bounce_rate)})</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-gray-500">Spam complaints</dt>
                <dd className="mt-0.5 font-semibold">{num(w.complaints)} ({pctWords(w.complaint_rate)})</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-gray-500">Limits ({planShort(h.plan)})</dt>
                <dd className="mt-0.5 font-semibold">{num(h.caps.daily)} a day, {num(h.caps.hourly)} an hour</dd>
                <dd className="text-xs text-gray-500">
                  {h.caps.source === 'ida_override' ? 'Set by IDA.' : 'From the plan.'}{' '}
                  <button type="button" className="font-semibold text-[#EF6C33] underline" onClick={() => { setCapsOpen((v) => !v); setDaily(String(h.caps.daily_override || '')); setHourly(String(h.caps.hourly_override || '')); }}>Set different limits</button>
                </dd>
              </div>
            </dl>
            {capsOpen && (
              <div className="rounded border bg-gray-50 p-3 space-y-2" data-testid="email-sender-caps">
                <div className="flex flex-wrap gap-2">
                  <label className="text-sm">A day <input aria-label="Emails a day" inputMode="numeric" value={daily} onChange={(e) => setDaily(e.target.value.replace(/[^0-9]/g, ''))} className="ml-1 w-28 rounded-md border border-gray-300 px-2 py-1 text-sm" /></label>
                  <label className="text-sm">An hour <input aria-label="Emails an hour" inputMode="numeric" value={hourly} onChange={(e) => setHourly(e.target.value.replace(/[^0-9]/g, ''))} className="ml-1 w-28 rounded-md border border-gray-300 px-2 py-1 text-sm" /></label>
                </div>
                <p className="text-xs text-gray-500">Leave a box empty to use the plan's limit. An hour can never be more than a day.</p>
                <input aria-label="Why (goes on the record)" placeholder="Why (goes on the record)" value={capsNote} onChange={(e) => setCapsNote(e.target.value)} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
                <div className="flex gap-2">
                  <button type="button" className={primary} disabled={busy}
                    onClick={() => act('caps', { daily: daily ? Number(daily) : null, hourly: hourly ? Number(hourly) : null, note: capsNote.trim() }, `Limits saved for ${name}.`)}>Save limits</button>
                  <button type="button" className={btn} onClick={() => setCapsOpen(false)}>Cancel</button>
                </div>
              </div>
            )}
            <div data-tour="email-sender-decide">
              <label htmlFor="email-sender-note" className="block text-sm font-semibold text-gray-900">
                {paused ? 'Why sending is turned back on (goes on the record)' : 'Why sending is paused (goes on the record)'}
              </label>
              <textarea id="email-sender-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
              <div className="mt-2 flex flex-wrap gap-2">
                {paused ? (
                  <>
                    <button type="button" className={primary} disabled={busy || note.trim().length < 3}
                      onClick={() => act('resume', { note: note.trim() }, `Sending is back on for ${name}. The owner is told.`)}>Turn sending back on</button>
                    <button type="button" className={btn} disabled={busy} onClick={() => navigate(BASE)}>Keep paused</button>
                  </>
                ) : (
                  <button type="button" className={danger} disabled={busy || note.trim().length < 3}
                    onClick={() => act('pause', { note: note.trim() }, `Marketing email is paused for ${name}.`)}>Pause marketing</button>
                )}
              </div>
              <p className="mt-2 text-xs text-gray-500">The bounce and complaint count starts again from the moment sending is turned back on.</p>
            </div>
          </div>

          <div className="rounded-lg border bg-white p-5" data-tour="email-sender-history">
            <h2 className="text-lg font-semibold">History</h2>
            <div className="overflow-x-auto">
              <table className="mt-2 min-w-full text-sm">
                <thead className="text-left text-gray-500">
                  <tr><th className="px-3 py-2 font-semibold">When</th><th className="px-3 py-2 font-semibold">What</th><th className="px-3 py-2 font-semibold">Who</th><th className="px-3 py-2 font-semibold">Why</th></tr>
                </thead>
                <tbody>
                  {(!h.audit || h.audit.length === 0) && <tr><td colSpan={4} className="px-3 py-3 text-gray-500">Nothing yet.</td></tr>}
                  {(h.audit || []).map((a) => {
                    const words = auditWords(a);
                    return (
                      <tr key={a.audit_id} className="border-t align-top">
                        <td className="px-3 py-2 whitespace-nowrap">{whenWords(a.created_at)}</td>
                        <td className="px-3 py-2">{words.what}</td>
                        <td className="px-3 py-2">{words.who}</td>
                        <td className="px-3 py-2">{words.why}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
