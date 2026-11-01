import type { HelpTopic } from "./types";

// Words read 1 Nov 2026 from src/components/insights/InsightsBI.tsx (the approved IA Insights BI
// pages for ARION, SPARK and OLIVER: the Overview, the Trends and Intelligence Overview landing with
// What the data says and every area by need, an area's section chips, filters, Insights, tiles,
// charts and Every report, a report's table and a row's detail) and src/components/SubNav.tsx
// (Insights is the last group of the menu: Overview, Trends, Intelligence).
export const TOPIC: HelpTopic = {
  id: "reading-insights",
  group: "insights",
  title: "Reading your Insights",
  short: "Reading your Insights",
  answer:
    "Insights is the last group of each product's menu: Overview, Trends and Intelligence. Take {path}: it opens on what you are doing well and what to focus on, with every area ordered by what needs you first. An area shows its sections, filters, the insights for it, its numbers and charts, and every report in it; every row of a report opens its own detail.",
  learn: "To learn how to read a score and get to a report:",
  path: ["Digital Presence", "Insights", "Trends"],
  open: { label: "Open Trends", route: "/app/services/arion_ia_insights_trends" },
  tour: ["arion.arion_ia_insights_health", "arion.arion_ia_insights_trends", "arion.arion_ia_insights_intelligence"],
  selfGuided: ["arion.arion_ia_insights_health"],
  asks: [
    "how do I read my insights",
    "where are all reports",
    "read my insights",
    "what does my score mean",
    "why did my score go down",
    "find a report",
    "what moved my score",
    "how do I open a report",
    "what should I focus on",
  ],
  minutes: 5,
  updated: "2026-11-01",
  sections: [
    {
      heading: "How Insights is laid out",
      text: [
        "Overview: your Platform score, Trend score and Intelligence score, each out of 100 with the change since last month (for example ▲ 3) and one sentence on what moved it. Below them, the Platform score over the last 12 months and a card for every area.",
        "Trends (where you stand and which way you are moving) and Intelligence (modeled: where things are heading) each open on their own Overview: What the data says, with Doing well in blue and Focus on in orange side by side, then every area ordered by what needs you first.",
        "Major focus, in darker orange, marks your biggest items: the largest drop in each of the areas that drag most.",
        "The list on the left holds every area, each with its score, a dot colored by the score (green 80 and up, yellow 65 to 79, orange 45 to 64, red under 45) and the question it answers. On a phone the list is a dropdown at the top.",
      ],
    },
    {
      heading: "Steps: from a score to a report",
      steps: [
        "Open Digital Presence → Insights → Overview (or the same in CRM & Marketing or Invoicing & Administration).",
        "Read the three scores and the sentence under each, then click the area card the sentence points to.",
        "At the top of the area are its sections, each with its score. Click one to narrow the page to that section.",
        "Pick a date range and what to compare it with. Where the area's reports carry a breakdown (a source, a channel, a service), its two filters are beside them.",
        "Read Insights for the area: Doing well and Focus on, each with what to do and a link to its report.",
        "Below are the numbers, each opening its report, then the charts. Click a bar or a slice to filter the whole page; click it again, or its chip, to clear it.",
        "At the bottom, Every report lists the area's reports by section. Open one: your filters come with you.",
        "In a report, click a column to sort and a row to open its detail: its trend, how it compares, Show only this, and where its records are.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The data is monthly, so the date ranges are whole months. A compare the data cannot hold yet (the same period last year needs more than a year of history) is shown as not enough history, and the change is left blank.",
        "A filter narrows the charts and the reports. The score and the number tiles stay the whole area, and the page says so.",
        "A row's detail says where the records behind it are: the Insights data holds the monthly numbers, and the product page lists the records.",
        "Every report the old All reports list held is in its area's Every report list. The searchable list still opens at its old address.",
      ],
    },
  ],
};
