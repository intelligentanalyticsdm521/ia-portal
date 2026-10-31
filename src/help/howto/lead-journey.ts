import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkJourneyBuilderPage.tsx,
// src/components/flows/FlowsList.tsx (Start from a template, Use this, New
// workflow, the rows), src/components/flows/FlowBuilderModal.tsx (the Trigger
// card, History, Check, Save, Apply changes, Switch on, Pause, the workflow's
// settings) and src/lib/flowDefinition.ts (the Trigger card's words), 31 Oct 2026.
// The template itself comes from the server (Start from a template); the one on
// the production line on 31 Oct is "New leads — weekly outreach"; this topic
// describes the default cold Lead Journey (scope SCOPE_DEFAULT_COLD_LEAD_JOURNEY,
// two emails over four weeks, Brandon 31 Oct) and its setup walkthrough
// (src/components/spark/LeadJourneyWalkthrough.tsx, src/lib/coldLeadJourney.ts).
export const TOPIC: HelpTopic = {
  id: "lead-journey",
  group: "spark",
  title: "Set up the Lead Journey for new leads",
  short: "The Lead Journey",
  answer:
    "The Lead Journey is the workflow that emails your new leads: two emails over four weeks, on Tuesday to Thursday mornings, with the people who opened or clicked put on your Call list. You set it up from {path} (Set up my Lead Journey, under the Sending domain for Cold Emails card), and change it any time in CRM & Marketing → Journeys & Automations → Journeys.",
  learn: "To learn how to set it up:",
  path: ["Settings (the gear)", "SPARK", "Senders"],
  open: { label: "Open Senders", route: "/app/services/spark_senders" },
  tour: ["settings.spark_senders", "spark.spark_journey_builder"],
  selfGuided: ["settings.spark_senders", "spark.spark_journey_builder"],
  asks: [
    "what is the lead journey",
    "how do I set up a workflow for new leads",
    "how do I make an outreach sequence",
    "how do I email new leads automatically",
    "how do I turn on the lead journey",
    "how do I change the days my lead emails go out",
    "how do new leads get on my call list",
    "cold email sequence",
  ],
  minutes: 7,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What it is",
      text: [
        "A workflow is a set of steps that runs for each person on their own. The Lead Journey is the one for new leads. On each send day (Tuesday, Wednesday and Thursday at 9:00 AM your time, unless you change it) it takes the newest leads in your Lead Inbox that were never emailed, up to your plan's daily batch and what your cold mailboxes can still send that day, and sends them your first email.",
        "Week 1: Email 1. Two days later, anyone who opened or clicked and has not booked goes on your Call list.",
        "Week 2: it looks at who opened or clicked, then sends Email 2 on the same weekday and time: the warm follow-up (2A) to people who opened or clicked, a fresh first note (2B) to the rest.",
        "Weeks 3 and 4: no more emails. On days 9, 14, 21 and 28 anyone who opened or clicked either email and is not on your Call list yet goes on it.",
        "Day 28: anyone who never opened or clicked either email is flagged for review in your Lead Inbox. They are never emailed again by the journey and never deleted; you decide what to do with them.",
        "Booking a call, Not interested, unsubscribing, a bounce or a reply (once reply watch is on) takes a person out at any point. You can add your own third email by editing the journey.",
      ],
    },
    {
      heading: "Before you start",
      steps: [
        "Set up your cold email domain and mailboxes: Settings (the gear) → SPARK → Senders, the Sending domain for Cold Emails card.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Open Settings (the gear) → SPARK → Senders. Under the Sending domain for Cold Emails card, click Set up my Lead Journey.",
        "Step 1, Review your emails: for Email 1, Email 2A and Email 2B, read each one, then Publish (it is Ready to send), Edit (opens the email to change it) or Save & decide later (it stays a draft and is not sent).",
        "Step 2, Your Lead Journey: it reads your journey back in plain words, starting with Each lead gets two emails over four weeks. Publish turns it on (if something is missing it lists what to fix), Edit opens it in the journey builder, Save & decide later leaves it off.",
        "Step 3, Your Call list: after each call, press the button for how it went. Booked and Not interested also take them out of the journey. Click Open your Call list or Got it.",
        "Step 4, Your first leads run: Run it now? starts a lead search, or Not now. (Publish your Lead Journey first.)",
      ],
    },
    {
      heading: "Changing it later",
      text: [
        "CRM & Marketing → Journeys & Automations → Journeys lists your workflows, Active or Paused. Open the Lead Journey to change its days, time or emails; the Trigger card at the top says in words when it runs.",
        "Changing a workflow that is on keeps your changes as a draft: Save keeps them, and Apply changes puts them live. Pause stops it.",
        "History shows each person who went through it, step by step. The people it calls for show on CRM & Marketing → Sales → Call list.",
      ],
    },
  ],
};
