// AddWebsiteLink — the way in to "Add a website" (/app/sites/new) from ARION.
//
// SCOPE_ARION_REDESIGN step 1 defect (22 Oct 2026): the Add a website flow had
// no door anywhere in the app (not on the old Digital Presence Dashboard, not
// in the page search), though the help index named that path. It now sits
// where people look: beside the site picker at the top of every ARION page,
// and on Website, Overview when there is no website yet. The help index path
// (src/help/helpTerms.ts sites_new) says exactly that.
import { Link } from 'react-router-dom';

export const ADD_WEBSITE_PATH = '/app/sites/new';
export const ADD_WEBSITE_LABEL = 'Add a website';
/**
 * Business groups (approved mockup MOCKUP_BUSINESS_GROUP_2026-11-11, tab 5: "The same step opens
 * from ARION > Add a website > 'A different business'"): the TARGET of that choice, Add a business to
 * your group, with the way back to Add a website. Add a website (MOCKUP_ADD_A_WEBSITE_2026-11-11,
 * approved 15 Nov 2026) links here from step 1, "A different business" > "Its own business, linked as a
 * sister" (pages/sites/AddWebsiteFlow.tsx); the constant lives in arion/addWebsite/addWebsiteFlow.ts.
 */
export { ADD_BUSINESS_FROM_ADD_WEBSITE } from '../addWebsite/addWebsiteFlow';
export const NO_WEBSITE_SENTENCE = "You don't have a website with us yet. Add one and we'll build it and keep it running.";

export function AddWebsiteLink({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to={ADD_WEBSITE_PATH}
      data-add-website
      data-tour="add-website"
      style={{
        fontSize: compact ? 11 : 13, fontWeight: 600, color: compact ? 'var(--arion-sky, #2D9CDB)' : '#fff',
        background: compact ? 'transparent' : 'var(--arion-sky, #2D9CDB)',
        border: compact ? '1px solid rgba(45,156,219,0.35)' : 'none',
        borderRadius: 6, padding: compact ? '2px 8px' : '8px 14px', textDecoration: 'none', whiteSpace: 'nowrap',
      }}
    >
      + {ADD_WEBSITE_LABEL}
    </Link>
  );
}

/** Website, Overview with no website: say so, and offer the way in. */
export function NoWebsitePanel() {
  return (
    <div data-no-website style={{ background: '#fff', border: '1px solid rgba(45,156,219,0.12)', borderRadius: 10, padding: 24, textAlign: 'center' }}>
      <div style={{ fontSize: 14, color: '#0B1C24', marginBottom: 12 }}>{NO_WEBSITE_SENTENCE}</div>
      <AddWebsiteLink />
    </div>
  );
}
