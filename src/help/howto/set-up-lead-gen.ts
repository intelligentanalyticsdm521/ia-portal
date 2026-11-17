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
//
// 17 Nov 2026: section 1 follows the new card (Brandon's approved mockup,
// knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html): the one
// "setting up" sentence is gone; the card shows five steps, who each waits on,
// Check again now, the support ticket and the reply confirmation emails; a
// Leads plan starts the setup and the owner confirms the mailbox names. Words
// checked against src/lib/sendingDomain.ts and SendingDomainCard.tsx, 17 Nov 2026.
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
    "why is my sending domain still setting up",
    "what is the warm up",
    "how many cold emails can I send a day",
    "what is the lead journey",
    "how do I turn on the lead journey",
    "how do I approve my cold emails",
    "how do I email new leads automatically",
    "how do new leads get on my call list",
  ],
  minutes: 12,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What it is",
      text: [
        "One walkthrough, five parts, in the order you set them up: 1 Create your cold email sender, 2 Approve your cold emails, 3 Approve your Lead Journey, 4 Your Call list, 5 Your first lead run and how to use it.",
        "Open it any time with Walk me through Lead Gen setup, in the Set up your Lead Journey section on Settings (the gear) → SPARK → Senders, or with Tour or Self Guided here. Jump to a section, at the top of each box, takes you straight to any part.",
        "The Self Guided walk never presses a button for you. OK, set up buys your sending domain, so that one is always your step.",
        "Leads sets this up for you. When you add a Leads package, your sending domain's setup starts by itself: the card says Your Leads plan includes this. We're setting it up for you. Two things stay yours: the names of your sending mailboxes, and one confirmation email per mailbox so replies reach you.",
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
        "When you are ready, click OK, set up (it shows the domain's name). That buys the domain and makes its mailboxes: real money moves, so it is your step, never the walkthrough's. If your Leads plan started the setup for you, there is no OK, set up: check the names under Your sending mailboxes (change any of them) and press OK, use these names once. Your mailboxes are made with the names you confirm.",
        "The card now shows five steps, each one marked done, being worked on, waiting or a problem: Sending domain registered, Email records set, Email turned on for the domain, Sending mailboxes made, and Replies forwarded to your inbox. The line beside your domain's name says which step it is on, for example Setting up: step 3 of 5. Waiting on our team, not on you.",
        "Steps 1, 2 and 4 are automatic and checked every 10 minutes. Step 3 is done by our team by hand and usually takes 1 business day; the card says Waiting on our team and since when. You do not need to do anything while it says that.",
        "Check again now (Try again now when a step didn't work) checks your setup right away instead of waiting for the next 10 minutes. It never buys anything. Last checked says when it was last looked at. You can press it once a minute.",
        "If a step takes longer than it should, the card says This is taking longer than it should and shows the support ticket we opened for you, with its number. See the ticket opens it. You don't need to do anything; our team has it.",
        "When the card reads Ready to send. One thing left for you, look in the inbox it names: there is one confirmation email for each sending mailbox. Click the link in each so replies reach you. Until then replies stay in the sending mailbox. Can't find them? Press Send them again. Confirmed so far counts the ones you have clicked.",
        "Then it reads Ready to send, with the day it was set up and where replies go.",
        "Each new mailbox warms up: 20 cold emails on its first day, then 5 more each day, up to 50 a day. Sends left today across your mailboxes is what you can still send today.",
      ],
    },
    {
      heading: "Why is my sending domain still setting up?",
      text: [
        "Look at the card on Settings (the gear) → SPARK → Senders. The line beside your domain's name says which of the five steps it is on and who it waits on.",
        "Waiting on our team, not on you: our team turns email on for your domain by hand. It usually takes 1 business day. Past that, a support ticket opens by itself and the card shows its number.",
        "Waiting on you: either your sending mailbox names are not confirmed yet (press OK, use these names), or the confirmation emails in your inbox are not clicked yet (press Send them again if you can't find them).",
        "Step didn't work yet. We're retrying: the system tries again every 10 minutes and tells you how many times it has tried. Try again now tries at once. If it is still not done 2 hours after it started, a support ticket opens for you.",
        "Setup stopped: we could not finish the domain and our team will contact you. The card shows the ticket. Nothing more was charged, and the card will not offer a second domain.",
        "We can't read your sending domain's status right now: nothing is lost and nothing was bought. Press Check again in a minute.",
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
  ],
};
