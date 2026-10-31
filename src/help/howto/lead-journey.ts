import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkJourneyBuilderPage.tsx,
// src/components/flows/FlowsList.tsx (Start from a template, Use this, New
// workflow, the rows), src/components/flows/FlowBuilderModal.tsx (the Trigger
// card, History, Check, Save, Apply changes, Switch on, Pause, the workflow's
// settings) and src/lib/flowDefinition.ts (the Trigger card's words), 31 Oct 2026.
// The template itself comes from the server (Start from a template); the one on
// the production line on 31 Oct is "New leads — weekly outreach".
export const TOPIC: HelpTopic = {
  id: "lead-journey",
  group: "spark",
  title: "Set up the Lead Journey for new leads",
  short: "The Lead Journey",
  answer:
    "The Lead Journey is the workflow that emails your new leads on a schedule, checks who opened or clicked, and puts the interested ones on your Call list. It lives in {path}. That page lists your workflows, Active or Paused, and is where you start one from a template.",
  learn: "To learn how to set it up:",
  path: ["CRM & Marketing", "Journeys & Automations", "Journeys"],
  open: { label: "Open Journeys", route: "/app/services/spark_journey_builder" },
  tour: ["spark.spark_journey_builder"],
  selfGuided: ["spark.spark_journey_builder"],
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
        "A workflow is a set of steps that runs for each person on their own. The Lead Journey is the one for new leads: on its schedule it picks up the new leads in your Lead Inbox, sends them your first email, waits a couple of days, and checks whether they opened or clicked. People who did are tagged and put on your Call list; the rest are tagged too. Anyone who is not called or booked gets the next email later, and replied or booked takes a person straight out.",
        "You don't build it from nothing: it is one of the templates. It is made paused, so nothing goes out until you switch it on.",
      ],
    },
    {
      heading: "Before you start",
      steps: [
        "Write the emails it will send: CRM & Marketing → Outreach → Campaigns, one campaign for each email.",
        "Set up your cold email domain and mailboxes: Settings (the gear) → SPARK → Senders, the Sending domain for Cold Emails card.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Open CRM & Marketing → Journeys & Automations → Journeys.",
        "Click Start from a template.",
        "Find the template for new leads (today it is called New leads — weekly outreach) and read what it does under its name.",
        "Click Use this. It is made paused and opens in the builder.",
        "Read the Trigger card at the top. It says in words when it runs, for example When this runs: every Tuesday at 9:00 AM. Click it to change the days, the time, who enters and how many people each run.",
        "Click each Send a campaign card and pick the campaign it sends under Campaign.",
        "Look down the steps: the Condition that waits and asks Opened or clicked, the tags, Create a call task (which puts people on your Call list), and the waits before the next email.",
        "Click an empty part of the canvas for the workflow's settings: its Name, Can someone go through it more than once?, and Ask me before each day's emails go out if you want to approve each day's sends first (they wait in History).",
        "Click Check. It lists anything missing, such as a Send a campaign card with no campaign picked.",
        "Click Switch on. It saves, checks and starts. The row on the Journeys page now reads Active.",
      ],
    },
    {
      heading: "After it is on",
      text: [
        "History shows each person who went through it, step by step, with what each step did.",
        "Changing a workflow that is on keeps your changes as a draft: Save keeps them, and Apply changes puts them live. Pause stops it.",
        "The people it calls for show on CRM & Marketing → Sales → Call list. The outcome you press there (Called, Booked and so on) comes back to the workflow.",
      ],
    },
  ],
};
