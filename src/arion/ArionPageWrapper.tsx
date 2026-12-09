import { useLocation } from 'react-router-dom';
import { EngagementAlertCallout } from '../components/insights/EngagementAlertCallout';
import { useIsPhone } from '../hooks/useBreakpoint';
import { ArionPageHeader } from './components/ArionPageHeader';
import { useArionContext } from './useArionContext';
import { SiteEnvBanner } from './sites/StagingControls';
import { BRAND } from "../config/brand";
import { MANAGER_NAMES } from "../lib/managerNames";

const SECTION_MAP: Record<string, string> = {
  website: 'Website', hosting: 'Hosting', analytics: 'Website Analytics',
  seo: 'SEO', search: 'Search', business: 'Google Business Profile',
  brand: 'Brand', dashboard: 'Dashboard',
};

const PAGE_MAP: Record<string, string> = {
  overview: 'Overview', content: 'Content', staging: 'Staging', pages: 'Pages',
  ai_builder: 'AI Builder',
  content_seo_overview: 'Content SEO', security_overview: 'Security',
  security_vulnerabilities: 'Vulnerabilities', security_firewall: 'Firewall',
  performance_cache: 'Core Web Vitals', performance_images: 'Media',
  updates: 'Plugins', domain_dns: 'Domain & DNS', backups: 'Backups',
  traffic: 'Traffic', conversions: 'Conversions',
  ia_cross_platform: `${BRAND.platformShortName} Cross-Platform`, ia_cross_channel: `${BRAND.platformShortName} Cross-Platform`, ia_reports: `${BRAND.platformShortName} Insights`,
  rankings: 'Rankings', site_audit: 'Site Audit', competitors: 'Competitors',
  opportunities: 'Opportunities', performance: 'Performance',
  indexing: 'Search & Indexing', sitemaps: 'Sitemaps',
  core_web_vitals: 'Core Web Vitals', bing_copilot: 'Bing Copilot AI',
  bing_indexnow: 'Bing IndexNow', reviews: 'Reviews', insights: 'Performance',
  posts: 'Posts', services: 'Services', bing_overview: 'Bing Places',
  apple_overview: 'Apple Maps', settings: 'Settings', support: 'Support',
  redirects: 'Redirects & 404s',
};

// The ARION navigation of 22 Oct 2026 moved pages between sections without
// changing their addresses (so links and plan gates stay put). Their header
// says where they live in the menu now.
const MOVED_TITLES: Record<string, { section: string; page: string }> = {
  arion_website_security_overview: { section: 'Hosting', page: 'Security' },
  arion_website_performance_cache: { section: 'Website Analytics', page: 'Site speed' },
  arion_website_performance_images: { section: 'Website', page: 'Media' },
  arion_website_design: { section: 'Website', page: 'Brand & Layout' },
  arion_website_shop: { section: 'Website', page: 'Shop' },
  arion_search_performance: { section: 'SEO', page: 'Search Performance' },
  arion_seo_rankings: { section: 'SEO', page: 'Keywords & Rankings' },
  arion_seo_links_mentions: { section: 'SEO', page: 'Links & Mentions' },
  arion_seo_ai_search: { section: 'SEO', page: 'AI Search' },
  arion_business_listings: { section: 'Google Business Profile', page: 'Listings' },
  arion_seo_reports: { section: 'Insights', page: 'SEO report' },
  // IA Insights (23 Oct 2026): one "Insights" row; its areas and catalogue sit on the old keys.
  arion_ia_insights_health: { section: 'Insights', page: 'Overview' },
  arion_ia_insights_trends: { section: 'Insights', page: 'Trends' },
  arion_ia_insights_intelligence: { section: 'Insights', page: 'Intelligence' },
  arion_ia_insights_reports: { section: 'Insights', page: 'All reports' },
  // The Digital Brand Manager's strategy page (walk 18 Nov 2026: the bar read "ia · insights presence plan").
  arion_ia_insights_presence_plan: { section: 'Insights', page: MANAGER_NAMES.arion.plan },
  arion_publishing: { section: 'Settings', page: 'Publishing' },
  // Hosting > Mailboxes (16 Nov 2026): its key is the catalog's mailbox row, not arion_hosting_*.
  arion_mailboxes: { section: 'Hosting', page: 'Mailboxes' },
  // Page-by-page pre-walk, fourth pass (27 Nov 2026): the bar read "ARION > service > area", "ARION > plugin >
  // provisioning" and "Website Analytics > audience" (the key's own words, lower case). They say the menu's words.
  arion_service_area: { section: 'Settings', page: 'Service Area' },
  arion_plugin_provisioning: { section: 'Settings', page: 'Plugin Provisioning' },
  arion_analytics_audience: { section: 'Website Analytics', page: 'Audience' },
  arion_website_menus: { section: 'Website', page: 'Menus' },
  arion_business_locations: { section: 'Google Business Profile', page: 'Locations' },
};

export function deriveNames(pathname: string): { section: string; page: string } {
  // /app/services/arion_website_content → section=Website, page=Content
  const key = pathname.split('/').pop() || '';
  if (MOVED_TITLES[key]) return MOVED_TITLES[key];
  const parts = key.replace('arion_', '').split('_');

  if (parts[0] === 'dashboard') return { section: 'Dashboard', page: 'Overview' };

  const sectionKey = parts[0];
  const pageKey = parts.slice(1).join('_');

  return {
    section: SECTION_MAP[sectionKey] || sectionKey,
    page: PAGE_MAP[pageKey] || pageKey.replace(/_/g, ' '),
  };
}

// Every Website page carries the Staging / Production banner (SCOPE_ARION_REDESIGN step 5).
const WEBSITE_PAGES = new Set([
  'arion_website_overview', 'arion_website_pages', 'arion_website_posts', 'arion_website_performance_images',
  'arion_website_menus', 'arion_website_design', 'arion_website_shop', 'arion_website_staging',
]);

function WebsiteEnvBanner() {
  const { activeSiteId } = useArionContext();
  return activeSiteId ? <SiteEnvBanner siteId={activeSiteId} /> : null;
}

export function ArionPageWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { section, page } = deriveNames(location.pathname);
  const key = location.pathname.split('/').pop() || '';
  const phone = useIsPhone();

  return (
    <div className="arion-page">
      {/* Phone Dashboard (Codex phone r5, 9 Dec 2026): the set-up items come first, above the site picker. */}
      {phone && key === 'arion_dashboard' && <EngagementAlertCallout platform="arion" variant="top" />}
      <ArionPageHeader section={section} page={page} />
      {WEBSITE_PAGES.has(key) && <WebsiteEnvBanner />}
      {children}
    </div>
  );
}
