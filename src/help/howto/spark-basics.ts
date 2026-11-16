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
    "settings.spark_usage",
  ],
  selfGuided: ["spark.spark_contacts", "spark.spark_campaigns", "settings.settings_plan_pricing", "settings.spark_usage"],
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
    "how do I change my spark plan",
    "how do I move to spark free",
  ],
  minutes: 7,
  updated: "2026-11-16",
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
        "Let it run for you. Open CRM & Marketing → Journeys → Journeys, the workflows that email, wait and add calls on their own.",
        "Work your leads and calls. Open CRM & Marketing → Leads → Lead Inbox, then CRM & Marketing → Outreach → Call list, then CRM & Marketing → Sales → Deals.",
        "See how it is going. Open CRM & Marketing → Insights → Overview.",
      ],
    },
    {
      heading: "Your plan: Free, or how much you send plus the features you want",
      text: [
        "SPARK is sold two ways. Free costs nothing and needs no card: 500 contacts and 1,000 emails a month, no texts and no inbox. On a paid plan you pick two things: how much you send (the slider), and which features you want (Standard, Pro or Business). Plan & Pricing shows each price before you pay.",
        "How much you send: the slider runs from 5k to 500k emails a month. Each stop also sets your contacts and your texts a month, and its own price. Moving the slider never changes your features.",
        "Which features: Standard is included with any stop on the slider. Pro and Business are each a flat monthly amount on top, for features only; they never change your contacts or emails. Texts send on Pro and Business; on Standard texting is an add-on you can add after sign-up.",
        "Free: contacts, lists and import, forms and QR codes, email campaigns and templates, opens and clicks tracked. Your emails go out from a shared IDA sender with a Sent with IDA line, and a reply goes straight to your own email address: Free has no Conversations inbox. Your own sending domain (it takes the line off) and Newsletter Studio are add-ons on Free. A Leads package (Essentials, Growth or Authority) also opens the Lead Inbox on Free, with its Suppressed Domains and Territories tabs, so you can accept, reject and assign the leads you buy.",
        "Standard adds your own sending domain, companies, custom fields, the customer lifecycle and merge, lead sources and visitor tracking, scheduled sends and deliverability, Newsletter Studio, the Conversations inbox for website chat, starter journeys and the reviews hub.",
        "Pro adds texting with texts in your inbox, segments, auto-tags and routing, landing pages, Email Studio and A/B tests, the full journey builder, workflows, tasks and webhooks, Sales (pipeline, deals, forecast, proposals, booking page and call list), the referral program, a Growth Strategist plan each month and audiences for your ads.",
        "Business adds the 360 view, the health score and scoring rules, journey approvals and alerts, unlimited pipelines, win/loss and manager approvals, the AI deal assistant, auto-assign and attribution, NPS surveys, more than one location and the SPARK agent.",
        "Leads are separate: three packages (Essentials, Growth and Authority), each a card that shows its leads a month and what comes with it. None is picked until you pick one, and the price updates as you do. They stop at your monthly number and are never charged past it.",
        "A business that already pays for SPARK keeps exactly what it has: the same amounts and the same price.",
      ],
    },
    {
      heading: "Pick SPARK when you sign up",
      steps: [
        "On the sign-up page, pick SPARK. The SPARK step shows Free first, then or pick a paid plan.",
        "For Free, click the Free card. The total says Free, and the button says Start SPARK Free: no card and no payment page. You set up your account next.",
        "For a paid plan, move the slider under 1. How much you send. The emails, contacts and texts under it change as you move it, and so does its price.",
        "Under 2. Which features, click Standard, Pro or Business. Each card lists what it includes. Monthly or Yearly at the top switches every price (Yearly saves 10%).",
        "Leads are optional: click a Leads card to add it, click another to switch, or Remove to take it off. The total at the bottom adds it as you click.",
        "Click Continue to payment. You see the full price on the payment page before anything is charged; this walkthrough never presses it.",
      ],
    },
    {
      heading: "Look at your plan, contacts and usage",
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing. The SPARK card shows your plan: Free, or your features and volume (for example Pro, 25k volume), what each part costs and the total a month, and this month's emails, contacts and texts against what your plan includes.",
        "On Free the card also says where replies go (your own email address) and that the inbox and texting come with a paid plan. See paid plans opens your SPARK plan page.",
        "Click Manage plan on the SPARK card. Live usage at the top shows this month's contacts, emails and texts; it resets on the 1st. Below it is the same picker as sign-up: Free, the slider and the three feature cards, with Your plan on the one you have.",
        "Move the slider or pick other features: the total shows Your new price and what you pay now. Save change opens the payment page for a new plan, or changes your plan and prorates the difference on your next bill. The Tour and Self Guided point at all of these and stop before changing anything.",
        "To move to Free, click the Free card, then Move to Free. Your paid plan runs to the end of the period you paid for, then SPARK moves to Free. You keep all your contacts; past Free's amounts, new sends and imports wait until you are under them or move up again.",
        "Payment method & invoices on the card opens your card and every invoice we sent you.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Every page has a Tour (it points at the main parts of the screen) and many have a Self Guided practice that pauses while you fill things in. Practice never sends an email to anyone.",
        "Fifty contacts you trust beat five thousand you don't. Keep the list clean and everything else works better.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: texts",
      steps: [
        "Texts go out only after the phone carrier approves your number. Open Account menu (top right) → All settings → Phone & texting: it says whether texting is still with the carrier (Calls are working. Texting is still with the carrier.) We file the registration for you.",
        "A person replied STOP: they are never texted again. That can't be switched off.",
        "Check the campaign's Recipients list has phone numbers, and that the text was sent or scheduled.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
