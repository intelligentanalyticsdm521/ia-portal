import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/components/insights/InsightsPage.tsx (InsightsHome, the area page
// with its Summary, section tabs and report tabs, InsightsCatalogue "Reports" with "Search every
// report") and src/components/insights/insightsParts.tsx.
export const TOPIC: HelpTopic = {
  id: "reading-insights",
  group: "insights",
  title: "Reading your Insights",
  short: "Reading your Insights",
  answer:
    "Every Insights page reads the same way. Take {path}: your scores first, each with one sentence on what moved it, then one card per area. An area opens on its Summary, its sections and reports are tabs, and All reports at the bottom lists every report, searchable.",
  learn: "To learn how to read a score and get to a report:",
  path: ["Digital Presence", "Insights"],
  open: { label: "Open Insights", route: "/app/services/arion_ia_insights_health" },
  tour: ["arion.arion_ia_insights_health", "argus.argus_health"],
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
  ],
  minutes: 5,
  updated: "2026-10-31",
  sections: [
    {
      heading: "How an Insights page is laid out",
      text: [
        "The top row is your scores, each out of 100, with the change since last month (for example +3 points) and one sentence on what moved it. Read the sentence first: it says where to look.",
        "Below are the area cards, grouped as Trends (where you stand and which way you are moving) and Intelligence (modeled: where things are heading). Each card has the area's score, its change and its sentence.",
        "At the bottom, All reports opens every report for that product in one list.",
      ],
    },
    {
      heading: "Steps: from a score to a report",
      steps: [
        "Open Digital Presence → Insights (or any product's Insights).",
        "Read your scores and the sentence under each.",
        "Click the area card the sentence points to, for example Search Visibility. It opens on its Summary: the score, the one sentence, each section's score with a button per report, and the top priorities.",
        "Press a report's button on a section card to open it. Or press the section's tab, then the report's tab under it.",
        "In a section, Why this score explains the number, and Detail reports lists its reports, each opening in its tab.",
        "The address keeps the tab you are on, so a link, a refresh or Back lands on the same one.",
      ],
    },
    {
      heading: "Steps: find any report",
      steps: [
        "Press All reports at the bottom of the Insights page.",
        "Type in Search every report: a name, a question or an area, like traffic or reviews.",
        "Click a report to open it in its area's tab.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A green change is up, a red one is down. A score that says first month has no last month to compare with yet.",
        "If a report says it has nothing to show for this period yet, the section's Summary opens instead.",
        "Still collecting data means the reports appear as soon as there is something real to say.",
      ],
    },
  ],
};
