// integrationsHub - ARGUS > Connections > Integrations, the hub (Browse, Connected, Requests) and the
// app page template. PURE: the catalog, search, the tile and row words, and the readers that turn each
// product's own status answer into one state. The page (pages/argus/IntegrationsHubPage.tsx) does the I/O.
//
// Design: walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html, scope
// scopes-and-research/SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.md, APPROVED by Brandon 19 Nov 2026
// ("This is not the UI we designed with the logos and full integrations list that we talked about.
// Anything we don't have set up for integrations needs a coming soon."). The catalog is a Portal data
// file (no table yet: the framework's core.integration_connector is Q1 2027). Each app's logo is the
// mockup's lettermark tile (its letters on the app's brand color); no logo files are shipped.
// Requests and Tell me: oliver-api /integrations (core.product_waitlist, one row per business per app).

import type { QboStatus } from "./quickbooksConnection";
import type { CalendarStatus } from "./calendarConnections";
import type { PayrollOverview } from "./payrollRuns";
import type { SocialConnectionLike } from "./socialConnect";
import { stateOf } from "./socialConnect";

export const HUB_ROUTE = "/app/services/forge_integrations";
export const APP_PAGE_ROUTE = (key: string) => `/app/services/argus/integrations/${key}`;
export const PAYROLL_ROUTE = "/app/services/argus/payroll";
export const CONNECTED_ACCOUNTS_ROUTE = "/app/settings/integrations";

export const HUB = Object.freeze({
  title: "Integrations",
  intro: "Connect the apps your business already uses. IDA reads and writes only what each page lists, and your agents and workflows can use them.",
  tabs: { browse: "Browse", connected: "Connected", requests: "Requests" },
  searchPlaceholder: "Search apps: QuickBooks, Gusto, Square, Google Calendar...",
  searchPlaceholderShort: "Search apps",
  all: "All",
  mine: "Your apps",
  cantFind: "Can't find your app?",
  askForIt: "Ask for it",
  cantFindTail: "and we'll tell you when it's ready.",
  noMatch: (q: string) => `No app called ${q} yet.`,
  tellMe: "Tell me when it's ready",
  tellMeShort: "Tell me",
  youAsked: "You asked",
  open: "Open",
  fix: "Fix",
  why: "Why?",
  connect: "Connect",
  importNow: "Import now",
  needsYou: (n: number) => `${n} needs you`,
  stripConnected: "connected",
  stripNeedsYou: "needs you",
  stripWaiting: "waiting on IDA",
  stripLastCheck: "last check",
  reconnect: "Reconnect",
  differentAccount: (provider: string) => `Use a different ${provider} account`,
  reconnectNote: "Reconnect opens the app's own sign-in straight away (no IDA step in between).",
  noneConnected: "Nothing is connected yet. Browse the apps and connect the ones your business uses.",
  importReport: "Import a report",
  phoneBanner: (name: string) => `${name} needs reconnecting.`,
  lastCheckWaiting: "Checking...",
  today: "Today",
  continueSetup: "Continue setup",
  reconnectFailed: "Reconnect could not start. Try again in a minute.",
  popupBlocked: "Your browser blocked the sign-in window. Allow pop-ups for this site and press Reconnect again.",
  // Requests (screen 3)
  whatYouAsked: "What you asked for",
  askForApp: "Ask for an app",
  colApp: "App", colStatus: "Status", colAsked: "Asked",
  nothingAsked: "Nothing asked yet. Ask for an app your business uses and we'll tell you when it's ready.",
  tellMeTitle: "Tell me when it's ready",
  nothingTold: "Press Tell me when it's ready on any app that is coming, and it shows here.",
  stopTelling: "Stop telling me",
  askWhich: "Which app?",
  askWhat: "What would you use it for? (optional)",
  askNotify: "Tell me when it's ready",
  askNotifyTo: (email: string | null) => email ? `An IDA notice and an email to ${email}` : "An IDA notice and an email to the address on your profile",
  cancel: "Cancel",
  send: "Send",
  sent: (app: string) => `Thanks. ${app} is on your list; we'll tell you when it's ready.`,
  told: (app: string) => `We'll tell you when ${app} is ready.`,
  stopped: (app: string) => `You won't hear about ${app}.`,
  asked: "Asked",
  loadFailed: "Your requests could not be loaded. Try again in a minute.",
});

export type CategoryKey =
  | "accounting" | "payroll" | "payments" | "banking" | "calendar" | "email" | "social" | "ads" | "reviews"
  | "analytics" | "leads" | "field" | "ecommerce" | "storage" | "crm" | "ai" | "custom";

export const CATEGORIES: ReadonlyArray<{ key: CategoryKey; label: string }> = Object.freeze([
  { key: "accounting", label: "Accounting" },
  { key: "payroll", label: "Payroll" },
  { key: "payments", label: "Payments" },
  { key: "banking", label: "Banking" },
  { key: "calendar", label: "Calendar" },
  { key: "email", label: "Email" },
  { key: "social", label: "Social" },
  { key: "ads", label: "Ads" },
  { key: "reviews", label: "Reviews and local" },
  { key: "analytics", label: "Website analytics" },
  { key: "leads", label: "Leads" },
  { key: "field", label: "Field service" },
  { key: "ecommerce", label: "E-commerce" },
  { key: "storage", label: "Storage" },
  { key: "crm", label: "CRM import" },
  { key: "ai", label: "AI assistants" },
  { key: "custom", label: "Custom" },
]);

/**
 * How an app is offered today (from the code, 19 Nov 2026):
 *  direct  a direct connection IDA has built; its live state comes from the product that owns it
 *  file    a file import that is always on (no sign-in)
 *  import  no direct connection yet: import its report now, Tell me when a direct one is ready
 *  coming  not built yet: Coming, with Tell me when it's ready
 *  custom  ARGUS's own web addresses (Webhook connections, Webhooks)
 */
export type AppKind = "direct" | "file" | "import" | "coming" | "custom";

export interface HubApp {
  key: string;
  name: string;
  category: CategoryKey;
  logo: { text: string; bg: string; fg?: string };
  sentence: string;
  kind: AppKind;
  /** "Used by OLIVER, STELLA" (products and screens that use it). */
  usedBy?: string;
  /** Coming apps: the quarter it is planned for ("Q2 2027"); none = "Coming soon". */
  quarter?: string;
  /** Coming apps that have a file import today: "import a chart of accounts file". */
  today?: string;
  /** Where Open / Fix / Connect / Import go (the screen that manages it today, or its app page). */
  to: string;
  /** The words of the tile's link when it is not Open (e.g. "Import"). */
  openLabel?: string;
  /** Before IDA finishes the vendor's approval: the plain reason (shown under Why?). */
  notSetUpWhy?: string;
  /** Direct apps that start as Not set up yet until their product says otherwise. */
  startsNotSetUp?: boolean;
  /** Payroll services the Payroll page also lists (lib/payrollRuns OTHER_SERVICES key). */
  payrollService?: string;
  /** The provider name for "Use a different ... account". */
  provider?: string;
  /** Plain asks search matches ("my bank", "taxes"). */
  asks: string[];
}

const CSV = { text: "csv", bg: "#64748B" };
const STELLA_COA_IMPORT = "/app/services/stella_ledger_coa";
const STELLA_BANK = "/app/services/stella_settings_bank";
const STELLA_INBOX = "/app/services/stella_ledger_inbox";
const BOOKING = "/app/services/oliver_booking";
const SOCIAL = "/app/services/my_brand_social_channels";
const QUICKBOOKS_WHY = "IDA is finishing its approval with Intuit, so QuickBooks can't be connected yet. Nothing is wrong with your QuickBooks.";
const GUSTO_WHY = "IDA is waiting on Gusto's approval to connect. Until then, import your Gusto Payroll Journal report.";

/** Every app in the hub, in the order Browse shows them (screen 1, then the categories after it). */
export const APPS: ReadonlyArray<HubApp> = Object.freeze([
  // Accounting
  { key: "quickbooks", name: "QuickBooks Online", category: "accounting", logo: { text: "qb", bg: "#2CA01C" }, sentence: "Send OLIVER invoices and payments to QuickBooks, or move your books to STELLA.", kind: "direct", usedBy: "OLIVER, STELLA, Ask IDA, Workflows", to: APP_PAGE_ROUTE("quickbooks"), startsNotSetUp: true, notSetUpWhy: QUICKBOOKS_WHY, provider: "QuickBooks", asks: ["quickbooks", "qbo", "intuit", "accounting", "my books", "accountant", "invoices to quickbooks", "taxes"] },
  { key: "xero", name: "Xero", category: "accounting", logo: { text: "X", bg: "#13B5EA" }, sentence: "The same as QuickBooks, for Xero.", kind: "coming", quarter: "Q2 2027", today: "import a chart of accounts file", to: STELLA_COA_IMPORT, asks: ["xero", "accounting", "my books"] },
  { key: "accounting_file", name: "Import a file", category: "accounting", logo: CSV, sentence: "Chart of accounts, statements or transactions from any accounting app.", kind: "file", usedBy: "STELLA", to: STELLA_COA_IMPORT, asks: ["import", "chart of accounts", "csv", "excel", "file", "my books"] },
  // Payroll (screen 6: the approved payroll design, unchanged; the hub only lists it)
  { key: "gusto", name: "Gusto", category: "payroll", logo: { text: "G", bg: "#F45D48" }, sentence: "Each payroll run posts to STELLA so your books match your bank.", kind: "direct", usedBy: "STELLA, Workflows", to: PAYROLL_ROUTE, openLabel: "Open Payroll", startsNotSetUp: true, notSetUpWhy: GUSTO_WHY, provider: "Gusto", asks: ["gusto", "payroll", "wages", "pay my people", "taxes"] },
  { key: "payroll_report", name: "Import a payroll report", category: "payroll", logo: CSV, sentence: "Any payroll service: Gusto, ADP, Paychex, QuickBooks Payroll and more.", kind: "file", usedBy: "STELLA", to: PAYROLL_ROUTE, openLabel: "Import", asks: ["payroll", "payroll report", "payroll journal", "import payroll", "wages"] },
  { key: "adp", name: "ADP RUN", category: "payroll", logo: { text: "ADP", bg: "#D0271D" }, sentence: "Import the Payroll Summary today; a direct connection when enough of you ask.", kind: "import", to: PAYROLL_ROUTE, payrollService: "adp_run", asks: ["adp", "adp run", "payroll"] },
  { key: "paychex", name: "Paychex Flex", category: "payroll", logo: { text: "Px", bg: "#004B8D" }, sentence: "Import the payroll journal today.", kind: "import", to: PAYROLL_ROUTE, payrollService: "paychex_flex", asks: ["paychex", "payroll"] },
  { key: "qb_payroll", name: "QuickBooks Payroll", category: "payroll", logo: { text: "qb", bg: "#2CA01C" }, sentence: "Import now; direct needs Intuit's payroll access.", kind: "import", to: PAYROLL_ROUTE, payrollService: "quickbooks_payroll", asks: ["quickbooks payroll", "intuit payroll", "payroll"] },
  { key: "rippling", name: "Rippling", category: "payroll", logo: { text: "R", bg: "#FDB515", fg: "#111" }, sentence: "Import now.", kind: "import", to: PAYROLL_ROUTE, payrollService: "rippling", asks: ["rippling", "payroll", "hr"] },
  { key: "onpay", name: "OnPay", category: "payroll", logo: { text: "On", bg: "#1F7A8C" }, sentence: "Import now.", kind: "import", to: PAYROLL_ROUTE, payrollService: "onpay", asks: ["onpay", "payroll"] },
  { key: "square_payroll", name: "Square Payroll", category: "payroll", logo: { text: "Sq", bg: "#111" }, sentence: "Import now.", kind: "import", to: PAYROLL_ROUTE, payrollService: "square_payroll", asks: ["square payroll", "payroll"] },
  // Payments
  { key: "stripe", name: "Stripe", category: "payments", logo: { text: "S", bg: "#635BFF" }, sentence: "Take card payments on invoices and your shop; money lands in STELLA.", kind: "direct", usedBy: "OLIVER, STELLA, Shop", to: CONNECTED_ACCOUNTS_ROUTE, provider: "Stripe", asks: ["stripe", "card payments", "get paid", "payouts", "credit card"] },
  { key: "square", name: "Square", category: "payments", logo: { text: "Sq", bg: "#111" }, sentence: "Card sales and customers from Square into STELLA and OLIVER.", kind: "coming", quarter: "Q2 2027", to: HUB_ROUTE, asks: ["square", "card payments", "point of sale", "pos"] },
  // Banking
  { key: "banks", name: "Banks and cards", category: "banking", logo: { text: "bk", bg: "#0A85EA" }, sentence: "Your bank and card transactions, every night.", kind: "direct", usedBy: "STELLA", to: STELLA_BANK, provider: "bank", asks: ["bank", "my bank", "credit card", "card account", "plaid", "transactions"] },
  { key: "bank_files", name: "Bank statement files", category: "banking", logo: CSV, sentence: "Import a statement or transactions file from any bank.", kind: "file", usedBy: "STELLA", to: STELLA_INBOX, asks: ["bank statement", "statement", "my bank", "csv", "pdf statement"] },
  // Calendar
  { key: "ms_calendar", name: "Microsoft 365 calendar", category: "calendar", logo: { text: "M", bg: "#0F6CBD" }, sentence: "Your meetings block those times on your booking page.", kind: "direct", usedBy: "OLIVER Booking", to: BOOKING, provider: "Microsoft", asks: ["outlook calendar", "microsoft calendar", "office 365", "calendar", "booking"] },
  { key: "google_calendar", name: "Google Calendar", category: "calendar", logo: { text: "G", bg: "#4285F4" }, sentence: "Your meetings block those times on your booking page.", kind: "direct", usedBy: "OLIVER Booking", to: BOOKING, provider: "Google", notSetUpWhy: "IDA is finishing a one-time Google setup, so Google Calendar can't be connected yet.", asks: ["google calendar", "gmail calendar", "calendar", "booking"] },
  // Email
  { key: "gmail", name: "Gmail", category: "email", logo: { text: "Gm", bg: "#EA4335" }, sentence: "Send workflow emails from your own Gmail address.", kind: "coming", quarter: "Q2 2027", to: HUB_ROUTE, asks: ["gmail", "google email", "email", "send from my address"] },
  { key: "outlook", name: "Outlook", category: "email", logo: { text: "Ol", bg: "#0F6CBD" }, sentence: "Send workflow emails from your own Outlook address.", kind: "coming", quarter: "Q2 2027", to: HUB_ROUTE, asks: ["outlook", "microsoft email", "office 365 email", "email", "send from my address"] },
  // Social
  { key: "linkedin", name: "LinkedIn", category: "social", logo: { text: "in", bg: "#0A66C2" }, sentence: "Post to your LinkedIn page and see how each post did.", kind: "direct", usedBy: "My Brand, ARION", to: SOCIAL, provider: "LinkedIn", asks: ["linkedin", "social", "posts"] },
  { key: "facebook", name: "Facebook", category: "social", logo: { text: "f", bg: "#1877F2" }, sentence: "Post to your Facebook page and see how each post did.", kind: "direct", usedBy: "My Brand, ARION", to: SOCIAL, provider: "Facebook", asks: ["facebook", "meta", "social", "posts"] },
  { key: "instagram", name: "Instagram", category: "social", logo: { text: "Ig", bg: "#E1306C" }, sentence: "Post to your Instagram business account.", kind: "direct", usedBy: "My Brand, ARION", to: SOCIAL, provider: "Facebook", asks: ["instagram", "insta", "meta", "social", "posts"] },
  { key: "tiktok", name: "TikTok", category: "social", logo: { text: "Tk", bg: "#111" }, sentence: "Post your videos to TikTok.", kind: "coming", to: HUB_ROUTE, asks: ["tiktok", "social", "video"] },
  { key: "youtube", name: "YouTube", category: "social", logo: { text: "YT", bg: "#FF0000" }, sentence: "Post your videos to YouTube.", kind: "coming", to: HUB_ROUTE, asks: ["youtube", "social", "video"] },
  // Ads
  { key: "google_ads", name: "Google Ads", category: "ads", logo: { text: "Ads", bg: "#4285F4" }, sentence: "See what your ads spend and what they bring in.", kind: "direct", usedBy: "ARION", to: HUB_ROUTE, startsNotSetUp: true, notSetUpWhy: "IDA is finishing its Google Ads access, so ad reports can't be connected yet.", asks: ["google ads", "adwords", "ads", "ad spend", "advertising"] },
  { key: "meta_ads", name: "Meta Ads", category: "ads", logo: { text: "Ma", bg: "#0866FF" }, sentence: "See what your Facebook and Instagram ads spend and bring in.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["meta ads", "facebook ads", "instagram ads", "ads", "advertising"] },
  // Reviews and local
  { key: "gbp", name: "Google Business Profile", category: "reviews", logo: { text: "GB", bg: "#1A73E8" }, sentence: "Your Google listing and reviews; reply to reviews from IDA.", kind: "direct", usedBy: "ARION, SPARK", to: CONNECTED_ACCOUNTS_ROUTE, asks: ["google business profile", "google my business", "gbp", "reviews", "google listing", "local"] },
  { key: "apple_business", name: "Apple Business Connect", category: "reviews", logo: { text: "A", bg: "#111" }, sentence: "Your listing on Apple Maps.", kind: "coming", to: HUB_ROUTE, asks: ["apple business connect", "apple maps", "listing", "local"] },
  // Website analytics
  { key: "ga4", name: "Google Analytics", category: "analytics", logo: { text: "GA", bg: "#E37400" }, sentence: "Your website traffic, for ARION reports and Insights.", kind: "direct", usedBy: "ARION, Insights", to: CONNECTED_ACCOUNTS_ROUTE, provider: "Google", asks: ["google analytics", "ga4", "analytics", "website traffic", "visitors"] },
  { key: "search_console", name: "Search Console", category: "analytics", logo: { text: "SC", bg: "#4285F4" }, sentence: "What people searched on Google to find your website.", kind: "direct", usedBy: "ARION, Insights", to: CONNECTED_ACCOUNTS_ROUTE, provider: "Google", asks: ["search console", "gsc", "google search", "seo", "keywords"] },
  { key: "bing", name: "Bing Webmaster Tools", category: "analytics", logo: { text: "B", bg: "#008373" }, sentence: "What people searched on Bing to find your website.", kind: "direct", usedBy: "ARION", to: CONNECTED_ACCOUNTS_ROUTE, asks: ["bing", "bing webmaster", "seo", "search"] },
  // Leads
  { key: "lead_intake", name: "Lead intake address", category: "leads", logo: { text: "key", bg: "#475569" }, sentence: "Any form or system sends leads into OLIVER with one address and key.", kind: "direct", usedBy: "OLIVER", to: CONNECTED_ACCOUNTS_ROUTE, asks: ["lead intake", "web form", "zapier", "form leads", "leads"] },
  { key: "google_ads_leads", name: "Google Ads lead forms", category: "leads", logo: { text: "Ads", bg: "#34A853" }, sentence: "Leads from your Google Ads forms land in your Lead Inbox.", kind: "direct", usedBy: "SPARK", to: "/app/services/spark_lead_sources", asks: ["google ads lead form", "lead form", "leads", "lead sources"] },
  // Field service (switching imports first)
  { key: "jobber", name: "Jobber", category: "field", logo: { text: "Jb", bg: "#1B6B3A" }, sentence: "Bring your customers and jobs over from Jobber.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["jobber", "field service", "switch", "jobs", "customers"] },
  { key: "housecall_pro", name: "Housecall Pro", category: "field", logo: { text: "HP", bg: "#0B5FFF" }, sentence: "Bring your customers and jobs over from Housecall Pro.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["housecall pro", "housecall", "field service", "switch", "jobs"] },
  // E-commerce
  { key: "shopify", name: "Shopify", category: "ecommerce", logo: { text: "Sh", bg: "#5E8E3E" }, sentence: "Your Shopify sales and customers into STELLA and OLIVER.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["shopify", "online store", "ecommerce", "e-commerce", "sales"] },
  { key: "woocommerce", name: "WooCommerce", category: "ecommerce", logo: { text: "Wo", bg: "#7F54B3" }, sentence: "Your WooCommerce sales and customers into STELLA and OLIVER.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["woocommerce", "woo", "wordpress store", "online store", "ecommerce"] },
  // Storage
  { key: "google_drive", name: "Google Drive", category: "storage", logo: { text: "Dr", bg: "#1FA463" }, sentence: "Save and pick files from your Google Drive.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["google drive", "drive", "files", "storage", "documents"] },
  { key: "onedrive", name: "OneDrive", category: "storage", logo: { text: "OD", bg: "#0364B8" }, sentence: "Save and pick files from your OneDrive.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["onedrive", "sharepoint", "files", "storage", "documents"] },
  { key: "dropbox", name: "Dropbox", category: "storage", logo: { text: "Db", bg: "#0061FF" }, sentence: "Save and pick files from your Dropbox.", kind: "coming", quarter: "Q3 2027", to: HUB_ROUTE, asks: ["dropbox", "files", "storage", "documents"] },
  // CRM import
  { key: "hubspot", name: "HubSpot", category: "crm", logo: { text: "Hs", bg: "#FF7A59" }, sentence: "Bring your contacts and companies over from HubSpot.", kind: "coming", quarter: "Q3 2027", today: "import a contacts file", to: "/app/services/spark_contact_import", asks: ["hubspot", "crm", "contacts", "switch"] },
  { key: "contact_import", name: "Import contacts", category: "crm", logo: CSV, sentence: "Contacts from any app, as a CSV file.", kind: "file", usedBy: "OLIVER, SPARK", to: "/app/services/spark_contact_import", asks: ["import contacts", "contacts", "csv", "crm", "customer list"] },
  // AI assistants
  { key: "connect_ai", name: "Connect your AI", category: "ai", logo: { text: "AI", bg: "#475569" }, sentence: "Let the AI assistant you already use read and act in IDA.", kind: "direct", usedBy: "All products", to: "/app/services/argus/connect-your-ai", asks: ["connect your ai", "outside ai", "ai assistant", "mcp", "chat assistant"] },
  // Custom (the two Connections rows, kept exactly as they are)
  { key: "webhook_conns", name: "Webhook connections", category: "custom", logo: { text: "in", bg: "#2A3A0A" }, sentence: "Another system starts a workflow, or a workflow calls another system.", kind: "custom", usedBy: "Opens ARGUS > Connections > Webhook connections", to: "/app/services/flow_custom_steps", asks: ["webhook", "webhook connections", "api", "custom", "zapier", "another system"] },
  { key: "webhooks", name: "Webhooks", category: "custom", logo: { text: "out", bg: "#2A3A0A" }, sentence: "Tell another system when something happens in SPARK; leads in from other systems.", kind: "custom", usedBy: "Opens ARGUS > Connections > Webhooks", to: "/app/services/argus/webhooks", asks: ["webhooks", "spark events", "inbound webhooks", "deliveries", "custom", "another system"] },
] as HubApp[]);

export const appByKey = (key: string): HubApp | undefined => APPS.find((a) => a.key === key);

// -- search and categories (screen 1) -------------------------------------------------------------

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const categoryLabel = (k: CategoryKey) => CATEGORIES.find((c) => c.key === k)?.label || k;

/** Search matches the app's name, its category and plain asks ("my bank", "taxes", "Gusto"). PURE. */
export function searchApps(query: string, apps: ReadonlyArray<HubApp> = APPS): HubApp[] {
  const q = norm(query || "");
  if (!q) return [...apps];
  const words = q.split(" ");
  return apps.filter((a) => {
    const hay = [a.name, categoryLabel(a.category), ...a.asks].map(norm);
    if (hay.some((h) => h.includes(q))) return true;
    return words.every((w) => hay.some((h) => h.split(" ").some((t) => t.startsWith(w))));
  });
}

/** Category chips with counts: All first, then every category that has an app. PURE. */
export function categoryChips(apps: ReadonlyArray<HubApp> = APPS): { key: "all" | CategoryKey; label: string; count: number }[] {
  const chips: { key: "all" | CategoryKey; label: string; count: number }[] = [{ key: "all", label: HUB.all, count: apps.length }];
  for (const c of CATEGORIES) {
    const n = apps.filter((a) => a.category === c.key).length;
    if (n) chips.push({ key: c.key, label: c.label, count: n });
  }
  return chips;
}

/**
 * 29 Nov 2026 (panes, not a long scroll): Browse opens on "Your apps", the apps this business has connected
 * (or that need reconnecting) plus every Accounting app; each category chip is its own pane and All is one tap away.
 * Direct apps only: an app that is connected or needs reconnect, in catalog order. PURE.
 */
export function mineApps(apps: ReadonlyArray<HubApp>, live: LiveMap): HubApp[] {
  return apps.filter((a) => {
    if (a.category === "accounting") return true;
    if (a.kind === "custom" || a.kind === "file" || a.kind === "coming" || a.kind === "import") return false;
    const st = live[a.key]?.state;
    return st === "connected" || st === "needs_reconnect";
  });
}

export type BrowsePane = "mine" | "all" | CategoryKey;
export const DEFAULT_PANE: BrowsePane = "mine";

/** The chips of Browse: Your apps first, then the existing chips (All, then each category with its count). PURE. */
export function paneChips(found: ReadonlyArray<HubApp>, live: LiveMap): { key: BrowsePane; label: string; count: number }[] {
  return [{ key: "mine", label: HUB.mine, count: mineApps(found, live).length }, ...categoryChips(found)];
}

/** The apps one pane shows. PURE. */
export function paneApps(pane: BrowsePane, found: ReadonlyArray<HubApp>, live: LiveMap): HubApp[] {
  if (pane === "all") return [...found];
  if (pane === "mine") return mineApps(found, live);
  return found.filter((a) => a.category === pane);
}

/** The apps grouped under their category headings, in catalog order. PURE. */
export function groupByCategory(apps: ReadonlyArray<HubApp>): { key: CategoryKey; label: string; apps: HubApp[] }[] {
  return CATEGORIES.map((c) => ({ key: c.key, label: c.label, apps: apps.filter((a) => a.category === c.key) })).filter((g) => g.apps.length);
}

// -- live state (from each product's own answer) ----------------------------------------------------

export type LiveStateWord = "connected" | "needs_reconnect" | "not_connected" | "not_set_up" | "count";

export interface LiveState {
  state: LiveStateWord;
  /** The pill's words when they are not the state's own ("Ready to charge", "On", "2 made"). */
  pill?: string;
  /** Account and use: "smithplumbing.com · ARION". */
  detail?: string;
  /** The plain reason, one sentence (needs reconnect, not set up yet). */
  why?: string;
  /** Custom tiles: how many. */
  count?: number;
  /** Microsoft / Google calendar Reconnect goes straight to the provider (the calendar's connect address). */
  reconnectProvider?: "microsoft365" | "google";
}

export type LiveMap = Partial<Record<string, LiveState>>;

const when = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};
const join = (...parts: Array<string | null | undefined | false>) => parts.filter(Boolean).join(" · ");

// -- reasons (scope 3.3): every reason is ONE plain sentence from here, never the app's own code ----------

/** The sentence an amber row says when the app gave us no sentence of its own. */
export const RECONNECT_WORDS = Object.freeze({
  quickbooks: "QuickBooks stopped accepting IDA's access. OLIVER is not sending invoices or payments to QuickBooks until you reconnect.",
  gusto: "Gusto stopped accepting IDA's access. New payroll runs will not reach STELLA until you reconnect on the Payroll page.",
  social: (name: string, since: string | null) => `${name} stopped accepting IDA's access${since ? ` after ${since}` : ""} (the sign-in ran out, the password was changed or access was removed). Posts to ${name} will not go out until you reconnect.`,
});

/**
 * A reason an owner can read, or the fallback. PURE. What an app or a server hands back is shown only
 * when it reads as a sentence: anything shaped like a code (invalid_grant, ITEM_LOGIN_REQUIRED, "401
 * Unauthorized", an address, a bracket of JSON, "Error: ...") is replaced by our own sentence.
 */
export function plainReason(raw: string | null | undefined, fallback: string): string {
  const t = String(raw ?? "").trim();
  if (!t || t.length > 300) return fallback;
  const looksLikeCode = /[a-z0-9]_[a-z0-9]|[A-Z]{2,}[0-9_]|[{}<>\[\]=]|https?:|\b[1-5]\d\d\b|^error\b|\b(status code|token|oauth|grant|unauthorized|exception|stack|null|undefined)\b/i.test(t);
  const isSentence = /^[A-Z]/.test(t) && /\s/.test(t) && /[.!?]$/.test(t);
  return looksLikeCode || !isSentence ? fallback : t;
}

/** QuickBooks (oliver-api GET /accounting/qbo/status). PURE. */
export function qboLive(s: QboStatus | null | undefined): LiveState | null {
  if (!s) return null;
  if (s.connected && s.status === "needs_reconnect") return { state: "needs_reconnect", detail: join(s.realm_id ? `Company ${s.realm_id}` : null, "OLIVER"), why: plainReason(s.last_error, RECONNECT_WORDS.quickbooks) };
  if (s.connected) return { state: "connected", detail: join(s.realm_id ? `Company ${s.realm_id}` : null, s.last_sync_at ? `last sent ${when(s.last_sync_at)}` : "nothing sent yet", s.needs_attention ? `${s.needs_attention} need${s.needs_attention === 1 ? "s" : ""} attention` : null) };
  if (s.configured === false) return { state: "not_set_up", why: QUICKBOOKS_WHY };
  return { state: "not_connected" };
}

/** Stripe (oliver-api GET /settings/stripe): Connect / Continue setup / Manage. PURE. */
export function stripeLive(s: { connected?: boolean; readyToCharge?: boolean; stripeAccountId?: string } | null | undefined): LiveState | null {
  if (!s) return null;
  const acct = s.stripeAccountId ? `account ending ${s.stripeAccountId.slice(-3)}` : null;
  if (s.readyToCharge) return { state: "connected", pill: "Ready to charge", detail: join(acct, "OLIVER, STELLA, Shop") };
  if (s.connected) return { state: "needs_reconnect", pill: "Finish setup", detail: join(acct, "OLIVER, STELLA, Shop"), why: "Stripe needs a few more details before you can take card payments. Continue setup in Stripe." };
  return { state: "not_connected" };
}

/** Microsoft 365 and Google calendars (oliver-api GET /booking/calendar/status). PURE. */
export function calendarLive(s: CalendarStatus | null | undefined): { ms_calendar?: LiveState; google_calendar?: LiveState } {
  if (!s) return {};
  const conns = s.connections ?? (s.connected ? [{ provider: "microsoft365", account_email: s.account_email ?? null, status: s.status ?? "connected", last_refresh_error: s.last_refresh_error ?? null, last_refreshed_at: s.last_refreshed_at ?? null } as never] : []);
  const one = (provider: "microsoft365" | "google", name: string): LiveState => {
    const c = (conns as Array<{ provider: string; account_email: string | null; status: string | null; last_refresh_error: string | null; last_refreshed_at: string | null }>).find((x) => x.provider === provider);
    if (c && c.status === "needs_reconnect") return { state: "needs_reconnect", detail: join(c.account_email, "OLIVER Booking"), why: `${name} stopped accepting IDA's access${c.last_refreshed_at ? ` after ${when(c.last_refreshed_at)}` : ""} (the password was changed or access was removed). Your booking page is not blocking your meetings until you reconnect.`, reconnectProvider: provider };
    if (c) return { state: "connected", detail: join(c.account_email, "OLIVER Booking") };
    if (provider === "google" && s.google_available === false) return { state: "not_set_up", why: s.google_unavailable_reason || "IDA is finishing a one-time Google setup, so Google Calendar can't be connected yet." };
    return { state: "not_connected" };
  };
  return { ms_calendar: one("microsoft365", "Microsoft"), google_calendar: one("google", "Google") };
}

/** Banks and cards (oliver-api GET /ledger/plaid/status + /ledger/plaid/items). PURE. */
export function banksLive(status: { configured?: boolean; itemCount?: number } | null | undefined, items: Array<{ institution_name?: string | null; status?: string | null; error_code?: string | null; last_synced_at?: string | null }> | null | undefined): LiveState | null {
  if (!status) return null;
  const list = items || [];
  if (!list.length) return status.configured === false ? { state: "not_set_up", why: "IDA is finishing its bank connection setup." } : { state: "not_connected" };
  const broken = list.find((i) => !!i.error_code || /login|reconnect|error|revoked/i.test(String(i.status || "")));
  const names = Array.from(new Set(list.map((i) => i.institution_name).filter(Boolean))).join(", ");
  const synced = list.map((i) => i.last_synced_at).filter(Boolean).sort().pop();
  const detail = join(names ? `${names} (${list.length} connection${list.length === 1 ? "" : "s"})` : `${list.length} connection${list.length === 1 ? "" : "s"}`, "STELLA", synced ? `synced ${when(synced)}` : null);
  if (broken) return { state: "needs_reconnect", detail, why: `${broken.institution_name || "Your bank"} needs you to sign in again before new transactions come in.` };
  return { state: "connected", detail };
}

/** Gusto (STELLA GET /ledger/payroll/overview, lib/payrollRuns). PURE. */
export function gustoLive(o: PayrollOverview | null | undefined): LiveState | null {
  if (!o) return null;
  const g = (o.connections || []).find((c) => c.provider === "gusto");
  if (!g) return null;
  if (g.state === "needs_reconnect") return { state: "needs_reconnect", detail: join(g.company_name, "STELLA"), why: plainReason(g.last_error, RECONNECT_WORDS.gusto) };
  if (g.state === "connected") return { state: "connected", detail: join(g.company_name, "STELLA", g.last_sync_at ? `checked ${when(g.last_sync_at)}` : null) };
  if (!g.configured || g.state === "not_set_up") return { state: "not_set_up", why: g.not_set_up_reason || GUSTO_WHY };
  return { state: "not_connected" };
}

/** A social connection as platform-api lists it, with the two fields its health needs. */
export type SocialHealthRow = SocialConnectionLike & { last_refreshed_at?: string | null; last_refresh_error?: string | null };
const SOCIAL_NAMES = { linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram" } as const;
const day = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/**
 * LinkedIn, Facebook, Instagram (platform-api GET /api/v1/social-oauth/connections). PURE.
 * strict (the app-pages switch): LUMEN's own rule for a break (hc-lumen src/lib/myBrand/socialHealth.js,
 * live 26 Nov 2026): a connection the daily refresh marked 'expired' with nothing connected in its place
 * needs reconnecting; a Disconnect the owner pressed ('revoked') is not a break. The reason is our sentence.
 */
export function socialLive(conns: SocialHealthRow[] | null | undefined, opts: { strict?: boolean } = {}): { linkedin?: LiveState; facebook?: LiveState; instagram?: LiveState } {
  if (!conns) return {};
  const out: { linkedin?: LiveState; facebook?: LiveState; instagram?: LiveState } = {};
  for (const n of ["linkedin", "facebook", "instagram"] as const) {
    if (opts.strict) {
      const mine = conns.filter((c) => String(c.platform).toLowerCase() === n);
      const active = mine.find((c) => c.status === "active");
      const expired = mine.find((c) => c.status === "expired");
      if (active) out[n] = { state: "connected", detail: join(active.display_name || (active.account_username ? `@${active.account_username}` : null), "My Brand") };
      else if (expired) out[n] = { state: "needs_reconnect", detail: join(expired.display_name, "My Brand"), why: RECONNECT_WORDS.social(SOCIAL_NAMES[n], day(expired.last_refreshed_at)) };
      else out[n] = { state: "not_connected" };
      continue;
    }
    const st = stateOf(n, conns);
    if (!st) continue;
    if (st.kind === "connected") out[n] = { state: "connected", detail: join(st.name, "My Brand") };
    else if (st.kind === "expired") out[n] = { state: "needs_reconnect", detail: join(st.name, "My Brand"), why: "This account's access ran out or was removed. Reconnect it in Social Channels." };
    else out[n] = { state: "not_connected" };
  }
  return out;
}

/** Google Analytics and Search Console (arion-api GET google properties for the first site). PURE. */
export function googleLive(d: { currentGa4PropertyId?: string | null; currentGa4PropertyName?: string | null; currentGscSiteUrl?: string | null; site_domain?: string | null } | null | undefined): { ga4?: LiveState; search_console?: LiveState } {
  if (!d) return { ga4: { state: "not_connected" }, search_console: { state: "not_connected" } };
  return {
    ga4: d.currentGa4PropertyId ? { state: "connected", detail: join(d.currentGa4PropertyName || d.site_domain, "ARION, Insights") } : { state: "not_connected" },
    search_console: d.currentGscSiteUrl ? { state: "connected", detail: join(d.currentGscSiteUrl.replace(/^sc-domain:|^https?:\/\//, "").replace(/\/$/, ""), "ARION, Insights") } : { state: "not_connected" },
  };
}

/** Bing (arion-api GET /arion/bing/status). PURE. */
export function bingLive(s: { connected?: boolean; siteUrl?: string | null } | null | undefined): LiveState | null {
  if (!s) return null;
  return s.connected ? { state: "connected", detail: join(s.siteUrl ? s.siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") : null, "ARION") } : { state: "not_connected" };
}

/** Lead intake (oliver-api GET /integrations lead_intake.on): never reads the key itself. PURE. */
export function leadIntakeLive(on: boolean | null | undefined): LiveState | null {
  if (on == null) return null;
  return on ? { state: "connected", pill: "On", detail: "OLIVER" } : { state: "not_connected" };
}

/** Webhook connections ("2 made") and Webhooks ("1 on"). PURE. */
export function customLive(made: number | null, on: number | null): { webhook_conns?: LiveState; webhooks?: LiveState } {
  const out: { webhook_conns?: LiveState; webhooks?: LiveState } = {};
  if (made != null) out.webhook_conns = { state: "count", count: made, pill: `${made} made` };
  if (on != null) out.webhooks = { state: "count", count: on, pill: `${on} on` };
  return out;
}

// -- the tile (screens 1, 6, 8) ---------------------------------------------------------------------

export type Tone = "ok" | "warn" | "grey" | "soon" | "argus";
export interface TileView {
  pill: { text: string; tone: Tone };
  /** "link": go to app.to; "tell": the Tell me button; "why": show the reason with a link. */
  action: { kind: "link" | "tell" | "why"; label: string };
  /** You pressed Tell me or asked for it. */
  asked: boolean;
  used: string;
  why?: string;
}

/** The state an app shows: its product's answer, or what the catalog knows when that cannot be read. PURE. */
export function stateFor(app: HubApp, live: LiveMap): LiveState {
  const l = live[app.key];
  if (l) return l;
  if (app.kind === "direct") return app.startsNotSetUp ? { state: "not_set_up", why: app.notSetUpWhy } : { state: "not_connected" };
  return { state: "not_connected" };
}

export function askedLine(n: number | undefined): string | null {
  if (!n) return null;
  return n === 1 ? "1 business asked" : `${n} businesses asked`;
}

/** Everything a tile says. PURE. asked: app keys this business asked about; counts: businesses per app. */
export function tileView(app: HubApp, live: LiveMap, asked: ReadonlySet<string>, counts: Readonly<Record<string, number>> = {}): TileView {
  const youAsked = asked.has(app.key);
  if (app.kind === "coming" || app.kind === "import") {
    const used = app.kind === "coming"
      ? join(app.quarter ? `Coming ${app.quarter}` : "Coming soon", app.today ? `today: ${app.today}` : null, askedLine(counts[app.key]))
      : (askedLine(counts[app.key]) || "");
    return {
      pill: app.kind === "coming" ? { text: "Coming", tone: "soon" } : { text: HUB.importNow, tone: "soon" },
      action: { kind: "tell", label: HUB.tellMe },
      asked: youAsked,
      used,
    };
  }
  const usedBy = app.kind === "custom" ? (app.usedBy || "") : app.usedBy ? `Used by ${app.usedBy}` : "";
  if (app.kind === "file") {
    return { pill: app.openLabel === "Import" ? { text: "Ready", tone: "ok" } : { text: "Always on", tone: "grey" }, action: { kind: "link", label: app.openLabel || HUB.open }, asked: youAsked, used: usedBy };
  }
  const st = stateFor(app, live);
  if (app.kind === "custom") return { pill: { text: st.pill || "Open", tone: "grey" }, action: { kind: "link", label: HUB.open }, asked: youAsked, used: usedBy };
  switch (st.state) {
    case "connected": return { pill: { text: st.pill || "Connected", tone: "ok" }, action: { kind: "link", label: HUB.open }, asked: youAsked, used: usedBy };
    case "needs_reconnect": return { pill: { text: st.pill || "Needs reconnect", tone: "warn" }, action: { kind: "link", label: HUB.fix }, asked: youAsked, used: usedBy, why: st.why };
    case "not_set_up": return { pill: { text: "Not set up yet", tone: "grey" }, action: { kind: "why", label: HUB.why }, asked: youAsked, used: usedBy, why: st.why || app.notSetUpWhy };
    default: return { pill: { text: "Not connected", tone: "grey" }, action: { kind: "link", label: HUB.connect }, asked: youAsked, used: usedBy };
  }
}

// -- Connected (screen 2) ---------------------------------------------------------------------------

export interface ConnectedRow {
  app: HubApp;
  /** Apps that share one sign-in show as one row ("Google Analytics, Search Console"). */
  name: string;
  state: LiveState;
  group: "needs_you" | "connected" | "waiting";
}

/**
 * The rows of the Connected tab. PURE. Needs you first, then connected, then "waiting on IDA": an app
 * IDA has not finished the vendor's approval for, shown when the product that uses it answered (the
 * business has that product: QuickBooks for OLIVER, Gusto for STELLA), never from the catalog alone.
 */
export function connectedRows(live: LiveMap, apps: ReadonlyArray<HubApp> = APPS): ConnectedRow[] {
  const rows: ConnectedRow[] = [];
  const merged = new Set<string>();
  // One Google sign-in: Google Analytics and Search Console share a row when both are connected.
  const ga = live.ga4, sc = live.search_console;
  for (const app of apps) {
    if (merged.has(app.key) || app.kind === "custom" || app.kind === "file") continue;
    const st = live[app.key];
    if (!st) continue;
    if (app.key === "ga4" && ga?.state === "connected" && sc?.state === "connected") {
      merged.add("search_console");
      rows.push({ app, name: "Google Analytics, Search Console", state: { ...ga, detail: join(ga.detail, "one Google sign-in") }, group: "connected" });
      continue;
    }
    if (st.state === "needs_reconnect") rows.push({ app, name: app.name, state: st, group: "needs_you" });
    else if (st.state === "connected") rows.push({ app, name: app.name, state: st, group: "connected" });
    else if (st.state === "not_set_up" && app.startsNotSetUp) rows.push({ app, name: app.name, state: st, group: "waiting" });
  }
  const order = { needs_you: 0, connected: 1, waiting: 2 } as const;
  return rows.sort((a, b) => order[a.group] - order[b.group]);
}

/** The strip over the Connected list: "9 connected, 1 needs you, 1 waiting on IDA". PURE. */
export function stripCounts(rows: ReadonlyArray<ConnectedRow>): { connected: number; needsYou: number; waiting: number } {
  const n = (g: ConnectedRow["group"]) => rows.filter((r) => r.group === g).length;
  return { connected: n("connected") + n("needs_you"), needsYou: n("needs_you"), waiting: n("waiting") };
}

// -- Requests (screen 3) ----------------------------------------------------------------------------

export interface HubRequests {
  asks: { key: string; app: string; note: string | null; asked_at: string | null; asked_by: string | null }[];
  notify: { key: string; app: string | null; email: string | null; asked_at: string | null }[];
  asked_counts: Record<string, number>;
  lead_intake?: { on: boolean };
  email?: string | null;
}

/** The status pill of something you asked for: the catalog's plan when it knows the app. PURE. */
export function requestStatus(key: string): { text: string; tone: Tone } {
  const app = appByKey(key) || APPS.find((a) => norm(a.name).replace(/ /g, "_").slice(0, 16) === key);
  if (!app) return { text: HUB.asked, tone: "grey" };
  if (app.kind === "coming") return { text: app.quarter ? `Planned: ${app.quarter}` : "Coming soon", tone: "soon" };
  if (app.kind === "import") return { text: HUB.importNow, tone: "soon" };
  if (app.kind === "direct" && app.startsNotSetUp) return { text: "Not set up yet", tone: "grey" };
  return { text: "Ready", tone: "ok" };
}

/** The words after an app's name in the Tell me list: "Coming Q2 2027", "Import now". PURE. */
export function notifyStatusWords(key: string): string {
  const app = appByKey(key);
  if (!app) return HUB.asked;
  if (app.kind === "coming") return app.quarter ? `Coming ${app.quarter}` : "Coming soon";
  if (app.kind === "import") return HUB.importNow;
  if (app.startsNotSetUp) return "Not set up yet";
  return "Ready";
}

/** The app key the API stores a name under (oliver-api lib/integrationRequests appKeyOf). PURE. */
export function appKeyOf(name: string): string {
  return String(name || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 16).replace(/_+$/g, "");
}

/** Every app key this business asked about (Tell me or Ask). PURE. */
export function askedKeys(r: HubRequests | null | undefined): Set<string> {
  return new Set([...(r?.notify || []).map((n) => n.key), ...(r?.asks || []).map((a) => a.key)]);
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// -- the app page (screen 4): QuickBooks Online, the template every app uses -------------------------

export interface AppPageContent {
  reads: string[];
  writes: string[];
  never: string[];
  usedBy: { label: string; value: string }[];
  plan: { label: string; value: string }[];
  /** What the Activity part says for an app with no activity list yet. */
  activityNone?: string;
}

/** The apps with a page of their own. QuickBooks has had one since 19 Nov; the rest sit behind the switch. */
export const APP_PAGE_KEYS = Object.freeze(["quickbooks", "ga4", "search_console", "bing", "gbp", "stripe", "lead_intake"] as const);

/** Does this app open its own page? PURE. appPagesOn = config/featureFlags INTEGRATIONS_APP_PAGES. */
export function hasAppPage(key: string, appPagesOn: boolean): boolean {
  return key === "quickbooks" || (appPagesOn && (APP_PAGE_KEYS as ReadonlyArray<string>).includes(key));
}

/**
 * The catalog as the hub routes it. PURE. Switch on: the apps with a page open it from their tile and
 * their Connected row. Switch off: the catalog as it is (they open Settings > Connected Accounts).
 */
export function routedApps(appPagesOn: boolean, apps: ReadonlyArray<HubApp> = APPS): ReadonlyArray<HubApp> {
  if (!appPagesOn) return apps;
  return apps.map((a) => (hasAppPage(a.key, true) ? { ...a, to: APP_PAGE_ROUTE(a.key) } : a));
}

/** The page's content, or undefined when the app has no page (the route then opens the screen that manages it). PURE. */
export function pageContentFor(key: string, appPagesOn: boolean): AppPageContent | undefined {
  return hasAppPage(key, appPagesOn) ? APP_PAGES[key] : undefined;
}

/** Phone width: the parts of a page become panes, one at a time, summary first. */
export type PaneKey = "connection" | "does" | "used" | "activity" | "settings";
export const PANES: ReadonlyArray<{ key: PaneKey; label: string }> = Object.freeze([
  { key: "connection", label: "Connection" },
  { key: "does", label: "What IDA does" },
  { key: "used", label: "Used by" },
  { key: "activity", label: "Activity" },
  { key: "settings", label: "Settings" },
]);

// -- QuickBooks two-mode connect (mockup screen 5, scope 3.8): the mockup's words, exactly ---------------

export type BooksMode = "keeps_books" | "moving_to_stella";
export const QBO_MODE = Object.freeze({
  title: "How do you use QuickBooks?",
  keeps: {
    label: "QuickBooks keeps my books",
    body: "OLIVER sends your customers, invoices and payments to QuickBooks. Ask IDA can read your reports. STELLA's books stay off so nothing is booked twice.",
  },
  moving: {
    label: "I'm moving my books to STELLA",
    body: "IDA copies your chart of accounts, customers, vendors, items, open invoices and bills, and your balances on a date you pick. Then you can disconnect.",
  },
  cancel: "Cancel",
  continue: "Continue to QuickBooks",
  next: "Next you sign in to Intuit and pick your company. IDA asks for your accounting data only.",
  // Your connection (screen 4)
  modeRow: "Mode",
  change: "Change",
  save: "Save",
  movingShort: "Moving to STELLA",
  saved: (label: string) => `Saved: ${label}.`,
  openMove: "Open Move from QuickBooks",
  movingNote: "Move from QuickBooks copies your books into STELLA. OLIVER keeps sending to QuickBooks until you disconnect.",
  connectedNow: "QuickBooks is connected.",
  notConnectedNow: "QuickBooks did not connect. Press Connect QuickBooks to try again.",
});

/** The Mode row's words. PURE. A connection made before the choice sends to QuickBooks, which is the first mode. */
export function qboModeLabel(mode: BooksMode | string | null | undefined): string {
  return mode === "moving_to_stella" ? QBO_MODE.movingShort : QBO_MODE.keeps.label;
}

// -- health in the hub (mockup screens 2 and 8, scope 3.3) ----------------------------------------------

/** The strip's last check cell: "Today 11:45 AM", or the day when it was not today. PURE. */
export function lastCheckWords(at: Date | null | undefined, now: Date = new Date()): string {
  if (!at || Number.isNaN(at.getTime())) return HUB.lastCheckWaiting;
  const time = at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const sameDay = at.getFullYear() === now.getFullYear() && at.getMonth() === now.getMonth() && at.getDate() === now.getDate();
  return `${sameDay ? HUB.today : at.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${time}`;
}

/** What Reconnect does for a row: straight to the app's own sign-in where there is one. */
export type ReconnectPlan =
  | { kind: "calendar"; provider: "microsoft365" | "google" }
  | { kind: "social"; platform: "linkedin" | "facebook" | "instagram" }
  | { kind: "quickbooks" }
  | { kind: "google" }
  | { kind: "stripe" }
  | { kind: "page"; to: string };

/**
 * PURE. Calendars always went straight to the provider. With the switch on, so do social networks,
 * QuickBooks, Google (Analytics and Search Console share one sign-in) and Stripe's own setup. A bank signs
 * in again inside the bank's own window on Bank and card accounts, and Gusto on the Payroll page.
 */
export function reconnectPlan(row: Pick<ConnectedRow, "app" | "state">, appPagesOn: boolean): ReconnectPlan {
  if (row.state.reconnectProvider) return { kind: "calendar", provider: row.state.reconnectProvider };
  if (appPagesOn) {
    const k = row.app.key;
    if (k === "linkedin" || k === "facebook" || k === "instagram") return { kind: "social", platform: k };
    if (k === "quickbooks") return { kind: "quickbooks" };
    if (k === "ga4" || k === "search_console") return { kind: "google" };
    if (k === "stripe") return { kind: "stripe" };
  }
  return { kind: "page", to: row.app.to };
}

/** The sign-in window a social network's Connect opens (the address Social Channels uses). PURE. */
export function socialStartUrl(platformBase: string, platform: string, tenantId: string): string {
  return `${platformBase}/social-oauth/${platform}/start?tenantId=${encodeURIComponent(tenantId)}`;
}

// -- Gate D, table B last row: where each way in to the old screen goes when it is retired ---------------

/**
 * Every file that links to Settings > Connected Accounts (/app/settings/integrations), and the hub page
 * that takes over from it. The links are NOT switched yet: the old screen stays reachable from each of
 * them until Brandon has walked both (WORK_PROCESS section 9); the parity test fails when a new way in
 * appears with no destination here.
 */
const CONNECTED_TAB = `${HUB_ROUTE}?tab=connected`;
export const ENTRY_POINTS: Readonly<Record<string, string>> = Object.freeze({
  "src/components/AccountMenu.tsx": CONNECTED_TAB,
  "src/pages/settings/SettingsRoutes.tsx": CONNECTED_TAB,
  "src/lib/argusSettings.ts": CONNECTED_TAB,
  "src/help/helpTerms.ts": CONNECTED_TAB,
  "src/journeys/content/accountPages.ts": CONNECTED_TAB,
  "src/help/howto/find-your-way-around.ts": CONNECTED_TAB,
  "src/components/command/GetStartedCard.tsx": CONNECTED_TAB,
  "src/arion/analytics/AnalyticsNotConnected.tsx": APP_PAGE_ROUTE("ga4"),
  "src/help/howto/arion-basics.ts": APP_PAGE_ROUTE("ga4"),
  "src/pages/arion/ArionOverviewPage.tsx": APP_PAGE_ROUTE("search_console"),
  "src/pages/insights/ProductInsightsPages.tsx": APP_PAGE_ROUTE("ga4"),
  "src/help/howto/google-business-profile.ts": APP_PAGE_ROUTE("gbp"),
});

/** The Activity part of an app that keeps no list yet says so in one sentence (activityNone). */
const GOOGLE_NEVER = ["Your Google password", "Changing or deleting anything in the Google account you sign in with"];

export const APP_PAGES: Readonly<Record<string, AppPageContent>> = Object.freeze({
  // The six apps of Settings > Connected Accounts & Integrations (Gate D table B). What each reads and
  // writes is the scope's own inventory (section 2), in plain words.
  ga4: {
    reads: [
      "Your website traffic: visitors, pages, where they came from and what they did",
      "The Google Analytics properties on the Google account you sign in with, so you can pick yours",
    ],
    writes: ["A new Google Analytics property, only when you press Create new GA4 + Search Console"],
    never: GOOGLE_NEVER,
    usedBy: [
      { label: "ARION", value: "Website traffic reports" },
      { label: "Insights", value: "Traffic and conversion trends" },
    ],
    plan: [{ label: "Reading your website traffic", value: "Included with ARION" }],
    activityNone: "IDA reads Google Analytics when a report opens. There is no list of reads to show yet.",
  },
  search_console: {
    reads: [
      "What people searched on Google to find your website: the searches, clicks and position",
      "The Search Console sites on the Google account you sign in with, so you can pick yours",
    ],
    writes: ["A new Search Console site, only when you press Create new GA4 + Search Console"],
    never: GOOGLE_NEVER,
    usedBy: [
      { label: "ARION", value: "Search reports and rankings" },
      { label: "Insights", value: "Search trend" },
    ],
    plan: [{ label: "Reading your Google search results", value: "Included with ARION" }],
    activityNone: "IDA reads Search Console when a report opens. There is no list of reads to show yet.",
  },
  bing: {
    reads: ["What people searched on Bing to find your website"],
    writes: [
      "Your website, added to Bing Webmaster Tools",
      "One record on your domain that proves the website is yours, when IDA manages your domain",
    ],
    never: ["Your Microsoft password", "Any other record on your domain"],
    usedBy: [{ label: "ARION", value: "Bing search reports" }],
    plan: [{ label: "Reading your Bing search results", value: "Included with ARION" }],
    activityNone: "IDA reads Bing when a report opens. There is no list of reads to show yet.",
  },
  gbp: {
    reads: ["Your Google listing and its reviews"],
    writes: ["Replies to reviews and posts on your listing, when you or your agents send them"],
    never: ["Your Google password", "Deleting your listing or a review"],
    usedBy: [
      { label: "ARION", value: "Business Profile, reviews and posts" },
      { label: "SPARK", value: "Review requests" },
    ],
    plan: [{ label: "Your Google listing and reviews", value: "Included with ARION" }],
    activityNone: "Review replies and posts are listed on Business Profile. There is no list to show here yet.",
  },
  stripe: {
    reads: ["Payments, refunds, fees and payouts on your Stripe account"],
    writes: ["Card charges and refunds for the invoices and orders your customers pay"],
    never: ["Your Stripe password", "Your bank sign-in"],
    usedBy: [
      { label: "OLIVER", value: "Card payments on invoices" },
      { label: "STELLA", value: "Stripe money into your books" },
      { label: "Shop", value: "Card payments on orders" },
    ],
    plan: [{ label: "Taking card payments", value: "Included with OLIVER" }],
    activityNone: "Payments and payouts are listed under Plan & Pricing, Payments & payouts. There is no list to show here yet.",
  },
  lead_intake: {
    reads: ["The leads a form or another system sends to your address"],
    writes: ["Nothing outside IDA. Each lead becomes an OLIVER service request"],
    never: ["Anything inside the form or system that sends the leads"],
    usedBy: [{ label: "OLIVER", value: "Service requests from outside forms" }],
    plan: [{ label: "Leads in from outside forms", value: "Included with OLIVER" }],
    activityNone: "Leads that arrive show as OLIVER service requests. There is no list to show here yet.",
  },
  quickbooks: {
    reads: [
      "Reports when you or Ask IDA ask: Profit and Loss, Balance Sheet, money owed to you, bills you owe",
      "Your customers and items, to match before sending (no duplicates)",
    ],
    writes: [
      "OLIVER customers, invoices, payments and refunds (as credit memos)",
      "What your workflows ask for, only in the steps you set up",
    ],
    never: [
      "Payroll, bank connections, your QuickBooks sign-in or password",
      "Deleting anything in QuickBooks",
    ],
    usedBy: [
      { label: "OLIVER", value: "Invoices and payments sent across" },
      { label: "Ask IDA", value: "Questions about your books" },
      { label: "STELLA", value: "Move from QuickBooks (off: QuickBooks keeps your books)" },
      { label: "ARGUS workflows", value: "2 starts, 3 steps" },
    ],
    plan: [
      { label: "Sending OLIVER invoices", value: "Included with OLIVER" },
      { label: "Workflows and agents in QuickBooks", value: "ARGUS" },
    ],
  },
});

export const APP_PAGE = Object.freeze({
  back: "Integrations",
  reads: "What IDA reads",
  writes: "What IDA writes",
  never: "Never",
  usedBy: "Used by",
  plan: "Your plan",
  connection: "Your connection",
  attention: "Needs attention",
  activity: "Activity",
  company: "Company",
  connectedOn: "Connected",
  health: "Health",
  sendsEvery: "Sends every",
  every15: "15 minutes",
  sendNow: "Send now",
  disconnect: "Disconnect",
  differentCompany: "Use a different QuickBooks company",
  connectQuickBooks: "Connect QuickBooks",
  notSetUpBanner: "IDA is finishing its approval with Intuit, so QuickBooks can't be connected yet. Nothing is wrong with your QuickBooks. Want to hear when it's ready?",
  notConnected: "Not connected",
  nothingNeeds: "Nothing needs you.",
  nothingYet: "Nothing sent yet.",
  tryAgain: "Try again",
  working: "Working",
  colWhen: "When", colWhat: "What", colResult: "Result",
  disconnectConfirm: "Disconnect QuickBooks? OLIVER stops sending to QuickBooks. Nothing already in QuickBooks changes.",
  // The per-app pages (25 Nov 2026): the template's ninth part, and the words its rows share.
  settings: "Settings",
  connectedTo: "Connected to",
  connectedWord: "Connected",
  site: "Site",
  account: "Account",
  noSite: "Add your website in ARION first. This app connects to a website.",
  googleSignIn: "Sign in with Google",
  googleAgain: "Sign in with Google again to refresh access or switch accounts",
  differentGoogle: "Use a different Google account",
  sameGoogle: "Uses the same Google connection as Analytics",
  bingDnsFailed: "IDA couldn't write the DNS record automatically. Click Connect again in a few minutes, or use the advanced option under Settings to paste your own Bing key.",
  bingFailed: "Bing did not connect. Try again, or use the advanced option under Settings.",
  bingKeyFailed: "Bing could not check that key. Try again in a minute.",
  bingConnectedNoSettings: "Bing is connected. Disconnect it to use your own Bing account instead.",
  stripeFinish: "Stripe needs a few more details before you can take card payments.",
  leadIntakeOn: "On",
});
