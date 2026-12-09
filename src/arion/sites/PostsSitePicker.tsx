/**
 * arion/sites/PostsSitePicker.tsx: the Site picker on Posts and in New post on a phone (Codex phone r9, 9 Dec 2026: changing site
 * took Website > Overview > picker before + New post). The same options as the page's website picker (siteLabel pickerOptions:
 * recently added first, domain and when added). Picking a site makes it the active site, exactly as the top picker does.
 */
import { useEffect, useState } from 'react';
import { useArionContext } from '../useArionContext';
import { optionText, pickerOptions } from '../siteLabel';
import { isWordPressSite } from '../arionNavMap';

/** Widths up to this show the site list as rows; wider ones keep the select (Codex phone r11, 9 Dec 2026). */
export const SITE_ROWS_MAX_PX = 640;

/** What a row says about the site's kind, in the words the Portal already uses. PURE. */
export function siteTypeWords(site: { platform?: string | null; wpUrl?: string | null } | null | undefined): string {
  return isWordPressSite(site) ? 'WordPress' : 'Website Studio';
}

function useRowsWidth(): boolean {
  const q = '(max-width: ' + SITE_ROWS_MAX_PX + 'px)';
  const [on, setOn] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(q).matches);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [q]);
  return on;
}

export function PostsSitePicker({ testId }: { testId: string }) {
  const { sites, mainSiteId, activeSiteId, setSelectedSiteId } = useArionContext();
  const rows = useRowsWidth();
  if (!sites || sites.length < 2) return null;
  if (rows) {
    const kind = new Map(sites.map((x) => [x.siteId, siteTypeWords(x as any)]));
    return (
      <div data-testid={testId} role="group" aria-label="Site" style={{ display: 'grid', gap: 4, minWidth: 0, fontSize: 13, color: '#475569' }}>
        <span style={{ fontWeight: 600 }}>Site</span>
        <div data-site-rows style={{ display: 'grid', gap: 4, maxHeight: 264, overflowY: 'auto', minWidth: 0 }}>
          {pickerOptions(sites, mainSiteId, activeSiteId, '').map((o) => {
            const on = o.siteId === activeSiteId;
            return (
              <button key={o.siteId} type="button" data-site-row={o.siteId} aria-pressed={on} onClick={() => setSelectedSiteId(o.siteId)}
                style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center', gap: 8, minHeight: 44, textAlign: 'left', padding: '8px 10px', border: '1px solid ' + (on ? '#1D4ED8' : '#D1D5DB'), borderRadius: 6, background: on ? '#EFF6FF' : '#fff', color: '#0B1C24', fontSize: 14, cursor: 'pointer', minWidth: 0 }}>
                <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}><strong>{o.label}</strong> <span style={{ color: '#64748B' }}>· {kind.get(o.siteId)}</span></span>
                <span aria-hidden="true" style={{ color: '#1D4ED8', fontWeight: 700 }}>{on ? '✓' : ''}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <label data-testid={testId} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, gap: 4, fontSize: 13, color: '#475569' }}>
      <span style={{ fontWeight: 600 }}>Site</span>
      <select value={activeSiteId || ''} onChange={(e) => setSelectedSiteId(e.target.value)} data-posts-site-select
        style={{ fontSize: 14, minHeight: 44, border: '1px solid #D1D5DB', borderRadius: 6, padding: '2px 6px', width: '100%', minWidth: 0, maxWidth: '100%', background: '#fff', color: '#0B1C24' }}>
        {pickerOptions(sites, mainSiteId, activeSiteId, '').map((o) => <option key={o.siteId} value={o.siteId}>{optionText(o)}</option>)}
      </select>
    </label>
  );
}

/** The top of the Posts list on a phone: the active site's name and Change, which opens the same picker in place. */
export function PostsSiteLine({ domain }: { domain: string | null }) {
  const { sites } = useArionContext();
  const [open, setOpen] = useState(false);
  const rows = useRowsWidth();
  if (!sites || sites.length < 2) return null;
  if (rows) return (
    <div data-testid="posts-site-line" style={{ margin: '0 0 10px', fontSize: 14, color: '#0B1C24' }}>
      <PostsSitePicker testId="posts-site-picker" />
    </div>
  );
  return (
    <div data-testid="posts-site-line" style={{ margin: '0 0 10px', fontSize: 14, color: '#0B1C24' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span>Site: <strong>{domain || 'this website'}</strong></span>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} data-posts-site-change
          style={{ minHeight: 44, padding: '0 8px', background: 'none', border: 'none', color: '#1D4ED8', fontWeight: 600, textDecoration: 'underline', cursor: 'pointer' }}>{open ? 'Done' : 'Change'}</button>
      </div>
      {open && <PostsSitePicker testId="posts-site-picker" />}
    </div>
  );
}
