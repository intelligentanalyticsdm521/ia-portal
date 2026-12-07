import { LEADGEN_ENABLED, LEADGEN_LOCKED_KEYS } from './featureFlags';
import type { FeatureMap } from '../lib/entitlements';
import { BRAND } from "./brand";
import { MANAGER_NAMES } from "../lib/managerNames";

export type ServiceStatus = 'enabled' | 'not_subscribed' | 'coming_soon';

// 2026-10-11 (feature catalog, SCOPE_FEATURE_CATALOG_2026-10-11 §2.5): this
// file names the PAGES (key, name, section, route, description) and nothing
// about plans. Each key is a feature key in platform-api's one list
// (db/seed/feature_catalog.json -> core.features). Whether a page is live,
// coming soon or cut, and whether the business's plan includes it, is the
// catalog's answer on /me/entitlements (features[key]); the old
// `defaultStatus` and `tierGate` columns here are deleted (replace means
// delete). test/nav-keys-in-catalog.test.mjs pins every key to the catalog.

export interface PortalService {
  key: string;
  displayName: string;
  section: 'Shared' | 'ARION' | 'STELLA' | 'OLIVER' | 'LUMEN' | 'FORGE' | 'ARGUS' | 'CONSULTING' | 'MY_BRAND';
  route: string;
  description: string;
}

// Platform descriptors locked by Brandon 2026-07-22 (cosmetic pass) — one or
// two words per platform, used verbatim in IconRail taglines + SubNav headers.
export const LAYER_LABELS: Record<PortalService['section'], string> = {
  Shared: 'Overview',
  ARION: 'ARION: Digital Presence',
  STELLA: 'STELLA: Expenses & Data',
  OLIVER: 'OLIVER: Operations',
  LUMEN: 'SPARK: CRM',
  MY_BRAND: 'Creative Studio',
  FORGE: 'FORGE: Custom Software',
  ARGUS: 'ARGUS: Automations',
  CONSULTING: 'CONSULTING: Projects'
};

const RAW_SERVICE_CATALOG: PortalService[] = [
  {
    key: 'portal_overview',
    displayName: 'Overview',
    section: 'Shared',
   
    route: '/app/overview',
    description: 'High-level account overview and shortcuts into each Intelligence Layer.'
  },
  // ARION — Full Web & Digital Presence suite (46 pages)
  { key: 'arion_onboarding', displayName: 'Get Started', section: 'ARION', route: '/app/services/arion_onboarding', description: 'Guided onboarding: site, GA4, Search Console, Business Profile, Bing, SEO add-on.' },
  { key: 'arion_dashboard', displayName: 'Dashboard', section: 'ARION', route: '/app/services/arion_dashboard', description: 'High-level ARION dashboard with website, hosting, SEO, and business profile status.' },
  { key: 'arion_website_overview', displayName: 'Website Overview', section: 'ARION', route: '/app/services/arion_website_overview', description: 'Website health summary: uptime, WordPress version, plugin status, and quick actions.' },
  { key: 'arion_website_content', displayName: 'Website Content', section: 'ARION', route: '/app/services/arion_website_content', description: 'Page and post content inventory with last-modified dates and publish status.' },
  // Site builder Phase 1A (2026-09-05) — edit the words and pictures on a page
  // from the Portal instead of opening WordPress. Every ARION tier (W-4).
  { key: 'arion_website_posts', displayName: 'Posts', section: 'ARION', route: '/app/services/arion_website_posts', description: 'Every post on your website, its own list as in WordPress. Add New Post opens the builder on a headline and a paragraph.' },
  { key: 'arion_website_pages', displayName: 'Pages', section: 'ARION', route: '/app/services/arion_website_pages', description: 'Every page on your website, built the way you would build it anywhere else: sections on a canvas, a widget panel beside them, and Publish when it looks right. Ask IDA is the gold button inside it.' },
  // F-AI-WB (re-added 2026-06-28) — catalog entry was lost during a scope flip;
  // SubNav + ServiceRouter case were re-added but this entry was missed,
  // causing the URL to render "Service not found". Scope: overnight-report/
  // 38_AI_WEBSITE_BUILDER_v2_SCOPE.md + FEATURE_AI_BUILDER.md.
  // Site builder pack 2 (2026-09-09) — the two jobs that are the same on every
  // page and could only be done by signing into WordPress. Every ARION tier.
  { key: 'arion_website_menus', displayName: 'Menus', section: 'ARION', route: '/app/services/arion_website_menus', description: 'What people click to get around your website. Add a page you just built, reorder it, and choose where it shows.' },
  { key: 'arion_website_design', displayName: 'Brand & Layout', section: 'ARION', route: '/app/services/arion_website_design', description: 'Your site identity, colors, text styles, and what sits at the top and bottom of every page.' },
  { key: 'arion_website_content_seo_overview', displayName: 'Content SEO', section: 'ARION', route: '/app/services/arion_website_content_seo_overview', description: 'Rank Math SEO coverage: per-page and per-post scores, focus keywords, schema, and top optimization opportunities.' },
  { key: 'arion_website_security_overview', displayName: 'Security', section: 'ARION', route: '/app/services/arion_website_security_overview', description: 'Hosting security: the certificate, scans and sign-in protection. On a WordPress site, Vulnerabilities and Plugins are tabs here.' },
  { key: 'arion_website_security_vulnerabilities', displayName: 'Security Vulnerabilities', section: 'ARION', route: '/app/services/arion_website_security_vulnerabilities', description: 'Known plugin and theme vulnerabilities with severity and patch status.' },
  { key: 'arion_website_security_firewall', displayName: 'Security Firewall', section: 'ARION', route: '/app/services/arion_website_security_firewall', description: 'Shield Security firewall rules, blocked IPs, and brute-force protection status.' },
  { key: 'arion_website_performance_cache', displayName: 'Site speed', section: 'ARION', route: '/app/services/arion_website_performance_cache', description: 'How fast your website feels to a real visitor (Core Web Vitals), with the cache and its purge controls.' },
  { key: 'arion_website_performance_images', displayName: 'Media', section: 'ARION', route: '/app/services/arion_website_performance_images', description: 'The pictures on your website, their sizes, and how much smaller they can be made.' },
  { key: 'arion_website_updates', displayName: 'Website Updates', section: 'ARION', route: '/app/services/arion_website_updates', description: 'Pending WordPress core, plugin, and theme updates with compatibility notes.' },
  { key: 'arion_website_staging', displayName: 'Website Staging', section: 'ARION', route: '/app/services/arion_website_staging', description: 'Staging environment status, sync actions, and deploy history.' },
  { key: 'arion_website_shop', displayName: 'Shop', section: 'ARION', route: '/app/services/arion_website_shop', description: 'Sell products and take donations on your website, paid through OLIVER Payments.' },
  { key: 'arion_website_support', displayName: 'Website Support', section: 'ARION', route: '/app/services/arion_website_support', description: 'Support ticket history and quick-request submission for website issues.' },
  { key: 'arion_website_settings', displayName: 'Website Settings', section: 'ARION', route: '/app/services/arion_website_settings', description: 'Site-level configuration: PHP version, WP settings, and environment variables.' },
  { key: 'arion_hosting_overview', displayName: 'Hosting Overview', section: 'ARION', route: '/app/services/arion_hosting_overview', description: 'Hosting plan summary: server health, resource usage, and uptime.' },
  { key: 'arion_hosting_domain_dns', displayName: 'Domain & DNS', section: 'ARION', route: '/app/services/arion_hosting_domain_dns', description: 'Domain registration, DNS records, SSL certificate status, and propagation checks.' },
  { key: 'arion_hosting_backups', displayName: 'Backups', section: 'ARION', route: '/app/services/arion_hosting_backups', description: 'Backup schedule, retention, restore points, and download options.' },
  { key: 'arion_mailboxes', displayName: 'Mailboxes', section: 'ARION', route: '/app/services/arion_mailboxes', description: 'Business mailboxes on your own domain (info@, sales@): make one, set a new password, and the email records your domain needs.' },
  { key: 'arion_hosting_performance', displayName: 'Hosting Performance', section: 'ARION', route: '/app/services/arion_hosting_performance', description: 'Server response times, PHP workers, bandwidth, and resource utilization.' },
  { key: 'arion_analytics_overview', displayName: 'Analytics Overview', section: 'ARION', route: '/app/services/arion_analytics_overview', description: 'Google Analytics summary: sessions, users, bounce rate, and top pages.' },
  { key: 'arion_analytics_traffic', displayName: 'Analytics Traffic', section: 'ARION', route: '/app/services/arion_analytics_traffic', description: 'Traffic sources, channels, referrals, and acquisition trends.' },
  { key: 'arion_analytics_audience', displayName: 'Analytics Audience', section: 'ARION', route: '/app/services/arion_analytics_audience', description: 'New vs returning users, browser breakdown, hourly and daily patterns.' },
  { key: 'arion_analytics_content', displayName: 'Analytics Content', section: 'ARION', route: '/app/services/arion_analytics_content', description: 'Top pages by views and engagement, landing page performance.' },
  { key: 'arion_analytics_conversions', displayName: 'Analytics Conversions', section: 'ARION', route: '/app/services/arion_analytics_conversions', description: 'Form submissions, engagement metrics, and conversion tracking.' },
  { key: 'arion_analytics_pages', displayName: 'Analytics Pages', section: 'ARION', route: '/app/services/arion_analytics_pages', description: 'Per-page analytics: pageviews, time on page, and exit rates.' },
  { key: 'arion_analytics_reports', displayName: 'Analytics Reports', section: 'ARION', route: '/app/services/arion_analytics_reports', description: 'Scheduled and on-demand analytics reports with PDF export.' },
  { key: 'arion_analytics_ia_cross_platform', displayName: `${BRAND.platformShortName} Cross-Platform Insights`, section: 'ARION', route: '/app/services/arion_analytics_ia_cross_platform', description: 'Cross-platform analytics funnel combining web, search, and business data.' },
  // Back-compat alias — old route /arion_analytics_ia_cross_channel still
  // resolves to the same page so existing bookmarks/deep links keep working.
  { key: 'arion_analytics_ia_cross_channel', displayName: `${BRAND.platformShortName} Cross-Platform Insights`, section: 'ARION', route: '/app/services/arion_analytics_ia_cross_channel', description: 'Legacy alias: see arion_analytics_ia_cross_platform.' },
  { key: 'arion_analytics_ia_reports', displayName: `${BRAND.platformShortName} Insight Reports`, section: 'ARION', route: '/app/services/arion_analytics_ia_reports', description: 'ARGUS-powered automated insight reports with AI-generated recommendations.' },
  // v5.x — new IA Insights architecture (top-level)
  // v7.0 — Health pages own the 4-gauge + 2 bar-chart composite; Trends/Intelligence host the report engines.
  { key: 'arion_ia_insights_health', displayName: `${BRAND.platformShortName} Insights: Health`, section: 'ARION', route: '/app/services/arion_ia_insights_health', description: 'ARION Health composite: Overall Business Score, ARION Score, Trend Score, Intelligence Score, plus the trend/intelligence breakdown bars.' },
  { key: 'arion_ia_insights_trends', displayName: `${BRAND.platformShortName} Insights: Trends`, section: 'ARION', route: '/app/services/arion_ia_insights_trends', description: '8 ARION Trend reports with dedicated analytical engines per business question: Visibility, Audience, Conversion, Search, Content, Local, Technical, Business Presence Score.' },
  { key: 'arion_ia_insights_reports', displayName: `${BRAND.platformShortName} Insights: Reports`, section: 'ARION', route: '/app/services/arion_ia_insights_reports', description: 'The catalog of every report produced for this site, grouped by the part of the digital presence it covers. Third door into the same report definition the operational pages and the Trends drill-down render.' },
  { key: 'arion_ia_insights_intelligence', displayName: `${BRAND.platformShortName} Insights: Intelligence`, section: 'ARION', route: '/app/services/arion_ia_insights_intelligence', description: 'Modeled cross-product Intelligence reports: Acquisition Efficiency, Lead Source Quality, Content ROI, Reputation→Revenue, Visibility Trajectory, Competitive Gap.' },
  // IDA as your manager (MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, question 18): each product's plan page in its Insights, Business.
  { key: 'arion_ia_insights_presence_plan', displayName: MANAGER_NAMES.arion.plan, section: 'ARION', route: '/app/services/arion_ia_insights_presence_plan', description: `The ${MANAGER_NAMES.arion.name}: its plan, results, changes and what needs you, by quarter (IDA Ultra).` },
  { key: 'arion_publishing', displayName: 'Publishing', section: 'ARION', route: '/app/services/arion_publishing', description: 'How the website goes live (Static or WordPress), where each environment publishes, and the tracking and scripts on every page.' },
  { key: 'arion_service_area', displayName: 'Service Area', section: 'ARION', route: '/app/services/arion_service_area', description: 'Service area config (city, state, regions, ZIPs). Drives the geographic relevance check in the Visibility & Reach trend engine.' },
  { key: 'spark_ia_insights_health', displayName: `${BRAND.platformShortName} Insights: Health`, section: 'LUMEN', route: '/app/services/spark_ia_insights_health', description: 'SPARK Health composite: Overall Business Score, SPARK Score, Trend Score, Intelligence Score, plus the trend/intelligence breakdown bars.' },
  { key: 'spark_ia_insights_trends', displayName: `${BRAND.platformShortName} Insights: Trends`, section: 'LUMEN', route: '/app/services/spark_ia_insights_trends', description: 'SPARK Trend reports: Contact Health, Lead Pipeline, Campaign Performance, Marketing Attribution, Customer Segmentation, Automation Effectiveness, Retention Risk, Revenue Attribution.' },
  { key: 'spark_ia_insights_intelligence', displayName: `${BRAND.platformShortName} Insights: Intelligence`, section: 'LUMEN', route: '/app/services/spark_ia_insights_intelligence', description: 'Modeled SPARK Intelligence reports: Churn Prediction, LTV Cohorts, Campaign ROI, Optimal Send Time, Segment Forecast.' },
  { key: 'spark_ia_insights_growth_plan', displayName: MANAGER_NAMES.spark.plan, section: 'LUMEN', route: '/app/services/spark_ia_insights_growth_plan', description: `The ${MANAGER_NAMES.spark.name}'s ${MANAGER_NAMES.spark.plan} by quarter: Plan, Results (the Growth scorecard), Adjustments and Needs you (IDA Ultra).` },
  { key: 'spark_service_category', displayName: 'Service Category', section: 'LUMEN', route: '/app/services/spark_service_category', description: `Industry classification (home services, legal, health, b2b) that drives benchmark selection in SPARK + OLIVER ${BRAND.platformShortName} Insights.` },
  { key: 'oliver_ia_insights_health', displayName: `${BRAND.platformShortName} Insights: Health`, section: 'OLIVER', route: '/app/services/oliver_ia_insights_health', description: 'OLIVER Health composite: Overall Business Score, OLIVER Score, Trend Score, Intelligence Score, plus the trend/intelligence breakdown bars.' },
  { key: 'oliver_ia_insights_trends', displayName: `${BRAND.platformShortName} Insights: Trends`, section: 'OLIVER', route: '/app/services/oliver_ia_insights_trends', description: 'OLIVER Trend reports: Operations Health, Revenue Performance, Cash Flow, Quote Win Rate, Customer Retention, Crew Capacity, Service Line, Seasonal Planning.' },
  { key: 'oliver_ia_insights_intelligence', displayName: `${BRAND.platformShortName} Insights: Intelligence`, section: 'OLIVER', route: '/app/services/oliver_ia_insights_intelligence', description: 'Modeled OLIVER Intelligence reports: Demand Forecast, Cash Pressure, Churn Prediction, Pipeline Revenue, Crew Utilization, Margin Analysis.' },
  { key: 'oliver_ia_insights_office_plan', displayName: MANAGER_NAMES.oliver.plan, section: 'OLIVER', route: '/app/services/oliver_ia_insights_office_plan', description: `The ${MANAGER_NAMES.oliver.name}: its plan, results, changes and what needs you, by quarter (IDA Ultra).` },
  { key: 'argus_ia_insights', displayName: `ARGUS ${BRAND.platformShortName} Insights`, section: 'ARGUS', route: '/app/services/argus_ia_insights', description: 'Cross-platform intelligence. Business Pulse composite gauge plus 6 cross-platform reports: Web-to-Revenue Funnel, Acquisition Quality, Marketing→Ops Loop, CLV, Retention Recovery, Growth Composite.' },
  // v9.0 — ARGUS as full product (Health/Trends/Intelligence/Cross-Platform) per Platform Intelligence & ARGUS spec.
  { key: 'argus_health', displayName: 'ARGUS: Health', section: 'ARGUS', route: '/app/services/argus_health', description: 'ARGUS Health composite: Business Pulse, ARGUS Platform Score, Trend Score, Intelligence Score, plus active-products indicator and 2 bar charts.' },
  { key: 'argus_trends', displayName: 'ARGUS: Trends', section: 'ARGUS', route: '/app/services/argus_trends', description: 'ARGUS Trend reports: Automation Health, Event Flow, Workflow Performance, Cross-Product Trigger Chains.' },
  { key: 'argus_intelligence', displayName: 'ARGUS: Intelligence', section: 'ARGUS', route: '/app/services/argus_intelligence', description: '5 ARGUS Intelligence reports: Platform Connectivity Health, Automation ROI, Event Volume Anomaly Detection, Cross-Platform Data Quality, Workflow Optimization.' },
  // 2026-06-21: page renamed to "IA Insights — Intelligence" to align with
  // the per-platform Insights pattern.
  // 2026-06-22: canonical service key renamed to `argus_cross_platform`.
  // Legacy `argus_cross_channel` retained as a back-compat alias below.
  { key: 'argus_cross_platform', displayName: `${BRAND.platformShortName} Insights: Intelligence`, section: 'ARGUS', route: '/app/services/argus_cross_platform', description: 'Six ARGUS Intelligence reports: Acquisition Performance, Marketing Effectiveness, Reputation Impact, Channel Performance, Customer Lifetime Value, Business Health Trajectory.' },
  // ARGUS → Agents (2026-10-15, scope SCOPE_PLATFORM_AGENTS §2.5) — the
  // Overview and one page per agent. Replaced the three employee rows
  // (argus_team_web / _marketer / _office, deleted; their links redirect).
  // ARGUS → ARGUS AI (agents phase B, scope §2.6-2.7; renamed 21 Oct 2026, key unchanged). "Ask ARGUS" is the chat bubble.
  // 11 Nov 2026 (approved Ask IDA mockup): Ask IDA's full chat page; the key, section and address are unchanged.
  { key: 'argus_chat', displayName: 'Ask IDA', section: 'ARGUS', route: '/app/services/argus_chat', description: 'Ask IDA, the full chat page: your projects and chats, the conversation, and where IDA sent each part. IDA Basic answers for free; IDA Advanced does the work and uses your AI usage. Nothing is posted or sent until you say yes.' },
  { key: 'argus_agents', displayName: 'Agents: Overview', section: 'ARGUS', route: '/app/services/argus_agents', description: 'Every agent, switched on or not: its roles, what it did this week, and how much of your usage it used.' },
  { key: 'argus_agent_arion', displayName: 'ARION', section: 'ARGUS', route: '/app/services/argus_agent_arion', description: 'Your digital presence: SEO, social posts, blog posts and review replies.' },
  { key: 'argus_agent_spark', displayName: 'SPARK', section: 'ARGUS', route: '/app/services/argus_agent_spark', description: 'Your marketing: email and text campaigns, boosted posts, ads and promotions.' },
  { key: 'argus_agent_oliver', displayName: 'OLIVER', section: 'ARGUS', route: '/app/services/argus_agent_oliver', description: 'Your office: new inquiries, follow-ups on quotes and invoices, reviews after a job, and who takes each job.' },
  { key: 'argus_agent_stella', displayName: 'STELLA', section: 'ARGUS', route: '/app/services/argus_agent_stella', description: 'Coming soon: your books and your records.' },
  { key: 'argus_agent_argus', displayName: 'ARGUS', section: 'ARGUS', route: '/app/services/argus_agent_argus', description: 'Research: answers from your own data and the web, with sources.' },
  { key: 'argus_workflows', displayName: 'ARGUS: Workflows', section: 'ARGUS', route: '/app/services/argus_workflows', description: 'Every process that runs for your business in one list: what starts it, whether it runs automatically or waits for you, and what it did.' },
  { key: 'argus_automations', displayName: 'ARGUS: Automations', section: 'ARGUS', route: '/app/services/argus_automations', description: 'Every setting that makes something happen on its own, one on each feature, grouped by product, with a link to where it is set.' },
  { key: 'argus_cross_channel', displayName: `${BRAND.platformShortName} Insights: Intelligence`, section: 'ARGUS', route: '/app/services/argus_cross_channel', description: 'Legacy alias: see argus_cross_platform.' },
  { key: 'arion_seo_overview', displayName: 'SEO Overview', section: 'ARION', route: '/app/services/arion_seo_overview', description: 'SEO summary: What to do next (3 to 5 actions from your own data), our visibility score, tracked keywords, and trends.' },
  { key: 'arion_seo_keywords', displayName: 'SEO Keywords', section: 'ARION', route: '/app/services/arion_seo_keywords', description: 'Keyword research wizard plus tracked-keyword management: add, remove, run suggestions/related/longtail/questions.' },
  { key: 'arion_seo_rankings', displayName: 'Keywords & Rankings', section: 'ARION', route: '/app/services/arion_seo_rankings', description: 'Where you rank for each tracked keyword beside your competitors, the Map grid (where you show on the map across your area) and competitor moves; research keywords, add keywords and manage competitors in pop-ups.' },
  { key: 'arion_seo_site_audit', displayName: 'SEO Site Audit', section: 'ARION', route: '/app/services/arion_seo_site_audit', description: 'Technical SEO audit results with Fix it / Approve / How to, Indexing (with Bing crawl issues), and the competitor content gap.' },
  { key: 'arion_seo_competitors', displayName: 'SEO Competitors', section: 'ARION', route: '/app/services/arion_seo_competitors', description: 'Competitor visibility comparison, shared keywords, and gap analysis.' },
  { key: 'arion_seo_redirects', displayName: 'Redirects & 404s', section: 'ARION', route: '/app/services/arion_seo_redirects', description: 'Send old addresses on your website to new ones, and see the pages people asked for that your website does not have.' },
  { key: 'arion_seo_ai_search', displayName: 'AI Search', section: 'ARION', route: '/app/services/arion_seo_ai_search', description: 'Whether AI assistants mention your business: Google AI Overviews and AI Mode, ChatGPT, Gemini and Bing Copilot. The prompts we ask are in a pop-up.' },
  { key: 'arion_seo_ai_prompts', displayName: 'AI Search Prompts', section: 'ARION', route: '/app/services/arion_seo_ai_prompts', description: 'SEO add-on, Growth/Authority only: manage the AI search prompts we check on each engine for brand mentions.' },
  { key: 'arion_seo_market_monitor', displayName: 'Market Monitor', section: 'ARION', route: '/app/services/arion_seo_market_monitor', description: 'SEO add-on, Authority tier only: new/lost backlinks, competitor page changes, and large ranking moves.' },
  { key: 'arion_seo_links_mentions', displayName: 'Links & Mentions', section: 'ARION', route: '/app/services/arion_seo_links_mentions', description: 'The mention finder (pages that name you without a link, link to the wrong place or print the wrong phone, name your competitors but not you, and AI sources that skip you, each with an ask for the link; SEO add-on, Authority) and the websites that link to yours (SEO add-on, Growth and up).' },
  { key: 'arion_seo_opportunities', displayName: 'SEO Opportunities', section: 'ARION', route: '/app/services/arion_seo_opportunities', description: 'Keyword and content opportunities from your Search Console searches and our rank checks.' },
  { key: 'arion_seo_reports', displayName: 'SEO Reports', section: 'ARION', route: '/app/services/arion_seo_reports', description: 'Scheduled SEO reports with ranking snapshots and audit summaries.' },
  { key: 'arion_search_performance', displayName: 'Search Performance', section: 'ARION', route: '/app/services/arion_search_performance', description: 'Google Search Console performance: clicks, impressions, CTR, and position.' },
  { key: 'arion_search_indexing', displayName: 'Search Indexing', section: 'ARION', route: '/app/services/arion_search_indexing', description: 'Index coverage status, crawl errors, and URL inspection results.' },
  { key: 'arion_search_sitemaps', displayName: 'Search Sitemaps', section: 'ARION', route: '/app/services/arion_search_sitemaps', description: 'Sitemap submission status, indexed URL counts, and sitemap errors.' },
  { key: 'arion_search_core_web_vitals', displayName: 'Core Web Vitals', section: 'ARION', route: '/app/services/arion_search_core_web_vitals', description: 'LCP, FID, CLS, and INP scores from CrUX with mobile and desktop breakdowns.' },
  { key: 'arion_search_bing_copilot', displayName: 'Bing Copilot', section: 'ARION', route: '/app/services/arion_search_bing_copilot', description: 'Bing Copilot AI appearance tracking and citation monitoring.' },
  { key: 'arion_search_bing_indexnow', displayName: 'Bing IndexNow', section: 'ARION', route: '/app/services/arion_search_bing_indexnow', description: 'IndexNow submission history, accepted URLs, and instant indexing status.' },
  { key: 'arion_business_overview', displayName: 'Business Overview', section: 'ARION', route: '/app/services/arion_business_overview', description: 'Google Business Profile summary: listing status, hours, and categories.' },
  { key: 'arion_business_locations', displayName: 'Business Locations', section: 'ARION', route: '/app/services/arion_business_locations', description: 'All Google Business Profile locations imported for this business: pick which is the primary and re-sync from Google.' },
  { key: 'arion_business_reviews', displayName: 'Business Reviews', section: 'ARION', route: '/app/services/arion_business_reviews', description: 'Customer reviews across Google, Bing, and Apple with sentiment tracking.' },
  { key: 'arion_business_insights', displayName: 'Business Performance', section: 'ARION', route: '/app/services/arion_business_insights', description: 'GBP performance metrics: searches, views, direction requests, and calls.' },
  { key: 'arion_business_posts', displayName: 'Business Posts', section: 'ARION', route: '/app/services/arion_business_posts', description: 'Google Business Profile posts: updates, offers, and event announcements.' },
  { key: 'arion_business_services', displayName: 'Business Services', section: 'ARION', route: '/app/services/arion_business_services', description: 'GBP services and product catalog management.' },
  { key: 'arion_business_listings', displayName: 'Listings', section: 'ARION', route: '/app/services/arion_business_listings', description: 'Your business listings on Google, Bing Places and Apple Maps in one place: All, Google, Bing and Apple.' },
  { key: 'arion_business_bing_overview', displayName: 'Bing Places', section: 'ARION', route: '/app/services/arion_business_bing_overview', description: 'Bing Places for Business listing status and profile management.' },
  { key: 'arion_business_apple_overview', displayName: 'Apple Business Connect', section: 'ARION', route: '/app/services/arion_business_apple_overview', description: 'Apple Business Connect listing and Apple Maps presence management.' },
  { key: 'arion_brand', displayName: 'Your Brand', section: 'ARION', route: '/app/services/arion_brand', description: 'Brand management tools: assets, style guides, and digital brand presence.' },
  // (My Brand entries live under the MY_BRAND section block further down —
  // sibling Wave 2 agent owns the full taxonomy. Don't add LUMEN-scoped
  // duplicates here.)
  { key: 'arion_usage', displayName: 'Plan & Pricing', section: 'ARION', route: '/app/services/arion_usage', description: 'ARION hosting tier comparison + SEO add-on picker with live total.' },
  { key: 'arion_plugin_provisioning', displayName: 'Plugin Provisioning', section: 'ARION', route: '/app/services/arion_plugin_provisioning', description: 'Mint plugin provisioning codes: WP-CLI zero-touch, magic link, or manual paste install paths.' },
  // ── STELLA — Ledger + Unit Economics 4-nav shell (August build) ────────────
  // Supersedes the parked 0.1.0 MLP (stella_coming Overview + stella_expenses_coming
  // Expenses), which read oliver-api /expenses + /stella/pnl. This is the full
  // product shape: Ledger + Unit Economics LIVE, Custom Reporting live (the
  // Database Manager was retired 22 Oct 2026). See STELLA_Ledger_And_UnitEconomics_Scope_v1_0.
  //
  // LEDGER (Layer 1 — LIVE)
  // 2026-07-30 consolidation — founder capped every sub-nav at 8 items.
  // Ledger collapsed 18 → 6: Income + Recurring became Transactions tabs,
  // Receipts became a modal hint on Transactions (OCR ships in the Ingestion
  // phase), Mileage + Materials merged into one two-tab page, the seven
  // reports collapsed into ONE Reports page (P&L live, rest land P2), and
  // Bank Connections + Period Close moved to the SETTINGS hub — they are
  // settings, not daily-work nav (see stella_settings_* below).
  // DASHBOARD (2 Oct 2026) — the PRODUCT dashboard, named and placed the way
  // OLIVER / SPARK / ARION name and place theirs: "Dashboard", first item of
  // the product nav, so first-item-wins (AppShell defaultRouteFor) makes it
  // what STELLA's rail icon opens. Brandon: "STELLA is supposed to have it's
  // own dashboard/overview … that's where the platform cross features stuff
  // lives, like finish set up". Ledger → Overview below is the LEDGER feature's
  // overview and stays the Ledger group's landing.
  { key: 'stella_dashboard', displayName: 'Dashboard', section: 'STELLA', route: '/app/services/stella_dashboard', description: 'Everything across STELLA in one place: what is left to set up, what needs you (inbox, bills, money owed to you, month-end close), and a way into every part.' },
  { key: 'stella_ledger_overview', displayName: 'Overview', section: 'STELLA', route: '/app/services/stella_ledger_overview', description: 'Your bookkeeping at a glance: month money in/out/net, cash-flow trend, bank balances, what needs review, and what you\'re owed.' },
  { key: 'stella_ledger_inbox', displayName: 'Inbox', section: 'STELLA', route: '/app/services/stella_ledger_inbox', description: 'Needs-review queue: uncategorized, flagged and duplicate transactions with one-tap accept/reject.' },
  { key: 'stella_ledger_transactions', displayName: 'Transactions', section: 'STELLA', route: '/app/services/stella_ledger_transactions', description: 'The canonical ledger: every money-in and money-out line with income, expense, and recurring views, manual record entry, and personal-card reimbursement tracking (what the business owes you).' },
  { key: 'stella_ledger_vendors', displayName: 'Vendors & Customers', section: 'STELLA', route: '/app/services/stella_ledger_vendors', description: 'Counterparties: vendors, subcontractors, customers, and employees with W-9 / 1099 tracking.' },
  { key: 'stella_ledger_coa', displayName: 'Chart of Accounts', section: 'STELLA', route: '/app/services/stella_ledger_coa', description: 'Your seeded, customizable service-business chart of accounts.' },
  { key: 'stella_ledger_mileage_materials', displayName: 'Mileage & Materials', section: 'STELLA', route: '/app/services/stella_ledger_mileage_materials', description: 'Job-cost capture: business miles at the IRS deduction rate, and job materials that feed per-job margin.' },
  { key: 'stella_ledger_receipts', displayName: 'Receipts', section: 'STELLA', route: '/app/services/stella_ledger_receipts', description: 'Snap or upload a receipt, type the vendor, date, amount and tax, and book it: the file stays attached to the transaction.' },
  { key: 'stella_ledger_accounting', displayName: 'Accounting', section: 'STELLA', route: '/app/services/stella_ledger_accounting', description: 'Journal entries, bank reconciliation with CSV statement import, and a record of who changed what.' },
  { key: 'stella_pay_estimate', displayName: 'Start a payroll run', section: 'STELLA', route: '/app/services/stella_pay_estimate', description: 'What each person earned this pay period from their hours on your jobs and their rate; start payroll from it, and check what you recorded as paid against the bank lines. Was OLIVER > Team > Pay estimate.' },
  // 16 Nov 2026 (ARGUS payroll connections, approved): STELLA > Payroll > Payroll runs.
  { key: 'stella_payroll_runs', displayName: 'Payroll runs', section: 'STELLA', route: '/app/services/stella_payroll_runs', description: 'Each payroll run from your payroll service, posted to your books as one entry, with the bank debits matched to it so wages count once.' },
  // STELLA Accounting tabs (22 Oct 2026, moved from the Database Manager). Not
  // pages of their own: the address opens the Accounting tab (stella/stellaNavMap),
  // and the rows name the lock card when a plan lacks the tab (PlanWall).
  { key: 'stella_ledger_documents', displayName: 'Document Library', section: 'STELLA', route: '/app/services/stella_ledger_accounting?tab=documents', description: 'Receipts, contracts, W-9s and anything else that belongs with your books, kept beside them.' },
  // STELLA Free (13 Nov 2026): three tabs that are STELLA Standard and up, each walled on its own
  // catalog key (PlanWall needs the name and the sentence the lock card reads).
  { key: 'stella_journal_entries', displayName: 'Journal Entries', section: 'STELLA', route: '/app/services/stella_ledger_accounting?tab=journal', description: 'Adjusting and manual journal entries, beside the ones your transactions post by themselves.' },
  { key: 'stella_audit_log', displayName: 'Audit Log', section: 'STELLA', route: '/app/services/stella_ledger_accounting?tab=audit', description: 'A record of who changed what in your books, and when.' },
  { key: 'stella_recurring', displayName: 'Recurring entries', section: 'STELLA', route: '/app/services/stella_ledger_transactions?tab=recurring', description: 'Rent, software and other entries that post to your books by themselves on a schedule.' },
  { key: 'stella_ledger_compliance', displayName: 'Compliance Reminders', section: 'STELLA', route: '/app/services/stella_ledger_accounting?tab=compliance', description: 'Renewals, filings and licenses, with how long you have left.' },
  { key: 'stella_ledger_reports', displayName: 'Reports', section: 'STELLA', route: '/app/services/stella_ledger_reports', description: 'Financial statements in one place: P&L, Balance Sheet, Statement of Cash Flows, AR and AP Aging, the sales-tax return, 1099-NEC forms, and the accountant hand-off pack.' },
  // STELLA pack 2 — the three surfaces that close the QuickBooks gap.
  { key: 'stella_bills', displayName: 'Bills', section: 'STELLA', route: '/app/services/stella_bills', description: 'What you owe your suppliers: record a bill when it arrives, pay it in part or in full, and see what is overdue.' },
  { key: 'stella_assets', displayName: 'Assets', section: 'STELLA', route: '/app/services/stella_assets', description: 'Vehicles, machines and tools the business owns, and the slice of their cost that belongs to each month.' },
  { key: 'stella_budgets', displayName: 'Budgets', section: 'STELLA', route: '/app/services/stella_budgets', description: 'What you planned to earn and spend, beside what actually happened: from your books, on either basis.' },
  // UNIT ECONOMICS (Layer 2 — LIVE). Allocation Rules + Runs merged into one
  // two-tab Allocations page in the same consolidation.
  { key: 'stella_ue_margins', displayName: 'Margins', section: 'STELLA', route: '/app/services/stella_ue_margins', description: 'Profitability per job, per customer, per employee, and per service line.' },
  { key: 'stella_ue_allocations', displayName: 'Allocations', section: 'STELLA', route: '/app/services/stella_ue_allocations', description: 'Allocation rules (seven methods) and batch run history, together on one page.' },
  { key: 'stella_ue_reconciliation', displayName: 'Reconciliation', section: 'STELLA', route: '/app/services/stella_ue_reconciliation', description: 'Reconcile allocated costs against OLIVER, SPARK, and ARION source data.' },
  // STELLA IA Insights (2026-07-30) — reports + insights follow the platform
  // IA Insights pattern. Trends/Intelligence build AFTER the Aug-6 insights
  // redesign lands, following THAT structure (founder direction).
  { key: 'stella_ia_insights_trends', displayName: 'Trends', section: 'STELLA', route: '/app/services/stella_ia_insights_trends', description: 'Your STELLA score and how income, expenses, net profit and cash are moving, by area, with every statement as a full table.' },
  { key: 'stella_ia_insights_intelligence', displayName: 'Intelligence', section: 'STELLA', route: '/app/services/stella_ia_insights_intelligence', description: 'Where profit and cash are heading over the next three months, the months that were unusual, and where the room is: modeled from your last 12 months.' },
  { key: 'stella_ia_insights_books_plan', displayName: MANAGER_NAMES.stella.plan, section: 'STELLA', route: '/app/services/stella_ia_insights_books_plan', description: `Your ${MANAGER_NAMES.stella.name}, part of IDA Ultra: what each kind of job really earns per hour of work, and a plan you approve step by step.` },
  // DATABASE MANAGER — retired 22 Oct 2026 (Brandon: customers never add or
  // change platform data except through the products' own screens); its keys
  // are gone (their addresses redirect, stella/stellaNavMap). Tags (23 Oct
  // 2026) is a tab of Transactions: not a page of its own, the row names the
  // lock card (PlanWall) and the address opens the tab.
  { key: 'stella_db_tags', displayName: 'Tags', section: 'STELLA', route: '/app/services/stella_ledger_transactions?tab=tags', description: 'Labels for transactions, vendors, accounts and documents, to group and report on what your categories do not capture.' },
  // CUSTOM REPORTING (Layer 3b — LOCKED / Coming Soon)
  // 16 Nov 2026 (Brandon): STELLA's Custom Reporting is FORGE > IDA Visual Analytics & Custom Reports;
  // keys kept (catalog rows are FORGE's, migration 181), the address is FORGE's (lib/customReportsHome.ts).
  { key: 'stella_report_library', displayName: 'Report Library', section: 'FORGE', route: '/app/services/forge/reports/library', description: 'Saved reports you can re-run and share.' },
  { key: 'stella_report_builder', displayName: 'Report Builder', section: 'FORGE', route: '/app/services/forge/reports/builder', description: 'Field-picker report builder over the data you can report on; export any report to Excel or CSV.' },
  { key: 'stella_report_dashboards', displayName: 'Dashboards', section: 'FORGE', route: '/app/services/forge/reports/dashboards', description: 'Composable dashboard grid with view and edit modes.' },
  { key: 'stella_report_scheduled', displayName: 'Scheduled Reports', section: 'FORGE', route: '/app/services/forge/reports/scheduled', description: 'Schedule reports to run and deliver on a cadence.' },
  { key: 'stella_report_exports', displayName: 'Exports', section: 'FORGE', route: '/app/services/forge/reports/exports', description: 'Export history and downloads.' },
  // STELLA settings (Settings hub only — NEVER add these keys to STELLA_NAV:
  // SETTINGS_KEYS membership flips deriveProduct into Settings mode, so a key
  // listed in both navs would hijack the STELLA SubNav. Replaces the old
  // stella_settings_coming placeholder.)
  { key: 'stella_settings_bank', displayName: 'Bank and card accounts', section: 'STELLA', route: '/app/services/stella_settings_bank', description: 'Link the accounts your business runs on: bank and card feeds, plus the personal-card business-use designation.' },
  { key: 'stella_settings_period_close', displayName: 'Period Close', section: 'STELLA', route: '/app/services/stella_settings_period_close', description: 'Close a month, lock prior periods, and post adjusting entries.' },
  { key: 'stella_settings_sales_tax', displayName: 'Sales tax', section: 'STELLA', route: '/app/services/stella_settings_sales_tax', description: 'The sales-tax rates you charge and which of your services are taxable. You keep the rates current: automatic rate updates are a 2027 decision.' },
  // Back-compat aliases for the retired 0.1.0 MLP deep links. Not shown in any
  // nav (coming_soon keeps them out of GlobalSearch); ServiceRouter redirects
  // them to the live Ledger equivalents so old bookmarks / email CTAs don't 404.
  { key: 'stella_coming', displayName: 'STELLA', section: 'STELLA', route: '/app/services/stella_coming', description: 'Legacy alias: redirects to the STELLA Dashboard.' },
  { key: 'stella_expenses_coming', displayName: 'STELLA', section: 'STELLA', route: '/app/services/stella_expenses_coming', description: 'Legacy alias: redirects to the STELLA Dashboard.' },
  // OLIVER — Full FSM suite (16 pages)
  { key: 'oliver_dashboard', displayName: 'Dashboard', section: 'OLIVER', route: '/app/services/oliver_dashboard', description: 'KPI overview: active jobs, revenue, open invoices, and recent activity.' },
  { key: 'oliver_job_board', displayName: 'Job Board', section: 'OLIVER', route: '/app/services/oliver_job_board', description: 'List and Kanban views of all jobs with status filtering.' },
  { key: 'oliver_jobs_archive', displayName: 'Jobs Archive', section: 'OLIVER', route: '/app/services/oliver_jobs_archive', description: 'Closed jobs (paid + canceled) with date-range filter. Surfaces older records than the rolling 7-day window on the Job Board.' },
  { key: 'oliver_schedule', displayName: 'Schedule', section: 'OLIVER', route: '/app/services/oliver_schedule', description: 'Calendar view of scheduled jobs and assignments.' },
  { key: 'oliver_dispatch', displayName: 'Dispatch', section: 'OLIVER', route: '/app/services/oliver_dispatch', description: 'Worker assignment, offer/accept dispatch flow.' },
  { key: 'oliver_coverage', displayName: 'Coverage', section: 'OLIVER', route: '/app/services/oliver_coverage', description: 'Staffing: sites, posts and people needed per shift, call-offs filled in one tap, live hours and overtime before you assign.' },
  { key: 'oliver_workers', displayName: 'Team', section: 'OLIVER', route: '/app/services/oliver_workers', description: 'Manage team members and contractors.' },
  { key: 'oliver_pay_estimate', displayName: 'Pay estimate', section: 'OLIVER', route: '/app/services/oliver_pay_estimate', description: 'Moved to STELLA > Payroll > Start a payroll run: what each person earned this pay period, from their hours on your jobs and their rate.' },
  { key: 'oliver_crew_performance', displayName: 'Team Performance', section: 'OLIVER', route: '/app/services/oliver_crew_performance', description: 'Per-member job completion stats and assignment counts.' },
  { key: 'oliver_contacts', displayName: 'Contacts', section: 'OLIVER', route: '/app/services/oliver_contacts', description: 'Customer contact list from SPARK CRM cache.' },
  // Contacts > Import (no menu row of its own). Without this row the router answered "Service not found"
  // (D-CONTACTS-IMPORT-SERVICE-NOT-FOUND, walk 17 Nov 2026).
  { key: 'oliver_customer_import', displayName: 'Import from another system', section: 'OLIVER', route: '/app/services/oliver_customer_import', description: 'Bring customers, jobs and invoices across from Wave, Jobber, Housecall Pro or any spreadsheet, checked before anything is imported. Coming from QuickBooks Online, it opens Move from QuickBooks.' },
  { key: 'oliver_service_requests', displayName: 'Service Requests', section: 'OLIVER', route: '/app/services/oliver_service_requests', description: 'Inbound job inquiries from the customer portal.' },
  { key: 'oliver_booking', displayName: 'Booking', section: 'OLIVER', route: '/app/services/oliver_booking', description: 'Public scheduling page: configure your subdomain, availability, and what customers can book.' },
  { key: 'oliver_quotes', displayName: 'Quotes & Proposals', section: 'OLIVER', route: '/app/services/oliver_quotes', description: 'Create, send, and track quotes & proposals (one place). Convert accepted ones to invoices.' },
  { key: 'oliver_invoices', displayName: 'Invoices', section: 'OLIVER', route: '/app/services/oliver_invoices', description: 'Invoice management with Stripe payment links.' },
  { key: 'oliver_payments', displayName: 'Payments', section: 'OLIVER', route: '/app/services/oliver_payments', description: 'Payment history and received payment overview.' },
  { key: 'oliver_recurring', displayName: 'Recurring & Subscriptions', section: 'OLIVER', route: '/app/services/oliver_recurring', description: 'Stripe subscriptions and recurring job templates.' },
  { key: 'oliver_messages', displayName: 'Messages', section: 'OLIVER', route: '/app/services/oliver_messages', description: '2-way messaging with customers and team.' },
  { key: 'oliver_notifications', displayName: 'Notifications', section: 'OLIVER', route: '/app/services/oliver_notifications', description: 'ACS email notification history.' },
  { key: 'oliver_reports', displayName: 'Reports', section: 'OLIVER', route: '/app/services/oliver_reports', description: 'Revenue, job volume, and completion analytics with charts.' },
  { key: 'oliver_activity_log', displayName: 'Activity Log', section: 'OLIVER', route: '/app/services/oliver_activity_log', description: 'Full audit trail of all job status transitions.' },
  { key: 'oliver_catalog', displayName: 'Products & Services', section: 'OLIVER', route: '/app/services/oliver_catalog', description: 'Define your products and services and pricing. Each offering syncs to Stripe.' },
  { key: 'oliver_categories', displayName: 'Categories', section: 'OLIVER', route: '/app/services/oliver_categories', description: 'Create and manage product/service categories.' },
  // F-74 Service Categories (worker skill taxonomy) — drives the
  // auto_assign_worker 'skill_match' strategy + customer worker preferences.
  { key: 'oliver_service_categories', displayName: 'Service Categories', section: 'OLIVER', route: '/app/services/oliver_service_categories', description: 'Define service categories (Plumbing, Electrical, Cleaning…) and tag workers with the categories they cover. Used by auto-assignment + customer worker preferences.' },
  { key: 'oliver_billing_overview', displayName: 'Billing Overview', section: 'OLIVER', route: '/app/services/oliver_billing_overview', description: 'Stripe-style billing dashboard: gross volume, outstanding, MRR, and recent payments.' },
  { key: 'oliver_usage', displayName: 'Plan & Pricing', section: 'OLIVER', route: '/app/services/oliver_usage', description: 'OLIVER plans and your live plan total. OLIVER Free has no monthly price; each plan card shows its rate per card payment. See your seats and jobs usage and switch plans.' },
  { key: 'oliver_fees', displayName: 'Fees', section: 'OLIVER', route: '/app/services/oliver_fees', description: 'What each card payment costs in all, plan by plan: one rate, card processing included.' },
  // Process-flow phase 2 (2026-10-14): OLIVER -> Workflows, the flow list tagged "oliver".
  // 23 Oct 2026: no menu row; the one Workflow Builder filtered to OLIVER, linked from the
  // OLIVER Dashboard. The row names the lock card (ArgusWorkflowsPage PlanWall) and the
  // address opens the filtered list (flows/productWorkflowsLinks).
  { key: 'oliver_automations', displayName: 'Workflows for your office', section: 'OLIVER', route: '/app/services/argus_workflows?tag=oliver', description: 'Steps that run on their own when a booking is confirmed, a job is finished or an invoice is paid, in the same builder as SPARK Journeys. Start from a template or build one.' },
  // 23 Oct 2026: no menu row; a section of Plan & Pricing (the address redirects there).
  { key: 'oliver_addons', displayName: 'OLIVER add-ons', section: 'OLIVER', route: '/app/settings/plan-pricing#oliver-addons', description: 'Stack-on subscriptions: SMS Essentials/Growth/Authority for operational notifications. Future: native mobile apps for each business.' },
  { key: 'oliver_portal_domains', displayName: 'Portals & Domains', section: 'OLIVER', route: '/app/services/oliver_portal_domains', description: 'Customer + crew portal URLs. Default subdomains (xxx.' + BRAND.customerAppHost + ') free; bring your own domain when your plan includes it.' },
  // F-114 — Unified Customer & Crew portals hub (replaces 3 scattered surfaces).
  { key: 'oliver_portals_hub', displayName: 'Customer & Crew Portals', section: 'OLIVER', route: '/app/services/oliver_portals_hub', description: 'Single hub to manage both portals: the customer portal look, signup form, domain binding, and workflow rules.' },
  // F-70 + F-72 + F-63 — Workflow Settings (reschedule policy, post-booking
  // actions, customer signup form config).
  { key: 'oliver_workflow_settings', displayName: 'Workflow Settings', section: 'OLIVER', route: '/app/services/oliver_workflow_settings', description: 'Reschedule policy + after-booking actions (auto-invoice, confirmation email, auto-assign) + the customer signup form library.' },
  // OLIVER v1.0 additions
  // Workflow Templates DEPRECATED 2026-05-26 — redundant with service catalog
  // (preset durations/prices) and customer.internal_notes (per-customer
  // recurring details). Page + route stay reachable by URL but removed from
  // nav. Real "Proposal Templates" feature will land later as a sibling of
  // the Quotes feature when that gets full-feature treatment.
  // { key: 'oliver_workflow_templates', displayName: 'Workflow Templates', section: 'OLIVER', route: '/app/services/oliver_workflow_templates', description: 'Pre-built job templates (HVAC, plumbing, mobile pet, cleaning, etc.) with default checklists, durations, and prices.' },
  { key: 'oliver_job_offers', displayName: 'Job Offers', section: 'OLIVER', route: '/app/services/oliver_job_offers', description: 'Broadcast a job to multiple workers: first to accept claims it.' },
  { key: 'oliver_support_tickets', displayName: 'Support Tickets', section: 'OLIVER', route: '/app/services/oliver_support_tickets', description: 'Customer-facing support tickets with threaded replies + convert-to-job.' },
  { key: 'oliver_time_tracking', displayName: 'Time Tracking', section: 'OLIVER', route: '/app/services/oliver_time_tracking', description: 'Worker time entries: clock in/out + manual + billable rollup (Pro).' },
  // F-116 — OLIVER Expenses deprecated; rebuilds expansively in STELLA.
  // Status set to coming_soon so it surfaces in the platform service
  // catalog but never appears as an active OLIVER feature. Route kept for
  // deep-link safety but page redirects to STELLA placeholder (see
  // ServiceRouter).
  { key: 'oliver_expenses', displayName: 'Expenses (moved to STELLA)', section: 'OLIVER', route: '/app/services/oliver_expenses', description: 'Deprecated: Expenses moves to STELLA for the expanded build. Existing data preserved.' },
  // F-116 — the STELLA 0.1.0 Expenses MLP (stella_expenses_coming) is retired;
  // superseded by the STELLA Ledger (Transactions + Inbox) rows above.
  { key: 'oliver_reschedule_requests', displayName: 'Reschedule Queue', section: 'OLIVER', route: '/app/services/oliver_reschedule_requests', description: 'Customer self-service reschedule requests with admin approval (Pro).' },
  { key: 'oliver_quote_options', displayName: 'Quote Options', section: 'OLIVER', route: '/app/services/oliver_quote_options', description: 'Multi-option (good/better/best) pricing tiers on a quote (Pro). Open from a quote.' },
  { key: 'oliver_territories', displayName: 'Territories', section: 'OLIVER', route: '/app/services/oliver_territories', description: 'Service area rules + primary/backup workers (Business).' },
  { key: 'oliver_sla_policies', displayName: 'SLA Policies', section: 'OLIVER', route: '/app/services/oliver_sla_policies', description: 'Service-level commitments + breach reporting (Business).' },
  { key: 'oliver_job_costing', displayName: 'Job Costing', section: 'OLIVER', route: '/app/services/oliver_job_costing', description: 'Per-job revenue vs cost margin analysis. Sync from time entries + expenses (Business).' },
  { key: 'oliver_argus', displayName: 'ARGUS Insights', section: 'OLIVER', route: '/app/services/oliver_argus', description: 'AI-generated weekly business insights: margin alerts, ticket triage, cash flow flags (Business).' },
  { key: 'oliver_payouts', displayName: 'Stripe Payouts', section: 'OLIVER', route: '/app/services/oliver_payouts', description: 'Stripe Connect payout dashboard: account status, balance, schedule, recent transfers (Pro).' },
  { key: 'oliver_reminders', displayName: 'Reminders', section: 'OLIVER', route: '/app/services/oliver_reminders', description: 'Overdue invoice tracker. See which automated reminders have fired and send manual nudges.' },
  { key: 'oliver_onboarding', displayName: 'Get Started', section: 'OLIVER', route: '/app/services/oliver_onboarding', description: 'Guided 5-step setup wizard for new businesses.' },
  { key: 'oliver_app_versions', displayName: 'Your apps', section: 'OLIVER', route: '/app/services/oliver_app_versions', description: 'What your crew app (On-site, Staffing; Front Desk next) and your customers\' app are for, the words they use, and what is on them.' },
  { key: 'oliver_settings', displayName: 'Business Setup', section: 'OLIVER', route: '/app/services/oliver_settings', description: 'Deprecated: profile moved to Organization Settings, templates to Template Library, connections to Connected Accounts.' },
  { key: 'oliver_templates', displayName: 'Document Design', section: 'OLIVER', route: '/app/services/oliver_templates', description: 'How your invoices, quotes and proposals look. Lives in Business Setup with the invoice template.' },
  { key: 'oliver_team_access', displayName: 'Team Access', section: 'OLIVER', route: '/app/services/oliver_team_access', description: 'Assign Admin or Accountant roles to OLIVER users. Accountants get a read-only Billing/Reports view.' },
  { key: 'oliver_locations', displayName: 'Locations', section: 'OLIVER', route: '/app/services/oliver_locations', description: 'Business locations: scope jobs, team, invoices and reports per location. A second location needs OLIVER Business.' },
  { key: 'oliver_coupons', displayName: 'Coupons', section: 'OLIVER', route: '/app/services/oliver_coupons', description: 'Discount codes & promotion codes, synced bidirectionally with Stripe.' },
  { key: 'oliver_insights', displayName: 'Insights', section: 'OLIVER', route: '/app/services/oliver_insights', description: 'Customer health, service profitability, and cash flow forecast.' },
  { key: 'oliver_projects', displayName: 'Projects', section: 'OLIVER', route: '/app/services/oliver_projects', description: 'Group multiple jobs into a single multi-stage customer engagement.' },
  { key: 'oliver_disputes', displayName: 'Disputes', section: 'OLIVER', route: '/app/services/oliver_disputes', description: 'Stripe chargebacks pulled in with deep-links to respond on Stripe.' },
  { key: 'oliver_proposals', displayName: 'Proposals', section: 'OLIVER', route: '/app/services/oliver_proposals', description: 'Branded proposals with tracked send + click-to-accept. Accepted proposals auto-create OLIVER quotes.' },
  // SPARK — Full CRM + Lead Gen + Intelligence suite
  { key: 'spark_overview', displayName: 'Overview', section: 'LUMEN', route: '/app/services/spark_overview', description: 'Setup hints + jump-off to the rest of SPARK. Tier usage now lives in the page header chip on every SPARK page.' },
  { key: 'spark_contacts', displayName: 'Contacts', section: 'LUMEN', route: '/app/services/spark_contacts', description: 'Contact management with dedup, search, import, and activity history.' },
  { key: 'spark_lists', displayName: 'Lists', section: 'LUMEN', route: '/app/services/spark_lists', description: 'Static contact lists for campaign targeting.' },
  { key: 'spark_segments', displayName: 'Segments', section: 'LUMEN', route: '/app/services/spark_segments', description: 'Dynamic contact segments with filter rules.' },
  { key: 'spark_campaigns', displayName: 'Campaigns', section: 'LUMEN', route: '/app/services/spark_campaigns', description: 'Email and SMS campaign management with analytics.' },
  { key: 'spark_forms', displayName: 'Forms', section: 'LUMEN', route: '/app/services/spark_forms', description: 'Form builder with hosted URLs and embedded widgets.' },
  { key: 'spark_form_builder', displayName: 'Form Builder', section: 'LUMEN', route: '/app/services/spark_form_builder', description: 'Visual drag-and-drop designer for form fields (text, email, phone, select, radio, checkbox, date, number, hidden) with live preview and hosted submit URL.' },
  { key: 'spark_realtime_metrics', displayName: 'Real-Time Activity', section: 'LUMEN', route: '/app/services/spark_realtime_metrics', description: 'Live business activity dashboard with auto-refreshing tiles + 60-minute sparklines (emails, SMS, forms, contacts, leads, activity events, webhooks, anomaly alerts).' },
  { key: 'spark_api_reference', displayName: 'API Reference', section: 'LUMEN', route: '/app/services/spark_api_reference', description: 'Self-service API reference: all SPARK endpoints grouped by feature with example bodies, method colors, tier requirements, and copy buttons.' },
  { key: 'spark_engine_docs', displayName: `${BRAND.platformShortName} Insights Engine Docs`, section: 'LUMEN', route: '/app/services/spark_engine_docs', description: 'Per-report documentation for ARION/SPARK/OLIVER trend engines: business question, score inputs, weights, data sources, and industry benchmarks.' },
  { key: 'spark_smoke_test', displayName: 'Business Smoke Test', section: 'LUMEN', route: '/app/services/spark_smoke_test', description: `24-test read-only smoke test of every major SPARK + ${BRAND.platformShortName} Insights endpoint. Results persist per business in localStorage. Useful for manual-testing sessions and post-deploy verification.` },
  // Unified Lead Inbox (2026-06-25) — single page with three tabs:
  // Lead Inbox, Suppressed Domains, Territories. `spark_lead_inbox` is the
  // canonical key; `spark_leads` is retained as a back-compat alias.
  { key: 'spark_lead_inbox', displayName: 'Lead Inbox', section: 'LUMEN', route: '/app/services/spark_lead_inbox', description: 'B2B Lead Inbox with Hot/Warm/Cold scoring, plus tabs for Suppressed Domains and Territories.' },
  { key: 'spark_leads', displayName: 'Lead Inbox', section: 'LUMEN', route: '/app/services/spark_leads', description: 'B2B lead inbox with Hot/Warm/Cold scoring.' },
  // Intake connectors (G-2, 2026-09-04): the platforms a business already has
  // collecting enquiries for it. Sits beside the Lead Inbox those leads land in.
  { key: 'spark_lead_sources', displayName: 'Lead sources', section: 'LUMEN', route: '/app/services/spark_lead_sources', description: 'Connect Google Ads lead forms (and, as they open up, Local Services Ads, Facebook and Instagram) so their leads land in the Lead Inbox automatically.' },
  // Search Profiles is the Find leads page's second tab since 2 Nov 2026; its address opens that tab.
  { key: 'spark_search_profiles', displayName: 'Search Profiles', section: 'LUMEN', route: '/app/services/spark_leadgen_new?tab=profiles', description: 'Saved lead search configurations, on the Find leads page.' },
  // SPARK Lead Gen V1 (F-150/F-163) — Option 3 live-preview lead search flow.
  // Since 2 Nov 2026 the menu's Find leads page (Leads > Find leads) holds it
  // and Search Profiles; /app/spark/leadgen/b2b_new still opens the search alone.
  { key: 'spark_leadgen_new', displayName: 'Find leads', section: 'LUMEN', route: '/app/services/spark_leadgen_new', description: 'Search for businesses by kind and city with a live preview (keywords, cities, the leads it will use and how long it takes) before it runs, and keep your search profiles.' },
  // Saved lead searches (2026-10-01) are the Lead Inbox's Saved Searches tab — no page of their own.
  { key: 'spark_intelligence', displayName: 'Contact Scoring', section: 'LUMEN', route: '/app/services/spark_intelligence', description: 'X/Y/Z contact intelligence with OLIVER cross-platform signals.' },
  // Tenant-level tuning surface for the 6-dimension contact score weights.
  // Six sliders that must sum to 100; live re-rank preview of the top 20
  // contacts. Routes to the dedicated /app/spark/contact-scoring page via
  // ServiceRouter (NOT a generic feature page).
  { key: 'spark_contact_scoring', displayName: 'Contact Score Tuning', section: 'LUMEN', route: '/app/spark/contact-scoring', description: 'Tune the 6-dimension contact intelligence weights (engagement, lifecycle, revenue, recency, channel diversity, quality flags). Sliders must sum to 100; preview shows how the top 20 contacts re-rank under the new weights.' },
  { key: 'spark_usage', displayName: 'Plan & Pricing', section: 'LUMEN', route: '/app/services/spark_usage', description: 'Your SPARK plan: Free, or how much you send (the slider) plus Standard, Pro or Business features, and Lead Generation, with your new price as you pick. This month\'s usage is at the top.' },
  { key: 'spark_usage_report', displayName: 'Usage', section: 'LUMEN', route: '/app/services/spark_usage_report', description: 'Email, SMS, contact, and lead usage vs your plan limits.' },
  // SPARK Pro tier
  { key: 'spark_pipelines', displayName: 'Sales Pipeline', section: 'LUMEN', route: '/app/services/spark_pipelines', description: 'The deal board on your real Lead Inbox people and contacts (SPARK Pro).' },
  { key: 'spark_deals', displayName: 'Deals', section: 'LUMEN', route: '/app/services/spark_deals', description: 'Deals with value, close date, win chance and owner, and the revenue forecast (SPARK Pro).' },
  // Sales & Leads menu (2 Nov 2026). Proposals: every proposal and where it
  // stands, on proposal tracking's catalog key. The forecast report opens from
  // Deals > Full report (no menu row), on the forecast's key.
  { key: 'spark_sales_quote_tracking', displayName: 'Proposals', section: 'LUMEN', route: '/app/services/spark_sales_quote_tracking', description: 'Every proposal you made and where each one stands: sent, opened, gone quiet, accepted (SPARK Pro).' },
  { key: 'spark_sales_property_measure', displayName: 'Property Maps', section: 'LUMEN', route: '/app/services/spark_sales_property_measure', description: 'Measure a property from above: parking lots, drives, sidewalks, lawns, roofs and fence lines. Price each shape and drop it into a proposal; every map stays for next season (SPARK Pro).' },
  { key: 'spark_sales_forecast', displayName: 'Sales forecast', section: 'LUMEN', route: '/app/services/spark_sales_forecast', description: 'The full forecast behind Deals: by close month, by lead source, by rep and why deals are won and lost, for the dates, pipeline, rep, stage and lead source you pick (SPARK Pro; by rep and the reasons with SPARK Business).' },
  { key: 'spark_nps', displayName: 'NPS', section: 'LUMEN', route: '/app/services/spark_nps', description: 'Net Promoter Score tracking, promoters/detractors, review routing (Pro).' },
  { key: 'spark_qr_codes', displayName: 'QR Codes', section: 'LUMEN', route: '/app/services/spark_qr_codes', description: 'Dynamic QR generator with UTM + scan analytics (Pro).' },
  { key: 'spark_referrals', displayName: 'Referrals', section: 'LUMEN', route: '/app/services/spark_referrals', description: 'Customer referral programs, tracking, rewards, leaderboard (Pro).' },
  // spark_social DELETED 2026-09-09 (SPARK pack 2): it scheduled posts nothing
  // would ever publish. The row stays out of the catalog entirely; the route
  // redirects to My Brand, which has the composer that actually sends.
  { key: 'spark_call_list', displayName: 'Call list', section: 'LUMEN', route: '/app/services/spark_call_list', description: 'The calls your journeys asked for, hottest first, with a button for how each call went.' },
  { key: 'spark_conversations', displayName: 'Conversations', section: 'LUMEN', route: '/app/services/spark_conversations', description: 'Every text, call, voicemail and website chat, including the ones that have not become a lead yet.' },
  { key: 'spark_newsletter', displayName: 'Newsletter Studio', section: 'LUMEN', route: '/app/services/spark_newsletter', description: 'Newsletter editions with auto-publish to WordPress (Pro).' },
  { key: 'spark_calendar', displayName: 'Content Calendar', section: 'LUMEN', route: '/app/services/spark_calendar', description: 'Unified content calendar: campaigns, social, newsletters (Pro).' },
  // SPARK Business tier
  { key: 'spark_landing_pages', displayName: 'Landing Pages', section: 'LUMEN', route: '/app/services/spark_landing_pages', description: 'Hosted landing page builder with submission capture (Business).' },
  { key: 'spark_reviews', displayName: 'Reputation Hub', section: 'LUMEN', route: '/app/services/spark_reviews', description: 'Your reviews in one place, and a reply we post on Google for you.' },
  { key: 'spark_accounts', displayName: 'Companies', section: 'LUMEN', route: '/app/services/spark_accounts', description: 'Group contacts under company entities with auto-domain matching + health scoring.' },
  // 23 Oct 2026: no page of its own. The key gates "Write with AI" in the campaign
  // composer, Email Studio and the social post composer; the row names its lock.
  { key: 'spark_ai_writer', displayName: 'Write with AI', section: 'LUMEN', route: '/app/services/spark_campaigns?new=1', description: 'Write an email from a sentence, five subject lines from the email, or rewrite what you wrote, shorter, warmer or more persuasive, right where you write it: a campaign, Email Studio, a text message or a social post.' },
  // Cross-platform
  { key: 'spark_insights', displayName: 'Insights', section: 'LUMEN', route: '/app/services/spark_insights', description: 'Cross-platform SPARK insights: 7 categories with ARGUS observation boxes.' },
  { key: 'spark_activity_stream', displayName: 'Activity Stream', section: 'LUMEN', route: '/app/services/spark_activity_stream', description: 'Unified contact activity timeline across SPARK, OLIVER, and ARION with filterable feed and 30-day summary.' },
  { key: 'spark_health_score', displayName: 'Health Score', section: 'LUMEN', route: '/app/services/spark_health_score', description: 'Customer health score 0-100 from engagement, recency, tenure, behavioral score, and negative signals. Distribution + per-contact breakdown.' },
  { key: 'spark_dashboards', displayName: 'Dashboards', section: 'LUMEN', route: '/app/services/spark_dashboards', description: 'Saved widget layouts you can return to. Pin a default; share with the whole business.' },
  { key: 'spark_analytics_reports', displayName: 'Analytics Reports', section: 'LUMEN', route: '/app/services/spark_analytics_reports', description: 'Build and run saved analytics reports across activity, health, SMS, email, contacts, and anomalies.' },
  { key: 'spark_contact_bulk', displayName: 'Bulk Operations', section: 'LUMEN', route: '/app/services/spark_contact_bulk', description: 'Apply the same change to many contacts at once: locale, tag, list, opt-out, soft-delete.' },
  // v1.0 additions — shared platform + Business-tier admin
  { key: 'spark_approvals', displayName: 'Approvals', section: 'LUMEN', route: '/app/services/spark_approvals', description: 'Business-tier approval workflow queue (campaigns, posts, large sends).' },
  // spark_sms_inbox REMOVED 2026-09-08 (SPARK pack 1): one inbox, and it is the
  // Lead Inbox. ServiceRouter redirects the old route so bookmarks land somewhere.
  { key: 'spark_email_templates', displayName: 'Email Templates', section: 'LUMEN', route: '/app/services/spark_email_templates', description: 'Transactional + marketing email template library with visual block builder.' },
  { key: 'spark_automation_builder', displayName: 'Automation Builder', section: 'LUMEN', route: '/app/services/spark_automation_builder', description: 'Visual multi-step automation builder with email/SMS/wait/tag/branch steps + run log.' },
  { key: 'spark_deliverability', displayName: 'Deliverability', section: 'LUMEN', route: '/app/services/spark_deliverability', description: 'Open/click/bounce/complaint dashboard, suppression list, SPF/DKIM/DMARC verifier (Pro).' },
  { key: 'spark_ab_tests', displayName: 'A/B Test Results', section: 'LUMEN', route: '/app/services/spark_ab_tests', description: 'Results for the A/B tests built inside your email campaigns, with winner declaration (Pro).' },
  { key: 'spark_lead_suppression', displayName: 'Lead Suppression', section: 'LUMEN', route: '/app/services/spark_lead_suppression', description: 'Suppressed domains and email addresses for the Lead Gen pipeline.' },
  { key: 'spark_lead_territories', displayName: 'Lead Territories', section: 'LUMEN', route: '/app/services/spark_lead_territories', description: 'Geographic and industry-based rules to auto-assign new leads.' },
  { key: 'spark_autotag_rules', displayName: 'Auto-Tag Rules', section: 'LUMEN', route: '/app/services/spark_autotag_rules', description: 'Rules that auto-tag leads based on score, industry, geography, etc.' },
  { key: 'spark_competitor_watch', displayName: 'Competitor Watch', section: 'LUMEN', route: '/app/services/spark_competitor_watch', description: 'Track competitor domains for new-hire and funding signals.' },
  { key: 'spark_scoring_rules', displayName: 'Scoring Rules', section: 'LUMEN', route: '/app/services/spark_scoring_rules', description: 'Rules-based lead scoring engine: assign points on event triggers (Business).' },
  { key: 'spark_routing_rules', displayName: 'Routing Rules', section: 'LUMEN', route: '/app/services/spark_routing_rules', description: 'Round-robin / weighted / territory routing for new leads (Business).' },
  // Sept-A F5: spark_attribution retired as a standalone service — attribution is a
  // tabbed report group under IA Insights Trends > Lead Pipeline (route redirects).
  // 2026-07-26 — spark_stella stays routable (deep links) but is out of the
  // nav: its analysis ships as the spark_send_times report in SPARK
  // Intelligence. The Reports hubs are the IA Insights "general reporting" bucket.
  { key: 'spark_stella', displayName: 'STELLA Send Intelligence', section: 'LUMEN', route: '/app/services/spark_stella', description: 'Best-time-to-send heatmap and per-contact recommendation, learned from your historical engagement data.' },
  { key: 'spark_ia_insights_reports', displayName: 'Reports', section: 'LUMEN', route: '/app/services/spark_ia_insights_reports', description: 'Operational reports: real-time activity, usage, and the audit log.' },
  { key: 'oliver_ia_insights_reports', displayName: 'Reports', section: 'OLIVER', route: '/app/services/oliver_ia_insights_reports', description: 'Operational reports: the activity log behind your scored insights.' },
  { key: 'spark_scheduled_reports', displayName: 'Scheduled Reports', section: 'LUMEN', route: '/app/services/spark_scheduled_reports', description: 'Save report configurations and have them emailed on a daily/weekly/monthly cadence (Business).' },
  { key: 'spark_audience_sync', displayName: 'Audience Sync', section: 'LUMEN', route: '/app/services/spark_audience_sync', description: 'Export hashed audiences for Google Ads Customer Match + Meta Custom Audiences (Business).' },
  { key: 'spark_journey_builder', displayName: 'Journey Builder', section: 'LUMEN', route: '/app/services/spark_journey_builder', description: 'Visual graph editor for branching automation journeys with yes/no edge wiring.' },
  { key: 'spark_tracking', displayName: 'Visitor Tracking', section: 'LUMEN', route: '/app/services/spark_tracking', description: 'One-line tracking snippet for your website: visitor identification, pageview attribution, page-visit scoring triggers (Business).' },
  // 2026-09-01 — 'spark_sender_domains' (Sender Setup) merged into 'spark_senders'.
  // Its route still resolves so existing links and tours keep working, but it is
  // no longer a separate thing in the menu.
  // SPARK Composer v1.1 (2026-06-24) — Senders + Signatures CRUD.
  { key: 'spark_senders', displayName: 'Senders', section: 'LUMEN', route: '/app/services/spark_senders', description: 'The addresses your email goes out from (hello@, support@, welcome@). Adding one walks you through the whole setup, including the domain.' },
  { key: 'spark_signatures', displayName: 'Signatures', section: 'LUMEN', route: '/app/services/spark_signatures', description: 'Reusable closing blocks (signatures) picked from the SPARK Composer Signature dropdown.' },
  { key: 'spark_onboarding', displayName: 'Get Started', section: 'LUMEN', route: '/app/services/spark_onboarding', description: 'Guided onboarding checklist: profile, sender domain, contact import, first campaign, first automation.' },
  { key: 'spark_account_profile', displayName: 'Business Profile', section: 'LUMEN', route: '/app/services/spark_account_profile', description: 'Review-and-save your shared business profile (name, contact, address, branding). One source of truth across every product.' },
  { key: 'spark_templates', displayName: 'Templates', section: 'LUMEN', route: '/app/services/spark_templates', description: 'Unified Email + SMS template library. Click any row to edit; click + New to start one. The advanced visual block editor is one click deep inside any email template.' },
  // Phase 3A (2026-06-16) — kept for back-compat deep links; routes to the
  // new unified Workflows & Automations page.
  { key: 'spark_rules', displayName: 'Rules', section: 'LUMEN', route: '/app/services/spark_rules', description: 'Unified scoring + routing + auto-tag rules library. Replaces 3 separate pages.' },
  // Phase 3A merger — one page for Automations (triggers) + Rules.
  // F-CS.6 — admin surface for the lumen.spark_task rows referenced by
  // automation steps of kind `task_call`. Backs the F-CS.3 dropdown in
  // the IL Customize editor. Phase 1: create/rename/delete + read-only
  // step list. Step editing ships in Phase 2.
  { key: 'spark_tasks', displayName: 'Tasks', section: 'LUMEN', route: '/app/services/spark_tasks', description: 'Reusable named sub-automations. Any IL automation step of kind `task_call` invokes a row from this list by id.' },
  { key: 'spark_api_keys', displayName: 'API Keys', section: 'LUMEN', route: '/app/services/spark_api_keys', description: 'Issue API keys for Zapier / n8n / custom integrations. Scoped + revocable.' },
  // Phase 3A (2026-06-16) — UI now shows a Coming Soon banner pending our
  // own webhook stack in v1.5. Pulled from main nav.
  // 'coming_soon' → 'not_subscribed' 2026-09-08 (SPARK pack 1): the page is real
  // now, and coming_soon also kept it out of the global search box.
  { key: 'spark_webhooks', displayName: 'Webhooks', section: 'LUMEN', route: '/app/services/spark_webhooks', description: 'Tell another system when something happens here: signed, retried, with a log of every message we sent.' },
  { key: 'spark_sms_templates', displayName: 'SMS Templates', section: 'LUMEN', route: '/app/services/spark_sms_templates', description: 'Reusable SMS templates with {{vars}}. System templates (review request, appointment reminder, etc.) included.' },
  { key: 'spark_sms_campaigns', displayName: 'SMS Campaigns', section: 'LUMEN', route: '/app/services/spark_sms_campaigns', description: 'Bulk SMS broadcasts to lists/segments/tags with scheduling, audience preview, and delivery log.' },
  { key: 'spark_contact_import', displayName: 'Import Contacts', section: 'LUMEN', route: '/app/services/spark_contact_import', description: '4-step CSV import wizard: upload, map columns, preview, commit with optional list + tags.' },
  { key: 'spark_inbound_webhooks', displayName: 'Inbound Webhooks', section: 'LUMEN', route: '/app/services/spark_inbound_webhooks', description: 'Publish URLs that accept inbound POSTs (Stripe, Typeform, Zapier) and auto-create/merge contacts or fire events.' },
  { key: 'spark_secrets', displayName: 'Secrets Vault', section: 'LUMEN', route: '/app/services/spark_secrets', description: 'AES-256-GCM encrypted vault for business-supplied API tokens. Reveal is audit-logged.' },
  { key: 'spark_audit_log', displayName: 'Audit Log', section: 'LUMEN', route: '/app/services/spark_audit_log', description: 'Business-wide audit log with filters, summary metrics, and top actions/users dashboard.' },
  { key: 'spark_calendar_sync', displayName: 'Calendar Sync', section: 'LUMEN', route: '/app/services/spark_calendar_sync', description: 'Two-way iCal calendar sync: publish your content calendar to Google/Outlook + import external iCal feeds.' },
  { key: 'spark_anomaly_alerts', displayName: 'Alerts', section: 'LUMEN', route: '/app/services/spark_anomaly_alerts', description: 'Rule-based anomaly detection for SMS sends, bounce rates, signup spikes, and webhook failures.' },
  { key: 'spark_template_i18n', displayName: 'Template Translations', section: 'LUMEN', route: '/app/services/spark_template_i18n', description: 'Per-locale variants of your email and SMS templates with automatic per-contact locale fallback.' },
  { key: 'spark_contact_360', displayName: 'Contact 360°', section: 'LUMEN', route: '/app/services/spark_contact_360', description: 'Unified cross-product contact view aggregating SPARK, OLIVER, and ARION data into one read-only timeline.' },
  { key: 'spark_contact_merge', displayName: 'Contact Merge', section: 'LUMEN', route: '/app/services/spark_contact_merge', description: 'Find and merge duplicate contacts grouped by shared email or phone. Pick a canonical contact and consolidate the rest into it.' },
  { key: 'spark_webhook_deliveries', displayName: 'Webhook Deliveries', section: 'LUMEN', route: '/app/services/spark_webhook_deliveries', description: 'Outbound webhook delivery history with payload + response inspection, per-event filtering, and one-click retry of failures.' },
  { key: 'spark_saved_searches', displayName: 'Saved Searches', section: 'LUMEN', route: '/app/services/spark_saved_searches', description: 'Reusable named filter sets across Contacts, Deals, Leads, and Campaigns. Pin and share with your business.' },
  { key: 'spark_quiet_hours', displayName: 'Quiet Hours', section: 'LUMEN', route: '/app/services/spark_quiet_hours', description: 'Business-wide outbound-SMS quiet window. Block, queue, or reject sends during the configured hours with a live 24-segment clock view.' },
  { key: 'spark_nps_schedules', displayName: 'NPS Schedules', section: 'LUMEN', route: '/app/services/spark_nps_schedules', description: 'Recurring NPS or CSAT surveys on a once/weekly/monthly/quarterly cadence with fire-now and pause controls.' },
  // 20 Oct 2026 (Brandon): "there is no path to actually set the customer lifecycle". SPARK -> Settings -> Customer lifecycle.
  { key: 'spark_customer_lifecycle', displayName: 'Customer lifecycle', section: 'LUMEN', route: '/app/services/spark_customer_lifecycle', description: 'Pick Basic, Moderate or Advanced stages, and switch the rules that move a person from Lead to Prospect to Customer by themselves.' },
  { key: 'spark_custom_fields', displayName: 'Custom Fields', section: 'LUMEN', route: '/app/services/spark_custom_fields', description: 'Business-defined extra fields on contacts, deals, and accounts with string/number/date/boolean/enum types.' },

  // ── Coming-Soon placeholders for FORGE / ARGUS ─────────────────────────────
  // These keys are referenced from SubNav and from in-page links (IA Insights
  // header sub-routes, etc.). They render the generic "Coming soon" placeholder
  // in ServiceRouter — no dedicated page component needed.
  // (STELLA's old stella_coming Overview MLP is retired — see the STELLA block
  // above; legacy /app/services/stella_coming links redirect to the STELLA
  // Dashboard.)
  // Process-flow phase 3 (2026-10-15): each product's menu was the one flow
  // list filtered by its tag; Integrations holds the webhook connections.
  // 23 Oct 2026: ARION's has no menu section; the ARION Dashboard links the one
  // Workflow Builder filtered to ARION. The row names the lock card.
  { key: 'arion_flows', displayName: 'Workflows for your website', section: 'ARION', route: '/app/services/argus_workflows?tag=arion', description: 'Steps that run on their own when something happens on your website, in the same builder as every workflow.' },
  { key: 'flow_custom_steps', displayName: 'Webhook connections', section: 'FORGE', route: '/app/services/flow_custom_steps', description: 'A web address in or out, made once and used in any workflow: another system calls yours to start a workflow, or a workflow calls theirs.' },
  { key: 'forge_coming', displayName: 'FORGE Overview', section: 'FORGE', route: '/app/services/forge_coming', description: 'FORGE integration hub: coming soon. The home for cross-product integrations and data plumbing.' },
  // Settings → ARGUS (2026-10-08) — replaced the argus_coming "Coming soon"
  // placeholder (ServiceRouter redirects that old key here). Settings nav only.
  // 11 Nov 2026 (approved Settings > IDA): the same key is Settings > IDA (?view=ida) and Settings > ARGUS.
  { key: 'argus_settings', displayName: 'ARGUS settings', section: 'ARGUS', route: '/app/services/argus_settings', description: 'Where you set up the workflows and automations that run for your business, your outside apps and the health watch. What IDA may do and the agents are in Settings > IDA.' },
  { key: 'spark_config_backup', displayName: 'Configuration Backup', section: 'LUMEN', route: '/app/services/spark_config_backup', description: 'Export and import the business SPARK configuration (dashboards, reports, fields, rules, templates).' },
  // ── FORGE › HESTIA — non-profit case management (MS Moments is tenant #1) ──
  // Gated on the per-software key `forge_hestia`, not the `forge` line key.
  { key: 'forge_overview', displayName: 'Overview', section: 'FORGE', route: '/app/services/forge_overview', description: 'Case management at a glance: people served, services delivered, funding pipeline.' },
  { key: 'forge_clients', displayName: 'Clients', section: 'FORGE', route: '/app/services/forge_clients', description: 'People your organization serves.' },
  { key: 'forge_assistance', displayName: 'Assistance', section: 'FORGE', route: '/app/services/forge_assistance', description: 'Financial assistance committed to a client over a period.' },
  { key: 'forge_services', displayName: 'Services', section: 'FORGE', route: '/app/services/forge_services', description: 'A client receiving a service from a provider, paid from their assistance.' },
  { key: 'forge_providers', displayName: 'Providers', section: 'FORGE', route: '/app/services/forge_providers', description: 'Vendors delivering services to clients.' },
  { key: 'forge_funders', displayName: 'Funders', section: 'FORGE', route: '/app/services/forge_funders', description: 'Foundations and grantors your organization applies to.' },
  { key: 'forge_applications', displayName: 'Funding Applications', section: 'FORGE', route: '/app/services/forge_applications', description: 'Applications your organization has made to funders.' },
  { key: 'forge_volunteers', displayName: 'Volunteers', section: 'FORGE', route: '/app/services/forge_volunteers', description: 'People who give their time.' },
  // Phase 2 — fundraising, acknowledgements and reporting. Same gating as the
  // rest of HESTIA: the per-software `forge_hestia` key, not the FORGE line.
  { key: 'forge_people', displayName: 'People', section: 'FORGE', route: '/app/services/forge_people', description: 'One record per person or organization: donor, volunteer, board member, or someone you serve.' },
  { key: 'forge_donations', displayName: 'Donations', section: 'FORGE', route: '/app/services/forge_donations', description: 'Every gift received, with what is deductible and where it was designated.' },
  { key: 'forge_campaigns', displayName: 'Campaigns', section: 'FORGE', route: '/app/services/forge_campaigns', description: 'Appeals and events: what you asked for, what it cost, what came in.' },
  { key: 'forge_funds', displayName: 'Funds', section: 'FORGE', route: '/app/services/forge_funds', description: 'Where gifts are designated, and whether the donor restricted them.' },
  { key: 'forge_pledges', displayName: 'Pledges', section: 'FORGE', route: '/app/services/forge_pledges', description: 'Promises to give, and how much of each is still outstanding.' },
  { key: 'forge_recurring', displayName: 'Recurring Gifts', section: 'FORGE', route: '/app/services/forge_recurring', description: 'Standing gifts, when each next runs, and which ones have failed.' },
  { key: 'forge_receipts', displayName: 'Acknowledgements', section: 'FORGE', route: '/app/services/forge_receipts', description: 'Written acknowledgements and year-end giving statements, to the IRS rules.' },
  { key: 'forge_reports', displayName: 'Reports', section: 'FORGE', route: '/app/services/forge_reports', description: 'Fundraising, program and financial reporting: the questions a board, a funder and the IRS ask.' },
  { key: 'forge_setup', displayName: 'Organization Setup', section: 'FORGE', route: '/app/services/forge_setup', description: 'Legal identity, fiscal year, receipt wording and payment setup.' },
  {
    key: 'forge_integrations',
    displayName: 'Integrations',
    section: 'FORGE',
   
    route: '/app/services/forge_integrations',
    // 11 Nov 2026: ARGUS > Connections > Integrations (moved from FORGE; the key is unchanged).
    description: 'Your outside apps: what is connected today and the webhook connections your workflows use.'
  },
  // CONSULTING — IA Work & Deliverables (platform-level, always enabled for all tenants)
  { key: 'consulting_overview', displayName: 'Overview', section: 'CONSULTING', route: '/app/services/consulting_overview', description: 'Summary of active engagements, tasks, deliverables, and upcoming events.' },
  // @deprecated 2026-06-12 (M11): 8 legacy "Build Your X Tasks/Deliverables"
  // entries below all currently route to the same unfiltered Service Requests board.
  // Superseded by consulting_tickets + consulting_projects + consulting_deliverables
  // (new flat nav structure). Hidden from nav already via SubNav.tsx — these
  // entries stay in the catalog so any old bookmarks render the Coming Soon
  // placeholder instead of the unfiltered board. Confirm with founder before deletion (task #174).
  { key: 'consulting_brand_tasks', displayName: 'Brand Tasks', section: 'CONSULTING', route: '/app/services/consulting_brand_tasks', description: '(Deprecated) See Service Requests for active brand work.' },
  { key: 'consulting_brand_deliverables', displayName: 'Brand Deliverables', section: 'CONSULTING', route: '/app/services/consulting_brand_deliverables', description: '(Deprecated) See Deliverables library.' },
  { key: 'consulting_foundation_tasks', displayName: 'Foundation Tasks', section: 'CONSULTING', route: '/app/services/consulting_foundation_tasks', description: '(Deprecated) See Service Requests.' },
  { key: 'consulting_foundation_deliverables', displayName: 'Foundation Deliverables', section: 'CONSULTING', route: '/app/services/consulting_foundation_deliverables', description: '(Deprecated) See Deliverables library.' },
  { key: 'consulting_clarity_tasks', displayName: 'Clarity Tasks', section: 'CONSULTING', route: '/app/services/consulting_clarity_tasks', description: '(Deprecated) See Service Requests.' },
  { key: 'consulting_clarity_deliverables', displayName: 'Clarity Deliverables', section: 'CONSULTING', route: '/app/services/consulting_clarity_deliverables', description: '(Deprecated) See Deliverables library.' },
  { key: 'consulting_engine_tasks', displayName: 'Engine Tasks', section: 'CONSULTING', route: '/app/services/consulting_engine_tasks', description: '(Deprecated) See Service Requests.' },
  { key: 'consulting_engine_deliverables', displayName: 'Engine Deliverables', section: 'CONSULTING', route: '/app/services/consulting_engine_deliverables', description: '(Deprecated) See Deliverables library.' },
  { key: 'consulting_calendar', displayName: 'Calendar & Events', section: 'CONSULTING', route: '/app/services/consulting_calendar', description: 'Scheduled events: discovery calls, QBRs, strategy sessions, reviews.' },
  // 2026-06-29 — Founder-side Consulting URLs relocated to /app/admin/consulting/*.
  // The catalog rows kept the original service_key values (other surfaces
  // reference them) but the route now points at the new admin URL so
  // GlobalSearch + GetStartedCard send the user directly to the canonical
  // location without bouncing through the ServiceRouter redirect.
  { key: 'consulting_workspace', displayName: 'Clients', section: 'CONSULTING', route: '/app/admin/consulting/clients', description: 'List of every client business. Click a row to open their workspace modal: scoped to their business for ongoing consulting work.' },
  { key: 'consulting_access_log', displayName: 'Consulting Access Log', section: 'CONSULTING', route: '/app/services/consulting_access_log', description: 'Transparency: whether your service provider manages this account and a full log of everything it has done in it.' },
  { key: 'consulting_onboard_client', displayName: 'Onboard Client', section: 'CONSULTING', route: '/app/admin/consulting/onboard-client', description: `Founder-only: onboard a new or existing client onto the ${BRAND.platformShortName} platform (creates the business, links/creates Stripe customer, sets up ARION site + plugin provisioning).` },
  { key: 'consulting_tickets', displayName: 'Service Requests', section: 'CONSULTING', route: '/app/admin/consulting/requests', description: 'Recurring Build-Your-Business work: blog posts, monthly SEO reviews, quarterly content refreshes. Auto-generates next instance on close based on cadence. Founder sees all clients; clients see only their own.' },
  { key: 'consulting_projects', displayName: 'Projects', section: 'CONSULTING', route: '/app/admin/consulting/projects', description: 'Project list: filterable by status / client / category, sorted by most recent activity. Click a row to open the full project modal.' },
  { key: 'consulting_deliverables', displayName: 'Deliverables', section: 'CONSULTING', route: '/app/services/consulting_deliverables', description: 'Unified artifact library: logos, code, copy, designs. Tagged by Build Your Series. Sourced from Projects + standalone uploads.' },
  { key: 'consulting_documents', displayName: 'Document Library', section: 'CONSULTING', route: '/app/admin/consulting/document-library', description: 'Founder-only library of intake form + proposal + report + scope-of-work + custom templates. Drag-drop intake builder with scoring; rich-text editor with merge-tag autocomplete for the rest.' },

  // MY_BRAND — Creative Studio (re-added 2026-07-18, Item 1 Task 2). The 10
  // pages under Portal/src/pages/myBrand/* were built + merged but the catalog
  // rows were removed 2026-06-22, so ServiceRouter (dispatches by service.key)
  // rendered "Service not found". The hub is reached via `arion_brand`
  // (ARION > Your Brand), now routed to MyBrandLandingPage; these rows register
  // the 9 sub-page routes the hub tiles deep-link to. Backend access is
  // fail-closed via MY_BRAND_LAUNCHED (LUMEN lib/myBrand/tierCheck.js) until launch.
  { key: 'my_brand_image_studio', displayName: 'Image Studio', section: 'MY_BRAND', route: '/app/services/my_brand_image_studio', description: 'Generate on-brand images from a prompt: uses your brand colors, fonts, and logo.' },
  { key: 'my_brand_voice', displayName: 'Brand kit', section: 'MY_BRAND', route: '/app/services/my_brand_voice', description: 'Your logo, colors, text styles and brand voice in one place, with brand checks on your copy. Every builder reads it.' },
  // Renames 2026-07-22 (Brandon's re-cut, MY_BRAND_RECUT doc): Template
  // Studio → Design Studio, Asset Library → Media Library, Calendar+Composer
  // → Social Hub. Keys stay stable — routes and deep links are unchanged.
  { key: 'my_brand_templates', displayName: 'Canvas Studio', section: 'MY_BRAND', route: '/app/services/my_brand_templates', description: 'Design social posts, flyers, ads and email banners from templates already in your brand.' },
  { key: 'my_brand_assets', displayName: 'Media Studio', section: 'MY_BRAND', route: '/app/services/my_brand_assets', description: 'Make your logo and icons, and keep every logo, photo, generated image and finished design in one library.' },
  { key: 'my_brand_social_channels', displayName: 'Social Channels', section: 'MY_BRAND', route: '/app/services/my_brand_social_channels', description: 'Connect Facebook, Instagram, LinkedIn, TikTok, YouTube and Google Business. Each platform has to approve our app for your business before we can connect it, and those reviews are with them.' },
  { key: 'my_brand_compose', displayName: 'Composer', section: 'MY_BRAND', route: '/app/services/my_brand_compose', description: 'Compose once and publish to every connected channel. Waiting on the same platform approvals as Social Channels, until they land, finished posts download for you to put up yourself.' },
  { key: 'my_brand_calendar', displayName: 'Social Hub', section: 'MY_BRAND', route: '/app/services/my_brand_calendar', description: 'The calendar of every scheduled post, and below it every post across your connected channels with how it did. Google Business posts live here too.' },
  { key: 'my_brand_social_content', displayName: 'Social Content', section: 'MY_BRAND', route: '/app/services/my_brand_social_content', description: 'Every published and scheduled post with its numbers. Fills up once channels can connect.' },
  { key: 'my_brand_social_report', displayName: 'Social Report', section: 'MY_BRAND', route: '/app/services/my_brand_social_report', description: 'Totals and daily trends across connected platforms. Fills up once channels can connect.' },
  // IA re-cut 2026-07-21 (Brandon): my_brand_analytics REMOVED — social
  // reporting lives in ARION IA Insights (Trends/Intelligence); the router
  // redirects the old key. my_brand_approvals REMOVED — the approval queue is
  // the IA↔client project workflow (Consulting domain), not a My Brand page.
  // my_brand_voice + my_brand_social_channels rows are KEPT (routes must
  // resolve — they are settings surfaces linked from Brand Identity /
  // integrations, not nav features).
];

// Feature-flag filter: while LEADGEN_ENABLED is false, the Lead Gen search
// keys are removed from the catalog entirely, so SidebarNav and any catalog
// consumer stop surfacing them. Dedicated Lead Gen routes are additionally
// gated in App.tsx for direct-URL access. See featureFlags.ts.
export const SERVICE_CATALOG: PortalService[] = LEADGEN_ENABLED
  ? RAW_SERVICE_CATALOG
  : RAW_SERVICE_CATALOG.filter((s) => !LEADGEN_LOCKED_KEYS.includes(s.key));

/**
 * The page's status from the catalog answer: coming_soon when the catalog
 * says the feature is not released, not_subscribed when the business's plan
 * does not include it (allowed false), enabled otherwise. No answer for the
 * key (undecided, or no answer at all) is enabled: a page view is a read and
 * undecided allows a read; the "Not in your plan" card is PlanWall's, and the
 * product notice ProductGate's.
 */
export function resolveServiceStatus(service: PortalService, features: FeatureMap | null | undefined): ServiceStatus {
  const entry = features?.[service.key];
  if (!entry) return 'enabled';
  if (entry.availability === 'coming_soon') return 'coming_soon';
  if (entry.allowed === false) return 'not_subscribed';
  return 'enabled';
}
