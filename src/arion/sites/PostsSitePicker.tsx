/**
 * arion/sites/PostsSitePicker.tsx: the Site picker on Posts and in New post on a phone (Codex phone r9, 9 Dec 2026: changing site
 * took Website > Overview > picker before + New post). The same options as the page's website picker (siteLabel pickerOptions:
 * recently added first, domain and when added). Picking a site makes it the active site, exactly as the top picker does.
 */
import { useState } from 'react';
import { useArionContext } from '../useArionContext';
import { optionText, pickerOptions } from '../siteLabel';

export function PostsSitePicker({ testId }: { testId: string }) {
  const { sites, mainSiteId, activeSiteId, setSelectedSiteId } = useArionContext();
  if (!sites || sites.length < 2) return null;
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
  if (!sites || sites.length < 2) return null;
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
