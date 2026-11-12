import type { HelpTopic } from "./types";

// Words checked against src/components/SubNav.tsx (SPARK_NAV) and
// src/pages/spark/SparkOverviewPage.tsx, 31 Oct 2026.
export const TOPIC: HelpTopic = {
  id: "spark-basics",
  group: "spark",
  title: "CRM & Marketing basics",
  short: "CRM & Marketing basics",
  answer:
    "CRM & Marketing is your CRM (the people you know) and your marketing (what you send them). It lives in {path} on the left rail. Its menu holds your contacts and companies, campaigns and newsletter, forms, journeys, leads, calls and deals.",
  learn: "To learn it in the right order:",
  path: ["CRM & Marketing", "Dashboard"],
  open: { label: "Open CRM & Marketing", route: "/app/services/spark_overview" },
  tour: [
    "spark.spark_overview",
    "spark.spark_contacts",
    "spark.spark_lists",
    "spark.spark_campaigns",
    "spark.spark_journey_builder",
    "spark.spark_lead_inbox",
    "spark.spark_call_list",
    "spark.spark_ia_insights_health",
    "settings.settings_plan_pricing",
  ],
  selfGuided: ["spark.spark_contacts", "spark.spark_campaigns", "settings.settings_plan_pricing"],
  asks: [
    "what is spark",
    "where is the CRM",
    "what is crm and marketing",
    "where do I start with marketing",
    "how do I use the crm",
    "show me around crm and marketing",
    "where are my marketing tools",
    "what order should I set up spark",
    "what does each spark plan include",
    "how many emails can I send",
    "how many contacts can I have",
    "is there a free spark plan",
  ],
  minutes: 7,
  updated: "2026-11-12",
  sections: [
    {
      heading: "What it is",
      text: [
        "CRM & Marketing is two tools in one menu. The CRM side keeps everyone you know: one row per person, the companies they work for, their notes, tags and lifecycle status. The marketing side is what you send them: email campaigns, your newsletter, texts, and the journeys that send for you.",
        "Most people start with the sending, and that is why most CRMs get abandoned. Learn it in this order instead: get your people in, organize them, set up sending, then send and follow up.",
      ],
    },
    {
      heading: "The order to learn it",
      steps: [
        "Open CRM & Marketing → Dashboard. It shows what is still to set up, with a button to the page that does it.",
        "Get your people in. Open CRM & Marketing → CRM → Contacts, then add one with New contact or bring a spreadsheet in with Import.",
        "Group them by business. Open CRM & Marketing → CRM → Companies, where each company holds the people who work there.",
        "Make the groups you send to. Open CRM & Marketing → CRM → Lists, for hand-picked groups, or CRM & Marketing → CRM → Segments, for groups that fill themselves from a rule.",
        "Set up the address your email comes from. Open Settings (the gear) → SPARK → Senders, then click Add sender.",
        "Send your first email. Open CRM & Marketing → Outreach → Campaigns, then click + New campaign.",
        "Keep in touch every month. Open CRM & Marketing → Outreach → Newsletter Studio.",
        "Catch new people automatically. Open CRM & Marketing → Capture → Forms: a filled-in form lands in your Lead Inbox.",
        "Let it run for you. Open CRM & Marketing → Journeys & Automations → Journeys, the workflows that email, wait and add calls on their own.",
        "Work your leads and calls. Open CRM & Marketing → Leads → Lead Inbox, then CRM & Marketing → Outreach → Call list, then CRM & Marketing → Sales → Deals.",
        "See how it is going. Open CRM & Marketing → Insights → Overview.",
      ],
    },
    {
      heading: "Your plan: what each one includes",
      text: [
        "SPARK has four plans: Free, Standard, Pro and Business. Each includes contacts, emails and texts every month; Plan & Pricing shows each plan's monthly price. A business that already pays for SPARK keeps its price, and keeps its own monthly emails, contacts and texts wherever they are more than its plan includes.",
        "Included each month: Free 500 contacts and 1,000 emails; Standard 2,500 contacts and 10,000 emails; Pro 10,000 contacts, 50,000 emails and 500 texts; Business 25,000 contacts, 150,000 emails and 1,500 texts.",
        "More than your plan includes: extra contacts and extra emails are sold by the thousand on any plan, so you never have to move up a plan just for volume. Until they can be bought, a send past your plan's emails says how many your plan includes, and the rest can go next month.",
        "Free: contacts, lists and import, forms and QR codes, email campaigns and templates, sent from a shared IDA sender with a Sent with IDA line. Your own sending domain (it comes with a mailbox and takes the line off) and Newsletter Studio are add-ons on Free.",
        "Standard adds companies, custom fields, the customer lifecycle and merge, lead sources and visitor tracking, deliverability and 1 sending domain, Newsletter Studio and the reviews hub. Texting is an add-on on Standard.",
        "Pro adds texting, segments, auto-tag and routing, landing pages, Email Studio and A/B tests, the full journey builder, workflows, tasks and webhooks, Sales (pipelines, deals, forecast, proposals and the call list), the referral program and audiences for ads. The SPARK agent is an add-on on Pro, and Pro comes with the Free AI usage plan.",
        "Business adds Contact 360, the health score and scoring rules, approvals, anomaly alerts and re-score steps, unlimited pipelines and the team sales tools, NPS surveys, the SPARK agent and the Lite AI usage plan.",
        "Leads are bought the same way as before, beside any plan. More senders or mailboxes (sales@, admin@) and direct mail postcards are coming soon.",
        "To see or change your plan: Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Look at your plan, contacts and usage",
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing. The SPARK card shows your plan, its monthly price and a line saying when it renews.",
        "Click Manage plan on the SPARK card. Live usage at the top shows this month's contacts, emails and texts against what your plan includes; it resets on the 1st. Below it the four plans sit side by side with what each includes.",
        "More contacts or emails than your plan includes are sold by the thousand, on any plan, so you never have to move up a plan just for volume. A contact count above your plan is billed from the highest it reached that month.",
        "Payment method & invoices on the card opens your card and every invoice we sent you. The Tour and Self Guided point at all of these and stop before changing anything.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Every page has a Tour (it points at the main parts of the screen) and many have a Self Guided practice that pauses while you fill things in. Practice never sends an email to anyone.",
        "Fifty contacts you trust beat five thousand you don't. Keep the list clean and everything else works better.",
      ],
    },
  ],
};
