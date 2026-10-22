/**
 * ARION SEO > Redirects & 404s (SCOPE_ARION_REDESIGN step 5, piece 6, in place
 * of Rank Math's redirects and 404 monitor). arion-api /arion/sites/:id/seo-redirects.
 *
 *   Pages people could not find   every address someone asked for that the
 *                                 website does not have (its 404 page tells
 *                                 us), most asked first, with "Redirect it".
 *   Redirects                     old address -> new address, 301 or 302:
 *                                 the owner's, and the ones made by themselves
 *                                 when a post's, landing page's, category's or
 *                                 tag's address changed.
 *
 * A change reaches the website at the next publish (the bar on Website > Pages).
 */
import { useCallback, useEffect, useState } from 'react';
import { useArionContext } from '../../useArionContext';
import { Card, Loading, EmptyPanel } from '../../components/Ui';
import { useSiteOps } from '../../sites/siteOpsApi';

interface Redirect { redirectId: string; from: string; to: string; code: 301 | 302; source: 'manual' | 'auto' | '404'; updatedAt: string }
interface NotFound { path: string; hits: number; firstAt: string; lastAt: string; referrer: string | null }

const small: React.CSSProperties = { fontSize: 13, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', minHeight: 36, color: 'var(--text-primary, #0B1C24)' };
const field: React.CSSProperties = { fontSize: 14, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border, #CBD5E1)', minHeight: 40, background: 'var(--surface, #fff)', color: 'var(--text-primary, #0B1C24)' };
const SOURCE_WORDS: Record<Redirect['source'], string> = { manual: 'Added by you', auto: 'Made when an address changed', '404': 'From a page people could not find' };
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function Note({ tone, children, onClose }: { tone: 'good' | 'bad'; children: React.ReactNode; onClose?: () => void }) {
  const good = tone === 'good';
  return (
    <div role={good ? 'status' : 'alert'} style={{ background: good ? '#DCFCE7' : '#FEE2E2', color: good ? '#166534' : '#991B1B', border: `1px solid ${good ? '#86EFAC' : '#FCA5A5'}`, borderRadius: 8, padding: '10px 12px', margin: '0 0 12px', fontSize: 13, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
      <span>{children}</span>
      {onClose && <button type="button" aria-label="Close" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 16 }}>×</button>}
    </div>
  );
}

export function SeoRedirects() {
  const { selectedSite, activeSiteId, loading } = useArionContext();
  const ops = useSiteOps();
  const siteId = String(activeSiteId || (selectedSite as any)?.siteId || (selectedSite as any)?.id || '');
  const base = `/arion/sites/${encodeURIComponent(siteId)}/seo-redirects`;
  const [data, setData] = useState<{ redirects: Redirect[]; notFound: NotFound[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [code, setCode] = useState<301 | 302>(301);
  const [fromNotFound, setFromNotFound] = useState(false);
  const [editing, setEditing] = useState<Redirect | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!siteId) return;
    try { setData((await ops.request<{ data: { redirects: Redirect[]; notFound: NotFound[] } }>(base)).data); setError(null); } catch (e) { setError((e as Error).message); }
  }, [ops, base, siteId]);
  useEffect(() => { setData(null); void load(); }, [load]);

  const reset = () => { setFrom(''); setTo(''); setCode(301); setFromNotFound(false); setEditing(null); };
  const save = async () => {
    setBusy(true); setError(null);
    try {
      if (editing) await ops.request(`${base}/${encodeURIComponent(editing.redirectId)}`, { method: 'PUT', body: { from, to, code } });
      else await ops.request(base, { method: 'POST', body: { from, to, code, fromNotFound } });
      setNote(`${from} now goes to ${to}. It reaches your website the next time you publish.`);
      reset();
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const remove = async (r: Redirect) => {
    setBusy(true); setError(null);
    try { await ops.request(`${base}/${encodeURIComponent(r.redirectId)}`, { method: 'DELETE' }); setNote(`The redirect from ${r.from} is gone.`); await load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const ignore = async (n: NotFound) => {
    setBusy(true); setError(null);
    try { await ops.request(`${base}/not-found?path=${encodeURIComponent(n.path)}`, { method: 'DELETE' }); await load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  if (loading) return <Loading />;
  if (!siteId) return <EmptyPanel message="No website selected." />;
  if (!data && !error) return <Loading message="Reading your redirects…" />;

  return (
    <div data-testid="seo-redirects">
      {error && <Note tone="bad" onClose={() => setError(null)}>{error}</Note>}
      {note && <Note tone="good" onClose={() => setNote(null)}>{note}</Note>}

      <Card title={editing ? 'Change the redirect' : 'Add a redirect'} subtitle="Send an old address on your website to a new one, so links and search results keep working.">
        <form data-testid="redirect-form" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' }} onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600, flex: '1 1 200px' }}>Old address
            <input style={field} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="/old-page/" />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600, flex: '1 1 240px' }}>New address
            <input style={field} value={to} onChange={(e) => setTo(e.target.value)} placeholder="/new-page/ or https://…" />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>For
            <select style={field} value={code} onChange={(e) => setCode(Number(e.target.value) as 301 | 302)}>
              <option value={301}>Good (moved)</option>
              <option value={302}>For now</option>
            </select>
          </label>
          <button type="submit" className="abtn abtn-sky" disabled={busy || !from.trim() || !to.trim()} style={{ minHeight: 40 }}>{editing ? 'Save' : 'Add redirect'}</button>
          {(editing || from || to) && <button type="button" style={small} onClick={reset}>Cancel</button>}
        </form>
      </Card>

      <Card title="Pages people could not find" subtitle="Addresses someone asked for that your website does not have, most asked first. Your website's own 404 page tells us.">
        {data!.notFound.length === 0 ? (
          <p style={{ fontSize: 14, margin: 0 }}>None so far.</p>
        ) : (
          <table className="data-table" data-testid="not-found-table">
            <thead><tr><th>Address</th><th>Times</th><th>Last</th><th>Came from</th><th><span className="wpp-sr">Actions</span></th></tr></thead>
            <tbody>
              {data!.notFound.map((n) => (
                <tr key={n.path}>
                  <td><code>{n.path}</code></td>
                  <td>{n.hits}</td>
                  <td>{day(n.lastAt)}</td>
                  <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.referrer ? new URL(n.referrer).host : '--'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" style={small} onClick={() => { setEditing(null); setFrom(n.path); setTo(''); setCode(301); setFromNotFound(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Redirect it</button>{' '}
                    <button type="button" style={small} disabled={busy} onClick={() => void ignore(n)}>Ignore</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Redirects" subtitle={`${data!.redirects.length} on this website. A change reaches it the next time you publish.`}>
        {data!.redirects.length === 0 ? (
          <p style={{ fontSize: 14, margin: 0 }}>No redirects yet.</p>
        ) : (
          <table className="data-table" data-testid="redirects-table">
            <thead><tr><th>Old address</th><th>New address</th><th>For</th><th>Made</th><th><span className="wpp-sr">Actions</span></th></tr></thead>
            <tbody>
              {data!.redirects.map((r) => (
                <tr key={r.redirectId}>
                  <td><code>{r.from}</code></td>
                  <td><code>{r.to}</code></td>
                  <td>{r.code === 301 ? 'Good' : 'For now'}</td>
                  <td>{SOURCE_WORDS[r.source]}, {day(r.updatedAt)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" style={small} onClick={() => { setEditing(r); setFrom(r.from); setTo(r.to); setCode(r.code); setFromNotFound(false); }}>Change</button>{' '}
                    <button type="button" style={small} disabled={busy} onClick={() => void remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
