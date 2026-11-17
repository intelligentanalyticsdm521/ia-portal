import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkLeadInboxPage.tsx (tabs, New B2B
// Lead Run, the row menu and the picked-rows bar), src/pages/spark/SparkLeadGenNewPage.tsx
// (New B2B Lead Search), src/pages/spark/SparkLeadGenJobPage.tsx (the run page) and
// src/components/spark/SavedSearchesList.tsx, 31 Oct 2026. The lead fit check
// (18 Nov 2026): the Fit column, chips and Check fit on SparkLeadInboxPage.tsx,
// Is it a fit? in components/spark/LeadFitPanel.tsx, the strong fit questions in
// components/spark/LeadFitQuestions.tsx, the Fit pill and opener on SparkCallListPage.tsx.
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
    "how do I get rid of old leads",
    "what is a cold lead",
    "how do I stop a company showing as a lead",
    "how do I make a territory",
    "how do I mark new leads as seen",
  ],
  minutes: 6,
  updated: "2026-11-17",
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
      heading: "Steps: check if a lead is a fit",
      asks: ["is this lead a good fit", "what does strong fit mean", "how do I check fit on my leads", "what does check fit cost"],
      text: [
        "On SPARK Pro each business lead with a website says whether it is a fit for what you sell: Strong fit, Maybe, Not a fit or Not checked. Every reason is a sentence or a link on the business's own website, never a guess. A free check runs on every new lead; homeowner leads get no verdict. The fit sits beside the score and does not change it.",
      ],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox. The Fit column sits right after Score; point at a pill for the reasons.",
        "Click a Fit chip (All, Strong fit, Maybe, Not a fit, Not checked) to see only those leads; each chip says how many. Click the Fit heading to put Strong fit first.",
        "To read more of a business's website, open its row menu (the dots) and click Check fit. It reads up to 3 more pages (About, Team, Careers) and answers your strong fit questions.",
        "To check several, tick their rows. The bar says how many you picked and about what Check fit costs in all (about half a cent a lead, at no charge to you); click Check fit. If today's limit is reached, the page says so.",
        "Click a row to open the lead. On Overview, Is it a fit? shows the verdict, Why (each reason with the page it came from), What their website shows, and Open the call with: one line to start the call, with Copy. Check again reads the website again.",
      ],
    },
    {
      heading: "Steps: write the strong fit questions for a lead search",
      asks: ["how do I tell IDA what a good lead is", "how do I write strong fit questions for a search", "how do I set deal breakers for leads"],
      steps: [
        "Open CRM & Marketing → Leads → Find leads (or open a saved search from the Saved Searches tab).",
        "Under Who is a good customer?, below your two ideal customer questions, find Strong fit questions (up to five).",
        "Click Ask IDA to suggest: IDA reads your own won deals, paid invoices and kinds of job (never another business's) and adds suggestions. Click Accept on the ones you want, or Edit or Remove them (Undo brings one back). Start from a preset fills in a ready set instead.",
        "Mark each question Must have, Nice to have or Deal-breaker, and click Add a question to write your own (five at most).",
        "In The question you close the call opener with, type the question you want to end your opening line with.",
        "Save the search (or Start Search). The questions are saved with it and used when you click Check fit on its leads. They label and sort your leads; nothing is left out because of them.",
      ],
    },
    {
      heading: "Steps: use the fit on your Call list",
      asks: ["what do I say when I call a lead", "how do I use the call opener", "how do I show only strong fit calls"],
      steps: [
        "Open CRM & Marketing → Outreach → Call list. A lead checked for fit shows its Fit beside the score.",
        "Under the phone number, Open the call with gives you one line to start the call, built from what their own website says.",
        "Pick a value in the Fit filter to see only those leads; it stays in the page address like the other filters.",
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
    {
      heading: "Steps: clear out cold leads and mark new leads as seen",
      asks: ["how do I get rid of leads nobody touched", "what does move cold leads do", "how do I clear the new leads message"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox. When new leads arrive, a pill says how many are new since your last visit. Click it (Mark as seen) and the count clears. An empty inbox says You haven't run a sweep yet: click Start a new B2B Lead Run to start one (the steps are under Start a lead run).",
        "A lead is cold when nobody has touched it for 90 days and it never became a contact. Nothing leaves the inbox on its own. When you see the banner, click Move cold leads.",
        "A box called Move cold leads out opens. Choose Move to Contacts to put them on a list called Cold leads (they use your contact plan), or Remove to take them out of the inbox and add nothing to Contacts. Click Close when you are done.",
      ],
    },
    {
      heading: "Steps: stop a company showing as a lead (suppress a domain)",
      asks: ["how do I never see a company again", "how do I block a domain from my leads", "how do I bring back a suppressed company"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox. To stop a company from ever showing again, open a lead's menu and click Suppress domain. Open the Suppressed Domains tab to see them, and click the X (Remove suppression) on a row to let that company show again.",
      ],
    },
    {
      heading: "Steps: make a sales territory",
      asks: ["how do I split my leads by area", "how do I set up a territory for a salesperson", "how do I assign leads by state"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox and click the Territories tab, then New territory. Give it a Name, a note on its Criteria, the states, cities or area codes it covers, and an Owner. Switch it Active.",
        "Territories sits beside the Suppressed Domains and Saved searches tabs.",
      ],
    },
    {
      heading: "Steps: reply to a lead by email or text",
      asks: ["how do I reply to a lead", "how do I text a lead from the inbox", "can I email a lead from here"],
      steps: [
        "To answer a lead, open it. Its chat panel has Send reply for email and Send text for a text message. Texts only go out once your phone number is approved.",
      ],
    },
  ],
};
