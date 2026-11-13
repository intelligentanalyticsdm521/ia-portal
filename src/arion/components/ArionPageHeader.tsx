import { useArionContext } from '../useArionContext';
import { siteLabels } from '../siteLabel';
import { useArionData } from '../useArionData';
import { useIsFounder } from '../../hooks/useIsFounder';
import { AddWebsiteLink } from './AddWebsiteLink';
import { brandColor } from "../../config/brand";
import { useAgencyName, fillAgency } from "../../lib/agencyName";

interface ArionPageHeaderProps {
  section: string;
  page: string;
}

export function ArionPageHeader({ section, page }: ArionPageHeaderProps) {
  const agencyName = useAgencyName(); // the agency serving this business, from data (lib/agencyName.ts)
  // 2026-06-20 — lift the ACTIVE SITE dropdown from ArionServiceLayout
  // (only the dashboard route uses it) into this header (every ARION
  // sub-page uses it). Brandon's complaint: "select test-site → click
  // any other page → reverts to intelligentanalyticsdm.com". Two
  // fixes combine: (a) the persistence + case-normalize in
  // useArionContext, (b) putting the picker on every page so selection
  // is always visible. WP Admin button now keys off activeSiteId via
  // getAdminLink (already correct) — but the fallback now uses the
  // selected site's wp_admin_url, not a guessed path off the domain.
  const { selectedSite, activeSiteId, sites, setSelectedSiteId, arionApi, loading, error } = useArionContext();

  /**
   * THE FINISH LINE (ARION pack 2, D-ARION-G). This button is now IA staff
   * only.
   *
   * Everything it used to be needed for has a home in the Portal: the words
   * and pictures on a page, its address, layout, parent and whether it is the
   * home page, deleting and restoring it, the search-engine fields, the
   * pictures, the menus, the brand colours and fonts, the header and footer,
   * the two site switches, and writing a blog post. Leaving a door open to a
   * WordPress admin screen for a client is how they end up in a place we
   * cannot support them in — and taking it away BEFORE those jobs had a home
   * would have stranded every one of them, which is why this is the last
   * change in the pack rather than the first.
   *
   * `isFounder`, never `isSuperUser` (memory: reference_role_access_model).
   */
  const isFounder = useIsFounder();

  const domain = selectedSite?.primaryDomain || null;
  const created = selectedSite?.createdAt ? new Date(selectedSite.createdAt).toLocaleDateString() : '--';
  const lastActivityIso = selectedSite?.lastContentChangeAt || selectedSite?.updatedAt;
  const lastActivity = lastActivityIso ? new Date(lastActivityIso).toLocaleDateString() : '--';

  // 2026-06-20 — Brandon hit "my ARION site links are gone." Root cause was
  // the previous fallback `domain = selectedSite?.primaryDomain || '--'`
  // rendered a literal "--" link (href=`https://--`) any time the sites
  // fetch hadn't finished OR returned empty. Each ARION page calls
  // useArionContext() independently — they each do their own fetch and
  // each has its own initial sites=[] state, so navigation produces a
  // flash of "--" links until refresh completes. Now we render explicit
  // states: loading → "Loading site…", empty after load → "No ARION site
  // connected", error → the error, and only render the real domain link
  // once a site is actually selected. Multi-instance fix (one shared
  // React context provider) is queued in SCOPE_WORKING.md Phase 2.
  const showLoading = loading && !selectedSite;
  const showEmpty = !loading && !error && (!sites || sites.length === 0);

  const handleWpAdmin = async () => {
    if (!activeSiteId) return;
    try {
      const res = await arionApi.getAdminLink(activeSiteId) as any;
      const url = res?.data?.admin_url || res?.admin_url || res?.url;
      if (url) window.open(url, '_blank');
      else if (selectedSite?.wpUrl) window.open(selectedSite.wpUrl, '_blank');
      else if (domain) window.open(`https://${domain}/wp-admin/`, '_blank');
    } catch {
      if (selectedSite?.wpUrl) window.open(selectedSite.wpUrl, '_blank');
      else if (domain) window.open(`https://${domain}/wp-admin/`, '_blank');
    }
  };

  return (
    // Wraps (the phone-width audit, 23 Oct 2026: "the ARION site-switcher /
    // breadcrumb bar doesn't wrap", about 30 ARION pages pushed sideways at
    // 375px). On a narrow screen the breadcrumb and WP Admin drop to their own
    // line and the site name truncates instead of widening the page.
    <div data-arion-site-bar style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: '8px 16px',
      background: '#fff', border: '1px solid rgba(45,156,219,0.12)',
      borderRadius: 10, padding: '14px 18px', marginBottom: 16,
    }}>
      {/* LEFT: Site info + selector (only render selector when more than one site) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 260px' }}>
        <div style={{
          width: 32, height: 32, borderRadius: 7, background: '#F1F5F9',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, fontWeight: 700, color: '#464646',
        }}>W</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
            {showLoading ? (
              <span style={{ fontSize: 14, fontWeight: 500, color: '#5A7A8A' }}>Loading site…</span>
            ) : showEmpty ? (
              <span style={{ fontSize: 14, fontWeight: 500, color: '#9CA3AF' }}>No website yet</span>
            ) : sites && sites.length > 1 ? (
              <select
                value={activeSiteId || ''}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                style={{
                  fontSize: 14, fontWeight: 600, color: '#0B1C24',
                  background: '#fff', border: '1px solid #D1D5DB',
                  borderRadius: 6, padding: '2px 6px', cursor: 'pointer', maxWidth: '100%',
                }}
              >
                {(() => { const labels = siteLabels(sites); return sites.map((s, i) => (
                  <option key={s.siteId} value={s.siteId}>{labels[i]}</option>
                )); })()}
              </select>
            ) : domain ? (
              <a href={`https://${domain}`} target="_blank" rel="noopener noreferrer"
                data-tour="site-domain"
                style={{ fontSize: 14, fontWeight: 600, color: '#0B1C24', textDecoration: 'none', minWidth: 0, overflowWrap: 'anywhere' }}>
                {domain}
              </a>
            ) : (
              <span style={{ fontSize: 14, fontWeight: 500, color: '#9CA3AF' }}>—</span>
            )}
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="#2D9CDB" strokeWidth="1.5">
              <path d="M4.5 1.5H2a.5.5 0 00-.5.5v8a.5.5 0 00.5.5h8a.5.5 0 00.5-.5V7.5M7.5 1.5H10.5V4.5M10.5 1.5L5 7"/>
            </svg>
            {/* 22 Oct 2026: the way in to Add a website, beside the site picker on every ARION page. */}
            {!showLoading && <span style={{ marginLeft: 8 }}><AddWebsiteLink compact /></span>}
          </div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 1 }}>
            Created: {created} &middot; Last activity: {lastActivity}
          </div>
        </div>
      </div>

      {/* CENTER: Breadcrumb */}
      <div style={{ fontSize: 13, color: '#5A7A8A', minWidth: 0, overflowWrap: 'anywhere' }}>
        <span style={{ color: '#0B1C24', fontWeight: 500 }}>ARION</span>
        <span style={{ margin: '0 6px', color: '#ccc' }}>&rsaquo;</span>
        <span>{section}</span>
        <span style={{ margin: '0 6px', color: '#ccc' }}>&rsaquo;</span>
        <span style={{ color: '#0B1C24', fontWeight: 500 }}>{page}</span>
      </div>

      {/* RIGHT: WP Admin button — IA staff only (D-ARION-G) */}
      {isFounder && (
        <button
          data-tour="wp-admin"
          onClick={handleWpAdmin}
          title={fillAgency("{agency} staff only. Clients do everything from the Portal.", agencyName)}
          style={{
            background: brandColor('#0C4A60'), color: '#fff', border: 'none',
            padding: '7px 14px', borderRadius: 6, fontSize: 12,
            fontWeight: 600, cursor: 'pointer',
          }}
        >
          WP Admin
        </button>
      )}
    </div>
  );
}
