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
        "Under Fields, click Data you can report on, find the set of data you want (Transactions, for example) and click Use this.",
        "Click fields to add them. A date or a name groups the rows (Grouped by) and a number is totaled (Measuring). Try Amount and Date from Transactions for what you spent by month. The Preview fills in as you click and says how many rows it found.",
        "Under Show it as, pick Table, Bar, Line, Area, Pie or Big number.",
        "Under Only include, add a filter: pick the field, a rule such as is, is not, is after / more than or is empty, and the value.",
        "Click Save report, type a Name (a Description and a Folder are optional) and save. It lands in the Report Library. Start over clears the builder.",
        "Export to Excel and Export to CSV at the top download the rows behind the preview without saving.",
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
    // 17 Nov 2026 (the bank written from the code). Words read from pages/stella/reporting/ReportBuilderPage.tsx,
    // ReportLibraryPage.tsx, DashboardsPage.tsx, ScheduledReportsPage.tsx, ExportsPage.tsx and
    // pages/forge/ForgeCustomReportsRoute.tsx (the Coming soon card).
    {
      heading: "Steps: run, favorite or delete a saved report (Report Library)",
      asks: ["how do I delete a custom report", "where are my saved reports", "run a report I saved"],
      steps: [
        "Open Custom Software → IDA Visual Analytics & Custom Reports → Report Library. Saved reports are grouped by folder; one with no folder is under Ungrouped.",
        "Click Run on a report to open it with today's numbers. In the open report, pick CSV, Excel or PDF from Export… to download it, and Back to library to return.",
        "Click the star on a report to add it to your favorites, and again to remove it.",
        "To delete a report, click the bin on its row and confirm. This removes the saved report for good.",
        "Build a new report opens the Report Builder. The line at the top says how many saved reports your plan allows.",
      ],
    },
    {
      heading: "Steps: schedule a report to run and email itself",
      asks: ["email me a report every month", "send a report to my accountant automatically", "set up a scheduled report"],
      steps: [
        "Open Custom Software → IDA Visual Analytics & Custom Reports → Scheduled Reports and click Schedule a report. The report must be saved in the Report Library first.",
        "Pick Which report?, How often (daily, weekly, monthly or quarterly) and the Format (Excel, CSV or PDF).",
        "Under Email it to (optional), type the addresses it should go to. Leave it blank and each run is only saved to Report history.",
        "Click Schedule it. Then click Run it now on the new schedule to check it does what you expect: the note says how many rows it ran and who it was emailed to.",
        "Every run lands in Report history at the bottom of the page, with When, Report, Format, Rows, Status and the File.",
        "Only your own saved reports can be scheduled. The accounting statements (profit and loss, balance sheet) are downloaded by hand on Ledger & Reporting → Insights → Reports.",
      ],
    },
    {
      heading: "Steps: pause, resume or delete a scheduled report",
      asks: ["stop a report from emailing", "cancel a scheduled report", "my scheduled report says last run failed"],
      steps: [
        "Open Custom Software → IDA Visual Analytics & Custom Reports → Scheduled Reports.",
        "Under Schedules, each schedule shows how often it runs, its next run date, and ran with a date, never run or last run failed.",
        "Click the pause button on a schedule to stop it running; it then shows paused. Click it again to resume.",
        "Click the bin and confirm to delete the schedule. The report itself is kept in the Report Library.",
        "If it says last run failed, the reason is shown under the schedule. Open the report in the Report Library and run it there to check it, then click Run it now on the schedule.",
      ],
    },
    {
      heading: "Steps: delete a dashboard",
      asks: ["how do I delete a dashboard", "remove a dashboard I made", "get rid of an old dashboard"],
      steps: [
        "Open Custom Software → IDA Visual Analytics & Custom Reports → Dashboards and pick the dashboard.",
        "Click the bin beside the dashboard's name and confirm. The dashboard is deleted; the reports that were on it are not.",
        "To take only one report off it, click the bin on that report's tile instead (Remove from this dashboard).",
        "These are dashboards of your own saved reports. The Dashboard at the top of each product's menu, and the Insights pages, are built for you and cannot be deleted.",
      ],
    },
    {
      heading: "Steps: when the page says coming soon",
      asks: ["custom reports says coming soon", "why can't I open the report builder", "when can I build my own reports"],
      steps: [
        "Open Custom Software → IDA Visual Analytics & Custom Reports → Report Builder. If the page shows a card ending in coming soon, your business does not have the report builder yet: it is coming soon as IDA Visual Analytics & Custom Reports, part of FORGE.",
        "A business that had already saved a report, a dashboard or a schedule keeps using all five pages.",
        "Until then, your accounting reports are ready to use: click Open STELLA Insights, Reports on the card, or open Ledger & Reporting → Insights → Reports, for profit and loss, the balance sheet, cash flow, the trial balance, the general ledger, what you're owed and owe, sales tax, 1099 and the accountant pack, each with Export and Print.",
        "For scores and charts of your marketing, jobs and website, use the Insights group at the bottom of each product's menu.",
      ],
    },
  ],
};
