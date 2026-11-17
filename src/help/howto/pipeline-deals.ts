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
    "A deal is one sale you are working on, with its value, close date and chance of winning; your sales pipeline is the board those deals move across. It lives in {path}. That page shows every open deal as a card in its column, with the forecast on top: open value, expected this month and in the next 90 days, and your win rate.",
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
  minutes: 7,
  updated: "2026-11-06",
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
        "Open CRM & Marketing → Sales → Deals. The page is called Deals.",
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
        "If Deals says You have no pipeline yet, click Make your pipeline. If it says This pipeline has no stages yet, click Add its stages. Both take you to this page.",
        "Most businesses need one pipeline. New pipeline adds another, for a kind of customer with a different sales cycle.",
        "Pick the pipeline and add the columns of your sales process; mark one as Won and one as Lost. Four or five columns you would recognize is plenty.",
      ],
    },
    {
      heading: "With SPARK Pro: follow each proposal",
      text: [
        "Each card shows its proposal: Sent, Opened, Viewed again (how many times and when) or Gone quiet. \"Quiet N days\" means nothing has happened on the deal in that long, and its owner is told once.",
      ],
      steps: [
        "Open CRM & Marketing → Sales → Deals.",
        "Click Sales settings (top right) to set the days before a sent proposal, and a deal, count as gone quiet (5 and 7 to start), and click Save.",
        "On a card, click Booking link. Your sales booking page is picked to start with (set it up in CRM & Marketing → Sales → Deals → Sales settings → Your sales booking page); pick the pipeline steps the deal moves to when it is sent and when they book, then Send it or Copy the link.",
        "Every proposal is also listed on CRM & Marketing → Sales → Proposals, with where each one stands.",
        "The forecast on top of Deals has Full report, which opens the whole forecast by close month, lead source, rep and why deals are won and lost.",
      ],
    },
    {
      heading: "Call and Follow up (SPARK Pro)",
      steps: [
        "On a card, click Call. Your phone or computer dials the number; then choose how it went (Connected, Voicemail, No answer or Call back), add the next step and notes, and save. The call goes on the deal's history.",
        "On a card, click Follow up, pick one of the Sales templates and click Start the follow-up. It emails as the deal's owner and stops by itself when they reply, book, sign the proposal, or the deal is won or lost. It shows in Journeys, where you can pause it.",
        "With SPARK Business, the Renewals and upsells card makes Renewal deals before a yearly OLIVER plan renews and suggests upsells; Find them now runs it at once.",
      ],
    },
    {
      heading: "Measure the property (Property Maps, SPARK Pro)",
      steps: [
        "On a card, click Measure. CRM & Marketing → Sales → Property Maps opens on Map a property, already set to this deal and its person.",
        "Type the property's address and click Find the property, then pick it.",
        "Tick the parking lot, sidewalks, lawn or roof you will price, or click Draw an area or Draw a line for your own.",
        "Price each shape, then click Save. A proposal made from this card can add those lines with Use these. Read Measure a property and price it with Property Maps for the rest.",
      ],
    },
    {
      heading: "Why a deal was lost (SPARK Business)",
      steps: [
        "Click Lost on a card. Choose why from the list, or Other with a few words; a reason is required. Then click Mark lost.",
        "Click Won on a card to say why you won it, if you want to, and click Mark won.",
        "CRM & Marketing → Sales → Deals → Full report → Why deals are won and lost counts the reasons, the usual days in each pipeline step and the deals that have stalled.",
        "In Sales settings, Authority settings holds Proposal approval (a manager approves before a proposal goes out) and Round robin (new deals without an owner go to reps in turn).",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "From the Lead Inbox, a row's menu has Make a deal, which opens this page with that lead picked.",
        "The top of the board shows Open deals, Open value, Expected (the forecast from each deal's value and win chance), Won and Lost.",
        "Everything Sales adds, plan by plan, and where each part is: read Sell with Sales in SPARK Pro and Business, or take its Tour or Self Guided walk (Help, under CRM & Marketing).",
      ],
    },
    // 17 Nov 2026 (question bank from the screens): SparkDealsPage.tsx and SparkPipelinesPage.tsx have no delete call.
    {
      heading: "Steps: close or change a deal (deleting a deal, a stage or a pipeline: what exists today)",
      asks: ["how do I delete a deal", "how do I remove a pipeline stage", "how do I get a dead deal off my board"],
      steps: [
        "Open CRM & Marketing → Sales → Deals. Each deal is a card (or a row with Deal, Person, Stage, Value, Proposal and Activity).",
        "A deal has no Delete button. To take a dead deal off your open board, click Lost on it; a deal you won, click Won. Both leave the open deals and stay in your Won and Lost totals and reports.",
        "To move a deal, click the name of another stage on its card. History shows what happened on it.",
        "Stages and pipelines are added on CRM & Marketing → Sales → Pipelines with Add stage and New pipeline. That page has no button to delete a stage or a pipeline.",
        "Need a deal, a stage or a pipeline removed for good? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer.",
      ],
    },
    {
      heading: "Which is which: a deal, a proposal in Sales, and a quote in Invoicing",
      asks: ["what is the difference between a deal and a quote", "where do I write a proposal", "is a proposal the same as a quote"],
      steps: [
        "A deal is one sale you are chasing, with a value and a stage. It lives on CRM & Marketing → Sales → Deals.",
        "A proposal is the document you send for a deal. Click Make a proposal on a deal card: Document Studio opens with that person picked. Every proposal and where it stands (Sent, Opened, Viewed again, Gone quiet, Accepted or Declined) is listed on CRM & Marketing → Sales → Proposals.",
        "A quote is a short priced offer with no deal behind it. Quotes are made and kept in Invoicing & Administration → Billing → Quotes & Proposals, where an accepted one turns into an invoice.",
        "A lead is a person who is not a deal yet: CRM & Marketing → Leads → Lead Inbox, where a row's menu has Make a deal.",
      ],
    },
  ],
};
