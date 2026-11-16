import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";

// IDA as your manager: SPARK > Insights > Growth plan (mockup section 3b). Words: see manager-howto.ts.
export const TOPIC: HelpTopic = managerTopic({
  id: "manage-growth", group: "spark", area: "growth", name: "Growth manager", plan: "Growth plan", agent: "SPARK",
  starter: "Plan my growth", path: ["CRM & Marketing", "Insights", "Growth plan"], route: "/app/services/spark_ia_insights_growth_plan",
  pageKey: "spark_ia_insights_growth_plan", journey: "spark",
  week: [
    "Every week on the day you pick, IDA runs the Growth plan's SPARK lines of that week (campaigns, referral asks, the call list) and judges them on your Growth scorecard. A line that has not started asks Start this line? first. The plan's ARION lines wait in ARION's list.",
    "Each plan covers one calendar quarter from its first Monday. Next quarter's plan is drafted at the last monthly review before it; you can approve it early and it starts on its first Monday, while this quarter's plan keeps running until then.",
  ],
  asks: ["growth plan", "marketing plan", "plan my growth", "spark strategy", "growth strategist", "next quarter's plan", "quarterly marketing plan", "let ida run my marketing"],
  extra: ["Results shows the Growth scorecard for the quarter against the plan's numbers by now. A line's own result is not read yet; its target is the plan's."],
});
