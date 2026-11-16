import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/components/insights/InsightsPage.tsx (InsightsHome: the score
// strip, the area cards, All reports), src/analytics/insightsData.ts (the tiles: Business Pulse,
// <product> Score, Trend Score, Intelligence Score), src/analytics/healthSummary.ts (the Pulse is
// ARION, SPARK and OLIVER's platform scores) and src/components/SubNav.tsx (each product's Insights row).
// Updated 1 Nov 2026 from src/components/insights/InsightsBI.tsx (ARION, SPARK and OLIVER:
// Insights is the last group of the menu, Overview, Trends and Intelligence).
// Updated 11 Nov 2026 from src/components/insights/InsightsBI.tsx (Insights BI v2: one-screen
// dashboards; the Doing well and Focus section; What this means; What is this?).
// Updated 11 Nov 2026 (Insights round 2): STELLA and ARGUS Insights on the same one-screen pages.
export const TOPIC: HelpTopic = {
  id: "insights-basics",
  group: "insights",
  title: "Insights basics: your scores and the Business Pulse",
  short: "Insights basics",
  answer:
    "Insights are your scores and reports. Every product has an Insights row in its menu, and {path} puts them all together on one screen: the Business Pulse first, one score for the whole business, then the numbers that run across your products and each product's score, each opening that product's Insights.",
  learn: "To learn where your scores are:",
  path: ["Automations", "Insights", "Insights"],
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
  updated: "2026-11-16",
  sections: [
    {
      heading: "What Insights are",
      text: [
        "Insights turn your own data into scores out of 100 and reports. Each score shows the change since last month and one sentence on what moved it.",
        "The Business Pulse is one score for the whole business, from your Digital Presence, CRM & Marketing and Invoicing & Administration scores. Its sentence says which product moved it.",
      ],
    },
    {
      heading: "Steps: find your scores",
      steps: [
        "For everything at once, open Automations → Insights → Insights. The Business Pulse is first, then your cross-product numbers (click one for its trend), Doing well and Focus, and Score by product: the arrow on each product opens its own Insights.",
        "For your website and search, open Digital Presence → Insights → Overview: one screen with your ARION score and key numbers, Doing well and Focus (three to five of each), and six charts. Click any item for What this means.",
        "For marketing, open CRM & Marketing → Insights → Overview.",
        "For jobs and billing, open Invoicing & Administration → Insights → Overview.",
        "Insights is the last group of those three menus: Overview, then Trends and Intelligence (STELLA's, the last group of Ledger & Reporting, holds Overview, Trends and Reports), each a one-screen dashboard with a small chart per area. Click an area to open it, and All reports for every report as a full table.",
        "For your books, open Ledger & Reporting → Insights → Overview: the same one-screen page, with your income, expenses, net profit and cash, the month and Cash or Accrual basis, and Open an area. Trends shows every area of your books on one page, and Reports lists every statement as a full table, with the Accountant pack under More reports.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A score with nothing connected yet says so (Not connected yet, or No score yet). Connecting the account it needs, like Google Analytics, fills it in.",
        "Treat the Business Pulse as a dashboard light: it tells you where to look. The areas take you to the report. The How To \"Reading your Insights\" explains the three levels: the dashboard, an area, and a report as a full table.",
        "Intelligence areas (where things are heading) can need a bigger plan; their heading says which.",
      ],
    },
  ],
};
