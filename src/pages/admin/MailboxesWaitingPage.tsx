/**
 * pages/admin/MailboxesWaitingPage.tsx - "IDA staff: mailboxes waiting for a Hostinger step" (screen 4
 * of knowledge-base/walks/MOCKUP_BUSINESS_MAILBOXES_2026-11-10.html, built 16 Nov 2026 on its
 * Recommended answers; PLAN_IDA_WORK item 7.7).
 *
 * Where: Platform Admin > Mailboxes waiting (/app/admin/mailboxes-waiting, founder only, like Free
 * websites; arion-api /admin/mailboxes/* refuses non-founders on its own). One row per business mailbox
 * that waits on a person: Business, Mailbox, What IA does in hPanel (the platform's short name, from the
 * brand file), Try again. Try again finishes the
 * mailbox once the hPanel step is done; its password is never shown here (the owner sets one with New
 * password on their Mailboxes page). Staff only, so it may name Hostinger and hPanel.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Mail } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { staffRetryWords, useMailboxesApi, type MailboxesApi, type WaitingMailbox } from '../../lib/mailboxesApi';

export default function MailboxesWaitingPage() {
  const api = useMailboxesApi();
  return <MailboxesWaitingScreen api={api} />;
}

export function MailboxesWaitingScreen({ api }: { api: Pick<MailboxesApi, 'waiting' | 'staffRetry'> }) {
  const [rows, setRows] = useState<WaitingMailbox[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [said, setSaid] = useState<Record<number, string>>({});
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setRows(await api.waiting()); setError(null); } catch (e) { setError((e as Error).message); }
  }, [api]);
  useEffect(() => { void load(); }, [load]);

  const retry = async (r: WaitingMailbox) => {
    setBusy(r.id);
    try {
      const out = await api.staffRetry(r.id);
      setSaid((s) => ({ ...s, [r.id]: staffRetryWords(out) }));
      // A finished mailbox leaves the list, so what Try again said shows above it.
      if (out.status === 'active') { setDone(`${r.address}: ${staffRetryWords(out)}`); await load(); }
    } catch (e) {
      setSaid((s) => ({ ...s, [r.id]: (e as Error).message }));
    } finally { setBusy(null); }
  };

  const btn = 'rounded-md border border-[#E64A28] bg-[#E64A28] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60';

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6" data-testid="mailboxes-waiting">
      <Link to="/app/admin" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"><ChevronLeft className="h-3.5 w-3.5" />Platform admin</Link>
      <div className="rounded-lg border bg-white p-5">
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><Mail className="h-5 w-5 text-[#EF6C33]" />Mailboxes waiting</h1>
        <p className="mt-1 text-sm text-gray-500">IDA staff: mailboxes waiting for a Hostinger step.</p>
      </div>
      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {done && <div role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800" data-testid="mailboxes-waiting-done">{done}</div>}
      {!rows && !error && <div className="text-sm text-gray-500">Loading...</div>}
      {rows && (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="min-w-full text-sm" data-testid="mailboxes-waiting-table">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="px-3 py-2 font-semibold">Business</th>
                <th className="px-3 py-2 font-semibold">Mailbox</th>
                <th className="px-3 py-2 font-semibold">What {BRAND.platformShortName} does in hPanel</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-4 text-gray-500">Nothing waiting: every mailbox asked for is made.</td></tr>}
              {rows.map((r) => (
                <tr key={r.id} className="border-t align-top" data-testid="mailbox-waiting-row">
                  <td className="px-3 py-2 font-medium">{r.business || r.business_id}</td>
                  <td className="px-3 py-2">{r.address}</td>
                  <td className="px-3 py-2">
                    {r.step}
                    {said[r.id] && <div className="mt-1 text-xs text-gray-600" role="status">{said[r.id]}</div>}
                  </td>
                  <td className="px-3 py-2"><button type="button" className={btn} disabled={busy === r.id} onClick={() => void retry(r)}>Try again</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-gray-500">
        Why a person: Hostinger's API makes mailboxes inside an email order, but it cannot attach a domain to an order or add seats, and
        buying the email plan is a purchase our code never makes. "Try again" finishes the mailbox once the step is done.
      </p>
    </div>
  );
}
