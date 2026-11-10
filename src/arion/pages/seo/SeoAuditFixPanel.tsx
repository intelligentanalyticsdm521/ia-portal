import React from 'react';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { DetailsModal } from '../../components/Ui';
import { shortDay, useSeoExtras, type AuditFinding, type AuditFixes, type FixPreview } from './seoExtrasApi';
import { brandColor } from "../../../config/brand";

const LIMITS = { title: [30, 60], description: [70, 160] } as const;
const SEV: Record<string, string> = { error: '#B42318', warning: '#B54708', notice: '#5A7A8A' };

/**
 * SEO > Site Audit > Issues: Fix it / Approve / How to (SCOPE_ARION_REDESIGN
 * step 3; the replacement read-through's extra 5).
 *   Fix it   our own rule, no new words (a description cut to 160 at a word, a
 *            title without its " | Site name" ending); you see the new value first
 *   Approve  new words are needed: ARION IL proposes them, you edit and approve
 *   How to   everything else, in the audit's own words
 * Every change is read back from the website and can be undone (arion-api
 * lib/seoExtras/auditFix.js). Only a WordPress site with the IA plugin
 * connected can be changed from here.
 */
export function SeoAuditFixPanel() {
  const { activeSiteId } = useArionContext();
  const api = useSeoExtras();
  const [open, setOpen] = React.useState<AuditFinding | null>(null);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [showAll, setShowAll] = React.useState(false);
  const { data, loading, error, refetch } = useArionData<AuditFixes | null>(
    () => (activeSiteId ? api.auditFixes(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  if (!data) return loading ? <div style={{ fontSize: 12, color: '#5A7A8A', marginBottom: 12 }}>Loading what can be fixed…</div> : null;
  if (error) return <div style={{ fontSize: 12, color: '#B42318', marginBottom: 12 }}>{error}</div>;
  if (!data.auditDay) return null;

  const undo = async (fixId: number) => {
    if (!activeSiteId) return;
    setMsg(null);
    try { const r = await api.undoFix(activeSiteId, fixId); setMsg(r.message); refetch(); } catch (e: any) { setMsg(e?.message || 'Undo did not work.'); }
  };
  const fixable = showAll ? data.fixable : data.fixable.slice(0, 8);

  return (
    <section aria-label="Fix from here" data-tour="seo-audit-fixes" style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0B1C24', margin: 0 }}>Fix from here</h2>
        <span style={{ fontSize: 11, color: '#5A7A8A' }}>From the audit of {shortDay(data.auditDay)}. Every change is read back from your website and can be undone.</span>
      </div>
      {!data.canWrite && (
        <div style={{ fontSize: 12, color: '#3A5563', background: '#F8FAFC', borderRadius: 8, padding: '8px 10px', marginBottom: 8 }}>
          This website is not connected for changes from here, so every finding shows How to.
        </div>
      )}
      {msg && <div role="status" style={{ fontSize: 12, color: brandColor('#0C4A60'), marginBottom: 8 }}>{msg}</div>}
      {data.fixable.length > 0 && (
        <ul style={{ listStyle: 'none', margin: '0 0 10px', padding: 0, display: 'grid', gap: 6 }}>
          {fixable.map((f) => (
            <li key={`${f.issueKey}|${f.url}`} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'center', background: '#F8FAFC', borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: SEV[f.severity] || '#0B1C24' }}>{f.name}</div>
                <div style={{ fontSize: 11, color: '#3A5563', wordBreak: 'break-all' }}>{f.url}</div>
              </div>
              {f.appliedFixId ? (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: '#1D9E75', fontWeight: 600 }}>Changed</span>
                  <button type="button" className="abtn" style={btnQuiet} onClick={() => undo(f.appliedFixId!)}>Undo</button>
                </div>
              ) : (
                <button type="button" className="abtn" style={{ fontSize: 12, padding: '6px 12px', minHeight: 32 }} onClick={() => setOpen(f)}>
                  {f.cls === 'A' ? 'Fix it' : 'Approve'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data.fixable.length > 8 && (
        <button type="button" className="abtn" style={{ ...btnQuiet, marginBottom: 10 }} onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show fewer' : `Show all ${data.fixable.length}`}
        </button>
      )}
      {data.howTo.length > 0 && (
        <details>
          <summary style={{ fontSize: 12, fontWeight: 600, color: brandColor('#0C4A60'), cursor: 'pointer' }}>How to fix the rest ({data.howTo.length} kind{data.howTo.length === 1 ? '' : 's'} of finding)</summary>
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 6 }}>
            {data.howTo.map((h) => (
              <li key={h.issueKey} style={{ background: '#F8FAFC', borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: SEV[h.severity] || '#0B1C24' }}>{h.name} <span style={{ fontWeight: 400, color: '#5A7A8A' }}>· {h.pages} page{h.pages === 1 ? '' : 's'}</span></div>
                <div style={{ fontSize: 12, color: '#3A5563', marginTop: 2 }}>How to: {h.fix || 'See the finding in the list below.'}</div>
                {h.examples.length > 0 && <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 2, wordBreak: 'break-all' }}>For example: {h.examples.join(', ')}</div>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {data.fixes.length > 0 && (
        <details style={{ marginTop: 8 }}>
          <summary style={{ fontSize: 12, fontWeight: 600, color: brandColor('#0C4A60'), cursor: 'pointer' }}>Changes made from here ({data.fixes.length})</summary>
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 6 }}>
            {data.fixes.map((x) => (
              <li key={x.id} style={{ fontSize: 11, color: '#3A5563', background: '#F8FAFC', borderRadius: 8, padding: '6px 10px' }}>
                <strong>{x.field === 'title' ? 'Search title' : 'Description'}</strong> on {x.url}: {x.state === 'applied' ? 'changed' : x.state === 'undone' ? 'undone' : x.state === 'failed' ? `not changed (${x.error})` : x.state}
                {x.decidedBy ? ` by ${x.decidedBy}` : ''}{x.decidedAt ? `, ${shortDay(x.decidedAt)}` : ''}. Before: "{x.before || '(empty)'}" After: "{x.after}"
                {x.state === 'applied' && <> <button type="button" className="abtn" style={{ ...btnQuiet, marginLeft: 6 }} onClick={() => undo(x.id)}>Undo</button></>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {open && activeSiteId && (
        <FixModal siteId={activeSiteId} finding={open} onClose={() => setOpen(null)} onDone={(m) => { setMsg(m); setOpen(null); refetch(); }} />
      )}
    </section>
  );
}

function FixModal({ siteId, finding, onClose, onDone }: { siteId: string; finding: AuditFinding; onClose: () => void; onDone: (m: string) => void }) {
  const api = useSeoExtras();
  const [pre, setPre] = React.useState<FixPreview | null>(null);
  const [value, setValue] = React.useState('');
  const [err, setErr] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  // One preview per opening (an Approve preview asks a metered model): React's
  // development double effect must not ask twice, so the request is shared.
  const asked = React.useRef<Promise<FixPreview> | null>(null);
  React.useEffect(() => {
    let alive = true;
    if (!asked.current) asked.current = api.previewFix(siteId, finding.issueKey, finding.url);
    asked.current
      .then((p) => { if (alive) { setPre(p); setValue(p.after || ''); } })
      .catch((e) => { if (alive) setErr(e?.message || 'This could not be worked out.'); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, finding.issueKey, finding.url]);
  const field = (pre?.field || finding.field) as 'title' | 'description';
  const [min, max] = LIMITS[field];
  const len = value.trim().length;
  const ok = len >= min && len <= max;
  const save = async () => {
    setSaving(true); setErr(null);
    try { const r = await api.applyFix(siteId, finding.issueKey, finding.url, field, value.trim()); onDone(r.message); } catch (e: any) { setErr(e?.message || 'The change was not made.'); } finally { setSaving(false); }
  };
  const isA = pre?.cls === 'A';
  return (
    <DetailsModal open onClose={onClose} title={isA ? 'Fix it' : pre?.cls === 'C' ? 'How to' : 'Approve'}>
      <div style={{ fontSize: 12, color: '#3A5563', marginBottom: 8 }}><strong>{finding.name}</strong> on {finding.url}</div>
      {!pre && !err && <div style={{ fontSize: 12, color: '#5A7A8A' }}>Reading the page…</div>}
      {err && <div role="alert" style={{ fontSize: 12, color: '#B42318', marginBottom: 8 }}>{err}</div>}
      {pre && pre.cls === 'C' && <div style={{ fontSize: 12, color: '#3A5563' }}>{pre.message || 'This one cannot be changed from here.'} How to: {finding.fix}</div>}
      {pre && pre.cls !== 'C' && (
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 12 }}><strong>Now:</strong> {pre.before ? `"${pre.before}"` : '(empty)'}</div>
          {isA ? (
            <div style={{ fontSize: 12 }}><strong>Will be:</strong> "{pre.after}" <span style={{ color: '#5A7A8A' }}>({(pre.after || '').length} characters; nothing added, only cut)</span></div>
          ) : (
            <>
              <label style={{ fontSize: 12, fontWeight: 600 }} htmlFor="seo-fix-value">{field === 'title' ? 'New search title' : 'New description'}</label>
              {pre.message && <div style={{ fontSize: 11, color: '#5A7A8A' }}>{pre.message}</div>}
              <textarea id="seo-fix-value" rows={field === 'title' ? 2 : 4} value={value} onChange={(e) => setValue(e.target.value)}
                style={{ width: '100%', fontSize: 12, padding: 8, borderRadius: 6, border: `1px solid ${ok ? '#CBD5E1' : '#F04438'}`, fontFamily: 'inherit' }} />
              <div style={{ fontSize: 11, color: ok ? '#5A7A8A' : '#B42318' }}>{len} characters (needs {min} to {max}){pre.wordedBy === 'model' && value.trim() === (pre.after || '').trim() ? ' · proposed by ARION IL; change anything' : ''}</div>
            </>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="abtn" style={{ fontSize: 12, padding: '7px 12px', minHeight: 36 }} disabled={!ok || saving} onClick={save}>
              {saving ? 'Saving…' : isA ? 'Fix it' : 'Approve and save'}
            </button>
            <button type="button" className="abtn" style={btnQuiet} onClick={onClose}>Cancel</button>
          </div>
        </div>
      )}
    </DetailsModal>
  );
}

const btnQuiet: React.CSSProperties = { fontSize: 12, padding: '6px 10px', minHeight: 32, background: '#fff', color: '#0B1C24', border: '1px solid rgba(45,156,219,0.45)' };

export default SeoAuditFixPanel;
