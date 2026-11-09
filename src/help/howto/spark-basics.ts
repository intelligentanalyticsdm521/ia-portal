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
  ],
  selfGuided: ["spark.spark_contacts", "spark.spark_campaigns"],
  asks: [
    "what is spark",
    "where is the CRM",
    "what is crm and marketing",
    "where do I start with marketing",
    "how do I use the crm",
    "show me around crm and marketing",
    "where are my marketing tools",
    "what order should I set up spark",
  ],
  minutes: 5,
  updated: "2026-10-31",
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
      heading: "Good to know",
      text: [
        "Every page has a Tour (it points at the main parts of the screen) and many have a Self Guided practice that pauses while you fill things in. Practice never sends an email to anyone.",
        "Fifty contacts you trust beat five thousand you don't. Keep the list clean and everything else works better.",
      ],
    },
  ],
};
