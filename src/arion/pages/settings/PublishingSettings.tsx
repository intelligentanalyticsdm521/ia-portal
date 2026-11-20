/**
 * Settings > ARION > Publishing (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22:
 * "tracking scripts and static/WordPress target -> Settings > ARION").
 *
 *   Publishing: Static or WordPress. Static publishes fast plain files to the
 *   host; WordPress keeps the website on WordPress and our plugin puts the
 *   pages in, with no page builder. Where each environment publishes is shown
 *   (the host and the public address; the credential only as "Stored in Key
 *   Vault", never the credential).
 *   Tracking & scripts: Google Analytics, the Meta pixel, and the owner's own
 *   code for the head and the end of the page. Saved here, put on every page
 *   at the next publish.
 *   Comments (11 Nov 2026): Allow comments, off by default and kept off.
 */
import { useCallback, useEffect, useState } from 'react';
import { Card, EmptyPanel, Loading } from '../../components/Ui';
import { useArionContext } from '../../useArionContext';
import { longDate, useSiteOps, type CommentsState, type PublishingState, type Tracking } from '../../sites/siteOpsApi';
import { ExcludeMyVisitsCard } from "../../sites/ExcludeMyVisitsCard";
import { useAgencyName, fillAgency } from "../../../lib/agencyName";

const field: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid var(--border-color, #CBD5E1)', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' };
const lbl: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-primary, #0B1C24)', margin: '10px 0 4px' };
const help: React.CSSProperties = { fontSize: 12, color: 'var(--text-muted, #5A7A8A)', marginTop: 3 };

function ModeChoice({ value, on, title, text, onPick, disabled }: { value: string; on: boolean; title: string; text: string; onPick: () => void; disabled: boolean }) {
  return (
    <label data-testid={`publish-mode-${value}`} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: `2px solid ${on ? '#0F6CBD' : 'var(--border-color, #E2E8F0)'}`, borderRadius: 10, padding: '12px 14px', cursor: disabled ? 'wait' : 'pointer', flex: 1, minWidth: 240 }}>
      <input type="radio" name="publish-mode" checked={on} disabled={disabled} onChange={onPick} style={{ marginTop: 3 }} />
      <span>
        <strong style={{ display: 'block', fontSize: 14 }}>{title}</strong>
        <span style={{ fontSize: 12.5, color: 'var(--text-muted, #5A7A8A)', lineHeight: 1.5 }}>{text}</span>
      </span>
    </label>
  );
}

/** "Turned off by Pat Lee, November 11, 2026" style lines and the log's labels. */
const COMMENT_SOURCE_WORDS: Record<string, string> = { setting: 'Switched', daily_check: 'Daily check', provision: 'Set up' };

/**
 * Comments (11 Nov 2026). Brandon: "They shouldn't even have comments on at all
 * ... make sure posts are defaulted to off unless they turn them on."
 * Off by default; while off the platform closes comments on the website every
 * day. On, each post still starts off and is switched on in its Page settings.
 * Loads on its own, so a slow website never holds up the rest of this page.
 */
export function CommentsCard({ siteId }: { siteId: string | null | undefined }) {
  const ops = useSiteOps();
  const [state, setState] = useState<CommentsState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!siteId) return;
    setError(null);
    try { setState(await ops.comments(siteId)); } catch (e) { setError((e as Error).message); }
  }, [siteId, ops]);
  useEffect(() => { setState(null); setNote(null); void load(); }, [load]);

  const flip = async (on: boolean) => {
    if (!siteId) return;
    setSaving(true); setError(null); setNote(null);
    try {
      const s = await ops.setComments(siteId, on);
      setState(s);
      setNote({ tone: s.applied ? 'good' : 'warn', text: s.message || (on ? 'Comments are on.' : 'Comments are off.') });
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };

  const w = state?.website;
  return (
    <Card title="Comments" subtitle="Whether visitors can leave comments under your posts">
      <div data-testid="comments-card" data-tour="publishing-comments">
        {error && <div className="warn-notice" role="alert" style={{ marginBottom: 10 }}>{error}</div>}
        {!state && !error && <div style={help}>Reading your website…</div>}
        {state && (
          <>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44, cursor: saving ? 'wait' : 'pointer' }}>
              <input
                type="checkbox" data-testid="comments-allow" checked={state.allowComments} disabled={saving}
                onChange={(e) => void flip(e.target.checked)} style={{ width: 18, height: 18 }}
              />
              <span style={{ fontSize: 14, fontWeight: 600 }}>{saving ? 'Saving…' : 'Allow comments'}</span>
            </label>
            <div style={help}>
              {state.allowComments
                ? 'On: visitors can comment on a post once you switch comments on for that post (each post starts off). Open the post, then Page settings, then Allow comments on this post.'
                : 'Off: nobody can leave a comment anywhere on your website. We check every day and turn comments back off if anything on your website turns them on.'}
            </div>
            {note && (
              <div role="status" data-testid="comments-note" style={{ marginTop: 10, fontSize: 13, borderRadius: 8, padding: '8px 12px', ...(note.tone === 'good' ? { background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46' } : { background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E' }) }}>{note.text}</div>
            )}
            <div data-testid="comments-website" style={{ fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
              {state.staticSite
                ? 'Your website publishes static pages, which never take comments.'
                : !w
                  ? null
                  : !w.reached
                    ? <span style={{ color: '#92400E' }}>{w.problem}</span>
                    : <>Your website right now: comments {w.allowComments ? 'on' : 'off'}{!w.allowComments ? ((w.openItems ?? 0) === 0 ? ', nothing open to comments.' : `, ${w.openItems} still open (closed at the next check).`) : '.'}</>}
            </div>
            {state.switchedAt && (
              <div style={help}>
                Turned {state.allowComments ? 'on' : 'off'}{state.switchedBy ? ` by ${state.switchedBy}` : ''}, {longDate(state.switchedAt)}.
              </div>
            )}
            {state.history.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>What the platform did</div>
                {state.history.map((h, i) => (
                  <div key={i} data-testid="comments-history-row" style={{ fontSize: 12.5, lineHeight: 1.6, borderTop: '1px solid var(--border-color, #EEF2F6)', padding: '4px 0' }}>
                    <strong>{COMMENT_SOURCE_WORDS[h.source] || h.source}</strong>, {longDate(h.at)}: {h.detail}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

export function PublishingSettings() {
  const agencyName = useAgencyName(); // the agency serving this business, from data (lib/agencyName.ts)
  const { selectedSite, activeSiteId, loading: sitesLoading } = useArionContext();
  const ops = useSiteOps();
  const [state, setState] = useState<PublishingState | null>(null);
  const [tracking, setTracking] = useState<Tracking>({ ga4: '', metaPixel: '', headHtml: '', bodyHtml: '' });
  const [busy, setBusy] = useState<string | null>(null);
  const [takenNote, setTakenNote] = useState<string | null>(null);
  const [takenError, setTakenError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!activeSiteId) return;
    setError(null);
    setState(null);
    try {
      const s = await ops.publishing(activeSiteId);
      setState(s);
      setTracking({ ga4: s.tracking.ga4 || '', metaPixel: s.tracking.metaPixel || '', headHtml: s.tracking.headHtml || '', bodyHtml: s.tracking.bodyHtml || '' });
    } catch (e) { setError((e as Error).message); }
  }, [activeSiteId, ops]);
  useEffect(() => { load(); }, [load]);

  if (!selectedSite) return sitesLoading ? <Loading /> : <EmptyPanel message="No site selected." />;
  if (!state) return error ? <EmptyPanel message={`Publishing could not be read: ${error}`} /> : <Loading />;

  const pickMode = async (mode: 'static' | 'wordpress') => {
    if (!activeSiteId || mode === state.mode) return;
    setBusy('mode'); setError(null); setNote(null);
    try {
      await ops.setPublishMode(activeSiteId, mode);
      setNote(mode === 'static' ? 'Saved: the next publish sends static files.' : 'Saved: the next publish puts the pages into WordPress.');
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  // Take your website with you (piece 7): the files saved by the browser, under arion-api's name for them.
  const takeAway = async (what: 'download' | 'export') => {
    if (!activeSiteId) return;
    setBusy(what); setTakenNote(null); setTakenError(null);
    try {
      const name = what === 'download' ? await ops.downloadSite(activeSiteId) : await ops.exportWordPress(activeSiteId);
      setTakenNote(`Saved as ${name}.`);
    } catch (e) { setTakenError((e as Error).message); } finally { setBusy(null); }
  };

  const saveTracking = async () => {
    if (!activeSiteId) return;
    setBusy('tracking'); setError(null); setNote(null);
    try {
      const r = await ops.setTracking(activeSiteId, tracking);
      setNote(r.note);
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  const envName = (e: string) => (e === 'staging' ? 'Staging' : 'Production');
  const kindName = (k: string) => (k === 'sftp' ? 'Static files over a secure connection' : k === 'wordpress' ? 'Pages in WordPress' : 'A folder on this computer (development)');

  return (
    <div data-testid="publishing-settings">
      {error && <div className="warn-notice" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      {note && <div data-testid="publishing-note" style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', borderRadius: 8, padding: '8px 12px', fontSize: 13, marginBottom: 12 }}>{note}</div>}

      <Card title="Publishing" subtitle="How this website goes live when you publish">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <ModeChoice value="static" on={state.mode === 'static'} disabled={busy === 'mode'} onPick={() => pickMode('static')} title="Static"
            text="Plain, fast files on your host, served from its CDN. Nothing to update or patch, nothing to hack. The default for new websites." />
          <ModeChoice value="wordpress" on={state.mode === 'wordpress'} disabled={busy === 'mode'} onPick={() => pickMode('wordpress')} title="WordPress"
            text="The website stays on WordPress. Our plugin puts your pages in, with no page builder, and your WordPress keeps everything else." />
        </div>
        <div style={{ marginTop: 14 }}>
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>Where it publishes</div>
          {state.targets.length === 0 && state.mode === 'wordpress' && <div style={{ fontSize: 13 }}>Production: this WordPress website itself.</div>}
          {state.targets.length === 0 && state.mode === 'static' && <div style={{ fontSize: 13 }}>{fillAgency("No host is set up yet. {agency} sets it up with you before the first publish.", agencyName)}</div>}
          {state.targets.map((t) => (
            <div key={t.env} data-testid={`publish-target-${t.env}`} style={{ fontSize: 13, lineHeight: 1.7, borderTop: '1px solid var(--border-color, #EEF2F6)', padding: '6px 0' }}>
              <strong>{envName(t.env)}</strong>: {kindName(t.kind)}{t.host ? ` (${t.host})` : ''}{t.publicUrl ? <> · <a href={t.publicUrl} target="_blank" rel="noreferrer">{t.publicUrl}</a></> : null}
              {t.kind === 'sftp' && <span style={{ color: 'var(--text-muted, #5A7A8A)' }}> · sign-in: {t.credential}</span>}
              {state.live[t.env] && <span style={{ color: 'var(--text-muted, #5A7A8A)' }}> · live: version {state.live[t.env]!.version}, {longDate(state.live[t.env]!.at)}</span>}
            </div>
          ))}
        </div>
      </Card>

      <Card title="Tracking & scripts" subtitle="Put on every page of the website at the next publish">
        <label style={lbl} htmlFor="trk-ga4">Google Analytics measurement ID</label>
        <input id="trk-ga4" data-testid="tracking-ga4" style={field} placeholder="G-XXXXXXXXXX" value={tracking.ga4 || ''} onChange={(e) => setTracking({ ...tracking, ga4: e.target.value })} />
        <label style={lbl} htmlFor="trk-pixel">Meta pixel ID</label>
        <input id="trk-pixel" data-testid="tracking-pixel" style={field} placeholder="1234567890" value={tracking.metaPixel || ''} onChange={(e) => setTracking({ ...tracking, metaPixel: e.target.value })} />
        <label style={lbl} htmlFor="trk-head">Your own code at the top of every page</label>
        <textarea id="trk-head" data-testid="tracking-head" style={{ ...field, minHeight: 70, fontFamily: 'ui-monospace, monospace' }} value={tracking.headHtml} onChange={(e) => setTracking({ ...tracking, headHtml: e.target.value })} />
        <div style={help}>For a verification tag or another analytics tool. It runs on your website as written.</div>
        <label style={lbl} htmlFor="trk-body">Your own code at the end of every page</label>
        <textarea id="trk-body" data-testid="tracking-body" style={{ ...field, minHeight: 70, fontFamily: 'ui-monospace, monospace' }} value={tracking.bodyHtml} onChange={(e) => setTracking({ ...tracking, bodyHtml: e.target.value })} />
        <div style={{ marginTop: 12 }}>
          <button type="button" className="abtn abtn-sky" data-testid="tracking-save" disabled={busy === 'tracking'} onClick={saveTracking}>{busy === 'tracking' ? 'Saving…' : 'Save tracking & scripts'}</button>
        </div>
      </Card>

      <ExcludeMyVisitsCard publicUrl={state.targets.find((t) => t.env === "production")?.publicUrl} publishedAt={state.live.production?.at} />

      <CommentsCard siteId={activeSiteId} />

      {/* Piece 7 (scope: leaving clients get "Download your site" and "Export to WordPress"). */}
      <Card title="Take your website with you" subtitle="Your website is yours: a copy of every file, and your posts in WordPress's own format">
        <div data-testid="take-it-with-you" style={{ display: 'grid', gap: 14 }}>
          <div>
            <button type="button" className="abtn abtn-sky" data-testid="download-site" disabled={busy === 'download'} onClick={() => void takeAway('download')}>{busy === 'download' ? 'Getting it ready…' : 'Download your site'}</button>
            <div style={help}>A .zip of the version live now: every page as HTML, the styles and the pictures. Any web host can serve it as it is.</div>
          </div>
          <div>
            <button type="button" className="abtn" data-testid="export-wordpress" disabled={busy === 'export'} onClick={() => void takeAway('export')} style={{ border: '1px solid var(--border, #CBD5E1)' }}>{busy === 'export' ? 'Getting it ready…' : 'Export posts to WordPress'}</button>
            <div style={help}>WordPress's import file of your posts, with their categories, tags, dates and pictures. In WordPress: Tools, Import, WordPress, and tick "Download and import file attachments". Your pages are in the download above, as HTML.</div>
          </div>
          {takenNote && <div role="status" style={{ fontSize: 13, color: '#166534' }}>{takenNote}</div>}
          {takenError && <div role="alert" style={{ fontSize: 13, color: '#B91C1C' }}>{takenError}</div>}
        </div>
      </Card>
    </div>
  );
}
