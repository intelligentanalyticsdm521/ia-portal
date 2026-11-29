import type { HelpTopic } from "./types";
import { MANAGER_NAMES } from "../../lib/managerNames";

// Words read 16 Nov 2026 from src/components/insights/GrowthScorecardCard.tsx and
// src/lib/growthScorecard.ts (PLAN_IDA_WORK 6.2; walks/MOCKUP_GROWTH_SCORECARD_2026-11-10.html,
// built as drawn) and LUMEN services/iaInsights/growthScorecard.js (what counts as a new
// customer, the channel, the spend we can see). The card is behind LUMEN's
// GROWTH_SCORECARD_ENABLED (off by default): until it is on, the Tour stop says so.
export const TOPIC: HelpTopic = {
  id: "growth-scorecard",
  group: "spark",
  title: "Read your Growth scorecard",
  short: "Growth scorecard",
  answer:
    "The Growth scorecard shows last month's new customers by where their first inquiry came from, the money they paid, the ad spend we can see and what each new customer cost, against your plan where you have one. It is on {path}, after your key numbers, with one recommendation from IDA under it.",
  learn: "To learn how to read it:",
  path: ["CRM & Marketing", "Insights", "Overview"],
  open: { label: "Open Insights Overview", route: "/app/services/spark_ia_insights_health" },
  tour: ["spark.spark_ia_insights_health"],
  selfGuided: ["spark.spark_ia_insights_health"],
  asks: [
    "what does a new customer cost me",
    "cost per customer",
    "cost per new customer by channel",
    "growth scorecard",
    "which marketing works",
    "where do my customers come from",
    "is my advertising worth it",
    "where should I move my budget",
    "plan vs actual",
  ],
  minutes: 3,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it shows",
      asks: ["what counts as a new customer on the scorecard", "how is a customer's channel decided", "what does not recorded mean on the scorecard", "their revenue on the growth scorecard", "ad spend we can see", "what do green and red mean on the scorecard", "plan and plan cost columns", "the four numbers at the top of the growth scorecard", "which customers count as referral"],
      text: [
        "A new customer is someone whose first OLIVER invoice was paid last month. Their channel is where their first inquiry came from: Referral when a referral link or a referral brought them, Google Ads or Facebook when the inquiry came from an ad there, otherwise the lead source (Website form, Website chat, Text message and so on). Not recorded means nothing said where they came from.",
        "The four numbers at the top: New customers, Their revenue (what those customers paid last month), Ad spend we can see, and Cost per new customer. Cost per new customer is worked out only over the channels whose spend we can see, and says which ones.",
        "The table has one row per channel: New customers, Plan, Revenue, Spend, Cost per customer and Plan cost. Ahead of plan and under the planned cost read in green; behind plan and over the planned cost read in red.",
        "On a phone each channel is a card: the channel and its New customers at the top, then Plan, Revenue, Spend, Cost per customer and Plan cost as lines under them.",
      ],
    },
    {
      heading: "Steps",
      asks: ["which channel brings me the most customers", "read the growth scorecard table", "ida recommends under the scorecard", "which channel should i move budget from", "how many new customers did i get last month", "where did last month's new customers come from", "what did my new customers pay", "find the growth scorecard"],
      steps: [
        "Open CRM & Marketing → Insights → Overview.",
        "Under your key numbers, read the Growth scorecard's four numbers: how many new customers last month, what they paid, the ad spend we can see and the cost per new customer.",
        "Read the table: each channel's new customers and revenue, then its spend and cost per customer where the spend is known, and the plan where there is one.",
        "Read IDA recommends under the table: when two channels with known spend both won customers and one costs at least a fifth more per customer, it names the channel to move budget from and the one to move it to.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["what does not tracked mean on a channel", "cost per customer says not worked out", "no plan yet on a channel", "can i connect my google ads or facebook ad account", "where do the scorecard's plan numbers come from", "is the scorecard in my monthly review email", "does ida move my ad budget for me", "does ida say how much budget to move"],
      text: [
        "Nothing is guessed. A channel with no spend we can see says Not tracked, its cost per customer says Not worked out, and a channel with no plan says No plan yet.",
        "The spend we can see is your Google Ads and Facebook ad spend, once those accounts are connected to your website. Today ad accounts cannot be connected yet, so cost per customer reads Not worked out until they can.",
        `The plan numbers come from your ${MANAGER_NAMES.spark.plan} (the ${MANAGER_NAMES.spark.name}'s plan) once it has targets per channel.`,
        "The same numbers, in sentences, are in your monthly Insights review email: Your <month> report.",
        "IDA suggests where to move budget, never how much, and never moves it for you.",
      ],
    },
  ],
};
