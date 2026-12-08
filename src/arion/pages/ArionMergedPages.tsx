import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { ArionPageTabs, usePopup } from '../components/ArionPageTabs';
import { Card, DetailsModal, EmptyPanel, ErrorBanner, HealthRow, Loading } from '../components/Ui';
import { useArionContext } from '../useArionContext';
import { useArionData } from '../useArionData';
import { PlanWall } from '../../components/PlanWall';
import { featureContext, planWallLocks } from '../../components/navVisibility';
import { useProductAccess } from '../../hooks/useProductAccess';
import { gateExemptServiceKey } from '../../lib/productAccess';
import { SeoRankings } from './seo/SeoRankings';
import { SeoKeywords } from './seo/SeoKeywords';
import { SeoCompetitors } from './seo/SeoCompetitors';
import { SeoMarketMonitor } from './seo/SeoMarketMonitor';
import { SeoSiteAudit } from './seo/SeoSiteAudit';
import { SeoAiSearch } from './seo/SeoAiSearch';
import { SeoAIPrompts } from './seo/SeoAIPrompts';
import { SearchIndexing } from './search/SearchIndexing';
import { SearchBingCopilot } from './search/SearchBingCopilot';
import { SecurityOverview } from './website/SecurityOverview';
import { SecurityVulnerabilities } from './website/SecurityVulnerabilities';
import { WebsiteUpdates } from './website/WebsiteUpdates';
import { BusinessBingOverview } from './business/BusinessBingOverview';
import { BusinessAppleOverview } from './business/BusinessAppleOverview';
import { SeoVsCompetitors } from './seo/SeoVsCompetitors';
import { SeoMapGrid } from './seo/SeoMapGrid';
import { SeoMentionFinder } from './seo/SeoMentionFinder';
import { SeoContentGap } from './seo/SeoContentGap';
import { SeoAuditFixPanel } from './seo/SeoAuditFixPanel';
import { SeoBingCrawlIssues } from './seo/SeoSearchExtras';

/**
 * ARION navigation (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22):
 * the pages that hold what used to be several pages. Each is the old pages'
 * own content, unchanged, behind tabs (arionNavMap.ARION_TABBED_PAGES) or
 * pop-ups; each tab and pop-up is gated on its old page's catalog key, so a
 * merge never changes what a plan can see.
 */

interface PopupDef { id: string; label: string; gate: string }

/** The buttons along the top of a page that open pop-ups (?open=<id>). A pop-up the plan does not include shows a lock. */
function PopupBar({ popups, onOpen }: { popups: PopupDef[]; onOpen: (id: string) => void }) {
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const ctx = featureContext(payload);
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', marginBottom: 12 }}>
      {popups.map((p) => {
        const locked = planWallLocks(p.gate, ctx, gateExemptServiceKey(p.gate));
        return (
          <button
            key={p.id}
            type="button"
            data-tour={`popup-${p.id}`}
            className="abtn"
            style={{ fontSize: 12, padding: '7px 14px', minHeight: 36, background: '#fff', color: '#0B1C24', border: '1px solid rgba(45,156,219,0.45)' }}
            onClick={() => onOpen(p.id)}
            title={locked ? 'Not in your plan' : undefined}
          >
            {p.label}
            {locked && <Lock size={11} style={{ marginLeft: 4, verticalAlign: '-1px' }} aria-label="Not in your plan" />}
          </button>
        );
      })}
    </div>
  );
}

function Popup({ id, open, title, gate, onClose, children }: {
  id: string; open: string | null; title: string; gate: string; onClose: () => void; children: React.ReactNode;
}) {
  if (open !== id) return null;
  return (
    <DetailsModal open onClose={onClose} title={title}>
      <PlanWall serviceKey={gate}>{children}</PlanWall>
    </DetailsModal>
  );
}

// ── SEO > Keywords & Rankings ────────────────────────────────────────────
const KEYWORD_POPUPS: PopupDef[] = [
  { id: 'research', label: 'Research keywords', gate: 'arion_seo_keywords' },
  { id: 'add', label: 'Add keyword', gate: 'arion_seo_keywords' },
  { id: 'competitors', label: 'Competitors', gate: 'arion_seo_competitors' },
];

export function SeoKeywordsRankings() {
  const [open, setOpen] = usePopup();
  return (
    <div>
      <PopupBar popups={KEYWORD_POPUPS} onOpen={setOpen} />
      <ArionPageTabs
        pageKey="arion_seo_rankings"
        render={(tab) => (
          tab === 'competitor-moves' ? <SeoMarketMonitor view="competitors" />
            : tab === 'map-grid' ? <SeoMapGrid />
              : <><SeoVsCompetitors /><SeoRankings /></>
        )}
      />
      <Popup id="research" open={open} title="Research keywords" gate="arion_seo_keywords" onClose={() => setOpen(null)}>
        <SeoKeywords focus="research" />
      </Popup>
      <Popup id="add" open={open} title="Add keyword" gate="arion_seo_keywords" onClose={() => setOpen(null)}>
        <SeoKeywords focus="add" />
      </Popup>
      <Popup id="competitors" open={open} title="Competitors" gate="arion_seo_competitors" onClose={() => setOpen(null)}>
        <SeoCompetitors />
      </Popup>
    </div>
  );
}

// ── SEO > Site Audit ─────────────────────────────────────────────────────
export function SeoSiteAuditTabs() {
  return (
    <ArionPageTabs
      pageKey="arion_seo_site_audit"
      render={(tab) => (
        tab === 'indexing' ? <><SearchIndexing /><SeoBingCrawlIssues /></>
          : tab === 'content-gap' ? <SeoContentGap />
            : <><SeoAuditFixPanel /><SeoSiteAudit /></>
      )}
    />
  );
}

// ── SEO > Links & Mentions ───────────────────────────────────────────────
// Two tabs (Brandon, 22 Oct 2026): Links (backlinks, link strength, Bing's
// inbound links; Growth and up) and Mentions (the mention finder's five lists,
// each with an "ask for the link"; Authority, the plan card below it).
export function SeoLinksMentions() {
  return (
    <ArionPageTabs
      pageKey="arion_seo_links_mentions"
      render={(tab) => (tab === 'mentions' ? <SeoMentionFinder /> : <SeoMarketMonitor view="links" />)}
    />
  );
}

// ── SEO > AI Search ──────────────────────────────────────────────────────
const AI_POPUPS: PopupDef[] = [{ id: 'prompts', label: 'Prompts we ask', gate: 'arion_seo_ai_prompts' }];

export function SeoAiSearchTabs() {
  const [open, setOpen] = usePopup();
  return (
    <div>
      <PopupBar popups={AI_POPUPS} onOpen={setOpen} />
      <ArionPageTabs
        pageKey="arion_seo_ai_search"
        render={(tab) => (tab === 'bing-copilot' ? <SearchBingCopilot /> : <SeoAiSearch />)}
      />
      <Popup id="prompts" open={open} title="Prompts we ask" gate="arion_seo_ai_prompts" onClose={() => setOpen(null)}>
        <SeoAIPrompts />
      </Popup>
    </div>
  );
}

// ── Hosting > Security ───────────────────────────────────────────────────
export function HostingSecurity() {
  return (
    <ArionPageTabs
      pageKey="arion_website_security_overview"
      render={(tab) => (
        tab === 'vulnerabilities' ? <SecurityVulnerabilities />
          : tab === 'plugins' ? <WebsiteUpdates />
            : <SecurityOverview />
      )}
    />
  );
}

// ── Google Business Profile > Listings ──────────────────────────────────────────
export function BusinessListings() {
  return (
    <ArionPageTabs
      pageKey="arion_business_listings"
      render={(tab) => (
        tab === 'google' ? <ListingSummary only="google" />
          : tab === 'bing' ? <BusinessBingOverview />
            : tab === 'apple' ? <BusinessAppleOverview />
              : <ListingSummary />
      )}
    />
  );
}

type ListingSource = 'google' | 'bing' | 'apple';
const LISTING_NAME: Record<ListingSource, string> = { google: 'Google Business Profile', bing: 'Bing Places', apple: 'Apple Maps' };
const LISTING_TAB: Record<ListingSource, string> = { google: 'google', bing: 'bing', apple: 'apple' };

/** All (or one) listing at a glance: claimed or not, and the name, phone and address each one shows. */
function ListingSummary({ only }: { only?: ListingSource }) {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const sources: ListingSource[] = only ? [only] : ['google', 'bing', 'apple'];
  const { data, loading, error } = useArionData(
    () => activeSiteId
      ? Promise.all(sources.map((s) => arionApi.getMyBusiness(s, activeSiteId).catch(() => null)))
      : Promise.resolve(null),
    [activeSiteId, only],
  );
  if (loading) return <Loading />;
  if (error) return <ErrorBanner message={error} />;
  if (!selectedSite) return <EmptyPanel message="No site selected." />;
  const rows = sources.map((s, i) => ({ source: s, profile: ((data as any[] | null)?.[i] as any)?.profile ?? null }));

  return (
    <div>
      {rows.map(({ source, profile }) => {
        // Google answers connected for the account even before a listing is
        // picked, so a Google listing counts only once it has its details
        // (the same "choose your listing" state Overview shows).
        const claimed = profile?.connected === true
          && (source !== 'google' || !!(profile?.displayName || profile?.phone || profile?.address));
        return (
          <Card key={source} title={LISTING_NAME[source]} style={{ marginBottom: 12 }}>
            <HealthRow label="Listing" status={claimed ? 'ok' : 'warn'} value={claimed ? 'Claimed and connected' : 'Not connected yet'} />
            <HealthRow label="Business name" status={profile?.displayName ? 'ok' : 'warn'} value={profile?.displayName ?? '--'} />
            <HealthRow label="Phone" status={profile?.phone ? 'ok' : 'warn'} value={profile?.phone ?? '--'} />
            <HealthRow label="Address" status={profile?.address ? 'ok' : 'warn'} value={typeof profile?.address === 'string' ? profile.address : (profile?.address ? 'On file' : '--')} />
            <div style={{ marginTop: 10, fontSize: 12 }}>
              {source === 'google' ? (
                <Link to="/app/services/arion_business_overview">Change your Google listing on Overview →</Link>
              ) : !only ? (
                <Link to={`/app/services/arion_business_listings?tab=${LISTING_TAB[source]}`}>Open the {source === 'bing' ? 'Bing' : 'Apple'} tab →</Link>
              ) : null}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
