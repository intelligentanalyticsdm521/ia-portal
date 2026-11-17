import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";
import { MANAGER_NAMES } from "../../lib/managerNames";

// IDA as your manager: ARION > Insights > its plan page (question 18; title from lib/managerNames.ts). Words: see manager-howto.ts.
export const TOPIC: HelpTopic = managerTopic({
  id: "manage-digital-presence", group: "arion", area: "digital presence", name: MANAGER_NAMES.arion.name, plan: MANAGER_NAMES.arion.plan, agent: "ARION",
  starter: "Plan my digital presence", path: ["Digital Presence", "Insights", MANAGER_NAMES.arion.plan], route: "/app/services/arion_ia_insights_presence_plan",
  pageKey: "arion_ia_insights_presence_plan", journey: "arion",
  week: [
    "One plan for social, blog, Google profile, reviews and, with SEO tools, SEO. Your Social plan stays as it is and is the plan's Social part. Every week IDA decides the week's mix from the plan and your results and brings one week card.",
  ],
  asks: ["digital presence plan", "social media manager", "plan my digital presence", "let ida run my social media and blog", "digital presence manager", "digital brand manager", "digital brand strategy"],
  extra: ["Boosts and ads are only ever proposed: IDA never spends on ads."],
});
