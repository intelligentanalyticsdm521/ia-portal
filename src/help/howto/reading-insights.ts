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
  updated: "2026-11-28",
  sections: [
    {
      heading: "Three levels, two clicks from the top to every row",
      asks: ["what are the three levels of insights", "dashboard area and report", "what is an area in insights", "search visibility lead pipeline revenue and cash", "insights on a phone", "swipe the numbers sideways", "does the dashboard fit on one screen", "how are insights pages laid out"],
      text: [
        "Level 1, the dashboard: Overview, Trends and Intelligence (the tabs at the top, and the menu). It fits on one screen on a computer: the date range and compare, your key numbers, Doing well and Focus, and six charts.",
        "Level 2, an area: Search Visibility, Lead Pipeline or Revenue & Cash, for example. Its numbers, its own Doing well and Focus, six charts and its reports by section, also on one screen.",
        "Level 3, a report as a full table: every row, with a search, a filter, a click on any column to sort it, and Export CSV. Every report of the area is listed on the left; All reports lists every area's.",
        "On a phone the same pages stack into one column and scroll: swipe the row of numbers sideways, and the charts follow one under another.",
      ],
    },
    {
      heading: "Doing well and Focus",
      asks: ["what is doing well and focus", "what does major mean on a focus item", "green and amber items on insights", "try a small change", "revisit your strategy", "what this means on an item", "why is a steady number not called out", "what needs my attention in insights", "what am i doing well"],
      text: [
        "The most important part of each page: three to five things moving the right way (green), and three to five that need you (amber), the biggest marked Major. Their changes use the comparison you pick at the top, the same as the numbers and the charts, so one number reads the same everywhere on the page. A number holding steady is not called out.",
        "Click an item, or What this means, for a plain explanation: what the number is, why it matters, and what the change means for you.",
        "A Focus item also has What to do: Try a small change (one thing to do this week) and Revisit your strategy (the bigger rethink if the small change is not enough).",
      ],
    },
    {
      heading: "Steps: from a number to a report",
      open: { label: "Open Insights Overview", route: "/app/services/arion_ia_insights_health" },
      asks: ["how do i read digital presence insights", "how to read my insights page", "open an area", "open the area button", "see the numbers link", "what is this question mark on a chart", "what is this on a chart", "click a number for its 12-month trend", "gray line on the trend", "click a bar in score by area", "show it on the main chart", "full table on a chart", "click a bar or slice to filter", "show only this on the dashboard", "drill down from a chart to the rows", "reports in this area", "what to do on a focus item"],
      steps: [
        "Open Digital Presence → Insights → Overview (or the same in CRM & Marketing or Invoicing & Administration).",
        "Pick the date range (1, 3, 6 or 12 months) and what to compare it with. Every number, chart, Doing well and Focus item on the page follows.",
        "Read Doing well and Focus. Click What this means on an item, and What to do on a Focus item. See it on an item opens the item's area; on that area's own page the link says See the trend and opens the number's trend. Inside What this means, See the numbers does the same. The number at the right of an item opens its trend too.",
        "Click the question mark on a chart for What is this?: how to read it, what it measures and how you are doing. The line under each chart says the same in one sentence.",
        "The first tile is the product's score, named for it (ARION score on Digital Presence, SPARK score, OLIVER score): one number out of 100, half its Trends score and half its Intelligence score, the same number as that product's card on Home. Trends and Intelligence each show their own score as their first tile.",
        "Click a number in the top row for its 12-month trend (the first tile, the score, opens Trends instead): this period, the period you compare with (in gray) and the change, in plain words. From the Overview, the Open button with the area's name (for example Open Search Visibility) goes on to that number's area.",
        "Click a bar in Score by area to filter the page to that area, or its arrow to open it.",
        "In an area, click a number for its trend, then Show it on the main chart to chart it; click a bar or slice to filter the page to that item. Click it again, or the X on its chip, to clear it.",
        "Click Full table on a chart, a section under Reports in this area, or All reports. On All reports, the category chips above the list (SEO, Website, Tax reports and so on) narrow it: pick one or more, and All brings everything back. Search, filter, sort and export the table; click a row for its detail, with Show only this on the dashboard.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["total contacts on trends does not match my contacts page", "why does total contacts differ from the contacts meter", "why is last year grayed out in compare", "why is the change left blank", "why are the date ranges whole months", "what is the shaded band on a projection", "is an intelligence projection a promise", "latest numbers bar at the top", "where did the old all reports list go", "stella insights vs argus insights", "why doesnt the chart add up to the card", "visits by channel and sessions", "does a filter change the other numbers", "what does a month mean on a card", "why is the card different from the month", "why does total contacts not match my contacts", "what does in 3 months mean on a card", "why is the score by product different from home"],
      text: [
        "The data is monthly, so the date ranges are whole months. A compare your history cannot hold yet (the same period last year needs more than a year of history) is grayed out, and the change is left blank.",
        "A filter narrows the charts by the same breakdown (a source, a channel, a service). The other numbers stay the whole area, and the chip says so.",
        "Every report the old All reports list held is still here: on the left of the full table, by area and section. Full analysis beside Table shows the report's longer reading.",
        "An Intelligence projection is a reading of your last 12 months, not a promise: the shaded band is the likely range.",
        "An Intelligence number that says this month (Collected this month, Open Rate this month) is the latest month, against its normal range or its 3-month average. One that says in 3 months (New Leads in 3 months) is where the model expects it to be three months from now, never below zero. Money reads in dollars. A number that grew from about nothing says up from near zero instead of a huge percentage.",
        "A card that counts what happened in a month (New Leads, Income) says a month after its name when the date range is longer than one month: New Leads a month is the monthly average over those months, so it can differ from the month's own number. Pick 1 mo for the latest month alone. Counts are whole numbers.",
        "A card that is a size (Total Contacts, Outstanding Receivables) is the size at the end of the latest month, the same as the list or the page it counts (Total Contacts and the All count on Contacts both count each person once and leave out the entry that stands for your own business), never an average of sizes. Total Contacts is the All number on CRM & Marketing → CRM → Contacts and the CONTACTS meter: every contact nobody deleted.",
        "When a source has not reported for a while, the windows end at its latest month with numbers, and the bar at the top says which month that is (Latest numbers).",
        "STELLA Insights (Ledger & Reporting) is the same page for your books: your income, expenses, net profit and cash, what your statements say as Doing well and Focus, and every statement with its Export and Print. ARGUS Insights is the whole business: the Business Pulse, each product's Score (the same number Home shows), and the numbers that run across products, built from ARION's and SPARK's own numbers.",
        "Insights never shows a made-up number as yours. A number nothing counts yet says Not enough data yet; a page with no numbers at all says what will fill it; and where a sample is shown on a test site, the page says Sample data, not your numbers.",
        "A chart that splits one number states that number, not its own sum: the note under Visits by channel is your Visits (people who stayed or clicked), the same as the Visits card, and the bars split it by channel.",
      ],
    },
    // 20 Nov 2026, Brandon: "Yes, engaged only". Words read from analytics/arionDashboards.ts (the Visits card hint).
    {
      heading: "What Visits counts",
      asks: ["what does visits mean on my insights", "why are my visits lower than before", "what is an engaged visit", "are bots counted in my website visits", "why does google analytics show more sessions than my insights", "how many visits does my website get", "i'm having problems understanding my visit numbers"],
      text: [
        "Visits on ARION Insights, Digital Brand Strategy and Ask IDA count the people who stayed or clicked: a visit where the person stayed at least 10 seconds, looked at two pages or took an action (Google Analytics calls these engaged sessions). Bot and drive-by visits aren't counted.",
        "That is why your visits can read lower than the Sessions number inside Google Analytics itself, which counts every visit including bots. Your own visits are still in the number until you leave them out (Settings, ARION, Publishing, Your own visits).",
        "Direct means people who typed your address or used a bookmark, or came from somewhere that does not say where.",
      ],
    },
    {
      heading: "Steps: clear a filter on an Insights page",
      asks: ["how do I get rid of the filter on my insights", "why is my insights page only showing some of my data", "how do I see everything again", "x on the chip", "clear the filter on my insights", "chip near the top of insights", "page is filtered to one lead source", "remove a filter i clicked by accident", "why cant i click new contacts by source"],
      steps: [
        "When an Insights page is filtered, for example to one lead source or one stage, a small chip near the top names the filter.",
        "Click the X on the chip (Clear the filter) to see everything again.",
        "Numbers such as New contacts by source, New leads by source and Change in cash are measures on the charts, not buttons: click a bar or a row to filter to it.",
      ],
    },
    // 17 Nov 2026 (the bank written from the code). Words read from components/insights/InsightsBI.tsx: the
    // score tiles and their tips, Date range and Compare to, Reset, the trend popup, the full table (Search this
    // table, Filter the rows, Table / Full analysis, Export CSV), All reports (Find a report, the category chips,
    // More reports) and the row popup (Show only ... on the dashboard, The records are on ...).
    {
      heading: "Steps: read a score and see what moved it",
      open: { label: "Open Insights Overview", route: "/app/services/oliver_ia_insights_health" },
      asks: ["what does my score out of 100 mean", "why did my score drop this month", "how is my score worked out", "why did my score go down", "what moved my score this month", "my score went up why", "hover the score tile", "no change since last month", "arrow and points on the score tile", "lowest area under score by area", "which area is hurting my score", "is my score compared with other businesses"],
      steps: [
        "Open Invoicing & Administration → Insights → Overview (or the same page in another product's menu). The first tile is the product's score out of 100, with an arrow and how many points it moved since last month.",
        "Hover the score for the detail. No change since last month and First month: nothing to compare mean what they say.",
        "Read Doing well and Focus beside it: they are the numbers that moved the score up and down. The biggest Focus item is marked Major. Click What this means on one for a plain explanation, and What to do on a Focus item.",
        "In Score by area, each bar is one area's score. Click a bar to filter the page to that area, or its arrow to open the area. The lowest area is named in the note under the chart.",
        "Open the Trends tab to see every area's score and how it is moving. Inside an area, each number shows its change against the period you compare with.",
        "A score is a reading of your own numbers, this month against last month.",
      ],
    },
    {
      heading: "Steps: change the date range and what you compare with, and reset them",
      open: { label: "Open Insights Overview", route: "/app/services/spark_ia_insights_health" },
      asks: ["change the dates on my insights", "compare this month to last year", "reset the insights page", "1 mo 3 mo 6 mo 12 mo buttons", "show 12 months instead of 3", "previous period or last year", "compare to box", "what does reset go back to", "cash basis or accrual basis on insights", "pick the month on my books insights", "look at a longer period"],
      steps: [
        "Open CRM & Marketing → Insights → Overview (or the same page in another product's menu).",
        "Under Date range at the top, click 1 mo, 3 mo, 6 mo or 12 mo. The data is monthly, so ranges are whole months.",
        "Under Compare to, pick Previous period or Last year (the same period last year). A choice your history cannot fill yet is grayed out.",
        "Every number, chart and Doing well and Focus item on the page follows, and the choice stays as you open an area or a report.",
        "Click Reset on the bar to go back to 3 months against the previous period, with any filter cleared.",
        "On your books (Ledger & Reporting → Insights → Overview) the controls are Month and Cash basis or Accrual basis as well.",
      ],
    },
    {
      heading: "Steps: search, sort and filter a report's full table",
      open: { label: "Open Insights Overview", route: "/app/services/spark_ia_insights_health" },
      asks: ["sort a report by biggest first", "search inside an insights report", "see the detail of one row", "search this table", "all rows box", "filter the rows in a report", "click a column heading to sort", "turn the sort order around", "sort a report on my phone", "how do i see the months of a row on my phone", "full analysis vs table", "the records are on link", "how many rows are showing"],
      steps: [
        "Open CRM & Marketing → Insights → Overview (or the same page in another product's menu), click All reports and pick a report from the list on the left. It opens as a full table.",
        "Type in Search this table to find a row. The line above the table says how many of the rows are showing.",
        "Use the box beside the search (All rows) to show only one kind of row.",
        "Click a column heading to sort by it; click again to turn the order around.",
        "On a phone each row is a card: its number and its change on top, the other columns as lines, and More on the card for the months. The Sort picker above the cards sorts by any column, either way round.",
        "Click a row for its detail: its numbers for this period and the one you compare with, the change, and its own trend. Show only (the row's name) on the dashboard filters the area page to it, and The records are on opens the page where those records live.",
        "Table and Full analysis switch between the rows and the report's longer reading. The question mark opens What is this? for the report.",
      ],
    },
    {
      heading: "Steps: export an Insights report",
      open: { label: "Open Insights Overview", route: "/app/services/oliver_ia_insights_health" },
      asks: ["download an insights report", "export my marketing report to a spreadsheet", "can I print an insights report", "export csv button", "open an insights report in excel", "is there a pdf of an insights report", "print my books statements", "export a website report to csv", "export my books statements as excel or pdf"],
      steps: [
        "Open Invoicing & Administration → Insights → Overview (or the same page in another product's menu), click All reports and pick the report. It opens as a full table.",
        "Search, filter and sort it to what you want first, then click Export CSV at the top of the report. The file opens in Excel or any spreadsheet.",
        "Insights reports for your website, marketing and jobs export as CSV only; there is no PDF or Print button on them.",
        "The statements for your books are different: on Ledger & Reporting → Insights → Reports each one has Export as CSV, Excel or PDF, and Print.",
        "To build a report of your own and have it emailed on a schedule, that is Custom Software → IDA Visual Analytics & Custom Reports → Report Builder.",
      ],
    },
    {
      heading: "Steps: find a report in All reports",
      open: { label: "Open Insights Overview", route: "/app/services/arion_ia_insights_health" },
      asks: ["where is the list of all my reports", "find a report by name", "what are the chips above the report list", "can i search for a report", "find a report box", "all reports button", "more reports at the bottom of the list", "where is my seo report and its schedule", "show reports from every area", "pick more than one category chip", "tax reports chip", "look up a report", "find a report under insights"],
      steps: [
        "Open Digital Presence → Insights → Overview (or the same page in another product's menu) and click All reports at the top.",
        "The list on the left holds every report of that product, grouped by area. Type in Find a report to search it by name.",
        "Click a category chip above the list (SEO or Website, for example, or Tax reports for your books) to narrow it. You can pick more than one, and All brings everything back.",
        "Under More reports at the bottom of the list are the product's extra reports, such as your SEO report and its schedule, or the Accountant pack for your books.",
        "When you opened the list from one area, Show reports from every area widens it.",
      ],
    },
    {
      heading: "Steps: see how often your SEO report is made",
      open: { label: "Open SEO Reports", route: "/app/services/arion_seo_reports" },
      asks: ["how often is my seo report made", "when is my next seo report", "change my seo report schedule", "every 2 weeks seo report", "weekly seo report", "why is my seo report not monthly", "seo report how often"],
      steps: [
        "Open Digital Presence → Insights → Overview, click All reports, and under More reports open the SEO report.",
        "Your SEO add-on sets how often a report is made: Essentials once a month (the first Monday), Growth every 2 weeks, Authority every week. Reports are always made on a Monday.",
        "To change it, pick Every week, Every 2 weeks or Every month in the Schedule box (How often) and click Save schedule. A schedule you set stays as you set it, even if your SEO add-on changes.",
        "Every report made so far is under Past reports, with its period and when it was made.",
      ],
    },
    // DRAFT 25 Nov 2026 (page-by-page review of 7 Dec, projects/PAGE_BY_PAGE_2026-12-07.md): words read from the page's code; not merged until Brandon's yes.
    {
      heading: "Steps: read Trends and Intelligence in CRM & Marketing",
      open: { label: "Open CRM & Marketing Trends", route: "/app/services/spark_ia_insights_trends" },
      asks: ["how are my leads and campaigns trending", "crm and marketing trends page", "contact health lead pipeline campaign performance deliverability areas", "automation and retention area", "churn prediction and campaign roi", "list growth forecast", "where is intelligence for my marketing", "trends score for my marketing", "is my email getting worse over time", "pipeline and customer value area", "I'm having problems reading the marketing trends page"],
      steps: [
        "Open CRM & Marketing → Insights → Trends. It comes with SPARK Standard; Intelligence, the next row of the menu, comes with SPARK Pro.",
        "At the top, pick 1 mo, 3 mo, 6 mo or 12 mo and compare with the Previous period or Last year. Every number, chart and item on the page follows.",
        "The row of numbers starts with your Trends score, then each area's main number, such as Total Contacts, New Leads, Emails Sent, Delivery Rate and Active Automations. Click a number for its 12-month trend.",
        "IDA says lists Doing well and Focus across the areas. On an item, What this means explains it, What to do (on a Focus item) says what to try, and See it opens its area.",
        "The five Trends areas are Contact Health, Lead Pipeline, Campaign Performance, Deliverability, and Automation & Retention. Click an area's chart to open it: its numbers, its own Doing well and Focus, its charts and its reports.",
        "Open CRM & Marketing → Insights → Intelligence for where things are heading: the Intelligence score and the areas Churn Prediction, Campaign ROI, Pipeline & Customer Value, and List Growth Forecast, each with the next three months projected and the likely range shaded.",
        "A projection is a reading of your last 12 months, not a promise. All reports at the top lists every report as a full table you can search, sort and export.",
      ],
    },
    {
      heading: "Steps: read Trends and Intelligence in Invoicing & Administration",
      open: { label: "Open Invoicing & Administration Trends", route: "/app/services/oliver_ia_insights_trends" },
      asks: ["how are my jobs and revenue trending", "invoicing and administration trends page", "revenue and cash jobs and operations sales pipeline areas", "crew and capacity area", "customer retention area", "demand forecast and cash pressure", "crew utilization forecast", "where is intelligence for my jobs", "trends score for my office", "booked-ahead days number", "I'm having problems reading the jobs trends page"],
      steps: [
        "Open Invoicing & Administration → Insights → Trends. Intelligence, the next row of the menu, comes with OLIVER Pro.",
        "At the top, pick 1 mo, 3 mo, 6 mo or 12 mo and compare with the Previous period or Last year. Every number, chart and item on the page follows.",
        "The row of numbers starts with your Trends score, then each area's main number, such as Revenue Collected, Jobs Completed, Quotes Sent and Booked-Ahead Days. Click a number for its 12-month trend.",
        "IDA says lists Doing well and Focus across the areas. On an item, What this means explains it, What to do (on a Focus item) says what to try, and See it opens its area.",
        "The five Trends areas are Revenue & Cash, Jobs & Operations, Sales Pipeline, Crew & Capacity, and Customer Retention. Click an area's chart to open it. Full table on a chart opens a report, Receivables Aging for example, where you can search, sort, filter and export every row.",
        "Open Invoicing & Administration → Insights → Intelligence for where things are heading: the Intelligence score and the areas Demand Forecast, Cash Pressure, Pipeline Revenue, Churn & Retention, and Crew Utilization, each with the next three months projected and the likely range shaded.",
        "A projection is a reading of your last 12 months, not a promise. All reports at the top lists every report as a full table you can search, sort and export.",
      ],
    },
    {
      heading: "Steps: read Intelligence in Digital Presence",
      open: { label: "Open Digital Presence Intelligence", route: "/app/services/arion_ia_insights_intelligence" },
      asks: ["where is my website heading", "digital presence intelligence page", "visibility trajectory", "conversion forecast for my website", "local momentum area", "content and site risk", "intelligence score for my website", "next three months projected for my website", "what the models read", "I'm having problems reading the website intelligence page"],
      steps: [
        "Open Digital Presence → Insights → Intelligence. It comes with ARION Pro.",
        "At the top, pick 1 mo, 3 mo, 6 mo or 12 mo and compare with the Previous period or Last year. Every number, chart and item on the page follows.",
        "The page has the same one-screen shape as Trends: the Intelligence score, then IDA says with Doing well and Focus from what the models read in your last 12 months.",
        "The four areas are Visibility Trajectory, Conversion Forecast, Local Momentum, and Content & Site Risk. Each small chart shows its history and the next three months projected, with the likely range shaded. Click one to open the area: its forecast, the months that were unusual and its reports as full tables.",
        "On a Focus item, What to do gives one small change to try and a bigger rethink if that is not enough.",
        "A projection is a reading of your last 12 months, not a promise. All reports at the top lists every report as a full table you can search, sort and export.",
      ],
    },
    {
      heading: "Steps: read Trends for your books (Ledger & Reporting)",
      open: { label: "Open Ledger & Reporting Insights", route: "/app/services/stella_ia_insights_trends" },
      asks: ["how are my books trending", "ledger and reporting trends page", "profitability cash flow unit economics revenue quality the books", "open an area on my books insights", "cash basis or accrual basis on trends", "is my profit going up or down", "trend of my income and expenses", "does stella have an intelligence page", "I'm having problems reading the books trends page"],
      steps: [
        "Open Ledger & Reporting → Insights → Trends. It shows every area of your books on one page.",
        "At the top, pick 1 mo, 3 mo, 6 mo or 12 mo and compare with the Previous period or Last year. Under them, Month sets where the reports end, and Cash basis or Accrual basis sets how money is counted. Every number follows.",
        "Open an area lists Profitability, Cash Flow, Unit Economics, Revenue Quality and The books. Each opens on one screen with its numbers, what your statements say and its reports.",
        "Click a number, Income or Change in cash for example, for its trend over the year against the months you compare with.",
        "IDA says shows Doing well and Focus from your books themselves: whether the books balance, what you are owed and how much of it is late. What to do on a Focus item says what to try.",
        "Ledger & Reporting has no Intelligence page: its menu goes Overview, Trends, Financial Strategy and Reports. Every statement is on Ledger & Reporting → Insights → Reports.",
      ],
    },
  ],
};
