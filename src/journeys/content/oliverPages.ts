// oliverPages.ts — teaching copy for every page in the OLIVER nav, in order.
//
// PAYMENT-DATA CAUTION (Brandon 2026-07-28): "probably OLIVER we need to be a
// little more careful there since that's actual payment data." So the
// interactive walkthrough NEVER practises on anything financial — no test
// invoices, no practice payments, no refunds, no subscription changes. Those
// pages are marked readOnly and the tour explains them instead of doing them.
// The one hands-on exercise is a CUSTOMER record, which is safe to create and
// delete, and even that tells the user we'll clean it up.
import type { PageContentMap } from "../pageGuide";

export const OLIVER_PAGES: PageContentMap = {
  // ── Dashboard ───────────────────────────────────────────────────────────
  oliver_dashboard: {
    title: "Today, at a glance",
    body:
      "Jobs happening now, money outstanding, and anything waiting on you. Open this first each morning — the rest of the menu is where you go once this screen tells you something needs attention.",
    onPage: [
      {
        title: "Workflows for your office",
        body: "\"When this happens, do that\": a booking is confirmed, a job is finished, an invoice is paid, and the next steps run on their own. They are built in the one Workflow Builder, and this opens it showing OLIVER's, with OLIVER's ready-made ones (the booking and invoice emails, the quote follow-up, the overdue invoice reminders, the review request). Switch each on or off, open History to see what it sent, and change a message's wording in its step.",
        targetSelector: '[data-tour="oliver-dashboard-workflows"]',
        placement: "top",
      },
    ],
  },

  // ── Customers ───────────────────────────────────────────────────────────
  oliver_contacts: {
    title: "Contacts — everyone you do business with",
    body:
      "Every job, quote and invoice belongs to a customer record. Get the email right: that's how they receive quotes, invoices and payment links, and it's what ties their whole history together on one screen.",
    doIt: [
      {
        targetSelector: 'button[data-tour="new-customer"]',
        advance: "click",
        title: "Let's add a practice customer",
        body: "Click New customer. We'll create one together so you've done it once — you can delete it straight after, and I'll show you how.",
        placement: "bottom",
      },
      {
        targetSelector: 'input[data-tour="customer-first-name"]',
        advance: "input",
        waitForMs: 1500,
        title: "First name",
        body: "Type anything — \"Test\" is fine for this one, since we're deleting it in a moment.",
        placement: "right",
      },
      {
        // REQUIRED FIELD — omitting this dead-ended the exercise. OliverContacts
        // Page gates Create customer on `!first.trim() || !last.trim()`, so with
        // only a first name the button stays disabled forever and the
        // walkthrough sat on "Save it" with nothing the user could do. Verified
        // in dev: saveDisabled was true with First name + Email filled.
        targetSelector: 'input[data-tour="customer-last-name"]',
        advance: "input",
        title: "Last name",
        body: "Both names are required here — OLIVER won't let you save a half-named customer, because these records end up on quotes and invoices where a missing surname looks careless.",
        placement: "right",
      },
      {
        targetSelector: 'input[data-tour="customer-email"]',
        advance: "input",
        title: "Email",
        body: "This is where quotes, invoices and payment links would go for a real customer. Nothing is sent to this address by creating the record.",
        placement: "right",
      },
      {
        targetSelector: 'button[data-tour="save-customer"]',
        advance: "click",
        title: "Save it",
        body: "That's the whole flow. Your new record appears at the top of the list — open it and you'll find Delete in the same place, so practice records never pile up.",
        placement: "top",
      },
    ],
  },
  oliver_service_requests: {
    body:
      "Inbound asks that haven't become jobs yet — booking-page submissions, contact forms, phone notes. Work this list daily; requests go cold within about 24 hours and speed of reply wins more of them than price does.",
  },
  oliver_booking: {
    body:
      "Your customer-facing booking page — real availability, real services from your catalogue. Half of small-business enquiries happen outside business hours; this is how you capture the ones who'd otherwise call the next name on the list.",
  },

  // ── Jobs ────────────────────────────────────────────────────────────────
  oliver_job_board: {
    title: "Job Board — everything in flight",
    body:
      "Five buckets — Quotes, Scheduled, In Progress, Completed, Closed — and you drag work across as it moves. The habit worth building: mark jobs Completed the day they finish, because that's what triggers invoicing and review requests.",
  },
  oliver_schedule: {
    body:
      "The calendar view of jobs and who's assigned. One rule makes this work: if it isn't on here, it doesn't exist. The moment half the crew works off texts, you've lost the thread — and that's the half-adoption trap that kills field-service software.",
  },
  oliver_jobs_archive: {
    body:
      "Finished and closed work, searchable. Useful when a customer rings about something you did eighteen months ago and you need the detail in ten seconds.",
  },

  // ── Products & Services ─────────────────────────────────────────────────
  oliver_catalog: {
    title: "Products & Services — build this first",
    body:
      "Your price list: what you sell, what it costs, how long it takes. It feels like admin and it's the highest-leverage half hour in OLIVER — quotes, booking and invoices all pull from here, so you stop retyping prices and stop making the arithmetic mistakes that quietly cost you margin.",
  },
  oliver_categories: {
    body:
      "How your services group together for customers on the booking page. Sensible grouping is the difference between a booking page people scan and one they abandon.",
  },
  oliver_service_categories: {
    body:
      "Skill groupings for your crew — which workers can do which type of work. This is what lets scheduling suggest the right person instead of you remembering who's qualified.",
  },
  oliver_coupons: {
    body:
      "Discount codes that sync to Stripe. Handy for seasonal offers and win-back campaigns; each one tracks its own redemptions so you can tell whether a promotion actually paid.",
    readOnly: true,
    readOnlyNote: "Read-only in this walkthrough — coupons affect real billing.",
  },

  // ── Billing ─────────────────────────────────────────────────────────────
  oliver_quotes: {
    title: "Quotes — speed wins more than price does",
    body:
      "Quotes pull straight from your price list, so building one is picking items rather than doing maths. Send same-day where you can: a week-old quote is usually a job someone else already did.",
    readOnly: true,
    readOnlyNote: "We'll look but not send — a quote goes to a real customer.",
  },
  oliver_proposal_templates: {
    body:
      "Reusable scopes so you're not rewriting the same proposal every time. Build the three you send most and quoting stops being the bottleneck.",
  },
  oliver_invoices: {
    title: "Invoices — where the money actually lands",
    body:
      "An invoice builds from the job, so the line items are already right. The single biggest cash leak in field service is work finished but never invoiced — it's never a decision, just a Friday job forgotten by Monday. Invoice within 48 hours while it's fresh.",
    readOnly: true,
    readOnlyNote: "Read-only here — we don't create practice invoices against real billing.",
  },
  oliver_recurring: {
    body:
      "Subscriptions bill and schedule on repeat — maintenance plans, seasonal contracts. One recurring customer is worth several one-offs because you stop paying to win the same work twice.",
    readOnly: true,
    readOnlyNote: "Read-only — subscriptions charge real cards on a schedule.",
  },
  oliver_payments: {
    title: "Payments — every charge, in one place",
    body:
      "Paid, refunded, disputed. If invoices are going out but nothing lands here, check your Stripe connection — that's the usual cause. Card payment on the invoice is the highest-return change most service businesses make: it converts \"I'll post a cheque\" into money today.",
    readOnly: true,
    readOnlyNote: "Strictly read-only — this is live payment data.",
  },
  oliver_templates: {
    body:
      "The emails and texts OLIVER sends automatically — confirmations, reminders, receipts. Worth reading once in your own voice; these are the messages your customers actually receive most often.",
  },

  // ── Team ────────────────────────────────────────────────────────────────
  oliver_workers: {
    body:
      "Your crew, their skills and availability, and their portal invitations. This is where field-service software sticks or dies: if logging a job takes under a minute, you get clean records automatically. If it's slower than a text message, you'll get a text message.",
  },
  oliver_crew_performance: {
    body:
      "Per-worker scorecards — jobs completed, on-time rate, repeat-customer rate. Use it for coaching rather than league tables; the on-time number is usually a scheduling problem, not a person problem.",
  },

  // ── Workflow & Automations: dissolved 23 Oct 2026 ──────────────────────
  // OLIVER's Workflows is ARGUS > Workflows filtered to OLIVER (the Dashboard's
  // "Workflows for your office", step above); Customer & Crew Portals is under
  // Customers; Add-ons is a section of Plan & Pricing.
  oliver_portals_hub: {
    body:
      "The customer and crew portals — branding, domains, what each side can see. Customers get their jobs, quotes and invoices; crew get their schedule and paperwork. Fewer \"can you send me that again\" calls.",
  },
  oliver_workflow_settings: {
    body:
      "The policy behind the automation — reschedule rules, no-show handling, notification timing, whether review requests go out after a job. Turn review requests on if you do nothing else here.",
  },

  // ── Insights (one row under Dashboard since 23 Oct 2026) ────────────────
  oliver_ia_insights_health: {
    title: "Insights — your scores, then straight to the reports",
    body:
      "The Business Pulse and your OLIVER score first, each with one plain sentence on what moved it, then one card per area: Revenue & Cash, Jobs & Operations, Sales Pipeline, Crew & Capacity, Customer Retention, and the modelled Intelligence areas. Open an area for its Summary: the score, the one sentence, its sections and the top priorities. Each section and each report is a tab, and the address keeps the tab, so a link, a refresh or Back lands on the same one.",
  },
  oliver_ia_insights_trends: {
    title: "A Trends area — your operation, scored",
    body:
      "Each area opens on its Summary, then a tab per section and per report. Watch \"booked ahead\" most closely: it's the earliest warning that next month will be quiet, while there's still time to fix it.",
  },
  oliver_ia_insights_intelligence: {
    title: "An Intelligence area — the modelled view",
    body:
      "Which quotes are likely to convert, which customers are drifting, where cash is under pressure, in the same Summary-and-tabs shape. Start with the opportunities; they're ranked by what they're actually worth.",
  },
  oliver_ia_insights_reports: {
    title: "All reports — every OLIVER report, searchable",
    body:
      "Every operations report by area, searchable by name, question or area. Each row opens the report in its own tab on the area page.",
  },

  // Added 2026-09-01 — the last OLIVER nav pages with no teaching copy.
  oliver_settings: {
    title: "Business Setup — the details every document inherits",
    body:
      "Your business name, contact details, logo and brand colour. This is not decoration: every quote, invoice and proposal a customer receives is built from what's here, so a blank field shows up as a blank on a document someone is being asked to pay.",
    onPage: [
      {
        title: "Fill this before you send anything",
        body:
          "A quote from a business with no logo, no phone number and a generic sender reads as suspicious — and money documents are exactly where suspicion costs you. Ten minutes here pays for itself on the first send.",
      },
    ],
  },
  oliver_team_access: {
    body:
      "Who on your team can get in, and what they're allowed to do. Give people the least they need — an office admin rarely needs to change pricing, and a crew member rarely needs invoices.",
  },
  oliver_locations: {
    body:
      "For businesses running from more than one place. Locations let scheduling, reporting and pricing differ per site instead of averaging everything into one blur.",
  },
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  oliver_dispatch: {
    title: "Dispatch — who takes each job",
    body:
      "Offer a job to a worker; they accept or decline in the crew app, and the job shows who has it. Use it when jobs come in faster than you can phone around.",
  },
  oliver_reschedule_requests: {
    title: "Reschedule Queue — customers asking to move a visit",
    body:
      "When a customer asks to move a visit from their portal, the request waits here. Approve or Decline and the customer is emailed either way, so nobody is left wondering.",
  },
};
