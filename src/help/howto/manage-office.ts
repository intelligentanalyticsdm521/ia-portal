import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";
import { MANAGER_NAMES } from "../../lib/managerNames";

// IDA as your manager: OLIVER > Insights > Office plan (question 18). Words: see manager-howto.ts.
export const TOPIC: HelpTopic = managerTopic({
  id: "manage-office", group: "oliver", area: "office", name: MANAGER_NAMES.oliver.name, plan: MANAGER_NAMES.oliver.plan, agent: "OLIVER",
  starter: "Plan my office week", path: ["Invoicing & Administration", "Insights", MANAGER_NAMES.oliver.plan], route: "/app/services/oliver_ia_insights_office_plan",
  pageKey: "oliver_ia_insights_office_plan", journey: "oliver",
  week: [
    "Every Monday (or the day you pick) IDA reads what is due this week and what is overdue, quotes waiting past your plan's days, next week's jobs with nobody assigned and last week's jobs under your margin line. Payment reminders go out as you allowed (Always, up to 10 a day); anyone your plan says you call yourself is listed for you, never sent a reminder; follow-ups, crew suggestions and inquiry replies wait for your yes.",
  ],
  asks: ["office plan", "office manager", "operations manager", "operations strategy", "plan my office week", "who should I call about money", "let ida run my office", "weekly office plan"],
  extra: ["Scheduling and crew assignment stay suggestions until those jobs can be done by IDA."],
});
