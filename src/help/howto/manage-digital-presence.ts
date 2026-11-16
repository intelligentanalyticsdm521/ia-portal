import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";

// IDA as your manager: ARION > Insights > Digital presence plan (question 18). Words: see manager-howto.ts.
export const TOPIC: HelpTopic = managerTopic({
  id: "manage-digital-presence", group: "arion", area: "digital presence", name: "Digital presence manager", plan: "Digital presence plan", agent: "ARION",
  starter: "Plan my digital presence", path: ["Digital Presence", "Insights", "Digital presence plan"], route: "/app/services/arion_ia_insights_presence_plan",
  pageKey: "arion_ia_insights_presence_plan", journey: "arion",
  week: [
    "One plan for social, blog, Google profile, reviews and, with SEO tools, SEO. Your Social plan stays as it is and is the plan's Social part. Every week IDA decides the week's mix from the plan and your results and brings one week card.",
  ],
  asks: ["digital presence plan", "social media manager", "plan my digital presence", "let ida run my social media and blog", "digital presence manager"],
  extra: ["Boosts and ads are only ever proposed: IDA never spends on ads."],
});
