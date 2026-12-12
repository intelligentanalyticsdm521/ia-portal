// help/topics.ts - every Help topic, in the order the Help page shows them
// (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31, approved 31 Oct 2026).
//
// One file per topic in help/howto/. Each topic has three ways in - Tour, Self
// Guided, How To - and Ask ARGUS's high-level answer. The Help page, the How To
// page, Ask ARGUS and the welcome walk-through all read this one list; the tours
// themselves are the journeys' own steps (journeys/helpTopics.ts builds them), so
// there is no second copy of any tour.
//
// PURE: no React, no fetch. scripts/gen-help-index.mjs imports it to put each
// topic in the Ask ARGUS index; test/help-topics.test.mjs checks every topic.
import type { HelpGroup, HelpTopic } from "./howto/types";
import { TOPIC as findYourWayAround } from "./howto/find-your-way-around";
import { TOPIC as businessProfileBrandKit } from "./howto/business-profile-brand-kit";
// 19 Nov 2026 (N-IDA-BASIC-NO-BUSINESS-HOURS-HOWTO): business hours, set once on Business Profile; a booking page's own hours; the website's.
import { TOPIC as businessHours } from "./howto/business-hours";
import { TOPIC as teamRolesAgency } from "./howto/team-roles-agency";
// 16 Nov 2026: HESTIA for Nonprofits bought on the pricing page (feat/hestia-selfserve-1116).
import { TOPIC as hestiaPlans } from "./howto/hestia-plans";
// 9 Nov 2026: Runs itself, what reaches your phone (MOCKUP_RUNS_ITSELF_NOTIFICATIONS_2026-11-09).
import { TOPIC as whatReachesYourPhone } from "./howto/what-reaches-your-phone";
// 11 Nov 2026: IDA apps, install on a phone or computer (SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10).
import { TOPIC as installTheApp } from "./howto/install-the-app";
// 16 Nov 2026: Pick your plans (the pricing page sells ARGUS, STELLA Free, SPARK volume and Leads; FORGE books a call).
import { TOPIC as chooseYourPlans } from "./howto/choose-your-plans";
// 16 Nov 2026 (item 3.8): add-ons bought in the app, Plan & Pricing > Add-ons.
import { TOPIC as buyAddOns } from "./howto/buy-add-ons";
import { TOPIC as planLimits } from "./howto/plan-limits";
// 11 Nov 2026: business groups, phase 1 (MOCKUP_BUSINESS_GROUP_2026-11-11): the business picker and the group bill.
import { TOPIC as businessGroup } from "./howto/business-group";
// 17 Nov 2026: Your businesses, each opening at its own address (MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17).
import { TOPIC as switchBusinesses } from "./howto/switch-businesses";
import { TOPIC as severalSignIns } from "./howto/several-sign-ins";
import { TOPIC as groupBill } from "./howto/group-bill";
// 11 Nov 2026: business groups, phase 2 (mockup tab 3): shared customers, lists from the other business, the logged copy.
import { TOPIC as groupContacts } from "./howto/group-contacts";
import { TOPIC as sparkBasics } from "./howto/spark-basics";
import { TOPIC as contactsCompanies } from "./howto/contacts-companies";
import { TOPIC as firstLeadRun } from "./howto/first-lead-run";
// 15 Nov 2026: Ask your business, Phase 1 (the website chat card, approved mockup).
import { TOPIC as websiteChat } from "./howto/website-chat";
// 1 Nov 2026: Cold email setup, The Lead Journey and The Call list are ONE topic now,
// Set up Lead Gen (Brandon: "It should just be 1 tour/walkthrough that has the sections
// that they can jump to"). Their old ids still open it, on their own section (MERGED_TOPICS).
import { TOPIC as setUpLeadGen } from "./howto/set-up-lead-gen";
import { TOPIC as emailCampaign } from "./howto/email-campaign";
// 16 Nov 2026: email sending limits and a paused sender (MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10, item 5.6).
import { TOPIC as emailSendingLimits } from "./howto/email-sending-limits";
import { TOPIC as newsletterStudio } from "./howto/newsletter-studio";
// 11 Nov 2026: one Creative Studio: landing pages are built in Landing Page Studio.
import { TOPIC as landingPageStudio } from "./howto/landing-page-studio";
import { TOPIC as pipelineDeals } from "./howto/pipeline-deals";
// 2 Nov 2026: Sales, plan by plan (its Tour and Self Guided are the Sales in SPARK
// Pro and Business section of the CRM & Marketing walkthrough; the add-on was retired 3 Nov 2026).
import { TOPIC as salesAddon } from "./howto/sales-addon";
// 3 Nov 2026: Property Maps, its own page in Sales (Brandon approved the mockup); its Tour and
// Self Guided are the Property Maps stop of the CRM & Marketing walkthrough.
import { TOPIC as propertyMaps } from "./howto/property-maps";
import { TOPIC as oliverBasics } from "./howto/oliver-basics";
import { TOPIC as quotesProposals } from "./howto/quotes-proposals";
import { TOPIC as jobsScheduling } from "./howto/jobs-scheduling";
import { TOPIC as invoicesGettingPaid } from "./howto/invoices-getting-paid";
import { TOPIC as bookingCustomerPortal } from "./howto/booking-customer-portal";
// 16 Nov 2026: Pay estimate, OLIVER > Team (approved mockup MOCKUP_PAY_ESTIMATE_2026-11-16).
import { TOPIC as payEstimate } from "./howto/pay-estimate";
// 19 Nov 2026: OLIVER app versions phase 1 (approved mockup MOCKUP_OLIVER_APP_VERSIONS_2026-11-19): Your apps and Coverage.
import { TOPIC as oliverAppVersions } from "./howto/oliver-app-versions";
import { TOPIC as staffingCoverage } from "./howto/staffing-coverage";
// 19 Nov 2026: OLIVER app versions phase 2, the Front Desk version (the counter tablet and its setup).
import { TOPIC as frontDesk } from "./howto/front-desk";
// 16 Nov 2026: Payroll runs, STELLA > Payroll (ARGUS payroll connections, approved mockup MOCKUP_ARGUS_PAYROLL_CONNECTIONS_2026-11-16).
import { TOPIC as payrollRuns } from "./howto/payroll-runs";
import { TOPIC as stellaPayroll } from "./howto/stella-payroll";
import { TOPIC as crewPay } from "./howto/crew-pay";
import { TOPIC as payrollReview } from "./howto/payroll-review";
// 7 Dec 2026: STELLA Payroll paid time off (D13, mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08, D17).
import { TOPIC as payrollTimeOff } from "./howto/payroll-time-off";
import { TOPIC as timeOffRequests } from "./howto/time-off-requests";
import { TOPIC as stellaBasics } from "./howto/stella-basics";
import { TOPIC as bankInbox } from "./howto/bank-inbox";
import { TOPIC as importStatement } from "./howto/import-statement";
import { TOPIC as reportsCloseMonth } from "./howto/reports-close-month";
import { TOPIC as moveFromQuickBooks } from "./howto/move-from-quickbooks";
// 16 Nov 2026: STELLA's Custom Reporting moved to FORGE, IDA Visual Analytics & Custom Reports (Brandon).
import { TOPIC as customReports } from "./howto/custom-reports";
// 17 Nov 2026: IDA Ultra's Profit Analyst, Ledger & Reporting > Insights > Profit plan (MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17).
import { TOPIC as profitPlan } from "./howto/profit-plan";
import { TOPIC as arionBasics } from "./howto/arion-basics";
import { TOPIC as designStudioWebPage } from "./howto/design-studio-web-page";
import { TOPIC as websiteSearchData } from "./howto/website-search-data";
// 15 Nov 2026: headers and footers, the four new footer starts and "Build your header and footer" (MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15).
import { TOPIC as headersFooters } from "./howto/headers-footers";
// 11 Nov 2026: comments off unless the business turns them on (Settings > ARION > Publishing).
import { TOPIC as websiteComments } from "./howto/website-comments";
import { TOPIC as websiteExcludeMyVisits } from "./howto/website-exclude-my-visits";
// 6 Nov 2026: the website interview and Update my whole site with AI (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06);
// 7 Nov 2026: "Build your website in minutes with AI" folded into it (MERGED_TOPICS).
import { TOPIC as aiWebsiteBuild } from "./howto/ai-website-build";
import { TOPIC as addAWebsite } from "./howto/add-a-website";
// 16 Nov 2026: ARION Free, the free website on idasites.com (MOCKUP_FREE_SITES_2026-11-10).
import { TOPIC as freeWebsite } from "./howto/free-website";
// 16 Nov 2026: business mailboxes on your own domain (MOCKUP_BUSINESS_MAILBOXES_2026-11-10, item 7.7).
import { TOPIC as businessMailboxes } from "./howto/business-mailboxes";
// 16 Nov 2026: the agency platform (MOCKUP_AGENCY_PLATFORM_2026-11-10), behind its switch.
import { TOPIC as agencyPlatform } from "./howto/agency-platform";
import { TOPIC as siteMigration } from "./howto/site-migration";
import { TOPIC as creativeStudioPosts } from "./howto/creative-studio-posts";
// 16 Nov 2026: Media Studio's logo tools (approved mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11).
import { TOPIC as mediaStudioLogo } from "./howto/media-studio-logo";
// 12 Nov 2026: the blog page and IDA's guide in Website Studio (approved mockups 11 and 12 Nov).
import { TOPIC as blogPage } from "./howto/blog-page";
// 15 Nov 2026: mega menus in Website Studio's Menu widget (approved mockup MOCKUP_STUDIO_MEGA_MENU_2026-11-15).
import { TOPIC as websiteMegaMenu } from "./howto/website-mega-menu";
// 16 Nov 2026: Google Business Profile self-connect (Brandon: a business connects its own; an agency connects it for its clients).
import { TOPIC as googleBusinessProfile } from "./howto/google-business-profile";
import { TOPIC as seoBasics } from "./howto/seo-basics";
import { TOPIC as argusBasics } from "./howto/argus-basics";
// 11 Nov 2026: Ask IDA (approved mockup) takes in Ask ARGUS and Projects (MERGED_TOPICS below).
import { TOPIC as askIda } from "./howto/ask-ida";
import { TOPIC as agentsPlaybookNeedsYou } from "./howto/agents-playbook-needs-you";
// 6 Nov 2026: ARGUS does it (scope SCOPE_ARGUS_DOES_IT_2026-11-06): asking ARGUS to do the work, and its rules.
import { TOPIC as askArgusDoIt } from "./howto/ask-argus-do-it";
import { TOPIC as idaWebsiteChanges } from "./howto/ida-website-changes";
// 18 Nov 2026: the Strategic Business Plan, Ask IDA > Strategic Business Plan (MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17, approved).
import { TOPIC as strategicBusinessPlan } from "./howto/strategic-business-plan";
// 17 Nov 2026: "Your IDA, working in a client's business", Request 1 (MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17, approved):
// the agency's side and the client owner's side.
import { TOPIC as idaInClientBusiness } from "./howto/ida-in-client-business";
import { TOPIC as approveConsultantWork } from "./howto/approve-consultant-work";
import { TOPIC as argusPermissions } from "./howto/argus-permissions";
// 16 Nov 2026: Connect your AI (walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html).
import { TOPIC as connectYourAi } from "./howto/connect-your-ai";
import { TOPIC as integrationsHub } from "./howto/integrations-hub";
// 16 Nov 2026: IDA runs your social media (walks/MOCKUP_IDA_RUNS_YOUR_SOCIALS_2026-11-16.html).
import { TOPIC as planYourSocialMedia } from "./howto/plan-your-social-media";
import { TOPIC as draftsFromYourAiApps } from "./howto/drafts-from-your-ai-apps";
// 16 Nov 2026 (Brandon, changed decision): IDA Learning, ONE switch, on by default with an opt-out. It took in
// How IDA learns (13 Nov opt-out) and Help improve IDA (16 Nov opt-in); their old ids open it (MERGED_TOPICS).
import { TOPIC as idaLearning } from "./howto/ida-learning";
// 17 Nov 2026: a client's Consulting, the seven topics of the approved client mockup (on with CONSULTING_CLIENT_V2).
import { CONSULTING_CLIENT_TOPICS } from "./howto/consulting-client";
import { CONSULTING_CLIENT_V2, HOME_TEAM } from "../config/featureFlags";
// 12 Dec 2026 (approved Home redesign, build step 4): Home's five tabs, only while HOME_TEAM is on.
import { TOPIC as homeTeam } from "./howto/home-team";
import { TOPIC as insightsBasics } from "./howto/insights-basics";
import { TOPIC as readingInsights } from "./howto/reading-insights";
// 16 Nov 2026 (PLAN_IDA_WORK 6.2): SPARK > Insights > Overview > Growth scorecard, behind its switch.
import { TOPIC as growthScorecard } from "./howto/growth-scorecard";
// 16 Nov 2026 (PLAN_IDA_WORK 6.4): SPARK > Customer Success > Referrals, the new page behind its switch.
import { TOPIC as referrals } from "./howto/referrals";
// 16 Nov 2026 (MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, approved): Let IDA manage your <area>, one per manager (Business).
import { TOPIC as manageGrowth } from "./howto/manage-growth";
import { TOPIC as manageOffice } from "./howto/manage-office";
import { TOPIC as manageDigitalPresence } from "./howto/manage-digital-presence";

// 13 Nov 2026 (rel/hestia-1119): HESTIA's seven How Tos, group "forge"; their Tour and Self Guided are the FORGE journey's HESTIA steps.
import { HESTIA_HOWTO } from "./howto/hestia";
// 10 Dec 2026 (IDA voice phase 2): Settings > IDA > Voice and the IDA voice step of Finish setup.
import { TOPIC as idaVoice } from "./howto/ida-voice";
export type { HelpGroup, HelpTopic, HowToSection } from "./howto/types";

/** The scope's topics, in Help page order (the basics overview first in each group). */
export const HELP_TOPICS: readonly HelpTopic[] = Object.freeze([
  findYourWayAround, ...(HOME_TEAM ? [homeTeam] : []), businessProfileBrandKit, businessHours, teamRolesAgency, agencyPlatform, hestiaPlans, whatReachesYourPhone, installTheApp, chooseYourPlans, planLimits, buyAddOns, businessGroup, switchBusinesses, severalSignIns, groupBill,
  ...(CONSULTING_CLIENT_V2 ? CONSULTING_CLIENT_TOPICS : []),
  askIda, askArgusDoIt, idaWebsiteChanges, strategicBusinessPlan, idaInClientBusiness, approveConsultantWork,
  sparkBasics, contactsCompanies, groupContacts, setUpLeadGen, firstLeadRun, websiteChat, emailCampaign, emailSendingLimits, newsletterStudio, landingPageStudio, pipelineDeals, salesAddon, propertyMaps, growthScorecard, referrals, manageGrowth,
  oliverBasics, quotesProposals, jobsScheduling, invoicesGettingPaid, bookingCustomerPortal, oliverAppVersions, staffingCoverage, frontDesk, payEstimate, timeOffRequests, manageOffice,
  stellaBasics, moveFromQuickBooks, bankInbox, importStatement, payrollRuns, stellaPayroll, payrollTimeOff, payrollReview, crewPay, reportsCloseMonth, customReports, profitPlan,
  arionBasics, aiWebsiteBuild, addAWebsite, freeWebsite, businessMailboxes, siteMigration, designStudioWebPage, websiteSearchData, websiteMegaMenu, websiteComments, websiteExcludeMyVisits, creativeStudioPosts, planYourSocialMedia, draftsFromYourAiApps, mediaStudioLogo, blogPage, seoBasics, googleBusinessProfile, manageDigitalPresence,
  headersFooters,
  ...HESTIA_HOWTO,
  argusBasics, argusPermissions, connectYourAi, integrationsHub, idaLearning, idaVoice, agentsPlaybookNeedsYou,
  insightsBasics, readingInsights,
]);

/** The Help page's groups: the heading, and the product name as the rail says it. */
export const HELP_GROUPS: ReadonlyArray<{ key: HelpGroup; label: string; product: string | null; journey: string | null }> = Object.freeze([
  { key: "start", label: "Getting started", product: null, journey: "platform" },
  { key: "ida", label: "Ask IDA", product: "Ask IDA", journey: "ida" },
  { key: "spark", label: "SPARK", product: "CRM & Marketing", journey: "spark" },
  { key: "oliver", label: "OLIVER", product: "Invoicing & Administration", journey: "oliver" },
  { key: "stella", label: "STELLA", product: "Ledger & Reporting", journey: "stella" },
  { key: "arion", label: "ARION", product: "Digital Presence", journey: "arion" },
  { key: "forge", label: "HESTIA", product: "Custom Software", journey: "forge" },
  { key: "argus", label: "ARGUS", product: "Automations & Integrations", journey: "argus" },
  { key: "insights", label: "Insights", product: "Every product", journey: null },
]);

/** The topic for the welcome walk-through's first tour, and each product's basics after it. */
export const FIRST_LOGIN_TOPIC = "find-your-way-around";
export const BASICS_FOR_PRODUCT: Readonly<Record<string, string>> = Object.freeze({
  spark: "spark-basics", oliver: "oliver-basics", stella: "stella-basics", arion: "arion-basics", argus: "argus-basics",
});

/**
 * Topics folded into another (1 Nov 2026): the old id opens the topic it went
 * into, on the journey step of its own section, so an old chat's Tour button,
 * a bookmarked How To (/app/help/<old id>) and Ask ARGUS's links keep working.
 */
export const MERGED_TOPICS: Readonly<Record<string, { topic: string; step: string }>> = Object.freeze({
  "cold-email-setup": { topic: "set-up-lead-gen", step: "leadgen.cold_sender" },
  "lead-journey": { topic: "set-up-lead-gen", step: "leadgen.lead_journey" },
  "call-list": { topic: "set-up-lead-gen", step: "leadgen.call_list" },
  // 7 Nov 2026: one How To for the AI website (the Thursday release joined two).
  "ai-website-in-minutes": { topic: "ai-website-build", step: "arion.newsite_build" },
  // 11 Nov 2026: Ask ARGUS and Projects is Ask IDA's How To (the chats and projects are its full page).
  "ask-argus-projects": { topic: "ask-ida", step: "askida.page" },
  // 16 Nov 2026: IDA Learning is one switch; the two How Tos it replaced open it.
  "how-ida-learns": { topic: "ida-learning", step: "settings.settings_ida_learning" },
  "help-improve-ida": { topic: "ida-learning", step: "settings.settings_ida_learning" },
});

export function topicById(id: string | null | undefined): HelpTopic | null {
  const merged = id ? MERGED_TOPICS[id] : undefined;
  const want = merged ? merged.topic : id;
  return HELP_TOPICS.find((t) => t.id === want) || null;
}

/** The journey step an id's Tour or Self Guided opens on: a merged topic's own section, else the start. */
export function topicStartStep(id: string | null | undefined): string | null {
  return (id && MERGED_TOPICS[id]?.step) || null;
}

export function topicsInGroup(group: HelpGroup): HelpTopic[] {
  return HELP_TOPICS.filter((t) => t.group === group);
}

/** "CRM & Marketing → Outreach → Campaigns". */
export function pathWords(path: readonly string[]): string {
  return path.join(" → ");
}

/** Ask ARGUS's high-level answer: what it is, where it lives, what the page holds. */
export function topicAnswer(t: HelpTopic): string {
  return t.answer.replace("{path}", pathWords(t.path));
}

/** The line before the three buttons. */
export function topicLearnLine(t: HelpTopic): string {
  return t.learn || "To learn how:";
}

/** The How To's address. */
export function howToRoute(id: string): string {
  return `/app/help/${id}`;
}

/** "Oct 31, 2026". */
export function updatedWords(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** Legacy tour ids that old chats still carry (the GuidedTour.tsx tours retired 31 Oct 2026): the topic each now opens. */
export const LEGACY_TOUR_TOPICS: Readonly<Record<string, string>> = Object.freeze({
  oliver_full_v1: "oliver-basics",
  spark_full_v1: "spark-basics",
  arion_full_v1: "arion-basics",
  journey_stella_tour_v1: "stella-basics",
});

/** A chat's tour id (a topic id, or an old tour id) as the topic it opens. */
export function topicForTourId(id: string | null | undefined): HelpTopic | null {
  return topicById(id) || topicById(id ? LEGACY_TOUR_TOPICS[id] : null);
}

// -- the live menu, for the "a menu path in a How To exists" check -------------------

/** A menu as data: each root's children by label; a child with `items` is a group. */
export interface MenuTree {
  [root: string]: Array<{ label: string; items?: string[] }>;
}

/** Every "A → B → C" run in a text (a menu path is written with arrows, nothing else is). */
export function arrowPaths(text: string): string[][] {
  const out: string[][] = [];
  for (const run of String(text).split(/(?<=[.;!?])\s+|\n/)) {
    if (!run.includes(" → ")) continue;
    out.push(run.split(" → ").map((s) => s.trim()));
  }
  return out;
}

/**
 * Does an arrow path name a real menu row? The text before the first arrow
 * must END with a root ("Open CRM & Marketing"); the next part must START with
 * one of that root's groups or rows; after a group, the next part must start
 * with one of its rows. Past the row (a tab, a button) nothing is checked.
 * Returns null when it does, or the reason when it does not.
 */
export function menuPathProblem(parts: string[], tree: MenuTree): string | null {
  if (parts.length < 2) return null;
  const roots = Object.keys(tree).sort((a, b) => b.length - a.length);
  const root = roots.find((r) => parts[0] === r || (parts[0].endsWith(r) && /[^A-Za-z0-9&]$/.test(parts[0].slice(0, -r.length))));
  if (!root) return `"${parts[0]}" does not end with a menu root (${Object.keys(tree).join(", ")})`;
  const kids = [...tree[root]].sort((a, b) => b.label.length - a.label.length);
  const startsWith = (s: string, label: string) => s === label || s.startsWith(`${label} `) || s.startsWith(`${label},`) || s.startsWith(`${label}.`) || s.startsWith(`${label}:`) || s.startsWith(`${label})`);
  const first = kids.find((k) => startsWith(parts[1], k.label));
  if (!first) return `"${parts[1]}" is not a group or page under ${root}`;
  if (!first.items) return null;
  if (parts.length < 3) return null;
  const items = [...first.items].sort((a, b) => b.length - a.length);
  if (!items.some((i) => startsWith(parts[2], i))) return `"${parts[2]}" is not a page in ${root} → ${first.label}`;
  return null;
}
