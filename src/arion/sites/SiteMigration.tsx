/**
 * arion/sites/SiteMigration.tsx — Website > Pages > Bring your current site over
 * (12 Nov 2026; Brandon: "Get it built and yes our site will be the first to
 * migrate"; SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, "move the
 * existing sites, keeping every URL").
 *
 * The owner enters the current website's address (filled in with the site's
 * own), presses Bring it over, watches the progress, then reads the report:
 * every page Imported / Imported with parts kept as HTML (named) / Kept as you
 * have it / Not imported (why), the pictures, forms, menus, redirects and
 * pop-ups, and opens the result in Website Studio. It all lands in Staging;
 * the live website is not changed. A run again replaces only pages still as
 * imported; a page changed since is kept unless its box is ticked.
 *
 * The words and rows are siteMigrationView.ts (node tests); this file draws them.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Loading } from '../components/Ui';
import { brandColor } from '../../config/brand';
import { useSiteOps, SiteOpsError } from './siteOpsApi';
import { writeEnv } from './siteEnv';
import {
  type MigrationRun, RESULT_WORDS, RESULT_COLOR, KIND_WORDS,
  partLine, summaryWords, partsWords, partsWhy, mediaWords, progressOf, replaceable, firstPageId, startWords,
} from './siteMigrationView';

const btn: React.CSSProperties = { fontSize: 13, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', fontWeight: 600, minHeight: 40 };
const primary: React.CSSProperties = { ...btn, background: brandColor('#EF6C33'), color: '#fff', border: 'none' };
const small: React.CSSProperties = { fontSize: 12, padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', fontWeight: 600 };

export function SiteMigration({ siteId, onBack, onOpenStudio }: { siteId: string; onBack: () => void; onOpenStudio: (pageId: string) => void }) {
  const ops = useSiteOps();
  const [run, setRun] = useState<MigrationRun | null | undefined>(undefined);
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState<Set<string>>(new Set());
  const [showPopups, setShowPopups] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await ops.migration(siteId);
      setRun(d.run);
      setAddress((a) => a || d.run?.address || d.address || '');
      setError(null);
    } catch (e) {
      setRun(null);
      setError((e as Error).message);
    }
  }, [ops, siteId]);

  useEffect(() => { void load(); }, [load]);
  // While it runs, ask again every 3 seconds.
  useEffect(() => {
    if (run?.status !== 'running') return;
    const t = setInterval(() => { void load(); }, 3000);
    return () => clearInterval(t);
  }, [run?.status, load]);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await ops.startMigration(siteId, { address: address.trim() || undefined, overwrite: [...replace] });
      setRun(r);
      setReplace(new Set());
    } catch (e) {
      // Reload the status FIRST: its success clears the error, so the refusal is shown after it
      // (12 Nov 2026, clicked on 5173: "no address yet" was cleared at once and the page said nothing).
      await load();
      setError(e instanceof SiteOpsError ? e.message : 'The import could not start. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const open = (pageId: string) => {
    // The import is in Staging: Website Studio opens there.
    writeEnv(siteId, 'staging');
    onOpenStudio(pageId);
  };

  const report = run?.report ?? null;
  const progress = progressOf(run ?? null);
  const kept = useMemo(() => replaceable(report), [report]);
  const running = run?.status === 'running';

  if (run === undefined) return <Loading message="Reading your last import…" />;

  return (
    <div data-testid="site-migration">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', margin: '0 0 10px' }}>
        <button type="button" style={btn} onClick={onBack} data-testid="migration-back">← Back to Pages</button>
        <h1 className="wpp-title" style={{ flex: 1, margin: 0 }}>Bring your current site over</h1>
      </div>
      <Card title="Your current website" subtitle="We read your current website, page by page, and turn it into Website Studio pages with its header, footer, menus, pictures and forms. Everything goes into Staging, so you can check it before anything goes live. Your current website is not changed.">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'grid', gap: 4, flex: 1, minWidth: 240, fontSize: 13, fontWeight: 600 }}>
            Website address
            <input data-testid="migration-address" data-tour="migration-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="https://yourwebsite.com"
              disabled={running || busy} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border, #CBD5E1)', fontSize: 14 }} />
          </label>
          <button type="button" style={{ ...primary, opacity: running || busy ? 0.6 : 1, alignSelf: 'flex-end' }} disabled={running || busy} onClick={start} data-testid="migration-start" data-tour="migration-start">
            {busy ? 'Starting...' : startWords(run ?? null)}
          </button>
        </div>
        <p style={{ fontSize: 12, margin: '8px 0 0', opacity: 0.8 }}>WordPress and HTML websites. It is your website's own address; a WordPress website with our plugin connected is read exactly as it was built.</p>
        {error && <p role="alert" data-testid="migration-error" style={{ color: '#B91C1C', fontSize: 13, margin: '8px 0 0' }}>{error}</p>}
        {run?.status === 'failed' && run.error && <p role="alert" data-testid="migration-failed" style={{ color: '#B91C1C', fontSize: 13, margin: '8px 0 0' }}>{run.error}</p>}
        {running && (
          <div data-testid="migration-progress" style={{ marginTop: 12 }}>
            <div style={{ fontSize: 13, marginBottom: 6 }}>{progress.words}</div>
            <div style={{ height: 8, borderRadius: 999, background: 'var(--border, #E2E8F0)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress.percent ?? 5}%`, background: brandColor('#EF6C33'), transition: 'width .4s' }} />
            </div>
            <p style={{ fontSize: 12, margin: '6px 0 0', opacity: 0.8 }}>You can leave this page; the import keeps going and the report is here when it is done.</p>
          </div>
        )}
      </Card>

      {report && (
        <div data-testid="migration-report" style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          <Card title="What came over" subtitle={`Read from ${KIND_WORDS[report.kind] ?? report.kind}. ${report.stagingCreated ? 'Staging was made for it.' : 'It went into your Staging.'}`}>
            <p data-testid="migration-summary" data-tour="migration-summary" style={{ fontSize: 15, fontWeight: 600, margin: '0 0 10px' }}>{summaryWords(report.summary)}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" style={primary} onClick={() => open(firstPageId(report))} data-testid="migration-open-studio" data-tour="migration-open-studio">Open in Website Studio</button>
              {kept.length > 0 && <span style={{ fontSize: 13, alignSelf: 'center' }}>Tick a page below to replace your version with the import, then press Bring it over again.</span>}
            </div>
            <ul data-testid="migration-facts" style={{ fontSize: 13, margin: '12px 0 0', paddingLeft: 18, display: 'grid', gap: 4 }}>
              <li><strong>Pictures:</strong> {mediaWords(report.media)}</li>
              <li><strong>Header and footer:</strong> {partLine('Header', report.header)}. {partLine('Footer', report.footer)}. They are in Brand &amp; Layout, Headers &amp; footers.</li>
              <li><strong>Menus:</strong> {report.menus.length ? report.menus.map((m) => `${m.name} (${m.items} links)`).join(', ') : 'none found'}. Links to your own pages point at the new pages.</li>
              <li><strong>Forms:</strong> {report.forms.length ? `${report.forms.length}, now sending to your contacts with their fields kept (${report.forms.map((f) => `${f.name} on ${f.page}`).join(', ')}).` : 'none found.'}</li>
              <li><strong>Addresses:</strong> {report.redirects.length ? `${report.redirects.length} changed and now redirect to the new address (SEO, Redirects).` : 'every page keeps its address.'}</li>
              <li><strong>Pop-ups:</strong> {report.popups.length ? <>{report.popups.length} not brought over yet (Website Studio has no pop-ups yet; their words are kept here). <button type="button" style={small} onClick={() => setShowPopups((v) => !v)}>{showPopups ? 'Hide' : 'Show their words'}</button></> : 'none found.'}</li>
              {report.posts && <li><strong>Posts:</strong> {report.posts.found} found. Posts come over from Website, Posts, Bring posts over from WordPress.</li>}
            </ul>
            {showPopups && (
              <ul style={{ fontSize: 13, margin: '8px 0 0', paddingLeft: 18 }}>
                {report.popups.map((p) => <li key={p.id}>Pop-up {p.id} on {p.pages.join(', ')}: {p.words || '(no words)'}</li>)}
              </ul>
            )}
          </Card>

          <Card title="Every page" subtitle="Imported pages are in Staging at their old address. Parts kept as HTML look as they did; rebuild them with widgets when you are ready.">
            <table className="data-table" data-testid="migration-pages">
              <thead><tr><th>Page</th><th>Address</th><th>Result</th><th>Parts kept as HTML, or why</th><th><span className="wpp-sr">Open</span></th></tr></thead>
              <tbody>
                {report.pages.map((r) => {
                  const why = r.status === 'imported_html' ? partsWhy(r.htmlParts) : r.why ? [r.why] : [];
                  const lost = (r.lost ?? []).map((l) => `Left out: ${l.name} (${l.why}).`);
                  return (
                    <tr key={r.key} data-testid="migration-page-row">
                      <td><strong>{r.title}</strong></td>
                      <td style={{ fontSize: 13 }}><code>{r.oldPath}</code>{r.newPath && r.newPath !== r.oldPath && r.newPath !== `${r.oldPath}/` && <> moved to <code>{r.newPath}</code></>}</td>
                      <td><span data-testid="migration-result" style={{ color: RESULT_COLOR[r.status], fontWeight: 600, fontSize: 13 }}>{RESULT_WORDS[r.status]}</span></td>
                      <td style={{ fontSize: 13 }}>
                        {r.status === 'imported_html' && <div><strong>{partsWords(r.htmlParts)}</strong></div>}
                        {[...why, ...lost].map((w) => <div key={w}>{w}</div>)}
                        {r.canReplace && r.pageId && (
                          <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                            <input type="checkbox" data-testid="migration-replace" checked={replace.has(r.pageId)} onChange={(e) => { const next = new Set(replace); if (e.target.checked) next.add(r.pageId!); else next.delete(r.pageId!); setReplace(next); }} />
                            Replace with the import next time
                          </label>
                        )}
                      </td>
                      <td>{r.pageId && r.status !== 'not_imported' && <button type="button" style={small} onClick={() => open(r.pageId!)} data-testid="migration-page-open">Open</button>}</td>
                    </tr>
                  );
                })}
                {kept.filter((k) => k.id === report.header.pageId || k.id === report.footer.pageId).map((k) => (
                  <tr key={k.id}>
                    <td><strong>{k.label}</strong></td><td /><td><span style={{ color: RESULT_COLOR.kept, fontWeight: 600, fontSize: 13 }}>{RESULT_WORDS.kept}</span></td>
                    <td style={{ fontSize: 13 }}>{k.why}
                      <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                        <input type="checkbox" checked={replace.has(k.id)} onChange={(e) => { const next = new Set(replace); if (e.target.checked) next.add(k.id); else next.delete(k.id); setReplace(next); }} />
                        Replace with the import next time
                      </label>
                    </td><td />
                  </tr>
                ))}
              </tbody>
            </table>
            {report.media.failedList && report.media.failedList.length > 0 && (
              <details style={{ marginTop: 10, fontSize: 13 }}>
                <summary>Pictures that could not be copied ({report.media.failed})</summary>
                <ul>{report.media.failedList.map((u) => <li key={u}><code>{u}</code></li>)}</ul>
              </details>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default SiteMigration;
