// customReportsPages.ts - the Tour and Self Guided copy for the five custom report screens, which
// live in FORGE > IDA Visual Analytics & Custom Reports since 16 Nov 2026 (lib/customReportsHome.ts;
// Brandon A10-2 and 16 Nov). forgePages.ts spreads customReportsPages("FORGE"); the "STELLA" words are
// kept for the record of what the screens taught in STELLA (the parity test compares the two).
//
// Self Guided (the Report Builder's doIt): pick the data, click a field, save the report with a name.
// Nothing here touches money; a saved report can be deleted from the Report Library.
import type { PageContentMap } from "../pageGuide";

export type CustomReportsHome = "STELLA" | "FORGE";

export function customReportsPages(home: CustomReportsHome): PageContentMap {
  const where = home === "FORGE"
    ? "They live in FORGE (Custom Software), under IDA Visual Analytics & Custom Reports, and read your STELLA books."
    : "";
  return {
    stella_report_library: {
      body:
        `Your saved reports, in folders. Run one, change its chart, or export it straight from the row. This is where a report you built last quarter is still waiting.${where ? ` ${where}` : ""}`,
    },
    stella_report_builder: {
      title: "Report Builder: pick fields, get a report",
      body:
        "Choose the fields you care about and it works out the rest: numbers get totaled, everything else becomes a grouping. Change the date bucket, switch the chart, add a filter, save it. The preview runs the same engine a saved or scheduled report uses, so what you see is genuinely what you'll get.",
      onPage: [
        {
          title: "Data you can report on",
          body:
            "The button beside From lists every set of data STELLA publishes for reports, what each one holds and its fields. It is read-only: pick one to build from. Your data changes only on STELLA's own pages, never here.",
          // The button itself (the stop lit nothing and its card sat over the button; sixth pre-walk pass, 27 Nov 2026).
          targetSelector: '[data-tour="report-data-picker"]',
          placement: "right",
        },
        {
          title: "Take the data out",
          body:
            "Export to Excel or CSV gives you the rows behind the preview as a spreadsheet. That is how you get your raw data: any report, any time.",
          // Export to Excel, the first of the two buttons (the stop lit nothing; sixth pre-walk pass, 27 Nov 2026).
          targetSelector: '[data-tour="report-export"]',
          placement: "bottom",
        },
      ],
      doIt: [
        {
          targetSelector: '[data-tour="report-data-picker"]',
          advance: "click",
          waitForMs: 2500,
          title: "See what you can report on",
          body: "Click Data you can report on. It lists every set of data from your books and its fields.",
          placement: "right",
        },
        {
          targetSelector: '[data-tour="report-data-use"]',
          advance: "click",
          waitForMs: 1500,
          title: "Pick the data",
          body: "Click Use this on the data you want to build from, for example Transactions.",
          placement: "left",
          whenMissing: "The data you are already building from says Building from this. Close the window to keep it.",
        },
        {
          targetSelector: '[data-tour="report-field"]',
          advance: "click",
          waitForMs: 1500,
          title: "Click a field",
          body: "Click a field on the left. A number is totaled; a date or a name groups the rows. The preview fills in.",
          placement: "right",
        },
        {
          targetSelector: '[data-tour="report-save"]',
          advance: "click",
          waitForMs: 2000,
          title: "Keep it",
          body: "Click Save report.",
          placement: "bottom",
        },
        {
          targetSelector: '[data-tour="report-save-name"]',
          advance: "input",
          waitForMs: 1500,
          title: "Name it, then save",
          body: "Type a name, for example Spend by month, then press Save. It lands in the Report Library, ready to run, schedule or export. Delete it there if it was only practice.",
          placement: "bottom",
        },
      ],
    },
    stella_report_dashboards: {
      body:
        "Several reports on one screen, each tile running its own query. The thing to have open on a Monday morning rather than clicking through five separate reports.",
    },
    stella_report_scheduled: {
      title: "Scheduled Reports: set it, then check it worked",
      body:
        "Have a report built and delivered on a schedule. Run it once by hand first: a schedule that quietly fails for a month is worse than no schedule, and the row shows failures in red with the reason.",
    },
    stella_report_exports: {
      body:
        "CSV, Excel and PDF copies of any saved report, with one history covering both manual exports and scheduled runs. This, and the Report Builder's own export, is how you take your raw data out.",
    },
  };
}
