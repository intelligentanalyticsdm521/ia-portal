import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { isLocked, shortDay, useSeoExtras, type ContentGap } from './seoExtrasApi';
import { brandColor } from "../../../config/brand";

const STATUS_WORDS: Record<string, string> = { open: 'To do', planned: 'Planned', covered: 'You have a page now', dismissed: 'Not for us' };

/**
 * SEO > Site Audit > Competitor content gap (SCOPE_ARION_REDESIGN step 3; the
 * replacement read-through's extra 8): a service you sell that your
 * competitors have a page for and your website does not. Free: read from the
 * competitors' own sitemaps and your latest site audit, at most once a week
 * (arion-api lib/seoExtras/contentGap.js). Growth and Authority.
 */
export function SeoContentGap() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const [msg, setMsg] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);
  const { data, loading, error, refetch } = useArionData(
    () => (activeSiteId ? api.contentGap(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  if (loading && !data) return <div style={{ fontSize: 12, color: '#5A7A8A' }}>Loading the content gap…</div>;
  if (error) return <div style={{ fontSize: 12, color: '#B42318' }}>{error}</div>;
  if (!data) return null;
  if (isLocked(data)) return <Box>The competitor content gap needs {data.needs}.</Box>;
  const g = data as ContentGap;
  if (!g.included) return <Box>The competitor content gap comes with the Growth and Authority SEO plans.</Box>;
  const today = new Date().toISOString().slice(0, 10);
  const canCheck = !g.lastRun || g.canCheckFrom <= today;

  const check = async () => {
    if (!activeSiteId) return;
    setChecking(true); setMsg(null);
    try { const r = await api.checkContentGap(activeSiteId); setMsg(r.message); refetch(); } catch (e: any) { setMsg(e?.message || 'The check did not run.'); } finally { setChecking(false); }
  };
  const mark = async (id: number, status: 'open' | 'planned' | 'dismissed') => {
    if (!activeSiteId) return;
    try { await api.setGapStatus(activeSiteId, id, status); refetch(); } catch (e: any) { setMsg(e?.message || 'That did not save.'); }
  };

  return (
    <div data-tour="seo-content-gap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ fontSize: 12, color: '#3A5563', maxWidth: 640 }}>
          Services you sell that your competitors have a page for, and your website does not. A page for each is the plainest way to be found for it.
        </div>
        <button type="button" className="abtn" style={{ fontSize: 12, padding: '7px 12px', minHeight: 36 }} onClick={check} disabled={!canCheck || checking}
          title={canCheck ? undefined : `The next check can run on ${shortDay(g.canCheckFrom)}`}>
          {checking ? 'Checking…' : 'Check now'}
        </button>
      </div>
      <div style={{ fontSize: 11, color: '#5A7A8A', marginBottom: 10 }}>
        {g.lastRun ? `Last checked ${shortDay(g.lastRun.day)}: ${g.lastRun.competitorsRead ?? 0} competitors, ${g.lastRun.competitorPages ?? 0} of their pages, ${g.lastRun.ownPages ?? 0} of yours.` : 'Not checked yet.'}
        {!canCheck ? ` The next check can run on ${shortDay(g.canCheckFrom)}.` : ''}
      </div>
      {g.lastRun?.note && <Box>{g.lastRun.note}</Box>}
      {msg && msg !== g.lastRun?.note && <div role="status" style={{ fontSize: 12, color: brandColor('#0C4A60'), marginBottom: 8 }}>{msg}</div>}
      {g.gaps.length === 0 ? (
        g.lastRun?.note ? null : <Box>{g.lastRun ? 'No gaps: every service you sell that a competitor has a page for, you have one for too.' : 'Press Check now to compare your pages with your competitors\'.'}</Box>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
          {g.gaps.map((x) => (
            <li key={x.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px', display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'center', opacity: x.status === 'dismissed' || x.status === 'covered' ? 0.6 : 1 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0B1C24' }}>{x.topic}</div>
                <div style={{ fontSize: 11, color: '#5A7A8A' }}>{STATUS_WORDS[x.status]}{x.changedBy ? ` (${x.changedBy})` : ''} · found {shortDay(x.firstSeen)}</div>
                <div style={{ fontSize: 12, color: '#3A5563', marginTop: 4 }}>
                  {x.competitors.length} competitor{x.competitors.length === 1 ? ' has' : 's have'} a page:{' '}
                  {x.competitors.map((c, i) => (
                    <React.Fragment key={c.url}>{i > 0 ? ', ' : ''}<a href={c.url} target="_blank" rel="noopener noreferrer">{c.domain} <ExternalLink size={10} style={{ verticalAlign: '-1px' }} /></a></React.Fragment>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {x.status === 'open' && <button type="button" className="abtn" style={{ fontSize: 12, padding: '6px 10px', minHeight: 32 }} onClick={() => mark(x.id, 'planned')}>I will write it</button>}
                {x.status === 'open' && <button type="button" className="abtn" style={btnQuiet} onClick={() => mark(x.id, 'dismissed')}>Not for us</button>}
                {(x.status === 'planned' || x.status === 'dismissed') && <button type="button" className="abtn" style={btnQuiet} onClick={() => mark(x.id, 'open')}>Back to the list</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const btnQuiet: React.CSSProperties = { fontSize: 12, padding: '6px 10px', minHeight: 32, background: '#fff', color: '#0B1C24', border: '1px solid rgba(45,156,219,0.45)' };
function Box({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, color: '#3A5563', background: '#F8FAFC', borderRadius: 8, padding: '10px 12px', marginBottom: 10 }}>{children}</div>;
}

export default SeoContentGap;
