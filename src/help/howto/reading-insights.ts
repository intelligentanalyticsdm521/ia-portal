import type { HelpTopic } from "./types";

// Words read 11 Nov 2026 from src/components/insights/InsightsBI.tsx (Insights BI v2 for ARION,
// SPARK and OLIVER, approved by Brandon 11 Nov 2026: level 1 Overview / Trends / Intelligence,
// level 2 an area, level 3 a report as a full table; the Doing well and Focus section; What this
// means; What to do; What is this? and the product note on every chart and report) and
// src/components/SubNav.tsx (Insights is the last group of the menu: Overview, Trends, Intelligence).
// Updated 11 Nov 2026 (Insights round 2, Brandon's walk Part 2): one comparison everywhere, a click on
// any number opens its 12-month trend, See the numbers on an area page opens the trend; STELLA and
// ARGUS Insights are on the same pages.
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
        "The most important part of each page: three to five things moving the right way (green), and three to five that need you (amber), the biggest marked Major. Their changes use the comparison you pick at the top, the same as the numbers and the charts, so one number reads the same everywhere on the page. A number holding steady is not called out.",
        "Click an item, or What this means, for a plain explanation: what the number is, why it matters, and what the change means for you.",
        "A Focus item also has What to do: Try a small change (one thing to do this week) and Revisit your strategy (the bigger rethink if the small change is not enough).",
      ],
    },
    {
      heading: "Steps: from a number to a report",
      steps: [
        "Open Digital Presence → Insights → Overview (or the same in CRM & Marketing or Invoicing & Administration).",
        "Pick the date range (1, 3, 6 or 12 months) and what to compare it with. Every number, chart, Doing well and Focus item on the page follows.",
        "Read Doing well and Focus. Click What this means on an item, and What to do on a Focus item. See the numbers opens the item's area; on that area's own page it opens the number's trend. The number at the right of an item opens its trend too.",
        "Click the question mark on a chart for What is this?: how to read it, what it measures and how you are doing. The line under each chart says the same in one sentence.",
        "Click any number in the top row for its 12-month trend: this period, the period you compare with (in gray) and the change, in plain words. From the Overview, Open the area goes on to that number's area.",
        "Click a bar in Score by area to filter the page to that area, or its arrow to open it.",
        "In an area, click a number for its trend, then Show it on the main chart to chart it; click a bar or slice to filter the page to that item. Click it again, or the X on its chip, to clear it.",
        "Click Full table on a chart, a section under Reports in this area, or All reports. On All reports, the category chips above the list (SEO, Website, Tax reports and so on) narrow it: pick one or more, and All brings everything back. Search, filter, sort and export the table; click a row for its detail, with Show only this on the dashboard.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The data is monthly, so the date ranges are whole months. A compare your history cannot hold yet (the same period last year needs more than a year of history) is grayed out, and the change is left blank.",
        "A filter narrows the charts by the same breakdown (a source, a channel, a service). The other numbers stay the whole area, and the chip says so.",
        "Every report the old All reports list held is still here: on the left of the full table, by area and section. Full analysis beside Table shows the report's longer reading.",
        "An Intelligence projection is a reading of your last 12 months, not a promise: the shaded band is the likely range.",
        "When a source has not reported for a while, the windows end at its latest month with numbers, and the bar at the top says which month that is (Latest numbers).",
        "STELLA Insights (Ledger & Reporting) is the same page for your books: your income, expenses, net profit and cash, what your statements say as Doing well and Focus, and every statement with its Export and Print. ARGUS Insights is the whole business: the Business Pulse, each product's score, and the numbers that run across products, built from ARION's and SPARK's own numbers.",
        "Insights never shows a made-up number as yours. A number nothing counts yet says Not enough data yet; a page with no numbers at all says what will fill it; and where a sample is shown on a test site, the page says Sample data, not your numbers.",
        "A chart that splits one number states that number, not its own sum: the note under Visits by channel is your Sessions, the same as the Sessions card, and the bars split it by channel.",
      ],
    },
    {
      heading: "Steps: clear a filter on an Insights page",
      asks: ["how do I get rid of the filter on my insights", "why is my insights page only showing some of my data", "how do I see everything again"],
      steps: [
        "When an Insights page is filtered, for example to one lead source or one stage, a small chip near the top names the filter.",
        "Click the X on the chip (Clear the filter) to see everything again.",
        "Numbers such as New contacts by source, New leads by source and Change in cash are measures on the charts, not buttons: click a bar or a row to filter to it.",
      ],
    },
  ],
};
