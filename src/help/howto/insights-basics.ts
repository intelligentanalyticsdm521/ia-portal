import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/components/insights/InsightsPage.tsx (InsightsHome: the score
// strip, the area cards, All reports), src/analytics/insightsData.ts (the tiles: Business Pulse,
// <product> Score, Trend Score, Intelligence Score), src/analytics/healthSummary.ts (the Pulse is
// ARION, SPARK and OLIVER's platform scores) and src/components/SubNav.tsx (each product's Insights row).
export const TOPIC: HelpTopic = {
  id: "insights-basics",
  group: "insights",
  title: "Insights basics: your scores and the Business Pulse",
  short: "Insights basics",
  answer:
    "Insights are your scores and reports. Every product has an Insights row in its menu, and {path} puts them all together: the Business Pulse first, one score for the whole business, then ARGUS's cross-product areas and every product's areas, each opening its reports.",
  learn: "To learn where your scores are:",
  path: ["Agents & Automations", "Insights", "Insights"],
  open: { label: "Open ARGUS Insights", route: "/app/services/argus_health" },
  tour: [
    "argus.argus_health",
    "arion.arion_ia_insights_health",
    "spark.spark_ia_insights_health",
    "oliver.oliver_ia_insights_health",
    "stella.stella_ia_insights_trends",
  ],
  selfGuided: ["argus.argus_health"],
  asks: [
    "where are my scores",
    "what is the business pulse",
    "my scores",
    "how is my business doing",
    "overall business score",
    "where are my insights",
    "business health score",
    "where are my reports",
  ],
  minutes: 4,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What Insights are",
      text: [
        "Insights turn your own data into scores out of 100 and reports. Each score shows the change since last month and one sentence on what moved it.",
        "The Business Pulse is one score for the whole business, from your Digital Presence, CRM & Marketing and Invoicing & Administration scores. Its sentence says which product moved it. A product with no numbers yet is left out, never filled in.",
      ],
    },
    {
      heading: "Steps: find your scores",
      steps: [
        "For everything at once, open Agents & Automations → Insights → Insights. The Business Pulse is first, then ARGUS: across your products, then each product's areas, with a link to that product's Insights.",
        "For your website and search, open Digital Presence → Insights: the Business Pulse, then the ARION Score, Trend Score and Intelligence Score, then one card per area.",
        "For marketing, open CRM & Marketing → Insights.",
        "For jobs and billing, open Invoicing & Administration → Insights.",
        "For your books, open Ledger & Reporting → Insights.",
        "Every Insights page ends with All reports: every report for that product in one list, searchable.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A score with nothing connected yet says so (Not connected yet, or No score yet). Connecting the account it needs, like Google Analytics, fills it in.",
        "Treat the Business Pulse as a dashboard light: it tells you where to look. The areas take you to the report. The How To \"Reading your Insights\" explains an area page.",
        "Insights never shows a made-up number as yours. A number nothing counts yet says Not enough data yet, and where a page shows sample numbers it says Sample data.",
        "Intelligence areas (where things are heading) can need a bigger plan; their heading says which.",
      ],
    },
  ],
};
