import type { HelpTopic } from "./types";
import { managerTopic } from "./manager-howto";
import { MANAGER_NAMES } from "../../lib/managerNames";

// IDA as your manager: ARION > Insights > its plan page (question 18; title from lib/managerNames.ts). Words: see manager-howto.ts.
const BUILT: HelpTopic = managerTopic({
  id: "manage-digital-presence", group: "arion", area: "digital presence", name: MANAGER_NAMES.arion.name, plan: MANAGER_NAMES.arion.plan, agent: "ARION",
  starter: "Plan my digital presence", path: ["Digital Presence", "Insights", MANAGER_NAMES.arion.plan], route: "/app/services/arion_ia_insights_presence_plan",
  pageKey: "arion_ia_insights_presence_plan", journey: "arion",
  questions: "what your website and social media should do for the business, who you most want to reach, which services people should find you for, your seasons, your budget and time, what has worked online, and how the business should sound",
  week: [
    "One plan for social, blog, Google profile, reviews and, with SEO tools, SEO. Your Social plan stays as it is and is the plan's Social part. Every week IDA decides the week's mix from the plan and your results and brings one week card.",
  ],
  asks: ["digital presence plan", "social media manager", "plan my digital presence", "let ida run my social media and blog", "digital presence manager", "digital brand manager", "digital brand strategy"],
  extra: ["Boosts and ads are only ever proposed: IDA never spends on ads."],
  flow: true,
});

// 17 Nov 2026 (IDA Basic round 2): how an owner asks for each section of this manager's How To. The sections are
// built by managerTopic; the asks are this topic's own (digital presence, social, blog, Google profile, reviews).
const SECTION_ASKS: Record<string, string[]> = {
  "What it is": [
    "what is the digital brand manager",
    "do i need ida ultra for digital brand strategy",
    "can ida run my social blog and google profile",
    "what does ida do each week for my digital presence",
    "who decides the weeks mix of posts and blogs",
    "does ida ask before saving my digital presence plan",
  ],
  "Steps": [
    "set up the digital brand manager",
    "talk it through with ida for my digital presence",
    "switch the arion manager on",
    "approve the week for my social and blog",
    "open the digital brand strategy page",
    "change my digital brand strategy with ida",
    "approve or decline an adjustment to my digital presence plan",
    "pick the day ida plans my digital presence week",
    "discover where you are your goal who does what track tabs",
    "where did the report tab go on digital brand strategy",
    "where is adjustments on my digital brand strategy page",
    "where is the strategy tab on digital brand strategy",
    "the six buttons on the digital brand strategy page",
  ],
  "Good to know": [
    "will ida spend money on ads or boosts",
    "does ida boost posts by itself",
    "can the digital brand manager run on automatic",
    "how much ida usage does a digital presence week use",
    "not now on a draft digital presence plan",
    "where is the digital brand manager line on home",
  ],
};

export const TOPIC: HelpTopic = {
  ...BUILT,
  sections: BUILT.sections.map((s) => (SECTION_ASKS[s.heading] ? { ...s, asks: SECTION_ASKS[s.heading] } : s)),
};
