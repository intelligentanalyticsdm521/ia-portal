/**
 * pages/admin/FreeWebsitesPage.tsx - "Free websites review (IDA staff)" (screen 4 of
 * knowledge-base/walks/MOCKUP_FREE_SITES_2026-11-10.html, approved by Brandon 16 Nov 2026).
 *
 * Where: Founder > Free websites (/app/admin/free-websites, founder only, like the spam monitor;
 * arion-api /admin/free-sites/* refuses non-founders on its own). One row per free website a
 * person should look at, built from the mockup's table: Website, Why, When, State, Reports, and
 * the row's buttons:
 *   reported      Take down, Dismiss
 *   flagged       Take down, Looks fine   (the scan flagged a page that went live)
 *   held          See the page            (the scan held a publish: not published)
 *   resting       (none)                  (no visits and no sign-in for 90 days)
 *   taken down    Put back
 * Take down asks for a reason (kept on the site's history with your name; the owner is emailed).
 * Put back asks for a note. Below the table: the list of bad hosts the scan blocks links to (add a
 * host). A person always decides (Brandon 16 Nov 2026): nothing here happens by itself.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Globe } from 'lucide-react';
import { useSiteOps, type FreeBadHost, type FreeReviewList, type FreeReviewRow, type FreeSiteDetail } from '../../arion/sites/siteOpsApi';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "10 Nov 9:14 PM" (or "1 Nov" when the time does not matter), in the viewer's own clock. Pure. */
/** The line after Take down. Says the owner was emailed only when arion-api says the email went (ownerEmailed), never on its own. */
export function takenDownWords(where: string, out: unknown): string {
  return (out as { ownerEmailed?: boolean } | null)?.ownerEmailed
    ? `${where} is taken down. Its owner was emailed.`
    : `${where} is taken down. The email to its owner did not go out: tell them yourself.`;
}

export function whenWords(iso: string | null | undefined, withTime = true): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (!withTime) return day;
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${((h + 11) % 12) + 1}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

const PILL: Record<string, { words: string; cls: string }> = {
  active: { words: 'Live', cls: 'bg-[#DDF3EB] text-[#1D9E75]' },
  not_published: { words: 'Not published', cls: 'bg-[#FDECEA] text-[#B42318]' },
  sleeping: { words: 'Resting', cls: 'bg-[#FFF4D6] text-[#8A5A00]' },
  taken_down: { words: 'Taken down', cls: 'bg-[#FDECEA] text-[#B42318]' },
};

type Ask = { row: FreeReviewRow; kind: 'take_down' | 'put_back' } | null;

export default function FreeWebsitesPage() {
  const ops = useSiteOps();
  const [list, setList] = useState<FreeReviewList | null>(null);
  const [hosts, setHosts] = useState<FreeBadHost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const [askText, setAskText] = useState('');
  const [detail, setDetail] = useState<{ siteId: string; data: FreeSiteDetail | null } | null>(null);
  const [newHost, setNewHost] = useState('');
  const [newHostWhy, setNewHostWhy] = useState('');

  const load = useCallback(async () => {
    try {
      const [l, h] = await Promise.all([ops.freeReview(), ops.freeBadHosts()]);
      setList(l); setHosts(h); setError(null);
    } catch (e) { setError((e as Error).message); }
  }, [ops]);
  useEffect(() => { load(); }, [load]);

  const address = (r: FreeReviewRow) => (r.label ? `${r.label}.${list?.domain || 'idasites.com'}` : 'No address yet');

  async function act(key: string, fn: () => Promise<unknown>, words: string | ((out: unknown) => string)) {
    setBusy(key); setError(null); setDone(null);
    try { const out = await fn(); setDone(typeof words === 'function' ? words(out) : words); setAsk(null); setAskText(''); await load(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(null); }
  }

  async function seePage(r: FreeReviewRow) {
    if (detail?.siteId === r.siteId) { setDetail(null); return; }
    setDetail({ siteId: r.siteId, data: null });
    try { setDetail({ siteId: r.siteId, data: await ops.freeSite(r.siteId) }); }
    catch (e) { setError((e as Error).message); setDetail(null); }
  }

  const btn = 'rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-60';
  const danger = 'rounded-md border border-[#B42318] bg-[#B42318] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60';

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6" data-testid="free-websites">
      <Link to="/app/admin" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"><ChevronLeft className="h-3.5 w-3.5" />Platform admin</Link>
      <div className="rounded-lg border bg-white p-5" data-tour="free-websites-header">
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><Globe className="h-5 w-5 text-[#EF6C33]" />Free websites</h1>
        <p className="mt-1 text-sm text-gray-500">Reported, flagged, held, resting and taken-down free websites. A person always decides: nothing is taken down by itself.</p>
      </div>
      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {done && <div role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800">{done}</div>}
      {!list && !error && <div className="text-sm text-gray-500">Loading...</div>}

      {list && (
        <div className="overflow-x-auto rounded-lg border bg-white" data-tour="free-websites-table">
          <table className="min-w-full text-sm" data-testid="free-websites-table">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="px-3 py-2 font-semibold">Website</th>
                <th className="px-3 py-2 font-semibold">Why</th>
                <th className="px-3 py-2 font-semibold">When</th>
                <th className="px-3 py-2 font-semibold">State</th>
                <th className="px-3 py-2 font-semibold">Reports</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {list.rows.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-gray-500">Nothing to look at: no free website is reported, flagged, held, resting or taken down.</td></tr>}
              {list.rows.map((r) => {
                const pill = PILL[r.state] || PILL.active;
                const asking = ask?.row.siteId === r.siteId ? ask : null;
                return (
                  <FragmentRow key={r.siteId}>
                    <tr className="border-t align-top" data-testid={`free-row-${r.action}`}>
                      <td className="px-3 py-2 font-medium">
                        {r.label && r.state !== 'not_published'
                          ? <a href={`https://${address(r)}/`} target="_blank" rel="noopener noreferrer" className="underline decoration-gray-300 hover:decoration-gray-700">{address(r)}</a>
                          : address(r)}
                      </td>
                      <td className="px-3 py-2">{r.why}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{whenWords(r.at, r.action !== 'resting')}</td>
                      <td className="px-3 py-2"><span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${pill.cls}`}>{pill.words}</span></td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.openReports > 0 ? `${r.openReports} open` : '0'}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-2" data-tour={`free-websites-actions-${r.action}`}>
                          {(r.action === 'report' || r.action === 'flagged') && (
                            <button type="button" className={danger} disabled={!!busy} onClick={() => { setAsk({ row: r, kind: 'take_down' }); setAskText(''); }}>Take down</button>
                          )}
                          {r.action === 'report' && r.reportId && (
                            <button type="button" className={btn} disabled={!!busy} onClick={() => act(`dismiss-${r.siteId}`, () => ops.freeDismiss(r.reportId as string), `Reports about ${address(r)} dismissed.`)}>Dismiss</button>
                          )}
                          {r.action === 'flagged' && (
                            <button type="button" className={btn} disabled={!!busy} onClick={() => act(`fine-${r.siteId}`, () => ops.freeLooksFine(r.siteId), `${address(r)} is off the list.`)}>Looks fine</button>
                          )}
                          {r.action === 'held' && (
                            <button type="button" className={btn} onClick={() => seePage(r)}>See the page</button>
                          )}
                          {r.action === 'taken_down' && (
                            <button type="button" className={btn} disabled={!!busy} onClick={() => { setAsk({ row: r, kind: 'put_back' }); setAskText(''); }}>Put back</button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {asking && (
                      <tr className="bg-gray-50" data-testid="free-ask">
                        <td colSpan={6} className="px-3 py-3">
                          <label htmlFor="free-ask-text" className="block text-sm font-semibold text-gray-900">
                            {asking.kind === 'take_down' ? `Why is ${address(r)} taken down?` : `Why is ${address(r)} put back?`}
                          </label>
                          <p className="text-xs text-gray-500">{asking.kind === 'take_down' ? 'Kept on the site\'s history with your name. The owner is emailed that it was taken offline.' : 'Kept on the site\'s history with your name. Its last published version goes back up.'}</p>
                          <textarea id="free-ask-text" rows={2} value={askText} onChange={(e) => setAskText(e.target.value)} className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button type="button" className={asking.kind === 'take_down' ? danger : btn} disabled={!!busy || askText.trim().length < 3}
                              onClick={() => (asking.kind === 'take_down'
                                ? act(`down-${r.siteId}`, () => ops.freeTakeDown(r.siteId, askText.trim()), (out) => takenDownWords(address(r), out))
                                : act(`back-${r.siteId}`, () => ops.freePutBack(r.siteId, askText.trim()), `${address(r)} is back up.`))}>
                              {busy ? 'Working...' : asking.kind === 'take_down' ? 'Take down' : 'Put back'}
                            </button>
                            <button type="button" className={btn} onClick={() => setAsk(null)}>Cancel</button>
                          </div>
                        </td>
                      </tr>
                    )}
                    {detail?.siteId === r.siteId && (
                      <tr className="bg-gray-50" data-testid="free-detail">
                        <td colSpan={6} className="px-3 py-3">
                          {!detail.data ? <span className="text-gray-500">Loading...</span> : (
                            <ul className="space-y-1">
                              {detail.data.events.map((e) => (
                                <li key={e.id}><span className="text-gray-500">{whenWords(e.at)}</span> {e.kind.replace(/_/g, ' ')}{e.reason ? `: ${e.reason}` : ''}{e.by ? ` (${e.by})` : ''}</li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    )}
                  </FragmentRow>
                );
              })}
            </tbody>
          </table>
          <p className="px-3 pb-3 pt-2 text-xs text-gray-500">Take down asks for a reason (kept on the site's history with your name). Put back asks for a note.</p>
        </div>
      )}

      <div className="rounded-lg border bg-white p-5 space-y-3" data-tour="free-websites-bad-hosts">
        <h2 className="text-lg font-semibold">Bad hosts</h2>
        <p className="text-sm text-gray-500">A free website cannot link to these. The scan holds a page that does.</p>
        <form className="flex flex-col sm:flex-row gap-2" onSubmit={(e) => { e.preventDefault(); if (newHost.trim()) act('host', () => ops.freeAddBadHost(newHost.trim(), newHostWhy.trim()), `${newHost.trim()} added.`).then(() => { setNewHost(''); setNewHostWhy(''); }); }}>
          <input aria-label="Host" placeholder="bad-example.com" value={newHost} onChange={(e) => setNewHost(e.target.value)} className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm" />
          <input aria-label="Why (optional)" placeholder="Why (optional)" value={newHostWhy} onChange={(e) => setNewHostWhy(e.target.value)} className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm" />
          <button type="submit" className={btn} disabled={!!busy || !newHost.trim()}>Add a host</button>
        </form>
        {hosts && hosts.length === 0 && <p className="text-sm text-gray-500">No hosts on the list yet.</p>}
        {hosts && hosts.length > 0 && (
          <ul className="divide-y text-sm">
            {hosts.map((h) => <li key={h.host} className="py-1.5"><span className="font-medium">{h.host}</span>{h.reason ? <span className="text-gray-500">: {h.reason}</span> : null}<span className="text-xs text-gray-400"> {h.added_by ? `added by ${h.added_by}` : ''} {whenWords(h.added_at, false)}</span></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
