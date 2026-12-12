// leadgenSetupJourney.ts - Set up Lead Gen: five sections of the CRM & Marketing
// walkthrough (Brandon, 1 Nov 2026: "this is supposed to walk the user through
// setting up their lead runs ... It should just be 1 tour/walkthrough that has
// the sections that they can jump to"). Scope
// SCOPE_DEFAULT_COLD_LEAD_JOURNEY_2026-10-28 (D9 + Part 2).
//
// Later the same day: "This Lead walkthrough or agent walkthroughs should just be
// that": Help lists each rail group's walkthrough with its sections, so these are
// no longer their own journey. sparkJourney.ts puts LEADGEN_STEPS right after the
// Sales section (Lead Inbox, Call list); the step ids (leadgen.*) stay the same, so
// Ask ARGUS, the Set up Lead Gen How To and the old Help ids still find them.
//
//   1 Create your cold email sender      Settings (the gear) > SPARK > Senders, the Cold Emails card
//   2 Approve your cold emails           Set up your Lead Journey (made for them), step 1 Review your emails
//   3 Approve your Lead Journey          step 2 Your Lead Journey; then Journeys > Journeys
//   4 Your Call list                     step 3; then Outreach > Call list
//   5 Your first lead run and how to use it   step 4; then Leads > Lead Inbox
//
// Words checked against src/components/spark/SendingDomainCard.tsx,
// src/components/spark/LeadJourneyWalkthrough.tsx, src/lib/coldLeadJourney.ts
// (WALK_STEPS, CALL_LIST_WHEN), src/lib/callList.ts (CALL_OUTCOMES),
// src/pages/spark/SparkCallListPage.tsx, src/pages/spark/SparkLeadInboxPage.tsx
// and src/components/SubNav.tsx, 1 Nov 2026.
//
// SAFETY: no step presses anything for the person. OK, set up buys the domain
// (real money), so the Self Guided stops there and says pressing it is their
// step (test/leadgen-setup-journey.test.mjs: no click step on it). Publish,
// Turn on and Run it now are the person's own decisions; each step says what the
// button does and waits for Next.
//
// The launch places: Walk me through Lead Gen setup in the Set up your Lead
// Journey section's header (LeadJourneyWalkthrough.tsx: the CRM & Marketing
// walkthrough opened on Create your cold email sender), Help > CRM & Marketing >
// each section's Jump to, and the Set up Lead Gen How To (help/howto/set-up-lead-gen.ts).
import type { JourneyStep } from "./types";

const SENDERS = "/app/services/spark_senders";
const JOURNEYS = "/app/services/spark_journey_builder";
const CALL_LIST = "/app/services/spark_call_list";
const LEAD_INBOX = "/app/services/spark_lead_inbox";

/** The section names, in order (the "Jump to a section" list). */
export const LEADGEN_SECTIONS = [
  "Create your cold email sender",
  "Approve your cold emails",
  "Approve your Lead Journey",
  "Your Call list",
  "Your first lead run and how to use it",
] as const;

const [S1, S2, S3, S4, S5] = LEADGEN_SECTIONS;

const SECTION = '[data-tour="lead-journey-walkthrough"]';
const CARD = '[data-tour="sending-domain-card"]';
// 2 Nov 2026 (Brandon's Lead Gen walk, steps 8-9): the emails and the journey are made for the
// business when the box opens, before the domain is ready, and each stop below opens its step's
// row itself (LeadJourneyWalkthrough listens for "ia:tour-target"), so no stop asks for a click on a row.
const NOT_READY = "We make your emails and your Lead Journey when this page opens. If you see Set up my Lead Journey instead, press it. Your Lead Journey turns on once your sending domain is ready.";

/** The five sections' steps, in order (sparkJourney.ts places them). */
export const LEADGEN_STEPS: JourneyStep[] = [
  // ── 1. Create your cold email sender ──────────────────────────────────────
  {
    id: "leadgen.cold_sender",
    label: "Your cold email sender",
    sectionLabel: S1,
    route: SENDERS,
    keywords: ["set up lead gen", "cold email", "cold email sender", "sending domain for cold emails", "cold mailboxes"],
    explain: {
      title: "Set up Lead Gen: start with your cold email sender",
      body: "This walkthrough sets up your lead runs in five parts: your cold email sender, your cold emails, your Lead Journey, your Call list, and your first lead run. Cold emails go out from a separate domain and its own mailboxes, never from your everyday address, so a few spam complaints can never hurt the email you send your customers. Replies still come to your inbox.",
      targetSelector: CARD,
      placement: "bottom",
    },
    onPage: [
      {
        title: "Your sending mailboxes",
        body: "Before it is set up, the card finds a domain close to your business's name and shows it under We'll set up. Under it are your sending mailboxes, suggested from your name. Change any name before the @ if you like. If your Leads plan started the setup for you, the same names show with OK, use these names: your mailboxes are made with the names you confirm.",
        targetSelector: `[data-tour="sending-domain-mailboxes"], ${CARD}`,
        placement: "bottom",
        whenMissing: "These show until your mailbox names are confirmed. Yours are, so the card shows its steps or its mailboxes instead.",
      },
      {
        title: "OK, set up buys the domain",
        body: "OK, set up (with the domain's name) buys that domain for your business and makes its mailboxes. Real money moves when you press it, so press it only when you mean to. Your emails and your Lead Journey are already made below for you to review; they send only once the domain is ready.",
        targetSelector: `[data-tour="sending-domain-ok"], ${CARD}`,
        placement: "top",
        whenMissing: "OK, set up shows while the domain is not set up yet. When your Leads plan starts the setup for you, there is no OK, set up to press.",
      },
      {
        title: "Or pick your own name",
        body: "Pick your own sending domain opens a search: type a name and press Search to see .com and .net names that are free. Searching is safe. Use this one buys that name and adds a monthly charge.",
        targetSelector: `[data-tour="sending-domain-pick"], ${CARD}`,
        placement: "top",
        whenMissing: "Pick your own sending domain shows while the domain is not set up yet.",
      },
      {
        title: "While it is set up: five steps",
        body: "Once a domain exists the card shows five steps, each marked done, being worked on, waiting or a problem: Sending domain registered, Email records set, Email turned on for the domain, Sending mailboxes made, and Replies forwarded to your inbox. A waiting step says who it waits on: our team, or you. Our team turns email on by hand, usually within 1 business day. The last step is yours: one confirmation email per mailbox, with Send them again if you can't find them.",
        targetSelector: `[data-tour="sending-domain-steps"], [data-tour="sending-domain-ready"], ${CARD}`,
        placement: "bottom",
        whenMissing: "The steps show while your domain is being set up. Yours is finished, so the card says Ready to send.",
      },
      {
        title: "Check again now, and the ticket",
        body: "Check again now (Try again now when a step didn't work) checks your setup right away instead of waiting for the next 10 minutes; it never buys anything. If a step takes longer than it should, the card says so and shows the support ticket we opened for you, with See the ticket. You don't need to do anything.",
        targetSelector: `[data-tour="sending-domain-retry"], [data-tour="sending-domain-ready"], ${CARD}`,
        placement: "top",
        whenMissing: "Check again now shows while a step is waiting or didn't work.",
      },
      {
        title: "Once it is ready: the warm-up",
        body: "The card then reads Ready to send, with the day it was set up and where replies go, Sends left today across your mailboxes, and each mailbox's day. A new mailbox warms up: 20 cold emails on its first day, then 5 more each day, up to 50 a day.",
        targetSelector: `[data-tour="sending-domain-ready"], ${CARD}`,
        placement: "bottom",
        whenMissing: "This shows once your domain is set up.",
      },
    ],
    doIt: [
      {
        targetSelector: CARD,
        advance: "next",
        waitForMs: 6000,
        title: "Sending domain for Cold Emails",
        body: "This card sets up your cold email sender. We go through it together and stop before anything is bought. (No card? It appears once your business has a Leads package.)",
        placement: "bottom",
      },
      {
        targetSelector: `[data-tour="sending-domain-mailboxes"], [data-tour="sending-domain-ready"], ${CARD}`,
        advance: "next",
        waitForMs: 4000,
        title: "Name your mailboxes",
        body: "These are the mailbox names we suggest, before the @. Click one and type to change it if you like; nothing is saved until you press OK. If your Leads plan started the setup, the button under them reads OK, use these names: press it yourself once the names look right, and your mailboxes are made with them. Press Next to read on.",
        placement: "bottom",
        whenMissing: "Your mailbox names are already confirmed.",
      },
      {
        targetSelector: `[data-tour="sending-domain-ok"], ${CARD}`,
        advance: "next",
        title: "Pressing OK is your step",
        body: "OK, set up buys the domain and makes the mailboxes, so this walkthrough never presses it for you. Press it yourself when you are ready to send cold emails. Next we review the emails and the Lead Journey we made for you; press Next to read on.",
        placement: "top",
        whenMissing: "There is no OK, set up here: your domain is already being set up (your Leads plan starts it for you) or is ready, so there is nothing to buy.",
      },
      {
        targetSelector: `[data-tour="sending-domain-pick"], ${CARD}`,
        advance: "next",
        title: "Or pick your own name",
        body: "Pick your own sending domain opens a search. Searching is safe; Use this one buys the name and adds a monthly charge.",
        placement: "top",
        whenMissing: "Pick your own sending domain shows while the domain is not set up yet.",
      },
      {
        targetSelector: `[data-tour="sending-domain-steps"], [data-tour="sending-domain-ready"], ${CARD}`,
        advance: "next",
        title: "Where your setup is",
        body: "Read the line beside your domain's name: it says which of the five steps the setup is on and who it waits on. Waiting on our team means there is nothing for you to do. Waiting on you means your mailbox names, or the confirmation emails in your inbox (one per mailbox; Send them again if you can't find them).",
        placement: "bottom",
        whenMissing: "The steps show while your domain is being set up. Yours is finished or not started yet.",
      },
      {
        targetSelector: `[data-tour="sending-domain-retry"], [data-tour="sending-domain-ready"], ${CARD}`,
        advance: "next",
        title: "Check again now is safe",
        body: "Check again now checks your setup right away; it never buys anything, so you can press it yourself (once a minute). If a step is stuck, the card shows the support ticket we opened for you and See the ticket.",
        placement: "top",
        whenMissing: "Check again now shows while a step is waiting or didn't work.",
      },
      {
        targetSelector: `[data-tour="sending-domain-ready"], ${CARD}`,
        advance: "next",
        title: "The warm-up",
        body: "Once it is set up, the card reads Ready to send, with Sends left today and each mailbox's warm-up: 20 on the first day, 5 more each day, up to 50 a day.",
        placement: "bottom",
        whenMissing: "This shows once your domain is set up.",
      },
    ],
  },

  // ── 2. Approve your cold emails ────────────────────────────────────────────
  {
    id: "leadgen.cold_emails",
    label: "Review your emails",
    sectionLabel: S2,
    route: SENDERS,
    keywords: ["approve my cold emails", "review my lead emails", "set up my lead journey", "email 1 email 2a email 2b"],
    explain: {
      title: "Set up your Lead Journey: made for you",
      body: "Right under the Cold Emails card. We already made your three journey emails, as drafts, and your Lead Journey, switched off, so you can read them first and approve them. Nothing is sent. The four steps are here: 1 Review your emails, 2 Your Lead Journey, 3 Your Call list, 4 Your first leads run.",
      targetSelector: `${SECTION}, ${CARD}`,
      placement: "top",
    },
    onPage: [
      {
        title: "Step 1: Review your emails",
        body: "We made these three emails for you, as drafts. Each lead gets two: Email 1, then a week later Email 2A (to people who opened or clicked Email 1) or Email 2B (to people who did not, with a new subject). Read each one: its name, its subject and when it goes.",
        targetSelector: `[data-tour="leadjourney-emails"], [data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: NOT_READY,
      },
      {
        title: "Publish, Edit or Save & decide later",
        body: "To approve an email, press Publish on it: it is Ready to send, and your Lead Journey sends only Ready emails. Edit opens it in the email editor so you can read all of it and change the words. Save & decide later keeps it a draft, and a draft is never sent. You can approve them before your sending domain is ready.",
        targetSelector: `[data-tour="leadjourney-emails"], [data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: NOT_READY,
      },
    ],
    doIt: [
      {
        targetSelector: `[data-tour="leadjourney-step-emails"], [data-tour="leadjourney-setup"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 4000,
        title: "Made for you",
        body: "We made your three emails, as drafts, and your Lead Journey, switched off, when this page opened. Nothing is sent. (If you see Set up my Lead Journey instead, press it.) Press Next to review the emails.",
        placement: "top",
        whenMissing: NOT_READY,
      },
      {
        targetSelector: `[data-tour="leadjourney-emails"], [data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 3000,
        title: "Approve your emails",
        body: "Step 1 lists Email 1, Email 2A and Email 2B. Read each one, then approve it with Publish if it is right (it is Ready to send), Edit to read all of it or change it, or Save & decide later to keep it a draft. Press Next when you have decided.",
        placement: "bottom",
        whenMissing: NOT_READY,
      },
    ],
  },

  // ── 3. Approve your Lead Journey ───────────────────────────────────────────
  {
    id: "leadgen.lead_journey",
    label: "Your Lead Journey",
    sectionLabel: S3,
    route: SENDERS,
    keywords: ["lead journey", "approve my lead journey", "turn on my lead journey", "reply watch"],
    explain: {
      title: "Step 2: Your Lead Journey, made for you",
      body: "We made your Lead Journey for you, switched off, for you to read and approve. Each lead gets two emails over four weeks. Email 1 goes on day 0, on a send day (Tuesday to Thursday at 9:00 AM unless you change it). On day 7, the same weekday and time, Email 2A goes to people who opened or clicked and Email 2B to the rest. The Call list checks on days 2, 9, 14, 21 and 28. On day 28, anyone who never opened or clicked is flagged for review in your Lead Inbox.",
      targetSelector: `[data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
      placement: "bottom",
      whenMissing: NOT_READY,
    },
    onPage: [
      {
        title: "Your journey, read from what is saved",
        body: "Step 2 reads your journey back day by day, from the journey itself. Someone leaves it the moment they reply, unsubscribe, bounce, book, or become a customer.",
        targetSelector: `[data-walk="journey-words"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: NOT_READY,
      },
      {
        title: "Reply watch: Turn on",
        body: "A reply stops the emails only once reply watch is on for your cold mailboxes. Turn on switches it on.",
        targetSelector: `[data-walk="reply-watch"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: "Reply watch shows here while it is off. Yours is on, or it is set up with your sending domain.",
      },
      {
        title: "Publish, Edit or Save & decide later",
        body: "To approve it, press Publish: it turns your Lead Journey on; if something is missing it lists what to fix. Publish turns on once your sending domain is ready. Edit opens it in the journey builder. Save & decide later leaves it off. Nothing goes to your leads until you press Publish.",
        targetSelector: `[data-tour="leadjourney-journey-actions"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        placement: "top",
        whenMissing: NOT_READY,
      },
    ],
    doIt: [
      {
        targetSelector: `[data-walk="journey-words"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 3000,
        title: "Read your Lead Journey",
        body: "This is the Lead Journey we made for you, read back day by day: two emails over four weeks, then the Call list checks. Press Next.",
        placement: "bottom",
        whenMissing: NOT_READY,
      },
      {
        targetSelector: `[data-walk="reply-watch"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        advance: "next",
        title: "Reply watch",
        body: "If you see Turn on, pressing it lets a reply stop the emails. Your choice; press Next when you have decided.",
        placement: "bottom",
        whenMissing: "Reply watch is already on, or it is set up with your sending domain.",
      },
      {
        targetSelector: `[data-tour="leadjourney-journey-actions"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        advance: "next",
        title: "Approve it: Publish",
        body: "When you are happy, approve it with Publish: it turns your Lead Journey on. Until your sending domain is ready, Publish waits and says so; Save & decide later leaves it off for now. Edit opens the journey builder. Press Next when you have decided.",
        placement: "top",
        whenMissing: NOT_READY,
      },
    ],
  },
  {
    id: "leadgen.journey_home",
    label: "Where your journey lives",
    sectionLabel: S3,
    route: JOURNEYS,
    keywords: ["where is my lead journey", "change my lead journey"],
    explain: {
      title: "Afterward: CRM & Marketing > Journeys > Journeys",
      body: "Your Lead Journey lives on Journeys with your other workflows, Active or Paused. Open it to change its days, its time or its emails, or to add your own third email. Changing one that is on keeps your changes as a draft until you press Apply changes.",
      // D-TOUR768-CRM-STOP117 (29 Nov 2026): the Lead Journey's own row, not the first row.
      targetSelector: `[data-flow-lead], [data-flow-row], [data-flows-new], a[href='${JOURNEYS}']`,
      placement: "bottom",
      whenMissing: "Your Lead Journey is not on Journeys yet. It is listed here once Lead Gen setup has made it.",
    },
    doIt: [
      {
        targetSelector: `[data-flow-row], [data-flows-new]`,
        advance: "next",
        waitForMs: 4000,
        title: "Your journeys",
        body: "Each row is a workflow, Active or Paused. Your Lead Journey is one of them; click it any time to open it in the builder. For now, press Next.",
        placement: "bottom",
      },
    ],
  },

  // ── 4. Your Call list ──────────────────────────────────────────────────────
  {
    id: "leadgen.call_list",
    label: "Your Call list",
    sectionLabel: S4,
    route: SENDERS,
    keywords: ["call list", "who lands on my call list", "lead journey call list"],
    explain: {
      title: "Step 3: Your Call list",
      body: "Your Lead Journey puts the people worth a phone call on your Call list, hottest first: on day 2, anyone who opened or clicked Email 1 and has not booked; on days 9, 14, 21 and 28, anyone who opened or clicked either email and is not on the list already.",
      targetSelector: `[data-tour="leadjourney-step-call_list"], ${SECTION}, ${CARD}`,
      placement: "bottom",
      whenMissing: NOT_READY,
    },
    doIt: [
      {
        targetSelector: `[data-tour="leadjourney-step-call_list"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 3000,
        title: "Step 3: Your Call list",
        body: "Read who lands on your Call list. Open your Call list goes there; Got it marks it read. Press Next and we open the Call list together.",
        placement: "bottom",
        whenMissing: NOT_READY,
      },
    ],
  },
  {
    id: "leadgen.call_list_page",
    label: "The Call list page",
    sectionLabel: S4,
    route: CALL_LIST,
    keywords: ["call list buttons", "call outcome"],
    explain: {
      title: "CRM & Marketing > Outreach > Call list",
      body: "The people to call, hottest first. Each row has the phone number, why now (they opened or clicked), the latest note, and the buttons for how the call went. Click a row to open the person and add a note while you talk.",
      // D-TOUR768-CRM-STOP119 (29 Nov 2026): the first (hottest) row, not the page-tall list.
      targetSelector: '[data-call-task], [data-tour="call-list-empty"], [data-call-filters]',
      placement: "bottom",
    },
    onPage: [
      {
        title: "After each call, press how it went",
        body: "Called: you spoke with them, the call is done. Left a message: it stays on your list. Call later: try again in two days. Not interested: they said no, the call is done. Booked: their lifecycle status moves forward and the call is done. Booked and Not interested also take them out of the journey.",
        targetSelector: '[data-call-outcome], [data-call-list], [data-tour="call-list-empty"]',
        placement: "left",
        whenMissing: "The buttons show on each call once someone is on your list.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-call-list], [data-tour="call-list-empty"], [data-call-filters]',
        advance: "next",
        waitForMs: 4000,
        title: "Your Call list",
        body: "Hottest first. After a real call, press the button for how it went: Called, Left a message, Call later, Not interested or Booked. For practice, just look, then press Next.",
        placement: "top",
      },
    ],
  },

  // ── 5. Your first lead run and how to use it ───────────────────────────────
  {
    id: "leadgen.first_run",
    label: "Your first leads run",
    sectionLabel: S5,
    route: SENDERS,
    keywords: ["first lead run", "run my lead journey now", "run it now"],
    explain: {
      title: "Step 4: Your first leads run",
      body: "A run takes your new leads that were never emailed, as many as your cold mailboxes can send today, and starts each one on the journey: Email 1 goes to them in this run, and the next send day picks up the next leads by itself. Run it now starts it; Not now waits for the next send day. Run it now opens once your sending domain is ready and your Lead Journey is published.",
      targetSelector: `[data-tour="leadjourney-run"], [data-tour="leadjourney-step-first_run"], ${SECTION}, ${CARD}`,
      placement: "top",
      whenMissing: NOT_READY,
    },
    doIt: [
      {
        targetSelector: `[data-tour="leadjourney-run"], [data-tour="leadjourney-step-first_run"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 3000,
        title: "Run it now?",
        body: "Run it now sends Email 1 to today's leads; Not now waits for the next send day. Run it now turns on once your sending domain is ready and your Lead Journey is on. It is your choice; press Next when you have decided.",
        placement: "top",
        whenMissing: NOT_READY,
      },
    ],
  },
  {
    id: "leadgen.lead_inbox",
    label: "Your Lead Inbox",
    sectionLabel: S5,
    route: LEAD_INBOX,
    keywords: ["how do I use my lead run", "lead inbox after a run", "flagged for review"],
    explain: {
      title: "CRM & Marketing > Leads > Lead Inbox",
      body: "Every lead a run finds lands here, with your other new leads. Each row is scored hot, warm or cold; point at the score for the reason.",
      targetSelector: '[data-tour="lead-score"], [data-tour="lead-tab-inbox"]',
      placement: "bottom",
    },
    onPage: [
      {
        title: "A row's menu",
        body: "The dots at the end of a row: Move to contacts (so your campaigns can reach them), Make a deal, Add to call list, Check fit (SPARK Pro), Modify lifecycle, Block email domain and Dismiss. Tick several rows and a bar above the list offers Move to contacts, Modify lifecycle and Add to call list (and Check fit on SPARK Pro).",
        targetSelector: '[data-tour="lead-row-menu"], [data-tour="lead-tab-inbox"]',
        placement: "left",
        whenMissing: "The menu shows on each row once leads are here.",
      },
      {
        title: "Flagged for review",
        body: "Flagged for review shows the leads your Lead Journey flagged on day 28 because they never opened or clicked. They are never emailed again by the journey and never removed for you; you decide what to do with each one.",
        targetSelector: '[data-tour="lead-flagged-chip"], [data-tour="lead-filters"], [data-tour="lead-tab-inbox"]',
        placement: "bottom",
      },
      {
        title: "New B2B Lead Run finds new businesses",
        body: "New B2B Lead Run opens New B2B Lead Search: pick the kinds of business, the cities and how far out, and Max leads, then Start Search. Save this search keeps it for next time. Each run has its own page; when it is complete it brings you back here.",
        targetSelector: '[data-tour="lead-new-run"], [data-tour="lead-tab-inbox"]',
        placement: "bottom",
      },
      {
        title: "Saved Searches",
        body: "The Saved Searches tab keeps the searches you saved. Click one to open it filled in, or press Run again.",
        targetSelector: '[data-tour="lead-tab-saved"], [data-tour="lead-tab-inbox"]',
        placement: "bottom",
        whenMissing: "Saved Searches shows once your business can run lead searches.",
      },
      {
        title: "Come back any time",
        body: "Walk me through Lead Gen setup, on Settings (the gear) > SPARK > Senders, opens this walkthrough again, and so does Help (the ? at the top) > CRM & Marketing > Create your cold email sender. Jump to a section, at the top of each box, takes you straight to any part.",
        // D-TOUR768-CRM-STOP127 (29 Nov 2026): Help, the ? at the top, which the words name.
        targetSelector: '[data-tour="header-help"]',
        placement: "bottom",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="lead-score"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        waitForMs: 4000,
        title: "Scores",
        body: "Each lead is scored hot, warm or cold. Point at a score to read why. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-row-menu"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "Work a lead",
        body: "Open a row's menu (the dots) for Move to contacts, Make a deal, Add to call list and Modify lifecycle. Try one on a real lead if you like, then press Next.",
        placement: "left",
        whenMissing: "The menu shows on each row once leads are here.",
      },
      {
        targetSelector: '[data-tour="lead-flagged-chip"], [data-tour="lead-filters"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "Flagged for review",
        body: "Click Flagged for review to see only the leads your journey flagged on day 28; click it again to see everyone. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="lead-new-run"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "Your next lead run",
        body: "New B2B Lead Run starts a new search. Saved Searches (a tab here) keeps the ones you saved. Press Finish; Walk me through Lead Gen setup on Senders brings this back any time.",
        placement: "bottom",
      },
    ],
  },
];

/** The step each section opens on. */
export function leadgenSectionStart(section: string): string | null {
  return LEADGEN_STEPS.find((s) => s.sectionLabel === section)?.id ?? null;
}
