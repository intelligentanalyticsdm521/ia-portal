import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";
import { MANAGER_NAMES } from "../../lib/managerNames";

// IDA as your manager: SPARK > Insights > Growth plan (mockup section 3b). Words: see manager-howto.ts.
// IDA Basic round 2 (17 Nov 2026): how an owner asks for each section. The sections are built by managerTopic
// (manager-howto.ts), so the asks are put on them here by heading.
const SECTION_ASKS: Record<string, string[]> = {
  "What it is": ["what is the growth manager", "does the growth manager need ida ultra", "skip a question while planning my growth with ida", "does saving the growth strategy switch anything on", "what does ida do each week for my marketing", "when is next quarter's growth plan drafted", "how long does one growth strategy cover", "was and now cards on the growth strategy", "does ida run my campaigns referral asks and call list", "start this line question", "what questions does ida ask when i plan my growth", "why does the growth strategy chat ask about my seasons and budget"],
  "Steps": ["talk it through with ida on the growth strategy", "save this as your growth strategy", "switch the growth manager on", "ask me first for the growth manager", "pick the day ida plans my marketing week", "report strategy adjustments and needs you on growth strategy", "approve the week for growth", "run again on the growth report", "on track keep an eye on or needs attention on growth", "change it with ida on my growth strategy", "approve change something or decline a growth adjustment", "year and quarter on the growth strategy", "set up my growth strategy with ida", "where is the growth strategy page"],
  "Good to know": ["can the growth manager spend on ads by itself", "set the growth manager to automatic", "how much ida usage does a growth week use", "approve the plan change something or not now on a growth draft", "what does not now do on a draft growth plan", "decide now on the growth strategy", "growth scorecard on the growth report", "one line per manager on home for growth", "is a line's own result read on the growth report"],
};
const BASE: HelpTopic = managerTopic({
  id: "manage-growth", group: "spark", area: "growth", name: MANAGER_NAMES.spark.name, plan: MANAGER_NAMES.spark.plan, agent: "SPARK",
  starter: "Plan my growth", path: ["CRM & Marketing", "Insights", MANAGER_NAMES.spark.plan], route: "/app/services/spark_ia_insights_growth_plan",
  pageKey: "spark_ia_insights_growth_plan", journey: "spark",
  questions: "your goal for the next 12 months, your best customers, what sells best, your busy and slow seasons, your budget and time for marketing, what has worked so far, and how much more work you can take on",
  week: [
    `Every week on the day you pick, IDA runs the ${MANAGER_NAMES.spark.plan}'s SPARK lines of that week (campaigns, referral asks, the call list) and judges them on your Growth scorecard. A line that has not started asks Start this line? first. The plan's ARION lines wait in ARION's list.`,
    "Each plan covers one calendar quarter from its first Monday. Next quarter's plan is drafted at the last monthly review before it; you can approve it early and it starts on its first Monday, while this quarter's plan keeps running until then.",
  ],
  asks: ["growth plan", "growth strategy", "growth manager", "marketing plan", "plan my growth", "spark strategy", "growth strategist", "next quarter's plan", "quarterly marketing plan", "let ida run my marketing"],
  extra: ["Report shows, below the findings, the Growth scorecard for the quarter against the plan's numbers by now. A line's own result is not read yet; its target is the plan's."],
});
export const TOPIC: HelpTopic = { ...BASE, sections: BASE.sections.map((s) => (SECTION_ASKS[s.heading] ? { ...s, asks: SECTION_ASKS[s.heading] } : s)) };
