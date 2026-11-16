import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkLeadInboxPage.tsx (tabs, New B2B
// Lead Run, the row menu and the picked-rows bar), src/pages/spark/SparkLeadGenNewPage.tsx
// (New B2B Lead Search), src/pages/spark/SparkLeadGenJobPage.tsx (the run page) and
// src/components/spark/SavedSearchesList.tsx, 31 Oct 2026.
export const TOPIC: HelpTopic = {
  id: "first-lead-run",
  group: "spark",
  title: "Run your first lead search and work the Lead Inbox",
  short: "Lead runs and the Lead Inbox",
  answer:
    "A lead run finds new businesses to contact, with the people and emails at each one. It starts from {path}, where every new lead lands, scored hot, warm or cold with the reason. That page also holds your Saved Searches and the buttons to move a lead to your contacts or your Call list.",
  learn: "To learn how to run one and work the results:",
  path: ["CRM & Marketing", "Leads", "Lead Inbox"],
  open: { label: "Open the Lead Inbox", route: "/app/services/spark_lead_inbox" },
  tour: ["spark.spark_lead_inbox"],
  selfGuided: ["spark.spark_lead_inbox"],
  asks: [
    "how do I find new leads",
    "how do I start a lead run",
    "where is the lead inbox",
    "how do I search for businesses to contact",
    "how do I run a saved search again",
    "how do I move a lead to my contacts",
    "how do I add a lead to my call list",
    "where do my new leads go",
  ],
  minutes: 6,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "The Lead Inbox is one queue for every new lead before it becomes a contact: website forms, chats, texts, calls, and the businesses a lead run found. Each row is scored hot, warm or cold, with a sentence saying why.",
        "A lead run (New B2B Lead Run) searches for businesses by kind and place. The leads it delivers come out of the leads your plan gives you each month; the page says a search uses the leads you have and is never charged.",
      ],
    },
    {
      heading: "Start a lead run",
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox.",
        "Click New B2B Lead Run (top right). The New B2B Lead Search page opens.",
        "Under Business Categories, add one or more kinds of business (for example plumbing contractors). Each brings its search topics underneath; remove any you don't want.",
        "Under Search Mode, keep the one marked Default unless you know you want another.",
        "Under Location, pick the State, the Radius (miles) and the Cities. ZIP codes fill in from your cities by themselves.",
        "Under Volume & filters, set Max leads. The label shows how many you have left.",
        "Read the right side: what the search will use, the estimated time, and a note if the search looks too tight to fill.",
        "Click Start Search. To keep these settings for next time, click Save this search and give it a name.",
      ],
    },
    {
      heading: "While it runs, and after",
      steps: [
        "The run page shows its Progress and how many leads were delivered.",
        "When it reads Search complete, it takes you back to the Lead Inbox, where the new rows are.",
        "Open a row for the lead's own window: notes, tags, the chat, and Add to call list.",
        "A row's menu (the dots at the right) has Move to contacts, Make a deal, Add to call list, Modify lifecycle, Suppress domain and Dismiss.",
        "Tick several rows and the bar above the list offers Move to contacts, Modify lifecycle and Add to call list for all of them.",
      ],
    },
    {
      heading: "Run a saved search again",
      steps: [
        "On CRM & Marketing → Leads → Lead Inbox, click the Saved Searches tab.",
        "Click a search to open it filled in, change anything, and click Start Search; or click Run again to run it as it was saved.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Setting up Lead Gen for the first time? The Set up Lead Gen walkthrough (Help, or Walk me through Lead Gen setup on Senders) takes you from your cold email sender to your first lead run.",
        "Move to contacts is what lets your campaigns and workflows reach a lead. A Lead is asked whether to make them a Prospect as they move.",
        "If a row reads Locked: payment pending, the run it came from has an unpaid invoice on the Billing tab. Paying it moves real money, so do that yourself when you are ready.",
        "Suppress domain hides a business you never want as a lead again; Suppressed Domains lists them.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: lead runs",
      steps: [
        "A run shows no leads yet: lead runs take a few minutes. Open CRM & Marketing → Leads → Find leads to see it running; the leads then land in CRM & Marketing → Leads → Lead Inbox.",
        "Fewer leads than you hoped: widen the area or the kinds of business, or check how many leads are left this month (ask IDA \"how many leads do I have left\").",
        "A row reads Locked: payment pending: the run has an unpaid invoice on the Billing tab. Paying it moves real money, so do that yourself.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
