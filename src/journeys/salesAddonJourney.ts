// salesAddonJourney.ts - the SPARK Sales add-on walkthrough: one section of the CRM &
// Marketing walkthrough, after the Lead Gen sections (sparkJourney.ts places it), the
// way Set up Lead Gen is (leadgenSetupJourney.ts).
//
// Brandon, 2 Nov 2026: "Do we have a tutorial for the Sales Add-on? We should probably
// add that to the tour and self-guided and the read how to document ... I thought there
// was like a whole new area but all I see is that pipelines and deals were unlocked."
// The Sales & Leads menu (approved 2 Nov 2026, SCOPE_SALES_LEADS_MENU_BUILD) gave it that
// area: CRM & Marketing > Sales is Deals, Pipelines and Proposals, with Leads (Lead Inbox,
// Find leads, Lead sources) just above it. The first stop says so.
//
//   Tour         Pipelines (make your pipeline) > Deals: the forecast on top, Full report,
//                Renewals and upsells, New deal > the full forecast report: its filters, by
//                month and lead source, by rep, why deals are won and lost, Back to Deals >
//                a deal card and each button, with the plan each needs > Proposals: its tabs
//                and chips, New proposal > Sales settings, with Your sales booking page
//   Self Guided  a pipeline with four columns > a deal for a contact > the full report, a
//                date range picked > Measure on the card, an address looked up > a proposal
//                from the card (stops before Send)
//
// Plans, from the feature catalog (help/helpIndex.json, the spark_sales_* rows):
//   Essentials   the board with the forecast on top and its full report, one pipeline,
//                Proposals, proposals from a card, proposal tracking, quiet deals, your own
//                sales booking page and booking links
//   Growth       up to five pipelines, Call, Follow up, the forecast by rep, Renewals and upsells
//   Authority    any number of pipelines, Why deals are won and lost, Measure the property
//                (county facts), smart pricing, Summarize this deal / Draft my next email,
//                round robin, proposal approval
//
// Words checked against src/pages/spark/SparkPipelinesPage.tsx, src/pages/spark/SparkDealsPage.tsx,
// src/lib/salesBoard.ts (SALES_WORDS), src/lib/salesSignals.ts (SIGNAL_WORDS),
// src/lib/salesGrowth.ts (GROWTH_WORDS), src/lib/salesAuthority.ts (AUTHORITY_WORDS,
// approvalChip), src/components/spark/salesAuthority/*, src/components/spark/salesGrowth/*,
// src/components/spark/sales/*, src/components/propertyMeasure/MeasurePropertyDialog.tsx,
// src/components/propertyMeasure/SmartPricing.tsx and src/builder/proposal/ProposalBuilder.tsx,
// 2 Nov 2026.
//
// SAFETY: no step presses a button that sends or spends for the person. Start the
// follow-up, Send it (a booking link), Summarize this deal and Draft my next email (AI
// usage) and Send to customer are explained, never waited on as a click
// (test/sales-addon-journey.test.mjs). The Self Guided walk does save what the person
// types (a pipeline, its columns, a deal); each of those steps says so.
//
// A stop whose target needs a pipeline or a deal lists fallbacks (the board, New deal)
// and says what to do first (whenMissing), so the Tour never freezes on an empty page.
// The Deals page opens Sales settings itself for a stop inside it (wantsSalesSettings).
import type { JourneyStep } from "./types";
import type { InteractiveStep } from "../components/walkthroughs/InteractiveWalkthroughRunner";

const PIPELINES = "/app/services/spark_pipelines";
const DEALS = "/app/services/spark_deals";
/** Deals > Full report (not a menu row). */
const REPORT = "/app/services/spark_sales_forecast";
const PROPOSALS = "/app/services/spark_sales_quote_tracking";

/** The section's name: Help, Search and Jump to a section list it under CRM & Marketing. */
export const SALES_ADDON_SECTION = "SPARK Sales add-on";

const BOARD = "[data-sales-board]";
const CARD = "[data-deal-card]";
/** A card's button, else the card, else the board (no deal yet). */
const onCard = (hook: string) => `${hook}, ${CARD}, ${BOARD}`;
const NO_DEAL = "No deal yet. Press New deal to make one (the Self Guided walk does it with you); then each card's buttons show here.";
const NO_PIPELINE = "This shows once you have a pipeline with columns. Make one on CRM & Marketing > Sales > Pipelines first.";
const NO_REPORT = "The report is still loading, or your business does not have SPARK Sales yet (the page then says what it adds). Press Next.";

/** The four columns the Self Guided walk makes. */
export const PRACTICE_COLUMNS = ["New", "Visit booked", "Proposal sent", "Negotiation"] as const;

function columnSteps(): InteractiveStep[] {
  return PRACTICE_COLUMNS.flatMap((name, i): InteractiveStep[] => [
    {
      targetSelector: '[data-tour="stage-add"]',
      advance: "click",
      waitForMs: 3000,
      title: `Column ${i + 1} of 4: ${name}`,
      body: i === 0
        ? "Your pipeline is picked at the top. Click Add stage to make its first column."
        : "Click Add stage for the next column.",
      placement: "left",
      whenMissing: "Add stage shows once you have a pipeline. Make one with New pipeline first.",
    },
    {
      targetSelector: '[data-tour="stage-name"]',
      advance: "input",
      waitForMs: 2000,
      title: "Name the column",
      body: i === 0
        ? `Type ${name} in Stage name. Win probability is the chance a deal in this column is won (50% to start); slide it if you like. Then press Next.`
        : `Type ${name} in Stage name, then press Next.`,
      placement: "left",
      whenMissing: "The Add stage box is not open. Click Add stage first.",
    },
    {
      targetSelector: '[data-tour="stage-save"]',
      advance: "click",
      title: "Add it",
      body: `Click Add stage. ${name} is saved as a column of your pipeline and shows in the Stages list; nothing is sent to anyone.`,
      placement: "top",
      whenMissing: "The Add stage box is not open. Click Add stage first.",
    },
  ]);
}

/** The section's steps, in order (sparkJourney.ts places them after the Lead Gen sections). */
export const SALES_ADDON_STEPS: JourneyStep[] = [
  // -- Pipelines: make your pipeline ------------------------------------------------
  {
    id: "salesaddon.pipeline",
    label: "Make your pipeline",
    sectionLabel: SALES_ADDON_SECTION,
    route: PIPELINES,
    keywords: ["sales add-on", "spark sales add-on", "spark sales", "what does the sales add-on do", "where is the sales add-on", "sales essentials", "sales growth", "sales authority", "sales menu"],
    explain: {
      title: "SPARK Sales add-on: the Sales section of the menu",
      body: "The SPARK Sales add-on is the Sales section of CRM & Marketing: Deals, Pipelines and Proposals. Leads, just above it, holds the Lead Inbox, Find leads and Lead sources, and Call list and Conversations are in Outreach. A Sales page your plan does not include keeps its place with a lock and says what its plan adds. It comes in three plans. Essentials: the deals board with the forecast on top, Proposals, proposals from a card, proposal tracking and your own sales booking page. Growth adds Call, Follow up, the forecast by rep, and Renewals and upsells. Authority adds why deals are won and lost, Measure the property with the county's facts, smart pricing, the AI deal assistant, round robin and proposal approval. We start with your pipeline.",
      targetSelector: `a[href='${PIPELINES}']`,
      placement: "right",
    },
    onPage: [
      {
        title: "New pipeline",
        body: "A pipeline is the steps a deal moves through, shown as columns on your Deals board. New pipeline makes one: type a Name and press Create pipeline. Essentials includes one pipeline, Growth up to five, Authority as many as you need. Most businesses need one.",
        targetSelector: '[data-tour="pipeline-new"]',
        placement: "bottom",
      },
      {
        title: "Your columns are its stages",
        body: "Pick the pipeline at the top, then press Add stage for each step of your sales process: a Stage name (for example New, Visit booked, Proposal sent, Negotiation) and its Win probability, the chance a deal in that column is won. Tick This is the \"Won\" stage or This is the \"Lost\" stage for the two closing ones. Four or five columns you would recognize is plenty.",
        targetSelector: '[data-tour="pipeline-stages"], [data-tour="pipeline-new"]',
        placement: "top",
        whenMissing: "The Stages list shows once you have a pipeline. Press New pipeline first, or run the Self Guided walk to make one with you.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="pipeline-new"]',
        advance: "click",
        waitForMs: 4000,
        title: "Make your pipeline",
        body: "Click New pipeline. Already have a pipeline? Essentials includes one, so press Next and add its columns instead.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="pipeline-name"]',
        advance: "input",
        waitForMs: 2000,
        title: "Name it",
        body: "Type Main sales pipeline (or a name of your own) in Name. The description is optional. Then press Next.",
        placement: "left",
        whenMissing: "The New pipeline box is not open. If you already have a pipeline, carry on and add its columns.",
      },
      {
        targetSelector: '[data-tour="pipeline-create"]',
        advance: "click",
        title: "Create pipeline",
        body: "Click Create pipeline. It saves the pipeline; nothing is sent to anyone. If a sentence says your plan has no room for another pipeline, press Cancel and use the one you have.",
        placement: "top",
        whenMissing: "The New pipeline box is not open. If you already have a pipeline, carry on and add its columns.",
      },
      ...columnSteps(),
      {
        targetSelector: '[data-tour="pipeline-stages"]',
        advance: "next",
        title: "Four columns, and Won and Lost",
        body: "Your four columns are in the Stages list, in order, and they are the columns of your Deals board. Won and Lost on a deal card close a deal. To count closed deals on this page too, add a Won stage and a Lost stage the same way and tick This is the \"Won\" stage or This is the \"Lost\" stage. Press Next to go to your deals.",
        placement: "top",
        whenMissing: "The Stages list shows once you have a pipeline.",
      },
    ],
  },

  // -- Deals: the forecast on top, Full report, renewals, New deal --------------------------
  {
    id: "salesaddon.board",
    label: "Your deals board",
    sectionLabel: SALES_ADDON_SECTION,
    route: DEALS,
    keywords: ["sales pipeline board", "deals board", "sales forecast", "expected this month", "win rate", "renewals and upsells", "renewal deals", "upsell deals"],
    explain: {
      title: "Your deals board: the forecast at the top",
      body: "CRM & Marketing > Sales > Deals is your Sales pipeline: one card per deal, in your pipeline's columns, with the Forecast above it (SPARK Sales Essentials). Its four numbers: Open value; Expected this month and Expected next 90 days (each open deal's value times its win chance, by its close date); and Win rate. The chart below them is won and expected value by close month.",
      targetSelector: '[data-tour="deals-numbers"], [data-new-deal]',
      placement: "bottom",
      whenMissing: "If this page shows what its plan adds instead, your business does not have the SPARK Sales add-on yet. The plans are on Account menu (top right) > Business settings > Plan & Pricing.",
    },
    onPage: [
      {
        title: "Full report",
        body: "SPARK Sales Essentials. Full report, on the Forecast, opens the whole forecast: by close month, by lead source, by rep and why deals are won and lost, for the dates, pipeline, rep, stage and lead source you pick. The next part of this walkthrough opens it.",
        targetSelector: '[data-forecast-full-report], [data-tour="deals-numbers"]',
        placement: "bottom",
        whenMissing: NO_PIPELINE,
      },
      {
        title: "Renewals and upsells",
        body: "SPARK Sales Growth, with OLIVER. It makes a Renewal deal from your OLIVER customers before a yearly plan renews or is set to end (Make a Renewal deal this many days before: 30 to start, then Save), and a Suggested upsell when a customer's history points to a service they don't have yet. Find them now runs it at once; it also runs by itself every six hours. Below Growth it is one line with See the SPARK Sales plans.",
        targetSelector: '[data-growth-panel], [data-tour="deals-numbers"]',
        placement: "top",
        whenMissing: NO_PIPELINE,
      },
      {
        title: "New deal",
        body: "New deal asks Who is this deal for? (someone from your Lead Inbox or your contacts, so nothing is typed twice), then Deal, Value (USD), Close date, Win chance, Owner and Starting stage. Make the deal puts it on the board. From the Lead Inbox, a row's menu has Make a deal, which opens this with that person picked.",
        targetSelector: "[data-new-deal]",
        placement: "bottom",
      },
    ],
    doIt: [
      {
        targetSelector: "[data-new-deal]",
        advance: "click",
        waitForMs: 5000,
        title: "Add a deal",
        body: "Click New deal. (New deal is grey until your pipeline has a column: make one on CRM & Marketing > Sales > Pipelines first.)",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="deal-person-search"], [data-picked-person]',
        advance: "next",
        waitForMs: 2000,
        title: "Who is this deal for?",
        body: "Type the name or email of one of your contacts, then click them in the list. Press Next once their name shows.",
        placement: "right",
        whenMissing: "Someone is already picked (Change picks someone else). If the New deal box is not open, click New deal first.",
      },
      {
        targetSelector: '[data-tour="deal-title"]',
        advance: "next",
        title: "The deal's name",
        body: "We filled in Deal for and their name. Change it to what you are selling if you like, for example Spring cleanup. Then press Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="deal-value"]',
        advance: "input",
        title: "What it is worth",
        body: "Type what the deal is worth in dollars in Value (USD), for example 2500. Then press Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="deal-close"]',
        advance: "next",
        title: "Close date",
        body: "Pick the day you expect to close it. Win chance and Owner are optional: leave Win chance empty to use the column's own. Press Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="deal-stage"]',
        advance: "next",
        title: "Starting stage",
        body: "Pick the column it starts in (New, to start). Press Next.",
        placement: "right",
      },
      {
        targetSelector: "[data-create-deal]",
        advance: "click",
        title: "Make the deal",
        body: "Click Make the deal. It goes on the board as a card in that column, and in the Forecast once it has a value and a close date. Nothing is sent to the person.",
        placement: "top",
      },
    ],
  },

  // -- The full forecast report (Deals > Full report) -------------------------------
  {
    id: "salesaddon.report",
    label: "The full forecast report",
    sectionLabel: SALES_ADDON_SECTION,
    route: REPORT,
    keywords: ["forecast report", "full report", "forecast by lead source", "forecast by rep", "why deals are lost", "win and loss reasons", "stalled deals", "days in each stage", "slice the forecast"],
    explain: {
      title: "The full forecast report",
      body: "CRM & Marketing > Sales > Deals > Full report opens the Sales forecast (SPARK Sales Essentials). It is not in the menu; Back to Deals, top left, returns to the board. Pick the dates, the pipeline, the rep, the stage and the lead source across the top: every number and table on the page follows what you pick.",
      targetSelector: "[data-forecast-filters], [data-back-to-deals]",
      placement: "bottom",
      whenMissing: NO_REPORT,
    },
    onPage: [
      {
        title: "The numbers, by close month and by lead source",
        body: "SPARK Sales Essentials. Open value, Expected, Won, Win rate and Average days to close, the chart of won and expected value, then By close month (deals, open value, expected and won) and By lead source (deals, open value and win rate for each place your deals came from).",
        targetSelector: "[data-report-by-month], [data-report-totals], [data-forecast-filters]",
        placement: "top",
        whenMissing: NO_REPORT,
      },
      {
        title: "By rep",
        body: "SPARK Sales Growth. One line per rep: their deals, open value and expected value, and the rep picker at the top. Below Growth this part says what Growth adds and its price.",
        targetSelector: "[data-report-by-rep], [data-forecast-filters]",
        placement: "top",
        whenMissing: NO_REPORT,
      },
      {
        title: "Why deals are won and lost",
        body: "SPARK Sales Authority. Lost: why deals were lost, how many and what they were worth. Won: why you won them. Then each stage's usual days and how many deals have stalled there now, and the stalled deals themselves (click one to open it on the board). The reasons come from Won and Lost on each card. Below Authority this part says what Authority adds and its price.",
        targetSelector: "[data-report-reasons], [data-forecast-filters]",
        placement: "top",
        whenMissing: NO_REPORT,
      },
    ],
    doIt: [
      {
        targetSelector: '[data-filter="dates"]',
        advance: "next",
        waitForMs: 4000,
        title: "Pick the dates",
        body: "Pick Next 30 days in the first box (Next 90 days to start). Every number below changes to the deals closing in those dates. Nothing is saved. Then press Next.",
        placement: "bottom",
        whenMissing: NO_REPORT,
      },
      {
        targetSelector: '[data-filter="source"]',
        advance: "next",
        title: "Pick a lead source",
        body: "Pick one of your lead sources, or leave All lead sources. Pipeline, rep (SPARK Sales Growth) and stage work the same way. Then press Next.",
        placement: "bottom",
        whenMissing: NO_REPORT,
      },
      {
        targetSelector: "[data-back-to-deals]",
        advance: "click",
        title: "Back to Deals",
        body: "Click Back to Deals, top left, to return to your board.",
        placement: "right",
      },
    ],
  },

  // -- A deal card and each button ---------------------------------------------------
  {
    id: "salesaddon.card",
    label: "A deal card and its buttons",
    sectionLabel: SALES_ADDON_SECTION,
    route: DEALS,
    keywords: ["deal card buttons", "measure the property", "county facts", "county assessor", "property lookup", "booking link on a deal", "call from a deal", "follow up on a deal", "sales template", "summarize this deal", "draft my next email", "make a proposal from a deal", "lost reason", "smart pricing"],
    explain: {
      title: "A deal card",
      body: "Each card is one deal: its name, the person, the value, the close date, the win chance and the owner. Click another column's name on the card to move it there. The buttons under it are the add-on's tools, and which ones you see depends on your plan. On a phone they are in the card's menu (the dots).",
      targetSelector: `${CARD}, ${BOARD}, [data-new-deal]`,
      placement: "right",
      whenMissing: NO_DEAL,
    },
    onPage: [
      {
        title: "Proposal tracking",
        body: "SPARK Sales Essentials. Once the deal has a proposal, its chip says Proposal not sent, Sent, Opened, Viewed again (how many views and when) or Gone quiet (no view or reply in 5 days, or the days you set), then Accepted or Declined.",
        targetSelector: onCard("[data-quote-chip]"),
        placement: "bottom",
        whenMissing: "This chip shows once the deal has a proposal: press Make a proposal on the card.",
      },
      {
        title: "Quiet deals",
        body: "SPARK Sales Essentials. Quiet N days means nothing has happened on the deal in that long: no note, email, move on the board or proposal view (7 days to start). Its owner is told once.",
        targetSelector: onCard("[data-quiet-chip]"),
        placement: "bottom",
        whenMissing: "This shows on a deal with no activity for 7 days, or the days you set in Sales settings.",
      },
      {
        title: "Measure the property",
        body: "SPARK Sales Authority. Measure opens Measure the property: type the address, press Find the property and pick it. The map shows it from above with the shapes already known (parking lot, sidewalks, lawn, roof, lot line). Beside the map are the county's facts where the county publishes them free: Parcel, Lot size, Property class, Assessed value, Last sold or deeded, Building sq ft and Year built. Tick what you price, Draw an area or Draw a line for the rest, put a rate on each and press Save measurements. Looking a property up is free and does not count against your property lookups.",
        targetSelector: onCard("[data-measure-deal]"),
        placement: "left",
        whenMissing: NO_DEAL,
      },
      {
        title: "Booking link",
        body: "SPARK Sales Essentials. Booking link: your sales booking page is picked to start with (set it up in Sales settings > Your sales booking page), then the stage the deal moves to When it is sent and When they book. Send it emails the link to the deal's person; Copy the link only copies it.",
        targetSelector: onCard("[data-booking-link]"),
        placement: "left",
        whenMissing: "Booking link shows on a card when your plan includes booking links and you have a deal.",
      },
      {
        title: "Call",
        body: "SPARK Sales Growth. Call opens Reach (their name) on its Call tab: your phone or computer dials their number. Then How did the call go? (Connected, Voicemail, No answer or Call back), the Next step and Notes, and Save the call puts it on the deal's history.",
        targetSelector: onCard("[data-deal-call]"),
        placement: "left",
        whenMissing: NO_DEAL,
      },
      {
        title: "Follow up",
        body: "SPARK Sales Growth. Follow up opens the same drawer on its Follow up tab: pick one of the Sales templates (Follow up after a proposal, Wake a quiet deal, Before the booked visit). Start the follow-up runs it for this one person, emailing as the deal's owner, and it leaves by itself when they reply, book, sign the proposal, or the deal is won or lost. It shows in CRM & Marketing > Journeys & Automations > Journeys, where you can pause it. A template your plan does not include says what it needs.",
        targetSelector: onCard("[data-deal-follow-up]"),
        placement: "left",
        whenMissing: NO_DEAL,
      },
      {
        title: "Summarize this deal and Draft my next email",
        body: "SPARK Sales Authority, the AI deal assistant. Summarize this deal gives a short summary with the next step; Draft my next email writes your next email for you to copy and send yourself. Each press uses your AI usage, so this walkthrough never presses them.",
        targetSelector: onCard("[data-deal-summarize]"),
        placement: "left",
        whenMissing: "These two show on each card with SPARK Sales Authority.",
      },
      {
        title: "Make a proposal",
        body: "SPARK Sales Essentials. Make a proposal opens the proposal builder with this person picked (Open the proposal, once there is one); signing it makes them a Customer and the deal Won. With SPARK Sales Authority the builder adds Measure in its top bar (your measured shapes as priced lines), smart pricing (what your past proposals say about these prices) and, when your business asks for it, a manager's approval before it goes out: Needs approval, Waiting for approval, Approved or Sent back.",
        targetSelector: onCard("[data-make-proposal]"),
        placement: "left",
        whenMissing: NO_DEAL,
      },
      {
        title: "Won, and Lost with a reason",
        body: "Won and Lost close the deal. With SPARK Sales Authority, Lost asks Why was this deal lost? and a reason is required (choose one, or Other with a few words), then Mark lost; Won asks why you won it, if you want to say, then Mark won. Those reasons fill Why deals are won and lost. History shows everything that happened on the deal.",
        targetSelector: onCard("[data-deal-lost]"),
        placement: "left",
        whenMissing: NO_DEAL,
      },
    ],
    doIt: [
      {
        targetSelector: "[data-measure-deal]",
        advance: "click",
        waitForMs: 5000,
        title: "Measure the property",
        body: "Click Measure on your new deal's card. Measure the property is SPARK Sales Authority; without it, the box says what it comes with.",
        placement: "left",
        whenMissing: "No card yet: make a deal first (the step before), then come back.",
      },
      {
        targetSelector: "[data-measure-address]",
        advance: "input",
        waitForMs: 4000,
        title: "Type the address",
        body: "Type the property's address with its city and state, for example 3800 Merle Hay Rd, Des Moines, IA. Then press Next.",
        placement: "bottom",
        whenMissing: "No address box: your plan does not include Measure the property yet (SPARK Sales Authority). Close the box and carry on.",
      },
      {
        targetSelector: "[data-measure-find]",
        advance: "click",
        title: "Find the property",
        body: "Click Find the property. Looking it up is free and does not count against your property lookups.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-measure-place]",
        advance: "click",
        waitForMs: 6000,
        title: "Pick it",
        body: "Click the right address in the list. The map loads it from above.",
        placement: "bottom",
        whenMissing: "No list yet? Check the address and press Find the property again.",
      },
      {
        targetSelector: "[data-county-facts]",
        advance: "next",
        waitForMs: 10000,
        title: "The county's facts",
        body: "Beside the map are the county's own records, where the county publishes them free: Parcel, Address on record, Lot size, Property class, Assessed value, Last sold or deeded, Building sq ft and Year built. A county that is not covered yet says so. Press Next.",
        placement: "left",
        whenMissing: "The facts show once the property has loaded.",
      },
      {
        targetSelector: "[data-shape-list]",
        advance: "next",
        title: "What you will price",
        body: "The shapes the map already knows are listed here. Tick the ones in the quote, name them and put a rate on each with its pricing type. Draw an area or Draw a line, above the map, adds your own. Press Next.",
        placement: "left",
        whenMissing: "The shapes show once the property has loaded.",
      },
      {
        targetSelector: "[data-measure-close]",
        advance: "click",
        title: "Save, then close",
        body: "Save measurements keeps them on this deal and this address, so a proposal can use them with Use these. Press it if you want them kept, then click Close.",
        placement: "top",
      },
      {
        targetSelector: "[data-make-proposal]",
        advance: "click",
        waitForMs: 3000,
        title: "Make a proposal",
        body: "Click Make a proposal on the same card. The proposal builder opens with this person picked; nothing is saved or sent until you press a button in it. (Someone from your Lead Inbox moves to your contacts, so the proposal can go to them.)",
        placement: "left",
        whenMissing: "No card yet: make a deal first.",
      },
      {
        // 2 Nov 2026 (clicked on production): Make a proposal opens the
        // template library first, so the next step's builder never showed
        // until the person picked how to start.
        targetSelector: "[data-tour='template-library-blank']",
        advance: "click",
        waitForMs: 5000,
        title: "Pick how to start",
        body: "The template library opens first. Click a template, then Load it, or click Start from an empty page at the bottom left. Click Start from an empty page to carry on.",
        placement: "top",
        whenMissing: "The proposal opened straight in the builder: press Next.",
      },
      {
        targetSelector: "[data-measure-property]",
        advance: "next",
        waitForMs: 8000,
        title: "Measure, in the proposal",
        body: "SPARK Sales Authority. Measure in the builder's top bar opens the same box: Use these brings back what you saved on the deal, and Add (the number of) lines to the proposal puts one priced line per shape in the proposal. Press Next.",
        placement: "bottom",
        whenMissing: "The proposal builder is still opening. Press Next once it has.",
      },
      {
        targetSelector: "[data-smart-price-panel], [data-smart-price-locked]",
        advance: "next",
        title: "Smart pricing",
        body: "SPARK Sales Authority. Once the proposal has priced lines, What your past proposals say compares each price, and the total, with the proposals you sent before. It shows on the right while nothing is selected. Press Next.",
        placement: "left",
        whenMissing: "Smart pricing shows once the proposal has priced lines and your past proposals have something to say about them.",
      },
      {
        targetSelector: "[data-approval-chip]",
        advance: "next",
        title: "Proposal approval",
        body: "SPARK Sales Authority. When your business asks a manager to approve proposals, this chip says Needs approval: Send then asks for approval, and the proposal goes out only once it is Approved. A manager can Approve it or Send back with a note. Press Next.",
        placement: "bottom",
        whenMissing: "No chip: your business does not ask for approval. It is turned on in Sales settings > Authority settings > Proposal approval.",
      },
      {
        targetSelector: '[data-builder-anchor="send"]',
        advance: "next",
        title: "Sending is your step",
        body: "Send to customer emails the proposal to them, so this walkthrough never presses it. Press it only when the proposal is ready. Save Draft is in the menu beside it; closing the builder without saving keeps nothing. Press Next to finish.",
        placement: "bottom",
      },
    ],
  },

  // -- Proposals ---------------------------------------------------------------------
  {
    id: "salesaddon.proposals",
    label: "Proposals",
    sectionLabel: SALES_ADDON_SECTION,
    route: PROPOSALS,
    keywords: ["proposals list", "all my proposals", "which proposals need me", "proposals gone quiet", "accepted proposals", "draft proposals", "new proposal"],
    explain: {
      title: "Proposals: every proposal and where it stands",
      body: "CRM & Marketing > Sales > Proposals (SPARK Sales Essentials) lists every proposal you made, newest first: Customer, Proposal, Deal, Total, Status and Sent. Click a row to open that proposal. Quotes stay in Invoicing & Administration > Billing > Quotes & Proposals.",
      targetSelector: `a[href='${PROPOSALS}']`,
      placement: "right",
    },
    onPage: [
      {
        title: "The tabs",
        body: "SPARK Sales Essentials. All, Gone quiet, Accepted and Drafts, each with how many it holds. With SPARK Sales Authority, Needs my approval lists the proposals waiting for a manager before they go out.",
        targetSelector: "[data-proposal-tabs], [data-proposals-list]",
        placement: "bottom",
        whenMissing: "The list is still loading. Press Next.",
      },
      {
        title: "Where each one stands",
        body: "The Status chip is the proposal's tracking, the same as on its deal's card: Draft, Needs approval, Sent, Opened, Viewed again, Gone quiet (with how many days), Accepted or Declined.",
        targetSelector: "[data-proposal-chip], [data-proposals-list]",
        placement: "bottom",
        whenMissing: "No proposals yet: New proposal starts one, or Make a proposal on a deal card.",
      },
      {
        title: "New proposal",
        body: "New proposal opens the same start as a deal card's Make a proposal: the template library, or Start from an empty page, then the customer. Nothing is sent until you press Send to customer.",
        targetSelector: "[data-new-proposal]",
        placement: "bottom",
      },
    ],
  },

  // -- Sales settings ----------------------------------------------------------------
  {
    id: "salesaddon.settings",
    label: "Sales settings",
    sectionLabel: SALES_ADDON_SECTION,
    route: DEALS,
    keywords: ["sales settings", "sales booking page", "my booking link for deals", "round robin", "proposal approval", "manager approval", "when a deal goes quiet", "assign deals to reps"],
    explain: {
      title: "Sales settings",
      body: "Sales settings, at the top right of CRM & Marketing > Sales > Deals, opens the add-on's settings above the board. Nothing changes until you press Save.",
      targetSelector: "[data-open-sales-settings]",
      placement: "bottom",
    },
    onPage: [
      {
        title: "When a deal goes quiet",
        body: "SPARK Sales Essentials. Two numbers: the days with no view or reply before a sent proposal has gone quiet (5 to start), and the days with no activity before a deal has gone quiet (7 to start; its owner is told once). Save keeps them.",
        targetSelector: "[data-sales-settings], [data-open-sales-settings]",
        placement: "bottom",
        whenMissing: NO_PIPELINE,
      },
      {
        title: "Your sales booking page",
        body: "SPARK Sales Essentials. Every SPARK Sales plan includes one booking page of its own, separate from your OLIVER booking pages: its Title, Length, Weekly hours (tick each day it can be booked and its times) and Intro, On to take bookings, and Save. Once saved, Your link shows with Copy the link. A deal card's Booking link sends this page, and a booking through it moves the deal.",
        targetSelector: "[data-sales-booking-page], [data-open-sales-settings]",
        placement: "bottom",
        whenMissing: "Press Sales settings to open it; Your sales booking page is under the quiet-days numbers.",
      },
      {
        title: "Proposal approval",
        body: "SPARK Sales Authority, in Authority settings. Tick Require a manager's approval before a proposal goes out, choose Who approves (Admins, Users, or named approvers by email, one per line) and press Save. Below Authority it says what it comes with.",
        targetSelector: "[data-approval-settings], [data-authority-settings], [data-open-sales-settings]",
        placement: "bottom",
        whenMissing: "Press Sales settings to open it; Authority settings is under the quiet-days numbers.",
      },
      {
        title: "Round robin",
        body: "SPARK Sales Authority. Tick Give new deals to reps in turn (round robin): deals made without an owner, from a form, the Lead Inbox or by hand, go to the next rep who is not away. Add a rep for All pipelines or for one pipeline, and tick Away while someone is out. That is the whole add-on; the How To Sell with the SPARK Sales add-on has it in writing, plan by plan.",
        targetSelector: "[data-rr-settings], [data-authority-settings], [data-open-sales-settings]",
        placement: "bottom",
        whenMissing: "Press Sales settings to open it; Round robin is in Authority settings.",
      },
    ],
  },
];
