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
  path: ["Automations & Integrations", "Insights", "Insights"],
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
  updated: "2026-12-08",
  sections: [
    {
      heading: "What Insights are",
      asks: ["what are insights", "which scores make up the pulse", "what are the scores out of 100", "what does the sentence under a score say"],
      text: [
        "Insights turn your own data into scores out of 100 and reports. Each score shows the change since last month and one sentence on what moved it.",
        "The Business Pulse is one score for the whole business, from your Digital Presence, CRM & Marketing and Invoicing & Administration scores. Its sentence says which product moved it.",
      ],
    },
    {
      heading: "Steps: find your scores",
      asks: ["where do i see my scores", "where is my stella score", "does my bookkeeping have a score", "where is intelligence for my books", "i'm having problems finding the score on stella insights", "where is my arion score", "where is my business pulse score", "what is under insights in digital presence", "insights for jobs and invoices", "insights for marketing", "insights for my website and search", "insights for my books", "overview trends and intelligence pages", "where things are heading over the next 3 months", "next three months projected", "does ledger and reporting have an intelligence page", "which product has reports as its own menu row", "where is the accountant pack", "where are the insights menus", "all my scores in one place", "how is my business doing"],
      steps: [
        "For everything at once, open Automations & Integrations → Insights → Insights. The Business Pulse is first, then your cross-product numbers (click one for its trend), Doing well and Focus, and Score by product: the arrow on each product opens its own Insights.",
        "For your website and search, open Digital Presence → Insights → Overview: one screen with your ARION score and key numbers, Doing well and Focus (three to five of each), and six charts. Click any item for What this means.",
        "For marketing, open CRM & Marketing → Insights → Overview.",
        "For jobs and billing, open Invoicing & Administration → Insights → Overview.",
        "Insights is the last group of those three menus: Overview (what matters right now), then Trends (how each area is moving) and Intelligence (where things are heading, with the next three months projected), each a one-screen dashboard with a small chart per area, and under them the product's strategy page (Digital Brand Strategy, Growth Strategy or Operations Strategy). Click an area to open it, and All reports for every report as a full table. Ledger & Reporting's group holds Overview, Trends, Financial Strategy and Reports: your books have no Intelligence page yet, and they are the only product with Reports as its own menu row.",
        "For your books, open Ledger & Reporting → Insights → Overview: exactly the same page as the other products' Insights, with your STELLA score, your income, expenses, net profit and cash, Score by area, the month and Cash or Accrual basis, and Open an area. Trends shows every area of your books on one page, Intelligence shows where your profit and cash are heading over the next three months (Profit Outlook and Cash Outlook), and Reports lists every statement as a full table, with the Accountant pack under More reports. The STELLA score is worked out the same way as every product's score, from how income, expenses, net profit and cash are moving; areas that only hold statements (what you are owed and owe, tax, the ledger) show their statements and are not scored.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["is the business pulse like a dashboard light", "do intelligence areas need a bigger plan", "what fills in a score with nothing connected", "which how to explains the three levels of insights"],
      text: [
        "A score with nothing connected yet says so (Not connected yet, or No score yet). Connecting the account it needs, like Google Analytics, fills it in.",
        "Treat the Business Pulse as a dashboard light: it tells you where to look. The areas take you to the report. The How To \"Reading your Insights\" explains the three levels: the dashboard, an area, and a report as a full table.",
        "Intelligence areas (where things are heading) can need a bigger plan; their heading says which.",
      ],
    },
    // 17 Nov 2026 (the bank written from the code). Words read from components/SubNav.tsx (each product's
    // Insights group; which rows are menu rows), components/insights/InsightsBI.tsx, analytics/insightsBI.ts
    // (the Overview / Trends / Intelligence tabs), pages/insights/ProductInsightsPages.tsx and ManagerPlanPage.tsx.
    {
      heading: "Steps: read the Business Pulse and the whole-business page in Automations",
      asks: ["what is my business pulse score", "one score for my whole business", "which product is dragging my score down", "hover the business pulse", "trends tab on the whole business page", "intelligence tab on argus insights", "score by product bars", "arrow on a product bar", "the whole business page is blank", "read the argus insights page"],
      steps: [
        "Open Automations & Integrations → Insights → Insights.",
        "The Business Pulse is the first number: one score out of 100 for the whole business, with how much it moved since last month. Hover it for the detail.",
        "Read Doing well and Focus under the numbers, then Score by product: each bar is one product's Score, the same number as that product's card on Home (half its Trends score, half its Intelligence score). ARGUS has a bar too: the ARGUS score Home shows. Click a bar's arrow to open that product's own Insights.",
        "Click the Trends tab at the top to see how each cross-product area is moving, and the Intelligence tab for Revenue Journey and Platform Connectivity & Data Quality.",
        "The page stays blank (Not enough data yet) until at least one product has a month of numbers. The links on the blank page open each product's Insights and say what fills it.",
      ],
    },
    {
      heading: "Steps: open a product's strategy page (Growth, Operations, Digital Brand, Financial)",
      asks: ["where is my growth strategy", "where is the operations strategy page", "what are the strategy pages under insights", "digital brand strategy page", "financial strategy page", "year and quarter on a strategy page", "is a strategy page the same as my pricing plan", "one strategy for each product"],
      steps: [
        "Open the product's Insights group and click its strategy row: CRM & Marketing → Insights → Growth Strategy, Invoicing & Administration → Insights → Operations Strategy, Digital Presence → Insights → Digital Brand Strategy, or Ledger & Reporting → Insights → Financial Strategy.",
        "Growth, Operations and Financial Strategy have four tabs: Report (how the strategy is working), Strategy (the plan for the quarter), Adjustments (changes IDA proposes, each with Was, Now and Why) and Needs you (this week's card). Digital Brand Strategy has six: Discover, Where you are, Your goal, Who does what, Track and Needs you.",
        "Use Year and Quarter at the top to look at another quarter. Talk it through with IDA opens the chat to write or change the plan.",
        "The strategy pages come with IDA Ultra. Without it the page says so and shows where to add it.",
        "These are IDA's plans for one part of the business. The one plan across all of them is the Strategic Business Plan: open Ask IDA at the top of the left rail and click Strategic Business Plan. The plan you pay us for is on Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Steps: when a score or a page says Not connected yet, No score yet or Not enough data yet",
      open: { label: "Open Insights Overview", route: "/app/services/arion_ia_insights_health" },
      asks: ["why is my insights page blank", "my score says no score yet", "insights says not connected yet", "not enough data yet on insights", "why are there no scores on my insights yet", "first month nothing to compare", "sample data not your numbers", "insights says a problem on our side try again", "my insights numbers are empty", "a score is missing", "new business has no score", "are these my real numbers on insights"],
      steps: [
        "Open Digital Presence → Insights → Overview (or the same page in another product's menu) and read the words where the number should be.",
        "Not connected yet: the number needs an account that is not connected, such as Google Analytics or Search Console for your website. Connect it and the number fills in.",
        "No score yet, or First month: nothing to compare: a score compares this month with the last one, so a new business has nothing to compare until a second month of numbers is in. The card says what it needs: for STELLA, a month of bank lines (connect your bank or import a statement); for OLIVER, a month of jobs and invoices. On Home, the At a glance row under the greeting shows each product's score as a chip that opens its Insights.",
        "Not enough data yet: nothing counts that number month by month yet. Keep working in the product (send invoices, add contacts, publish pages) and it fills in.",
        "Sample data, not your numbers: you are looking at made-up numbers on a test site, shown only for the layout.",
        "A message saying this is a problem on our side, not with your account: press Try again. If it stays, open Ask IDA and send a support ticket.",
      ],
    },
  ],
};
