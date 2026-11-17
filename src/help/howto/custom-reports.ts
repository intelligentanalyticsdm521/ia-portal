// custom-reports.ts - IDA Visual Analytics & Custom Reports (FORGE): your own reports, dashboards,
// schedules and exports. 16 Nov 2026: STELLA's Custom Reporting moved here (Brandon: "the rest goes
// into IDA Visual Analytics & Custom Reports or whatever we're naming that software"; A10-2). Words
// read from pages/stella/reporting/* (the same screens) and pages/forge/ForgeCustomReportsRoute.tsx.
import type { HelpTopic } from "./types";
import { VISUAL_ANALYTICS_NAME, customReportsPath, customReportsPathText } from "../../lib/customReportsHome";

export const TOPIC: HelpTopic = {
  id: "custom-reports",
  group: "stella",
  title: `Build your own reports in ${VISUAL_ANALYTICS_NAME}`,
  short: "Custom reports",
  answer:
    `Your own reports, dashboards, scheduled reports and exports live in {path}, part of FORGE. Pick the data from your books and the fields, and it totals the numbers; save the report, pin it to a dashboard, send it on a schedule or export it. It is coming soon: a business that had saved a report in STELLA keeps using it there. Your accounting reports (profit and loss, balance sheet and the rest) are in STELLA, under Insights, Reports.`,
  learn: "To learn how to build one:",
  path: customReportsPath("Report Builder"),
  open: { label: "Open the Report Builder", route: "/app/services/forge/reports/builder" },
  tour: ["forge.stella_report_library", "forge.stella_report_builder", "forge.stella_report_dashboards", "forge.stella_report_scheduled", "forge.stella_report_exports"],
  selfGuided: ["forge.stella_report_builder"],
  asks: [
    "where did custom reporting go",
    "build a report",
    "custom report",
    "where is the report builder",
    "schedule a report",
    "email a report every month",
    "make a dashboard",
    "export my data to excel",
    "get my raw data",
    "ida visual analytics",
    "how do I export a report",
    "how do I download a report as a pdf",
    "how do I make a dashboard of my reports",
    "how do I remove a report from a dashboard",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        `${VISUAL_ANALYTICS_NAME} is where you build reports of your own from your books. It used to be STELLA's Custom Reporting; since 16 Nov 2026 it is part of FORGE (Custom Software in the menu), with the same screens and the same saved reports.`,
        "It is coming soon. A business that had saved a report, a dashboard or a schedule keeps using them; everyone else sees a Coming soon page with a link to the accounting reports, which stay in STELLA under Insights, Reports.",
      ],
    },
    {
      heading: "Build and save a report",
      steps: [
        `Open ${customReportsPathText("Report Builder")}.`,
        "Click Data you can report on and pick the data to build from, for example Transactions.",
        "Click fields on the left: a number is totaled, a date or a name groups the rows. The preview fills in as you click.",
        "Pick a chart under Show it as, and add filters under Only include.",
        "Click Save report, type a name and press Save. It lands in the Report Library.",
        "Export to Excel or Export to CSV takes the rows behind the preview out as a spreadsheet.",
      ],
    },
    {
      heading: "Dashboards, schedules and exports",
      steps: [
        `Open ${customReportsPathText("Dashboards")}, click New dashboard, then Add a report to pin saved reports to it.`,
        `Open ${customReportsPathText("Scheduled Reports")}, click Schedule a report, pick a saved report, how often and who gets it. Run it once by hand first to check it arrives.`,
        `Open ${customReportsPathText("Exports")} to download any saved report as CSV, Excel or PDF, and to see everything that has run.`,
      ],
    },
    {
      heading: "Steps: put reports on a dashboard, and export them",
      asks: ["how do I put my reports on one page", "how do I download a saved report", "how do I take a report off a dashboard"],
      steps: [
        "To take a saved report out as a spreadsheet or a PDF, open Custom Software → IDA Visual Analytics & Custom Reports → Exports. Under Export a report, pick the report and the format and export it. Everything that has run is listed under it, with the When, Report, Kind, Format, Rows and Status.",
        "To put the reports you check often on one page, open Custom Software → IDA Visual Analytics & Custom Reports → Dashboards and click New dashboard. Give it a Name (for example Monday morning) and save.",
        "Open the dashboard, click Add a report, pick Which report?, and click Add. A new dashboard shows as empty until you add one.",
        "To take a report off a dashboard, click the bin on it (Remove from this dashboard). The report itself is not deleted.",
      ],
    },
  ],
};
