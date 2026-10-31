import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkDealsPage.tsx (the Sales pipeline
// board, New deal, the card buttons), src/lib/salesBoard.ts (SALES_WORDS),
// src/pages/spark/SparkPipelinesPage.tsx and the Lead Inbox row menu (Make a
// deal), 31 Oct 2026. The Pipelines page calls a pipeline's columns by a word
// the help rules keep for nothing else, so this How To says "columns" (open
// question in the writer's report).
export const TOPIC: HelpTopic = {
  id: "pipeline-deals",
  group: "spark",
  title: "Track sales with your pipeline and deals",
  short: "Sales pipeline and deals",
  answer:
    "A deal is one sale you are working on, with its value, close date and chance of winning; your sales pipeline is the board those deals move across. It lives in {path}. That page shows every open deal as a card in its column, with your open value, expected value, and what you won and lost.",
  learn: "To learn how to add and move deals:",
  path: ["CRM & Marketing", "Sales", "Deals"],
  open: { label: "Open Deals", route: "/app/services/spark_deals" },
  tour: ["spark.spark_pipelines", "spark.spark_deals"],
  selfGuided: ["spark.spark_deals"],
  asks: [
    "how do I add a deal",
    "where is my sales pipeline",
    "how do I track a sale",
    "how do I mark a deal won",
    "how do I see my sales forecast",
    "how do I make a deal from a lead",
    "how do I set up my pipeline",
  ],
  minutes: 4,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What it is",
      text: [
        "One deal per person, with money attached. Each deal sits in a column of your sales process (for example Discovery, Proposal Sent, Negotiation) and moves across the board until it is Won or Lost.",
        "Make a proposal from any card; when the customer signs it, they become a Customer and the deal is Won.",
      ],
    },
    {
      heading: "Add a deal",
      steps: [
        "Open CRM & Marketing → Sales → Deals. The page is called Sales pipeline.",
        "Click New deal.",
        "Under Who is this deal for?, search by name or email and click the person. They come from your Lead Inbox or your contacts, so nothing is typed twice.",
        "Type the Deal name, the Value (USD) and the Close date.",
        "Win chance and Owner are optional; leave Win chance empty to use the column's own chance.",
        "Pick the column it starts in, and click Make the deal.",
      ],
    },
    {
      heading: "Move it along",
      steps: [
        "On a card, click the name of another column to move the deal there.",
        "Click Won or Lost when it closes.",
        "Click the proposal button on the card to make a proposal for this person.",
      ],
    },
    {
      heading: "Set up the columns",
      steps: [
        "Open CRM & Marketing → Sales → Pipelines.",
        "Most businesses need one pipeline. New pipeline adds another, for a kind of customer with a different sales cycle.",
        "Pick the pipeline and add the columns of your sales process; mark one as Won and one as Lost. Four or five columns you would recognize is plenty.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "From the Lead Inbox, a row's menu has Make a deal, which opens this page with that lead picked.",
        "The top of the board shows Open deals, Open value, Expected (the forecast from each deal's value and win chance), Won and Lost.",
      ],
    },
  ],
};
