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
      asks: ["how do I find new leads", "start a lead search", "run a lead search"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox.",
        "Click New B2B Lead Run (top right). The New B2B Lead Search page opens.",
        "Under Business Categories, add one or more kinds of business (for example plumbing contractors). Each brings its search topics underneath; remove any you don't want.",
        "Under Search Mode, keep the one marked Default unless you know you want another.",
        "Under Location, pick the State, the Radius (miles) and the Cities. ZIP codes fill in from your cities by themselves.",
        "Under Volume & filters, set Max leads. The label shows how many you have left.",
        "Read the right side: what the search will use, the estimated time, and a note if the search looks too tight to fill.",
        "Optional: under Who is a good customer?, below your two ideal customer questions, Strong fit questions (up to five) says what a strong fit is for you. Click Ask IDA to suggest (IDA reads your own won deals, paid invoices and kinds of job, never another business's) and Accept, Edit or Remove each suggestion, or Start from a preset; mark each question Must have, Nice to have or Deal-breaker, or click Add a question to write your own. The last box is the question you close the call opener with. They are saved with the search and answered when you click Check fit; nothing is left out because of them.",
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
        "Cold emails are not going out to your new leads: open Settings (the gear) → SPARK → Senders. On the card Sending domain for Cold Emails the status must read Ready to send (a new domain can take up to 48 hours) and Sends left today across your mailboxes must be above 0. Under it, in Set up your Lead Journey, each email must be Published and Your Lead Journey must be on.",
        "The Sending domain for Cold Emails card has nothing to set up: it appears once your business has a Leads package. If it reads Something went wrong; we've been told, our team already has it and nothing was lost.",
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
    // 17 Nov 2026 (question bank from the screens): SparkLeadInboxPage.tsx, SparkLeadModal.tsx, SavedSearchesList.tsx,
    // SparkFindLeadsPage.tsx, LeadsBalancePanel.tsx, SparkLeadSourcesPage.tsx.
    {
      heading: "Steps: move a lead to your contacts, make a deal from it, or dismiss it",
      asks: ["how do I turn a lead into a contact", "how do I get rid of one lead", "how do I make a deal from a lead"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox and find the lead. Its menu (the dots at the right of the row) has every action; the same buttons are under Actions when you open the lead.",
        "Move to contacts moves them from your Lead Inbox to your contacts, and their lifecycle status comes with them. Only a contact can get your campaigns and journeys. A row that already moved reads In your contacts.",
        "Make a deal starts a deal for this person on your Sales pipeline. They stay in your Lead Inbox.",
        "Add to call list puts a call to them on your Call list, due today. Modify lifecycle changes their lifecycle status only.",
        "Dismiss takes the lead out of your inbox without blocking the business, and frees up inbox space. Suppress domain is the stronger one: it blocks that business from every future search and every send.",
        "Opening a business lead also lists everyone found there. Tick the people you want and click Move the business + selected to contacts, or move just one person.",
        "For several leads at once, tick their rows and use Move to contacts, Modify lifecycle or Add to call list in the bar above the list.",
      ],
    },
    {
      heading: "Steps: filter, sort and download your leads",
      asks: ["how do I export my leads to a spreadsheet", "how do I see only leads from one source", "how do I sort leads by score"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox. Type in Search business, domain, email to find one lead.",
        "Show narrows the list to All, Verified only or Failed verification. Source narrows it to one place your leads come from, Lifecycle status to one status, and Flagged for review to the leads your Lead Journey flagged.",
        "Click the Score heading to put the highest score first, the Fit heading for Strong fit first, or the Verified heading for verified first. Click again to go back to newest first.",
        "Click Export to download the leads you are looking at as a spreadsheet (CSV), with the filters above applied. With nothing matching it says Nothing to export yet.",
      ],
    },
    {
      heading: "Steps: see what a lead run cost and pay its invoice (Billing tab)",
      asks: ["where is the invoice for my lead run", "why are my leads locked", "how do I unlock my leads"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox and click the Billing tab. Each run has a row: Run, Date, Requested, Delivered, Included, Charged, Amount, Status and Invoice.",
        "With a SPARK Leads package a search uses the leads you have and is never charged. A run that has an invoice shows Paid or Payment due.",
        "Click PDF on a row to open or download that invoice for your records.",
        "Leads from a run whose invoice is unpaid read Locked: payment pending, with the email and phone hidden. Pay invoice on the run's row unlocks them. Paying moves real money, so that press is yours.",
      ],
    },
    {
      heading: "Steps: get more leads (a Leads package or one-time leads)",
      asks: ["how do I buy more leads", "how many leads do I have left", "how do I upgrade my leads package"],
      steps: [
        "Open CRM & Marketing → Leads → Find leads. With no Leads package the page says Find leads comes with a SPARK Leads package, with the lowest price a month and a button to see the plans.",
        "With a package, the New search tab shows Your leads on the right: how many you have left of your total, and where they come from.",
        "Searches use the leads you have and are never charged per search. When a search asks for more than you have, the panel says how many leads it is past what you have.",
        "Upgrade to (the next package, with its leads a month) moves you up a package. Buy one-time leads lets you type How many one-time leads (they are good for 12 months) and shows the total; Go to checkout opens the payment page and Not now closes it. Both move real money, so they are your press. Only a business admin sees them.",
        "To pick or change a package from your plan page instead, open Account menu (top right) → Business settings → Plan & Pricing and click Manage plan on the SPARK card: the Leads cards are Essentials, Growth and Authority.",
      ],
    },
    {
      heading: "Steps: change, save a copy of or delete a saved search (and Search profiles)",
      asks: ["how do I delete a saved search", "how do I change a saved lead search", "what are search profiles"],
      steps: [
        "Open CRM & Marketing → Leads → Lead Inbox and click the Saved Searches tab. A saved search remembers the categories, the search mode, the state, cities, radius and ZIP codes, and how many leads you want.",
        "Click a search to open it filled in. Change anything, then click Save to keep the changes or Save as new search to keep the original as it was.",
        "Run again runs it exactly as saved. Hide searches you ran without saving tidies the list.",
        "To delete one, click the delete button on its row (Delete this saved search) and confirm with Delete; Keep it backs out. The leads it already found stay in your Lead Inbox.",
        "Search profiles are on CRM & Marketing → Leads → Find leads, in the Search profiles tab: Create Profile takes a Profile name, Cities and Categories (each separated by commas).",
      ],
    },
    {
      heading: "Steps: connect or disconnect a lead source (Google Ads lead form)",
      asks: ["how do I get my google ads leads in here", "how do I disconnect a lead source", "how do I test that a lead source works"],
      steps: [
        "Open CRM & Marketing → Leads → Lead sources and find Intake: platforms you connect. A lead source is a platform that already collects inquiries for you. The Google Ads lead form connects today; the ones marked Coming cannot be connected yet.",
        "Click Connect on the platform and give it a Name you will recognize in your inbox (for example Spring tune-up lead form): every lead from it says it came from that name.",
        "Click Create and show me the key. Under Your webhook details, copy the Webhook URL and the Key into the platform now: the key is not shown again. Then click I have copied them. A source that arrives by email shows Your forwarding address instead.",
        "Click Send a sample lead to check it: a test lead lands in your Lead Inbox tagged test. Recent activity lists the last 50 deliveries and what happened to each (New lead, Existing contact or Already had it).",
        "Rotate key issues a new key; the old one stops working at once, so paste the new one into the platform.",
        "Disconnect stops new leads arriving from that platform. The leads you already have are untouched.",
        "Connecting a lead source is part of a SPARK Leads package. If the page says you have used all of your lead sources, disconnect one or move up a plan.",
      ],
    },
    {
      heading: "Steps: set up your phone line for calls on Lead sources",
      asks: ["how do I get calls to ring my cell", "what do callers hear if I miss the call", "how do I get a business phone number for leads"],
      steps: [
        "Open CRM & Marketing → Leads → Lead sources and find the phone card under Inbound: your own website. A phone line is an add-on: with none yet, click Ask for a number and we set one up.",
        "Once it reads Calls live, the card shows Your number and Texts this month.",
        "Under Ring this phone when somebody calls, type your mobile. Under What the caller hears if nobody answers, type your greeting (leave it blank and we use your business name). Click Save: calls to your number ring that phone from now on.",
        "Calls are working. Texting is still with the carrier means texts wait for the carrier to approve your number; we file that for you. The full phone page is Account menu (top right) → All settings → Phone & texting.",
        "Calls, voicemails and texts land in CRM & Marketing → Outreach → Conversations and in your Lead Inbox.",
      ],
    },
  ],
};
