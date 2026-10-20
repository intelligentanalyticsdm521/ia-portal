// Walkthrough registry — every "here's what this does + create your first X"
// walkthrough lives here. Per Brandon 2026-06-19: the goal is NOT a guided
// joyride pointing at UI elements. It's a modal that EXPLAINS the feature in
// plain English, then sends the user to the page where they create their
// first one.
//
// Pattern of every walkthrough:
//   1. Title + 1-sentence "what is this" elevator pitch
//   2. 3-5 plain-language explanation cards (no code, no jargon)
//   3. "Create your first X" CTA → routes to the actual page
//   4. Optional: "Skip + come back later"
//
// Walkthroughs are re-runnable from Settings → Walkthroughs at any time.

export type WalkthroughStepKind = "intro" | "explain" | "cta";

export interface WalkthroughStep {
  kind: WalkthroughStepKind;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaPath?: string;
}

export interface Walkthrough {
  id: string;
  product: "arion" | "spark" | "oliver" | "consulting" | "platform";
  title: string;
  oneLiner: string;
  estimatedMinutes: number;
  steps: WalkthroughStep[];
}

export const WALKTHROUGHS: Walkthrough[] = [
  // ─── OLIVER ────────────────────────────────────────────────────────────
  {
    id: "oliver-customers",
    product: "oliver",
    title: "Customers in OLIVER",
    oneLiner: "Who you're serving — every contact you're billing, scheduling, or sending proposals to.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What's a customer?",
        body: "An OLIVER customer is anyone you've decided is ready to be billed. Until you mark them as an OLIVER customer (or your lifecycle settings auto-promote them), they live in SPARK as a lead. This keeps your OLIVER list focused on real work.",
      },
      {
        kind: "explain",
        title: "How they get into OLIVER",
        body: "Three paths: (1) Your customer signup form, (2) You add them manually, (3) Lifecycle auto-promotes a Prospect from SPARK based on the rule you picked in onboarding.",
      },
      {
        kind: "explain",
        title: "What you can do with them",
        body: "Send proposals, send invoices, take payments, schedule jobs, message back and forth in their portal. Everything lives on the customer card.",
      },
      {
        kind: "cta",
        title: "Create your first customer",
        body: "Open the Customers page and click + New Customer. Fill in name + email at minimum — everything else is optional.",
        ctaLabel: "Go to Customers",
        ctaPath: "/app/services/oliver_contacts",
      },
    ],
  },
  {
    id: "oliver-jobs",
    product: "oliver",
    title: "Jobs in OLIVER",
    oneLiner: "Work you're doing for a customer — one-off jobs, recurring jobs, or jobs scheduled from a booking.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What's a job?",
        body: "A job is a unit of work for a customer with a status, optional schedule, optional worker assignment, optional line items. It can become an invoice, generate a quote, or just track that the work happened.",
      },
      {
        kind: "explain",
        title: "Job board buckets",
        body: "Jobs flow through 5 buckets: Inbox → Scheduled → In Progress → Awaiting Payment → Closed. You drag cards between buckets on the Job Board.",
      },
      {
        kind: "explain",
        title: "Workers + assignment",
        body: "Assign a worker (or multiple) to a job. They see it on their Employee Portal. Time tracking + proof-of-work happens there.",
      },
      {
        kind: "cta",
        title: "Create your first job",
        body: "Pick any customer, click + New Job, set a status. That's enough — add details later.",
        ctaLabel: "Go to Job Board",
        ctaPath: "/app/services/oliver_job_board",
      },
    ],
  },
  {
    id: "oliver-invoicing",
    product: "oliver",
    title: "Invoices in OLIVER",
    oneLiner: "Bill a customer for work — directly or from a job/quote.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What's an invoice?",
        body: "An invoice is a bill sent to a customer with line items + a total. Once sent, it tracks status: draft → sent → paid (or partially refunded / void). Stripe handles the actual payment.",
      },
      {
        kind: "explain",
        title: "From a job or standalone",
        body: "Create an invoice from a job (line items pre-fill), from a quote (carries the quoted price), or standalone (you fill everything).",
      },
      {
        kind: "explain",
        title: "Payment + auto-charge",
        body: "If the customer has a saved card, you can auto-charge. Otherwise we generate a Stripe-hosted payment link. Both keep the local invoice in sync.",
      },
      {
        kind: "cta",
        title: "Create your first invoice",
        body: "Open Invoices → + New Invoice. Pick a customer, add 1-2 line items, click Send.",
        ctaLabel: "Go to Invoices",
        ctaPath: "/app/services/oliver_invoices",
      },
    ],
  },
  {
    id: "oliver-subscriptions",
    product: "oliver",
    title: "Recurring subscriptions",
    oneLiner: "Bill a customer on a schedule — monthly, weekly, yearly.",
    estimatedMinutes: 4,
    steps: [
      {
        kind: "intro",
        title: "What's a subscription?",
        body: "A recurring charge tied to a service: monthly retainer, weekly maintenance, yearly hosting. Stripe handles the schedule + dunning; OLIVER tracks status and mirrors invoices.",
      },
      {
        kind: "explain",
        title: "Auto-charge vs send-invoice",
        body: "Choose at sub creation: auto-charge a saved card, or send an invoice each cycle. Send-invoice means customer pays manually each time.",
      },
      {
        kind: "explain",
        title: "First job auto-create",
        body: "If the sub is tied to a service (cleaning, mowing, etc.) we auto-create the first job at the start date. Subsequent jobs auto-create at each billing cycle.",
      },
      {
        kind: "cta",
        title: "Create your first subscription",
        body: "Open a customer, click + Subscription, pick a service + price + cadence.",
        ctaLabel: "Go to Customers",
        ctaPath: "/app/services/oliver_contacts",
      },
    ],
  },
  // ─── SPARK ─────────────────────────────────────────────────────────────
  {
    id: "spark-basics",
    product: "spark",
    title: "SPARK basics",
    oneLiner: "The umbrella first-run walkthrough — email + SMS + CRM in one, explained end-to-end.",
    estimatedMinutes: 21,
    steps: [
      {
        kind: "intro",
        title: "Welcome to SPARK",
        body: "SPARK is your email, SMS, and CRM all in one place. For a small business owner, that means every lead, every message, and every follow-up lives in one system — no juggling Mailchimp + a spreadsheet + your phone. This walkthrough covers the 7 things you need to know before you send your first campaign.",
      },
      {
        kind: "explain",
        title: "Upload your contacts",
        body: "Nothing works until SPARK knows who to talk to. Two ways to get contacts in: (1) Upload a CSV from the Contacts page — we auto-map name, email, phone; (2) Click + New Contact to add one manually. Existing customers from Stripe sync automatically.",
      },
      {
        kind: "explain",
        title: "Organize with lists + segments",
        body: "A LIST is a static group you build by hand (e.g. \"January event attendees\"). A SEGMENT is a dynamic filter that updates itself (e.g. \"opened a campaign in the last 30 days\"). Use lists for one-time sends; use segments for ongoing automation targets.",
      },
      {
        kind: "explain",
        title: "Send your first campaign",
        body: "Click Campaigns → + New Campaign. Pick a template, pick a list or segment, schedule or send immediately. Open + click rates roll into the campaign card as they come in.",
      },
      {
        kind: "explain",
        title: "Automation basics",
        body: "Rules are event-triggered emails or SMS: \"when a contact submits the contact form, send the welcome email 5 minutes later.\" Set them up once in Automations and they run forever without you.",
      },
      {
        kind: "explain",
        title: "Always test-send first",
        body: "Before every campaign, click Send Test and send it to yourself. Check the subject line, check merge tags rendered right, check the unsubscribe link. Two minutes here saves a bad send to your whole list.",
      },
      {
        kind: "cta",
        title: "Wrap-up + next steps",
        body: "Check the Deliverability tab weekly to keep your sender reputation healthy. Keep growing your list — every contact form submission counts. When you're ready to go deeper, run the advanced SPARK walkthroughs (Contacts, Templates, Campaigns, Lifecycle) from Settings → Walkthroughs.",
        ctaLabel: "Go to SPARK",
        ctaPath: "/app/services/spark_overview",
      },
    ],
  },
  // Advanced walkthrough — deprecated auto-fire; use spark-basics as the umbrella first-run walkthrough. Keep entries for manual re-trigger.
  {
    id: "spark-contacts",
    product: "spark",
    title: "Contacts in SPARK",
    oneLiner: "Every person + company you've touched — leads, prospects, customers, past customers.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What lives in SPARK?",
        body: "SPARK is your CRM — every contact you've collected, regardless of stage. SPARK is the SOURCE OF TRUTH. OLIVER reads from SPARK; Stripe is downstream of both.",
      },
      {
        kind: "explain",
        title: "Lifecycle stages",
        body: "Each contact has a stage. Basic, the default: Lead → Prospect → Customer → Past customer → Re-engaged customer.",
      },
      {
        kind: "explain",
        title: "Where contacts come from",
        body: "Form submissions, manual add, leadgen, Stripe sync (existing customers), customer portal signups, ARION contact forms.",
      },
      {
        kind: "cta",
        title: "See your contacts",
        body: "Open Contacts → + New Contact to add one manually, or import from CSV.",
        ctaLabel: "Go to Contacts",
        ctaPath: "/app/services/spark_contacts",
      },
    ],
  },
  // Advanced walkthrough — deprecated auto-fire; use spark-basics as the umbrella first-run walkthrough. Keep entries for manual re-trigger.
  {
    id: "spark-templates",
    product: "spark",
    title: "Email templates",
    oneLiner: "Reusable email content you send to contacts — welcomes, newsletters, transactional.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What's a template?",
        body: "A reusable email body with merge tags. Pick a template, send it to a list, every recipient gets a personalized copy.",
      },
      {
        kind: "explain",
        title: "Merge tags",
        body: "Tags like {{contact.first_name}} get replaced with each recipient's data at send time. The Tags picker in the editor shows what's available.",
      },
      {
        kind: "explain",
        title: "Where they're used",
        body: "Campaigns, automations (welcome email triggers), and one-off sends from a contact card.",
      },
      {
        kind: "cta",
        title: "Open your templates",
        body: "We pre-loaded a Welcome template during onboarding. Edit it or create new ones.",
        ctaLabel: "Go to Templates",
        ctaPath: "/app/services/spark_templates",
      },
    ],
  },
  // Advanced walkthrough — deprecated auto-fire; use spark-basics as the umbrella first-run walkthrough. Keep entries for manual re-trigger.
  {
    id: "spark-campaigns",
    product: "spark",
    title: "Email campaigns",
    oneLiner: "Send a template to a list of contacts at a chosen time.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What's a campaign?",
        body: "A one-time send of a template to a saved list. You pick the template, pick the list, schedule it (or send now), watch open/click rates roll in.",
      },
      {
        kind: "explain",
        title: "Lists + segments",
        body: "A list is a static group of contacts. A segment is a dynamic filter (e.g. \"everyone who opened the last campaign\"). Both work as send targets.",
      },
      {
        kind: "explain",
        title: "Unsubscribes are automatic",
        body: "Every campaign includes an unsubscribe link. Opt-outs honor per-category preferences — no recipient gets duplicate-spammed.",
      },
      {
        kind: "cta",
        title: "Create your first campaign",
        body: "Open Campaigns → + New Campaign, pick a template + a list, schedule or send.",
        ctaLabel: "Go to Campaigns",
        ctaPath: "/app/services/spark_campaigns",
      },
    ],
  },
  // Advanced walkthrough — deprecated auto-fire; use spark-basics as the umbrella first-run walkthrough. Keep entries for manual re-trigger.
  {
    id: "spark-lifecycle",
    product: "spark",
    title: "Customer lifecycle",
    oneLiner: "How contacts move from lead → prospect → customer → past — automated and manual.",
    estimatedMinutes: 4,
    steps: [
      {
        kind: "intro",
        title: "Why it matters",
        body: "Lifecycle stages drive what messages contacts get, what OLIVER sees, and what your dashboards report. Set the flow right once and everything else flows from it.",
      },
      {
        kind: "explain",
        title: "Basic, Moderate, Advanced",
        body: "Basic (Lead, Prospect, Customer, Past customer, Re-engaged customer), Moderate (adds Qualified prospect and Proposal sent), Advanced (every stage). Switch anytime; nobody is moved when you do.",
      },
      {
        kind: "explain",
        title: "Auto vs manual transitions",
        body: "Some moves happen by themselves: a website form or inquiry makes someone a Prospect; an accepted quote or proposal, or a subscription or job, makes them a Customer. Switch off any you would rather do by hand.",
      },
      {
        kind: "cta",
        title: "Tune your lifecycle",
        body: "Open SPARK, Settings, Customer lifecycle to pick your stages, switch the rules, and set when a customer becomes a Past customer.",
        ctaLabel: "Open Customer lifecycle",
        ctaPath: "/app/services/spark_customer_lifecycle",
      },
    ],
  },
  // ─── ARION ─────────────────────────────────────────────────────────────
  {
    id: "arion-site",
    product: "arion",
    title: "Your ARION site",
    oneLiner: "The WordPress site we built for you — content, design, SEO foundation.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What ARION built",
        body: "Based on your onboarding questionnaire, we built a WordPress site with industry-matched template, 4-7 pages, your colors + logo, and AI-generated copy you can edit.",
      },
      {
        kind: "explain",
        title: "Editing pages",
        body: "Open the site in Elementor (your page builder). Drag + drop, change copy, swap images. We use Elementor Pro on every ARION site.",
      },
      {
        kind: "explain",
        title: "The IA Plugin",
        body: "We installed the IA Plugin on your site. It captures form submissions → SPARK contacts, syncs analytics, and lets us tweak things from the Portal.",
      },
      {
        kind: "cta",
        title: "Open your site",
        body: "Jump straight to the WordPress editor.",
        ctaLabel: "Open Site",
        ctaPath: "/app/services/arion_dashboard",
      },
    ],
  },
  {
    id: "arion-integrations",
    product: "arion",
    title: "ARION integrations",
    oneLiner: "Connect Google, Bing and Apple, and set up SEO tracking, so ARION can pull insights.",
    estimatedMinutes: 4,
    steps: [
      {
        kind: "intro",
        title: "Why connect anything?",
        body: "ARION's value is its analytics + recommendations. Without integrations, it's just a website. With them, it tells you what's working, what's not, and what to fix.",
      },
      {
        kind: "explain",
        title: "Google (the big one)",
        body: "One OAuth covers Google Business Profile (local listing), Search Console (search performance), and Google Ads (paid campaigns). 80% of ARION's insights pull from here.",
      },
      {
        kind: "explain",
        title: "SEO tracking",
        body: "Tracks where you rank for keywords and watches competitors. ARION sets it up and seeds keywords from your onboarding questionnaire.",
      },
      {
        kind: "cta",
        title: "Connect your integrations",
        body: "Open the Integrations page to connect any you skipped during onboarding.",
        ctaLabel: "Go to Integrations",
        ctaPath: "/app/settings/integrations",
      },
    ],
  },
  {
    id: "arion-insights",
    product: "arion",
    title: "Intelligence reports",
    oneLiner: "Plain-English breakdowns of what's working on your site + what to fix next.",
    estimatedMinutes: 3,
    steps: [
      {
        kind: "intro",
        title: "What ARION shows you",
        body: "Six Intelligence reports (Local, Search, Conversion, Content, Technical, Reputation) — each scores your performance + lists the top fixes ordered by impact.",
      },
      {
        kind: "explain",
        title: "Trends vs Intelligence",
        body: "Trends = how a metric changed over time. Intelligence = WHY it changed + what to do about it. Most users live in Intelligence; Trends is for deep dives.",
      },
      {
        kind: "explain",
        title: "Recommendations + Tasks",
        body: "Each report ends with prioritized tasks. Mark them done as you ship; ARION re-scores on the next data sync.",
      },
      {
        kind: "cta",
        title: "See your first report",
        body: "Open IA Insights to see what ARION found.",
        ctaLabel: "Go to IA Insights",
        ctaPath: "/app/services/arion_ia_insights_health",
      },
    ],
  },
];

export function walkthroughsByProduct(product: Walkthrough["product"]): Walkthrough[] {
  return WALKTHROUGHS.filter((w) => w.product === product);
}

export function findWalkthrough(id: string): Walkthrough | undefined {
  return WALKTHROUGHS.find((w) => w.id === id);
}
