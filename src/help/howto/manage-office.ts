import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";
import { MANAGER_NAMES } from "../../lib/managerNames";

// IDA as your manager: OLIVER > Insights > Office plan (question 18). Words: see manager-howto.ts.
const BASE: HelpTopic = managerTopic({
  id: "manage-office", group: "oliver", area: "office", name: MANAGER_NAMES.oliver.name, plan: MANAGER_NAMES.oliver.plan, agent: "OLIVER",
  starter: "Plan my office week", path: ["Invoicing & Administration", "Insights", MANAGER_NAMES.oliver.plan], route: "/app/services/oliver_ia_insights_office_plan",
  pageKey: "oliver_ia_insights_office_plan", journey: "oliver",
  questions: "what would make the office run better, how customers pay and when to remind them, how soon quotes go out and when to follow up, your crews and how full a week is, your seasons, when to ask for a review, and anything IDA should never do on its own",
  week: [
    "Every Monday (or the day you pick) IDA reads what is due this week and what is overdue, quotes waiting past your plan's days, next week's jobs with nobody assigned and last week's jobs under your margin line. Payment reminders go out as you allowed (Always, up to 10 a day); anyone your plan says you call yourself is listed for you, never sent a reminder; follow-ups, crew suggestions and inquiry replies wait for your yes.",
  ],
  asks: ["office plan", "office manager", "operations manager", "operations strategy", "plan my office week", "who should I call about money", "let ida run my office", "weekly office plan"],
  extra: ["Scheduling and crew assignment stay suggestions until those jobs can be done by IDA."],
});

// 17 Nov 2026 (IDA Basic round 2): how an owner asks for each section of this topic. The sections themselves come
// from manager-howto.ts (one shape for all four managers); only the asks are added here, by the section's heading.
const SECTION_ASKS: Record<string, string[]> = {
  "What it is": [
    "what is operations strategy",
    "what is the operations manager",
    "what does ida read for my office every monday",
    "does the operations manager come with ida ultra",
    "what does ida do for my office each week",
    "who gets a payment reminder from the office plan",
    "does saving the office plan switch anything on",
    "how many payment reminders a day go out",
    "monthly was and now changes to the office plan",
  ],
  Steps: [
    "where is operations strategy in the menu",
    "set up the operations manager",
    "switch the operations manager on",
    "talk the office plan through with ida",
    "pick the day ida plans my office week",
    "approve the office week",
    "approve or decline an office adjustment",
    "read the office report findings",
    "see last quarter's office strategy",
  ],
  "Good to know": [
    "set the operations manager to automatic",
    "will the operations manager spend money on its own",
    "how much ida usage does an office week use",
    "not now on a draft operations strategy",
    "does ida schedule and assign my crew by itself",
    "office manager line on home",
  ],
};

export const TOPIC: HelpTopic = {
  ...BASE,
  sections: BASE.sections.map((s) => (SECTION_ASKS[s.heading] ? { ...s, asks: [...(s.asks || []), ...SECTION_ASKS[s.heading]] } : s)),
};
