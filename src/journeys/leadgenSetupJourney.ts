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
//   2 Approve your cold emails           Set up your Lead Journey, step 1 Review your emails
//   3 Approve your Lead Journey          step 2 Your Lead Journey; then Journeys & Automations > Journeys
//   4 Your Call list                     step 3; then Sales > Call list
//   5 Your first lead run and how to use it   step 4; then Sales > Lead Inbox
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
const NOT_READY = "This opens once your sending domain is ready and you have pressed Set up my Lead Journey.";
const ROW_CLOSED = "Open that step on the page (click its row) to see this part.";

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
        body: "Before it is set up, the card finds a domain close to your business's name and shows it under We'll set up. Under it are your sending mailboxes, suggested from your name. Change any name before the @ if you like.",
        targetSelector: `[data-tour="sending-domain-mailboxes"], ${CARD}`,
        placement: "bottom",
        whenMissing: "These show while the domain is not set up yet. Yours is set up, so the card shows its mailboxes instead.",
      },
      {
        title: "OK, set up buys the domain",
        body: "OK, set up (with the domain's name) buys that domain for your business and makes its mailboxes. Real money moves when you press it, so press it only when you mean to. The rest of this walkthrough opens after it is set up.",
        targetSelector: `[data-tour="sending-domain-ok"], ${CARD}`,
        placement: "top",
        whenMissing: "OK, set up shows while the domain is not set up yet.",
      },
      {
        title: "Or pick your own name",
        body: "Pick your own sending domain opens a search: type a name and press Search to see .com and .net names that are free. Searching is safe. Use this one buys that name and adds a monthly charge.",
        targetSelector: `[data-tour="sending-domain-pick"], ${CARD}`,
        placement: "top",
        whenMissing: "Pick your own sending domain shows while the domain is not set up yet.",
      },
      {
        title: "Once it is ready: the warm-up",
        body: "The card then shows your domain and where it is (Ready to send when it is done), Sends left today across your mailboxes, and each mailbox's day. A new mailbox warms up: 20 cold emails on its first day, then 5 more each day, up to 50 a day.",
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
        body: "These are the mailbox names we suggest, before the @. Click one and type to change it if you like; nothing is saved until you press OK. Press Next when the names look right.",
        placement: "bottom",
        whenMissing: "Your domain is already set up, so its mailboxes are named.",
      },
      {
        targetSelector: `[data-tour="sending-domain-ok"], ${CARD}`,
        advance: "next",
        title: "Pressing OK is your step",
        body: "OK, set up buys the domain and makes the mailboxes, so this walkthrough never presses it for you. Press it yourself when you are ready to send cold emails. The rest of this walkthrough opens after the domain is set up; press Next to read on.",
        placement: "top",
        whenMissing: "Your domain is already set up, so there is nothing to buy here.",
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
        targetSelector: `[data-tour="sending-domain-ready"], ${CARD}`,
        advance: "next",
        title: "The warm-up",
        body: "Once it is set up, the card shows the domain's status, Sends left today, and each mailbox's warm-up: 20 on the first day, 5 more each day, up to 50 a day.",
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
      title: "Set up your Lead Journey",
      body: "Right under the Cold Emails card. Once your sending domain is ready, Set up my Lead Journey makes your cold emails and your Lead Journey for you, switched off, so you can read them first. Then four steps open here: 1 Review your emails, 2 Your Lead Journey, 3 Your Call list, 4 Your first leads run.",
      targetSelector: `[data-tour="leadjourney-setup"], ${SECTION}, ${CARD}`,
      placement: "top",
      whenMissing: "This opens once your sending domain is ready.",
    },
    onPage: [
      {
        title: "Step 1: Review your emails",
        body: "We made three emails for you. Each lead gets two: Email 1, then a week later Email 2A (to people who opened or clicked Email 1) or Email 2B (to people who did not, with a new subject). Read each one.",
        targetSelector: `[data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: NOT_READY,
      },
      {
        title: "Publish, Edit or Save & decide later",
        body: "On each email, Publish makes it Ready to send. Edit opens it in the email editor so you can change the words. Save & decide later keeps it a draft, and a draft is never sent. Approve each email you are happy with.",
        targetSelector: `[data-tour="leadjourney-emails"], [data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: `${NOT_READY} ${ROW_CLOSED}`,
      },
    ],
    doIt: [
      {
        targetSelector: `[data-tour="leadjourney-setup"], [data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 4000,
        title: "Set up my Lead Journey",
        body: "If you see Set up my Lead Journey, press it: we make your three emails and your journey, switched off. Nothing is sent. Press Next when the four steps show.",
        placement: "top",
        whenMissing: "This opens once your sending domain is ready.",
      },
      {
        targetSelector: `[data-tour="leadjourney-emails"], [data-tour="leadjourney-step-emails"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 3000,
        title: "Approve your emails",
        body: "Step 1 lists Email 1, Email 2A and Email 2B. Read each one, then press Publish if it is right (it is Ready to send), Edit to change it, or Save & decide later to keep it a draft. If step 1 is closed, click its row to open it. Press Next when you have decided.",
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
      title: "Step 2: Your Lead Journey, in plain words",
      body: "Each lead gets two emails over four weeks. Email 1 goes on day 0, on a send day (Tuesday to Thursday at 9:00 AM unless you change it). On day 7, the same weekday and time, Email 2A goes to people who opened or clicked and Email 2B to the rest. The Call list checks on days 2, 9, 14, 21 and 28. On day 28, anyone who never opened or clicked is flagged for review in your Lead Inbox.",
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
        whenMissing: `${NOT_READY} ${ROW_CLOSED}`,
      },
      {
        title: "Reply watch: Turn on",
        body: "A reply stops the emails only once reply watch is on for your cold mailboxes. Turn on switches it on.",
        targetSelector: `[data-walk="reply-watch"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        placement: "bottom",
        whenMissing: `${NOT_READY} ${ROW_CLOSED} Reply watch shows here while it is off.`,
      },
      {
        title: "Publish, Edit or Save & decide later",
        body: "Publish turns your Lead Journey on; if something is missing it lists what to fix. Edit opens it in the journey builder. Save & decide later leaves it off. Nothing goes to your leads until you press Publish.",
        targetSelector: `[data-tour="leadjourney-journey-actions"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        placement: "top",
        whenMissing: `${NOT_READY} ${ROW_CLOSED}`,
      },
    ],
    doIt: [
      {
        targetSelector: `[data-walk="journey-words"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        advance: "next",
        waitForMs: 3000,
        title: "Read your Lead Journey",
        body: "If step 2, Your Lead Journey, is closed, click its row to open it. Read it day by day: two emails over four weeks, then the Call list checks. Press Next.",
        placement: "bottom",
        whenMissing: NOT_READY,
      },
      {
        targetSelector: `[data-walk="reply-watch"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        advance: "next",
        title: "Reply watch",
        body: "If you see Turn on, pressing it lets a reply stop the emails. Your choice; press Next when you have decided.",
        placement: "bottom",
        whenMissing: "Reply watch is already on, or opens with step 2.",
      },
      {
        targetSelector: `[data-tour="leadjourney-journey-actions"], [data-tour="leadjourney-step-journey"], ${SECTION}, ${CARD}`,
        advance: "next",
        title: "Approve it: Publish",
        body: "When you are happy, press Publish: it turns your Lead Journey on. Edit opens the journey builder; Save & decide later leaves it off. Press Next when you have decided.",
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
      title: "Afterward: CRM & Marketing > Journeys & Automations > Journeys",
      body: "Your Lead Journey lives on Journeys with your other workflows, Active or Paused. Open it to change its days, its time or its emails, or to add your own third email. Changing one that is on keeps your changes as a draft until you press Apply changes.",
      targetSelector: `[data-flow-row], [data-flows-new], a[href='${JOURNEYS}']`,
      placement: "bottom",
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
        body: "Click the row to open it if it is closed and read who lands there. Open your Call list goes there; Got it marks it read. Press Next and we open the Call list together.",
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
      title: "CRM & Marketing > Sales > Call list",
      body: "The people to call, hottest first. Each row has the phone number, why now (they opened or clicked), the latest note, and the buttons for how the call went. Click a row to open the person and add a note while you talk.",
      targetSelector: '[data-call-list], [data-tour="call-list-empty"], [data-call-filters]',
      placement: "top",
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
      body: "A run takes your new leads that were never emailed, as many as your cold mailboxes can send today, and starts each one on the journey: Email 1 goes to them in this run, and the next send day picks up the next leads by itself. Run it now starts it; Not now waits for the next send day. Run it now opens once your Lead Journey is published.",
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
        body: "Open step 4 if it is closed. Run it now sends Email 1 to today's leads; Not now waits for the next send day. It is your choice; press Next when you have decided.",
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
      title: "CRM & Marketing > Sales > Lead Inbox",
      body: "Every lead a run finds lands here, with your other new leads. Each row is scored hot, warm or cold; point at the score for the reason.",
      targetSelector: '[data-tour="lead-score"], [data-tour="lead-tab-inbox"]',
      placement: "bottom",
    },
    onPage: [
      {
        title: "A row's menu",
        body: "The dots at the end of a row: Move to contacts (so your campaigns can reach them), Make a deal, Add to call list, Modify lifecycle. Tick several rows and the same buttons appear in a bar above the list.",
        targetSelector: '[data-tour="lead-row-menu"], [data-tour="lead-tab-inbox"]',
        placement: "left",
        whenMissing: "The menu shows on each row once leads are here.",
      },
      {
        title: "Flagged for review",
        body: "Flagged for review shows the leads your Lead Journey flagged on day 28 because they never opened or clicked. They are never emailed again by the journey and never removed for you; you decide what to do with each one.",
        targetSelector: '[data-tour="lead-flagged-chip"], [data-tour="lead-tab-inbox"]',
        placement: "bottom",
      },
      {
        title: "New B2B Lead Run finds new businesses",
        body: "New B2B Lead Run opens New B2B Lead Search: pick the kinds of business, the cities and how far out, and Max leads, then Start Search. Save this search keeps it for next time. Each run has its own page; when it is complete it brings you back here.",
        targetSelector: "a[href='/app/spark/leadgen/b2b_new'], [data-tour=\"lead-tab-inbox\"]",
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
        placement: "center",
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
        targetSelector: '[data-tour="lead-flagged-chip"], [data-tour="lead-tab-inbox"]',
        advance: "next",
        title: "Flagged for review",
        body: "Click Flagged for review to see only the leads your journey flagged on day 28; click it again to see everyone. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: "a[href='/app/spark/leadgen/b2b_new'], [data-tour=\"lead-tab-inbox\"]",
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
