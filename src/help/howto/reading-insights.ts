import type { HelpTopic } from "./types";

// Words read 11 Nov 2026 from src/components/insights/InsightsBI.tsx (Insights BI v2 for ARION,
// SPARK and OLIVER, approved by Brandon 11 Nov 2026: level 1 Overview / Trends / Intelligence,
// level 2 an area, level 3 a report as a full table; the Doing well and Focus section; What this
// means; What to do; What is this? and the product note on every chart and report) and
// src/components/SubNav.tsx (Insights is the last group of the menu: Overview, Trends, Intelligence).
export const TOPIC: HelpTopic = {
  id: "reading-insights",
  group: "insights",
  title: "Reading your Insights",
  short: "Reading your Insights",
  answer:
    "Insights is the last group of each product's menu: Overview, Trends and Intelligence. Take {path}: each page fits on one screen, with your key numbers, what you are doing well and what to focus on (three to five of each, each with What this means), and six charts. Click an area to open it, and a report to see every row as a full table you can sort, search and export.",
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
    "what does this number mean",
    "what should I do about it",
    "export a report",
  ],
  minutes: 6,
  updated: "2026-11-11",
  sections: [
    {
      heading: "Three levels, two clicks from the top to every row",
      text: [
        "Level 1, the dashboard: Overview, Trends and Intelligence (the tabs at the top, and the menu). It fits on one screen on a computer: the date range and compare, your key numbers, Doing well and Focus, and six charts.",
        "Level 2, an area: Search Visibility, Lead Pipeline or Revenue & Cash, for example. Its numbers, its own Doing well and Focus, six charts and its reports by section, also on one screen.",
        "Level 3, a report as a full table: every row, with a search, a filter, a click on any column to sort it, and Export CSV. Every report of the area is listed on the left; All reports lists every area's.",
        "On a phone the same pages stack into one column and scroll: swipe the row of numbers sideways, and the charts follow one under another.",
      ],
    },
    {
      heading: "Doing well and Focus",
      text: [
        "The most important part of each page: three to five things moving the right way (green), and three to five that need you (amber), the biggest marked Major. They compare the latest month with your average of the three months before.",
        "Click an item, or What this means, for a plain explanation: what the number is, why it matters, and what the change means for you.",
        "A Focus item also has What to do: Try a small change (one thing to do this week) and Revisit your strategy (the bigger rethink if the small change is not enough).",
      ],
    },
    {
      heading: "Steps: from a number to a report",
      steps: [
        "Open Digital Presence → Insights → Overview (or the same in CRM & Marketing or Invoicing & Administration).",
        "Pick the date range (1, 3, 6 or 12 months) and what to compare it with. Every number and chart on the page follows.",
        "Read Doing well and Focus. Click What this means on an item, and What to do on a Focus item.",
        "Click the question mark on a chart for What is this?: how to read it, what it measures and how you are doing. The line under each chart says the same in one sentence.",
        "Click a bar in Score by area to filter the page to that area, or its arrow to open it. Clicking a number in the top row opens its area too.",
        "In an area, click a number to chart it, and a bar or slice to filter the page to that item. Click it again, or the X on its chip, to clear it.",
        "Click Full table on a chart, a section under Reports in this area, or All reports. Search, filter, sort and export the table; click a row for its detail, with Show only this on the dashboard.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The data is monthly, so the date ranges are whole months. A compare your history cannot hold yet (the same period last year needs more than a year of history) is grayed out, and the change is left blank.",
        "A filter narrows the charts by the same breakdown (a source, a channel, a service). The other numbers stay the whole area, and the chip says so.",
        "Every report the old All reports list held is still here: on the left of the full table, by area and section. Full analysis beside Table shows the report's longer reading.",
        "An Intelligence projection is a reading of your last 12 months, not a promise: the shaded band is the likely range.",
      ],
    },
  ],
};
