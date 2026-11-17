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
  texting: { key: "texting", label: "texts", section: "spark-basics#troubleshooting-texts" },
  website: { key: "website", label: "your website", section: "arion-basics#troubleshooting-your-website" },
  payments: { key: "payments", label: "invoices and payments", section: "invoices-getting-paid#troubleshooting-invoices-and-payments" },
  jobs: { key: "jobs", label: "jobs and the schedule", section: "jobs-scheduling#troubleshooting-jobs-the-schedule-and-the-crew-app" },
  bank: { key: "bank", label: "your bank lines", section: "bank-inbox#troubleshooting-bank-lines-not-coming-in" },
  reports: { key: "reports", label: "reports", section: "reports-close-month#troubleshooting-reports" },
  workflows: { key: "workflows", label: "workflows", section: "argus-basics#troubleshooting-workflows-and-automations" },
  leads: { key: "leads", label: "lead runs", section: "first-lead-run#troubleshooting-lead-runs" },
  crm: { key: "crm", label: "contacts and imports", section: "contacts-companies#troubleshooting-contacts-and-imports" },
  signin: { key: "signin", label: "signing in", section: "find-your-way-around#troubleshooting-signing-in" },
  account: { key: "account", label: "your plan and billing", section: "choose-your-plans#troubleshooting-your-plan-and-billing" },
  connections: { key: "connections", label: "connected accounts", section: "find-your-way-around#get-help-open-a-support-ticket" },
  ida: { key: "ida", label: "Ask IDA", section: "ask-ida#troubleshooting-when-ida-s-answer-did-not-fix-it" },
  // A client's Consulting (approved client mockup, 17 Nov 2026): approving, requests, files, forms, access.
  consulting: { key: "consulting", label: "your consulting work", section: "consulting-approve#troubleshooting-i-m-having-problems-approving-consulting-work" },
  general: { key: "general", label: "the platform", section: "find-your-way-around#get-help-open-a-support-ticket" },
});

/** A product named without a thing: the area its troubles usually are. */
export const PRODUCT_AREA: Readonly<Record<string, string>> = Object.freeze({
  arion: "website", spark: "email", oliver: "payments", stella: "bank", argus: "workflows", forge: "reports",
});
