import { BUSINESS_PLAN_NAMES, MANAGER_NAMES } from "../managerNames";
// idaBasic/areas.ts - the troubleshooting areas: which How To section holds each
// area's "what to try, in order", what live state goes with it, and the words for
// the support ticket (Brandon, 16 Nov 2026: "we would suggest a disconnect and
// reconnect then we would tell them to open a support ticket and that would come to
// us and be our first line of defense for defects"). PURE.

export interface TroubleArea {
  key: string;
  /** "LinkedIn and social posts": said in the answer and the ticket's subject. */
  label: string;
  /** The How To section with the steps to try, in order (its last step is the ticket). */
  section: string;
  /** Live state read with the answer (idaBasic/live.ts). */
  state?: "social";
}

export const AREAS: Readonly<Record<string, TroubleArea>> = Object.freeze({
  social: { key: "social", label: "social posts", section: "creative-studio-posts#troubleshooting-social-posts", state: "social" },
  email: { key: "email", label: "emails and campaigns", section: "email-campaign#troubleshooting-emails-and-campaigns" },
  newsletter: { key: "newsletter", label: "your newsletter", section: "newsletter-studio#troubleshooting-your-newsletter" },
  texting: { key: "texting", label: "texts", section: "spark-basics#troubleshooting-texts" },
  website: { key: "website", label: "your website", section: "arion-basics#troubleshooting-your-website" },
  // 26 Nov 2026 (the offered widgets built in Design Studio): "I'm having problems with my off-canvas panel / posts carousel / product cards / login box".
  pagewidgets: { key: "pagewidgets", label: "a widget on your page", section: "design-studio-web-page#troubleshooting-i-m-having-problems-with-a-widget-on-my-page" },
  // A website post's categories and tags (D-ASK-IDA-POST-CATEGORY-MISROUTE, 17 Nov 2026).
  // A website's newsletter sign-up form (the Posts block's Subscribe bar), D-SUBSCRIBE-REDIRECT-API-HOST 17 Nov 2026.
  signup: { key: "signup", label: "your website sign-up form", section: "blog-page#troubleshooting-i-m-having-problems-with-my-website-sign-up-form" },
  posts: { key: "posts", label: "post categories and tags", section: "blog-page#troubleshooting-post-categories-and-tags" },
  // 20 Nov 2026 (D-SCHEDULED-POSTS-WORDPRESS-ONLY): "my scheduled blog post did not go live".
  scheduled: { key: "scheduled", label: "scheduled posts", section: "creative-studio-posts#troubleshooting-scheduled-posts-on-a-website-studio-website" },
  postquery: { key: "postquery", label: "which posts a page shows", section: "blog-page#troubleshooting-the-wrong-posts-on-a-page" },
  filterbar: { key: "filterbar", label: "your blog's filter bar", section: "blog-page#troubleshooting-the-filter-bar" },
  payments: { key: "payments", label: "invoices and payments", section: "invoices-getting-paid#troubleshooting-invoices-and-payments" },
  jobs: { key: "jobs", label: "jobs and the schedule", section: "jobs-scheduling#troubleshooting-jobs-the-schedule-and-the-crew-app" },
  bank: { key: "bank", label: "your bank lines", section: "bank-inbox#troubleshooting-bank-lines-not-coming-in" },
  reports: { key: "reports", label: "reports", section: "reports-close-month#troubleshooting-reports" },
  workflows: { key: "workflows", label: "workflows", section: "argus-basics#troubleshooting-workflows-and-automations" },
  leads: { key: "leads", label: "lead runs", section: "first-lead-run#troubleshooting-lead-runs" },
  crm: { key: "crm", label: "contacts and imports", section: "contacts-companies#troubleshooting-contacts-and-imports" },
  signin: { key: "signin", label: "signing in", section: "find-your-way-around#troubleshooting-signing-in" },
  account: { key: "account", label: "your plan and billing", section: "choose-your-plans#troubleshooting-your-plan-and-billing" },
  // 17 Nov 2026 (Your businesses): "I'm having problems seeing my other business".
  businesses: { key: "businesses", label: "the business picker", section: "switch-businesses#troubleshooting-seeing-your-other-business" },
  // 19 Nov 2026: the Integrations hub How To has the steps to try (approved hub redesign).
  connections: { key: "connections", label: "connected apps", section: "integrations-hub#troubleshooting-when-a-connection-or-a-request-does-not-work" },
  // 16 Nov 2026 (D-MISSING-REMOVE-TEAM-MEMBER): Team Members' Remove has its own troubleshooting.
  team: { key: "team", label: "your team", section: "team-roles-agency#troubleshooting-team-members-and-access" },
  ida: { key: "ida", label: "Ask IDA", section: "ask-ida#troubleshooting-when-ida-s-answer-did-not-fix-it" },
  // 16 Nov 2026 (D-HELP-COVERAGE-ALL-SCREENS): the areas the first 16 left out.
  forms: { key: "forms", label: "forms, QR codes and surveys", section: "spark-basics#troubleshooting-forms-qr-codes-and-surveys" },
  catalog: { key: "catalog", label: "products, prices and coupons", section: "oliver-basics#troubleshooting-products-prices-and-coupons" },
  portal: { key: "portal", label: "booking and the customer portal", section: "booking-customer-portal#troubleshooting-booking-and-the-customer-portal" },
  books: { key: "books", label: "bills, receipts and reconciling", section: "stella-basics#troubleshooting-bills-receipts-and-reconciling" },
  listings: { key: "listings", label: "your Google listing and search results", section: "arion-basics#troubleshooting-your-google-listing-and-search-results" },
  studio: { key: "studio", label: "designs and pictures", section: "media-studio-logo#troubleshooting-designs-and-pictures" },
  api: { key: "api", label: "webhooks and integration keys", section: "argus-basics#troubleshooting-webhooks-and-integration-keys" },
  // A client's Consulting (approved client mockup, 17 Nov 2026): approving, requests, files, forms, access.
  consulting: { key: "consulting", label: "your consulting work", section: "consulting-approve#troubleshooting-i-m-having-problems-approving-consulting-work" },
  general: { key: "general", label: "the platform", section: "find-your-way-around#get-help-open-a-support-ticket" },
  // 16 Nov 2026 (IDA Learning, one switch, on by default; the warning before work goes automatic).
  learning: { key: "learning", label: "IDA Learning", section: "ida-learning#troubleshooting-i-m-having-problems-with-ida-learning" },
  automatic: { key: "automatic", label: "turning on automatic", section: "agents-playbook-needs-you#troubleshooting-i-m-having-problems-turning-on-automatic" },
  // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): the consultant's side and the client owner's side.
  inclient: { key: "inclient", label: "your IDA in a client's business", section: "ida-in-client-business#troubleshooting-your-ida-in-a-client-s-business" },
  // 19 Nov 2026 (IDA does the work by the business's IDA level): "IDA keeps saying the work is IDA Advanced".
  idalevel: { key: "idalevel", label: "getting IDA to do the work", section: "ask-argus-do-it#troubleshooting-when-ida-says-the-work-is-ida-advanced" },
  consultantwork: { key: "consultantwork", label: "your consultant's request", section: "approve-consultant-work#troubleshooting-approving-your-consultant-s-request" },
  // 17 Nov 2026: IDA Ultra's Profit Analyst, "I'm having problems with my profit plan".
  // 18 Nov 2026: the Strategic Business Plan (Ask IDA > Strategic Business Plan), "I'm having problems with my strategic business plan".
  businessplan: { key: "businessplan", label: `your ${BUSINESS_PLAN_NAMES.plan}`, section: "strategic-business-plan#troubleshooting-i-m-having-problems-with-my-strategic-business-plan" },
  // 19 Nov 2026: FORGE Plan & Pricing on HESTIA (HESTIA > Settings > Plan & Pricing), "I'm having problems with my HESTIA plan".
  hestiaplan: { key: "hestiaplan", label: "your HESTIA plan", section: "hestia-change-plan#troubleshooting-i-m-having-problems-with-my-hestia-plan" },
  // 19 Nov 2026: Move from QuickBooks, the automatic way ("I'm having problems moving from QuickBooks").
  qbomove: { key: "qbomove", label: "moving from QuickBooks", section: "move-from-quickbooks#troubleshooting-i-m-having-problems-connecting-or-reading-quickbooks" },
  // 19 Nov 2026: OLIVER app versions phase 1, "I'm having problems with my crew app version" and "I'm having problems filling a shift".
  appversions: { key: "appversions", label: "your crew app version", section: "oliver-app-versions#troubleshooting-i-m-having-problems-with-my-crew-app-version" },
  coverage: { key: "coverage", label: "filling a shift", section: "staffing-coverage#troubleshooting-i-m-having-problems-filling-a-shift" },
  // 19 Nov 2026: OLIVER app versions phase 2, "I'm having problems with the front desk tablet".
  // 7 Dec 2026 (STELLA Payroll plans, approved): approving, the Payroll Checker, linking the bank, Form 8655, faster deposits.
  // 7 Dec 2026 (STELLA Payroll paid time off, D13 + D17): the rules, holidays and balances, and answering requests.
  timeoff: { key: "timeoff", label: "time off", section: "payroll-time-off#troubleshooting-i-m-having-problems-with-time-off" },
  timeoffrequests: { key: "timeoffrequests", label: "time off requests", section: "time-off-requests#troubleshooting-i-m-having-problems-with-time-off-requests" },
  stellapayroll: { key: "stellapayroll", label: "STELLA Payroll", section: "stella-payroll#troubleshooting-i-m-having-problems-with-stella-payroll" },
  frontdesk: { key: "frontdesk", label: "the front desk tablet", section: "front-desk#troubleshooting-i-m-having-problems-with-the-front-desk-tablet" },
  profitplan: { key: "profitplan", label: `your ${MANAGER_NAMES.stella.plan}`, section: `profit-plan#troubleshooting-i-m-having-problems-with-my-${MANAGER_NAMES.stella.plan.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` },
});

/** A product named without a thing: the area its troubles usually are. */
export const PRODUCT_AREA: Readonly<Record<string, string>> = Object.freeze({
  arion: "website", spark: "email", oliver: "payments", stella: "bank", argus: "workflows", forge: "reports",
});
