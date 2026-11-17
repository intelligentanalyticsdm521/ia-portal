import type { HelpTopic } from "./types";

// Set up Lead Gen (1 Nov 2026): ONE topic for the one walkthrough
// (journeys/leadgenSetupJourney.ts), in place of Cold email setup, The Lead
// Journey and The Call list (their words are reused here; their old ids open
// this topic on their own section, help/topics.ts MERGED_TOPICS). Brandon,
// 1 Nov 2026: "It should just be 1 tour/walkthrough that has the sections that
// they can jump to."
//
// Words checked against src/components/spark/SendingDomainCard.tsx,
// src/components/spark/LeadJourneyWalkthrough.tsx, src/lib/coldLeadJourney.ts,
// src/lib/callList.ts, src/pages/spark/SparkCallListPage.tsx,
// src/pages/spark/SparkLeadInboxPage.tsx and src/components/SubNav.tsx, 1 Nov 2026.
export const TOPIC: HelpTopic = {
  id: "set-up-lead-gen",
  group: "spark",
  title: "Set up Lead Gen: your cold email sender, your emails, your Lead Journey, your Call list and your first lead run",
  short: "Set up Lead Gen",
  answer:
    "Set up Lead Gen is one walkthrough in five parts: your cold email sender, your cold emails, your Lead Journey, your Call list and your first lead run. It starts on {path}, on the Sending domain for Cold Emails card and the Set up your Lead Journey section under it; Walk me through Lead Gen setup there opens it, and Jump to a section takes you to any part.",
  learn: "To learn how to set it up:",
  path: ["Settings (the gear)", "SPARK", "Senders"],
  open: { label: "Open Senders", route: "/app/services/spark_senders" },
  tour: [
    "leadgen.cold_sender", "leadgen.cold_emails", "leadgen.lead_journey", "leadgen.journey_home",
    "leadgen.call_list", "leadgen.call_list_page", "leadgen.first_run", "leadgen.lead_inbox",
  ],
  selfGuided: [
    "leadgen.cold_sender", "leadgen.cold_emails", "leadgen.lead_journey", "leadgen.journey_home",
    "leadgen.call_list", "leadgen.call_list_page", "leadgen.first_run", "leadgen.lead_inbox",
  ],
  asks: [
    "how do I set up lead gen",
    "walk me through lead gen setup",
    "how do I set up my lead runs",
    "how do I set up cold email",
    "how do I set up a sending domain for cold emails",
    "how do I set up mailboxes",
    "what is the warm up",
    "how many cold emails can I send a day",
    "what is the lead journey",
    "how do I turn on the lead journey",
    "how do I approve my cold emails",
    "how do I email new leads automatically",
    "cold email sequence",
    "how do new leads get on my call list",
  ],
  minutes: 12,
  updated: "2026-11-01",
  sections: [
    {
      heading: "What it is",
      text: [
        "One walkthrough, five parts, in the order you set them up: 1 Create your cold email sender, 2 Approve your cold emails, 3 Approve your Lead Journey, 4 Your Call list, 5 Your first lead run and how to use it.",
        "Open it any time with Walk me through Lead Gen setup, in the Set up your Lead Journey section on Settings (the gear) → SPARK → Senders, or with Tour or Self Guided here. Jump to a section, at the top of each box, takes you straight to any part.",
        "The Self Guided walk never presses a button for you. OK, set up buys your sending domain, so that one is always your step.",
      ],
    },
    {
      heading: "1. Create your cold email sender",
      text: [
        "Sending lots of first emails to people who don't know you yet is cold email. If it went out from your everyday address, a few spam complaints could hurt the email you send your customers. So cold emails go out from a separate domain (a name close to your business's) with its own sending mailboxes. Replies come to your inbox. The card appears once your business has a Leads package.",
      ],
      steps: [
        "Open Settings (the gear) → SPARK → Senders. The page is called Sender setup.",
        "Find the card Sending domain for Cold Emails. If it isn't set up yet, it finds a domain for you and shows it under We'll set up.",
        "Under Your sending mailboxes (change any of them), check the names before the @. Click one and type to change it.",
        "Rather choose the name yourself? Click Pick your own sending domain, type a name and click Search. Use this one shows its monthly price and adds that charge to your plan, so press it only when you mean to.",
        "When you are ready, click OK, set up (it shows the domain's name). That buys the domain and makes its mailboxes: real money moves, so it is your step, never the walkthrough's.",
        "Wait while it is set up; there is nothing to do on your side. The status reads: Success! We're setting up your new domain and mailboxes. This can take up to 48 hours. Then it reads Ready to send.",
        "Each new mailbox warms up: 20 cold emails on its first day, then 5 more each day, up to 50 a day. Sends left today across your mailboxes is what you can still send today.",
      ],
    },
    {
      heading: "2. Approve your cold emails",
      steps: [
        "Under the card is Set up your Lead Journey. When the page opens we make your three journey emails, as drafts, and your Lead Journey, switched off, for you; nothing is sent. You can review them before your sending domain is ready. (If you see Set up my Lead Journey, press it.)",
        "Step 1, Review your emails, lists Email 1, Email 2A and Email 2B. Each lead gets two: Email 1, then a week later Email 2A (to people who opened or clicked) or Email 2B (to the rest, with a new subject).",
        "Read each one, then press Publish (it is Ready to send), Edit (opens it in the email editor) or Save & decide later (it stays a draft, and a draft is never sent).",
      ],
    },
    {
      heading: "3. Approve your Lead Journey",
      text: [
        "Each lead gets two emails over four weeks. Email 1 on day 0, on a send day (Tuesday to Thursday at 9:00 AM your time unless you change it). Email 2A or 2B on day 7, the same weekday and time. The Call list checks on days 2, 9, 14, 21 and 28. On day 28, anyone who never opened or clicked is flagged for review in your Lead Inbox: never emailed again by the journey, never removed for you.",
        "Someone leaves the journey the moment they reply, unsubscribe, bounce, book, or become a customer.",
      ],
      steps: [
        "Open step 2, Your Lead Journey (the one we made for you). It reads your journey back day by day.",
        "If it says a reply stops the emails only once reply watch is on, press Turn on.",
        "Press Publish to approve it and turn it on (if something is missing it lists what to fix), Edit to open it in the journey builder, or Save & decide later to leave it off. Publish turns on once your sending domain is ready.",
        "Afterward it lives on CRM & Marketing → Journeys → Journeys, Active or Paused. Open it to change its days, time or emails, or to add your own third email; changes to one that is on stay a draft until you press Apply changes.",
      ],
    },
    {
      heading: "4. Your Call list",
      text: [
        "Your Lead Journey puts the people worth a phone call on your Call list, hottest first: on day 2, anyone who opened or clicked Email 1 and has not booked; on days 9, 14, 21 and 28, anyone who opened or clicked either email and is not on the list already. You can add anyone yourself with Add to call list in the Lead Inbox.",
      ],
      steps: [
        "Open step 3, Your Call list, and press Open your Call list (or Got it). It is CRM & Marketing → Outreach → Call list.",
        "Read Why now and the latest note, then click the phone number to call. Click the row to open the person and add a note while you talk.",
        "After the call, press how it went: Called (the call is done), Left a message (it stays on your list), Call later (try again in two days), Not interested (the call is done) or Booked (their lifecycle status moves forward and the call is done). Booked and Not interested also take them out of the journey.",
        "To narrow the list, pick a Workflow, Source or saved search, Score, Lifecycle status, Due, Priority or Tag; Sort by changes the order.",
        "On SPARK Pro, a lead checked for fit shows Strong fit, Maybe, Not a fit or Not checked beside its score, and Open the call with under the phone number gives you a line to start the call. The Fit filter shows only the leads with that fit.",
      ],
    },
    {
      heading: "5. Your first lead run and how to use it",
      steps: [
        "Open step 4, Your first leads run. A run takes your new leads that were never emailed, as many as your cold mailboxes can send today, and starts each one on the journey: Email 1 goes to them in this run.",
        "Press Run it now, or Not now to wait for the next send day. Run it now opens once your Lead Journey is published.",
        "Open CRM & Marketing → Leads → Lead Inbox. Each lead is scored hot, warm or cold; point at the score for the reason.",
        "A row's menu (the dots) has Move to contacts, Make a deal, Add to call list and Modify lifecycle. Tick several rows for the same buttons in a bar.",
        "Flagged for review shows only the leads your journey flagged on day 28. You decide what to do with each one.",
        "New B2B Lead Run starts a new search; the Saved Searches tab keeps the ones you saved, ready to run again.",
      ],
    },
    // 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER): read from SendingDomainCard.tsx, lib/sendingDomain.ts,
    // LeadJourneyWalkthrough.tsx, SparkSenderDomainsPage.tsx and pages/settings/SenderDomainPage.tsx.
    {
      heading: "Steps: use a domain you already own for cold email (what exists today)",
      asks: ["how do I connect a cold sending domain I already own", "can I use my own domain for cold email", "bring my own domain for cold emails"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders and find the card Sending domain for Cold Emails.",
        "A domain you already own cannot be connected as your cold sending domain. The card has no box for a domain you own and no records to add: cold emails always go out from a separate, new domain that is set up for you through this card, never from your everyday address.",
        "To choose the name yourself, click Pick your own sending domain, type a name (for example acmeplumbing) and click Search. It only lists .com and .net names that are free to use, so a name that is already registered, yours included, is not offered. If nothing comes up it says Nothing available with that name. Try another one.",
        "Use this one shows its monthly price and adds that charge to your plan as soon as you press it. Real money moves, so press it only when you mean to.",
        "The domain you already own is for your normal marketing email (campaigns, newsletters and journeys). Verify it under Account menu (top right) → Business settings → Email Sender Domain, or click Add sender on the Senders page and pick Send from my own business email.",
        "Your website's own domain is a third thing. It lives in Digital Presence → Hosting → Domain & DNS.",
      ],
    },
    {
      heading: "Which is which: cold sending domain, Email Sender Domain, website domain and mailboxes",
      asks: ["what is the difference between the sending domain and the sender domain", "which domain do my emails come from", "is the cold email domain the same as my website domain"],
      steps: [
        "Cold sending domain: a separate, new domain with its own sending mailboxes, used only for the first emails your Lead Journey sends to new leads. Set it up in Settings (the gear) → SPARK → Senders, on the card Sending domain for Cold Emails. You do not add any records for it.",
        "Email Sender Domain: your own business domain, proved with 4 DNS records, so your normal emails (campaigns, newsletters, journeys) show your name in the From line. Add and verify it in Account menu (top right) → Business settings → Email Sender Domain.",
        "Your sending addresses: the From address a campaign goes out as, with its reply address and the name people see. Add one with Add sender in Settings (the gear) → SPARK → Senders, lower on the same page as the cold email card.",
        "Website domain: the address people type to reach your website. It lives in Digital Presence → Hosting → Domain & DNS.",
        "Business mailboxes: real inboxes on your own domain, like info@ your domain, that you read mail in. Make them in Digital Presence → Hosting → Mailboxes. The sending mailboxes on the cold email card are not these: they only send your cold emails, and replies come to your inbox.",
        "Cold leads are something else again: leads nobody has touched for 90 days, cleared out in CRM & Marketing → Leads → Lead Inbox with Move cold leads.",
      ],
    },
    {
      heading: "Steps: see your sending mailboxes, the warm-up and your sends left today",
      asks: ["how many cold emails can I still send today", "where are my sending mailboxes", "how long does the warm up take"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders and find the card Sending domain for Cold Emails. Its top right corner names your Leads plan and how many sending mailboxes it comes with.",
        "Once it is set up, the card shows your sending domain's name with its status beside it: Success! We're setting up your new domain and mailboxes. This can take up to 48 hours, then Ready to send. Something went wrong; we've been told means our team already has it.",
        "Sends left today across your mailboxes is how many cold emails can still go out today, all your mailboxes added together.",
        "Under it, each sending mailbox has its own row: its address, and its day, for example Day 2 of warming up: 3 of 25 sent today. A mailbox that has finished warming up reads like 8 of 50 sent today. Paused means that mailbox is not sending.",
        "The warm-up runs by itself: a new mailbox sends 20 cold emails on its first day, then 5 more each day, up to 50 a day. The card has no switch to turn it off or speed it up.",
        "A lead run starts only as many new leads as your mailboxes can still send today; the rest wait for the next send day.",
        "Replies to a cold email come to your inbox, not to the sending mailbox.",
      ],
    },
    {
      heading: "Steps: change or remove your cold sending domain or a sending mailbox (what exists today)",
      asks: ["how do I change my cold sending domain", "how do I rename a sending mailbox", "how do I cancel my cold email domain"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders and find the card Sending domain for Cold Emails.",
        "Before it is set up you can change everything. Under Your sending mailboxes (change any of them), click a name and type the part before the @ (letters, numbers, dots, dashes and underscores). For another domain name, click Pick your own sending domain and Search.",
        "After you press OK, set up, the card only shows the domain and its mailboxes. There is no Change, Remove or Add button on it, and Pick your own sending domain is gone: the domain cannot be swapped, and a mailbox cannot be renamed, added or deleted from the screen.",
        "How many sending mailboxes you get comes with your Leads package, named at the top right of the card.",
        "To have the domain or a mailbox changed or stopped, ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer. Our team does it for you.",
      ],
    },
    {
      heading: "Steps: switch your Lead Journey off, or change its emails, days and time",
      asks: ["how do I stop the cold emails going out", "how do I pause my lead journey", "how do I edit email 1 of my lead journey"],
      steps: [
        "Open Settings (the gear) → SPARK → Senders. Under the cold email card is Set up your Lead Journey. When the journey is on it reads Your Lead Journey is on. To switch it off or change it, use Edit.",
        "Click Edit on Your Lead Journey. It opens in the journey builder: press Pause to stop it sending, or Switch on to start it again. Change its days, time or steps there; changes to a journey that is on stay a draft until you press Apply changes.",
        "The same journey is listed on CRM & Marketing → Journeys → Journeys, marked Active or Paused. Click its row to open it.",
        "To change the words of Email 1, Email 2A or Email 2B, open Review your emails in Set up your Lead Journey and click Edit on the email. Publish makes it Ready to send; Save & decide later keeps it a draft, and a draft is never sent.",
        "A person leaves the journey by themselves the moment they reply, unsubscribe, bounce, book or become a customer.",
      ],
    },
  ],
};
