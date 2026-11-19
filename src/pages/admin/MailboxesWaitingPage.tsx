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
 *
 * 17 Nov 2026 (state M of knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html, approved; scope
 * SCOPE_COLD_SENDER_DO_IT_IN_THE_PORTAL_2026-11-17 section 8): COLD SENDER rows too. A cold sending domain
 * waiting for email to be turned on in Hostinger was told to nobody (IA's own sat 15 days). It now has a row
 * here: the domain with "Cold sender: 3 mailboxes (Authority)", Waiting since (and how long, and its support
 * ticket once it is past one business day), the one step, and "Done, check now", which runs the server's
 * check for that one business (it never buys) and says what it found. The Waiting since column is new for
 * every row.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Mail } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { coldCheckWords, isColdSender, staffRetryWords, waitingSinceWords, useMailboxesApi, type MailboxesApi, type WaitingMailbox } from '../../lib/mailboxesApi';

export default function MailboxesWaitingPage() {
  const api = useMailboxesApi();
  return <MailboxesWaitingScreen api={api} />;
}

export function MailboxesWaitingScreen({ api, now }: { api: Pick<MailboxesApi, 'waiting' | 'staffRetry' | 'coldCheck'>; now?: () => Date }) {
  const [rows, setRows] = useState<WaitingMailbox[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | string | null>(null);
  const [said, setSaid] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setRows(await api.waiting()); setError(null); } catch (e) { setError((e as Error).message); }
  }, [api]);
  useEffect(() => { void load(); }, [load]);

  const retry = async (r: WaitingMailbox) => {
    setBusy(r.id);
    try {
      const out = await api.staffRetry(Number(r.id));
      setSaid((s) => ({ ...s, [r.id]: staffRetryWords(out) }));
      // A finished mailbox leaves the list, so what Try again said shows above it.
      if (out.status === 'active') { setDone(`${r.address}: ${staffRetryWords(out)}`); await load(); }
    } catch (e) {
      setSaid((s) => ({ ...s, [r.id]: (e as Error).message }));
    } finally { setBusy(null); }
  };

  // "Done, check now" on a cold sender row: the server's check for that one business. It never buys.
  const check = async (r: WaitingMailbox) => {
    setBusy(r.id);
    try {
      const out = await api.coldCheck(String(r.id));
      const words = coldCheckWords(out, now ? now() : new Date());
      setSaid((s) => ({ ...s, [r.id]: words }));
      // A domain whose mailboxes are made leaves the list, so what the check said shows above it.
      if (out.status === 'active') { setDone(`${r.address}: ${out.message}`); }
      await load();
    } catch (e) {
      setSaid((s) => ({ ...s, [r.id]: (e as Error).message }));
    } finally { setBusy(null); }
  };

  const btn = 'rounded-md border border-[#E64A28] bg-[#E64A28] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60';
  const at = now ? now() : new Date();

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
                <th className="px-3 py-2 font-semibold">Waiting since</th>
                <th className="px-3 py-2 font-semibold">What {BRAND.platformShortName} does in hPanel</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-4 text-gray-500">Nothing waiting: every mailbox asked for is made.</td></tr>}
              {rows.map((r) => {
                const cold = isColdSender(r);
                const since = waitingSinceWords(r, at);
                return (
                  <tr key={r.id} className="border-t align-top" data-testid={cold ? 'cold-sender-waiting-row' : 'mailbox-waiting-row'}>
                    <td className="px-3 py-2 font-medium">{r.business || r.business_id}</td>
                    <td className="px-3 py-2">
                      {cold ? <b>{r.address}</b> : r.address}
                      {cold && r.label && <div className="text-xs text-gray-500">{r.label}</div>}
                    </td>
                    <td className="px-3 py-2">
                      {since.when}
                      {since.note && <div className={`text-xs ${r.stuck ? 'text-amber-800' : 'text-gray-500'}`}>{since.note}</div>}
                    </td>
                    <td className="px-3 py-2">
                      {r.step}
                      {!cold && said[r.id] && <div className="mt-1 text-xs text-gray-600" role="status">{said[r.id]}</div>}
                    </td>
                    <td className="px-3 py-2">
                      {cold ? (
                        <>
                          <button type="button" className={btn} disabled={busy === r.id} onClick={() => void check(r)}>Done, check now</button>
                          {said[r.id] && <div className="mt-1.5 text-xs text-gray-500" role="status">{said[r.id]}</div>}
                        </>
                      ) : (
                        <button type="button" className={btn} disabled={busy === r.id} onClick={() => void retry(r)}>Try again</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-gray-500">
        Why a person: Hostinger's API makes mailboxes inside an email order, but it cannot attach a domain to an order or add seats, and
        buying the email plan is a purchase our code never makes. "Try again" finishes the mailbox once the step is done. A cold sender's
        "Done, check now" makes its sending mailboxes once email is on for its domain.
      </p>
    </div>
  );
}
