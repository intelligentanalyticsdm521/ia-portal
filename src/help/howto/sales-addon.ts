import type { HelpTopic } from "./types";

// Sell with Sales in SPARK Pro and Business (2 Nov 2026; until 3 Nov 2026 "Sell with the
// SPARK Sales add-on": Brandon retired the add-on and its features are in the plans,
// SCOPE_SALES_ADDON_REPOSITION_2026-11-03). Brandon: "Do we have a tutorial for
// the Sales Add-on? ... I thought there was like a whole new area but all I see is that
// pipelines and deals were unlocked." The Sales & Leads menu (approved the same day,
// SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02) gave it that area: CRM & Marketing → Sales is
// Deals, Pipelines and Proposals. So this How To says first where it is, then what each
// plan adds and exactly where. Its Tour and Self Guided are the Sales in SPARK Pro and
// Business section of the CRM & Marketing walkthrough (journeys/salesAddonJourney.ts); Help lists
// it under that section (`section`). The step by step for adding and moving deals stays
// in pipeline-deals.ts; the two point at each other.
//
// Plans from the feature catalog (help/helpIndex.json, the spark_sales_* rows). Words
// checked against the same screens as salesAddonJourney.ts, 2 Nov 2026.
export const TOPIC: HelpTopic = {
  id: "sales-addon",
  group: "spark",
  title: "Sell with Sales in SPARK Pro and Business",
  short: "Sales in SPARK Pro and Business",
  answer:
    "Sales is the Sales section of the menu: Deals, Pipelines and Proposals, with SPARK Pro and Business. It starts in {path}, your Sales pipeline board with a line of buttons over it (the forecast, renewals and approvals) and Sales settings at its top right; Pipelines, just below it in the menu, is where you make your pipeline's columns, and Proposals lists every proposal and where it stands.",
  learn: "To learn Sales, plan by plan:",
  path: ["CRM & Marketing", "Sales", "Deals"],
  section: "Sales in SPARK Pro and Business",
  open: { label: "Open Deals", route: "/app/services/spark_deals" },
  tour: ["salesaddon.pipeline", "salesaddon.board", "salesaddon.report", "salesaddon.card", "salesaddon.proposals", "salesaddon.settings"],
  selfGuided: ["salesaddon.pipeline", "salesaddon.board", "salesaddon.report", "salesaddon.card"],
  asks: [
    "where is the sales add-on",
    "what does spark pro include for sales",
    "what does spark business add for sales",
    "which plan has deals and pipelines",
    "which plan has round robin",
    "where is the sales forecast report",
    "where are all my proposals",
    "how do I set up my sales booking page",
    "how do I follow up on a deal",
    "how do I measure a property for a quote",
    "how do I see why deals are lost",
    "how do I require approval before a proposal goes out",
  ],
  minutes: 14,
  updated: "2026-11-29",
  sections: [
    {
      heading: "What it is, and where it is",
      asks: ["where is the sales add-on", "is sales an add-on or part of my spark plan", "why does a sales page show a lock", "what is in the sales section of the menu", "which plan do i need for sales", "where did call list and conversations go", "all i see is pipelines and deals where is the rest", "move spark to pro or business for sales"],
      text: [
        "Sales is the Sales section of CRM & Marketing: Deals, Pipelines and Proposals. Leads, just above it, holds the Lead Inbox, Find leads and Lead sources; Call list and Conversations are in Outreach. Sales also adds tools to the buttons on each deal card and to the proposals you make from a card.",
        "It comes with your SPARK plan, not as an add-on. SPARK Pro has the pipelines, the board and its forecast, proposals, your booking page, calls and follow-ups; SPARK Business adds the team tools. Property Maps (CRM & Marketing → Sales → Property Maps, the deal card's Measure and the Property Maps widget in Document Studio) comes with SPARK Pro, and smart pricing with OLIVER Pro. A Sales page your plan does not include keeps its place in the menu with a lock and says what its plan adds; a button or a part of a page your plan does not include says what it comes with. To move SPARK to Pro or Business: Account menu (top right) → Business settings → Plan & Pricing.",
        "To learn it by doing, take the Tour or the Self Guided walk of Sales in SPARK Pro and Business (Help, under CRM & Marketing). For adding and moving deals step by step, read Track sales with your pipeline and deals.",
      ],
    },
    {
      heading: "SPARK Pro: your pipelines, the board and its forecast, proposals, your booking page, calls and follow-ups",
      asks: ["what does spark pro include for sales", "how many pipelines can i have on pro", "win probability on a stage", "this is the won stage checkbox", "where is the sales forecast", "expected this month and expected next 90 days", "what is my win rate", "filter the full report by dates pipeline stage or lead source", "by close month and by lead source", "back to deals button", "tabs on proposals all gone quiet accepted drafts", "new proposal button on the proposals page", "set up your sales booking page", "weekly hours and length on my sales booking page", "is the sales booking page separate from my oliver booking pages", "save the call button", "follow up after a proposal template", "wake a quiet deal template", "how many days until a proposal is gone quiet"],
      steps: [
        "Make your pipeline: open CRM & Marketing → Sales → Pipelines → New pipeline, type a Name and click Create pipeline. SPARK Pro includes up to five pipelines, SPARK Business as many as you need.",
        "Add its columns: on CRM & Marketing → Sales → Pipelines → Add stage, type a Stage name (New, Visit booked, Proposal sent, Negotiation) and its Win probability, and click Add stage. Tick This is the \"Won\" stage or This is the \"Lost\" stage for the two closing ones.",
        "The board: CRM & Marketing → Sales → Deals is your Sales pipeline. A line above it says how many deals are open, what they are worth together and which is the largest; in the List view the Open button hides won and lost deals. New deal warns you when that person already has an open deal with the same name and amount. The Forecast on top shows Open value, Expected this month, Expected next 90 days (each open deal's value times its win chance) and Win rate, with won and expected value by close month.",
        "The full forecast: CRM & Marketing → Sales → Deals → Full report. Pick the dates, the pipeline, the stage and the lead source at the top; every number follows them. It shows the totals, By close month and By lead source. Back to Deals, top left, returns to the board.",
        "Add a deal: CRM & Marketing → Sales → Deals → New deal. Pick who it is for from your Lead Inbox or your contacts, type the Deal, Value (USD) and Close date, pick its Starting stage and click Make the deal.",
        "Make a proposal: CRM & Marketing → Sales → Deals → a deal card → Make a proposal (its main button when there is no proposal yet, or in its dots menu under Proposal) opens Document Studio with that person picked. Signing it makes them a Customer and the deal Won.",
        "Every proposal: CRM & Marketing → Sales → Proposals lists them with Customer, Proposal, Deal, Total, Status and Sent, in the tabs All, Gone quiet, Accepted and Drafts. New proposal opens the same start as Make a proposal; click a row to open it in Document Studio, or press Preview on its row to see it as the customer will. A sent one also has Update information, which makes a new draft with today's numbers. Quotes stay in Invoicing & Administration → Billing → Quotes & Proposals.",
        "Follow the proposal: its chip, on the card and on Proposals, says Sent, Opened, Viewed again or Gone quiet (no view or reply in 5 days), then Accepted or Declined.",
        "Quiet deals: a card says Quiet N days when nothing has happened on it in 7 days, and its owner is told once.",
        "Your sales booking page: CRM & Marketing → Sales → Deals → Sales settings → Your sales booking page. SPARK Pro and Business each include one, separate from your OLIVER booking pages. Type its Title, pick its Length, tick the days and times in Weekly hours, write the Intro, tick On and click Save; then Copy the link.",
        "Booking link: CRM & Marketing → Sales → Deals → a deal card → its dots menu → Reach out → Booking link. Your sales booking page is picked to start with; choose the stage the deal moves to When it is sent and When they book, then Send it (it emails them) or Copy the link.",
        "Change the quiet days: CRM & Marketing → Sales → Deals → Sales settings, type the two numbers and click Save.",
        "Call: CRM & Marketing → Sales → Deals → a deal card → its dots menu → Reach out → Call (the card's main button once they opened the proposal). Your phone or computer dials their number; then choose how it went (Connected, Voicemail, No answer or Call back), add the Next step and Notes, and click Save the call. It goes on the deal's history.",
        "Follow up: CRM & Marketing → Sales → Deals → a deal card → its dots menu → Reach out → Follow up (the card's main button when the proposal has gone quiet). Pick one of the Sales templates (Follow up after a proposal, Wake a quiet deal, Before the booked visit) and click Start the follow-up. It emails as the deal's owner and leaves by itself when they reply, book, sign the proposal, or the deal is won or lost. It runs in CRM & Marketing → Journeys → Journeys, where you can pause it.",
      ],
    },
    {
      heading: "SPARK Business: the forecast by rep, renewals and upsells, reasons, the AI assistant, round robin and approval",
      asks: ["what does spark business add for sales", "forecast by rep", "renewal deal before a yearly plan renews", "suggested upsell", "change the 30 days ahead for renewals", "ai deal assistant", "summarize this deal button", "draft my next email button", "does the deal assistant use my ai usage", "give new deals to reps in turn", "add a rep to round robin", "require a manager's approval before a proposal goes out", "choose who approves proposals", "my proposal says needs approval", "proposal came back sent back with a note", "needs my approval tab on proposals", "share leads out evenly across my sales team", "which plan has round robin"],
      steps: [
        "Forecast by rep: CRM & Marketing → Sales → Deals → Full report → By rep has one line per rep, with their deals, open value and expected value, and the rep picker at the top.",
        "Renewals and upsells: the Renewals and upsells card on CRM & Marketing → Sales → Deals makes a Renewal deal before one of your OLIVER customers' yearly plans renews or ends (30 days ahead to start; change the number and click Save), and a Suggested upsell when their history points to a service they don't have yet. Find them now runs it at once. It needs OLIVER.",
        "Why deals are won and lost: on CRM & Marketing → Sales → Deals → a deal card → its dots menu → Close it → Lost (or Lost on the left of the deal's window), choose why (or Other with a few words; a reason is required) and click Mark lost. Won asks why too, if you want to say. CRM & Marketing → Sales → Deals → Full report → Why deals are won and lost counts the reasons, the usual days in each stage and the deals that have stalled.",
        "AI deal assistant: CRM & Marketing → Sales → Deals → a deal card → its dots menu → Summarize this deal (About this deal) or Draft my next email (Reach out). Each press uses your AI usage; the draft is for you to copy and send yourself.",
        "Round robin: CRM & Marketing → Sales → Deals → Sales settings → Authority settings → Round robin. Tick Give new deals to reps in turn, then Add a rep; deals made without an owner go to the next rep who is not away.",
        "Proposal approval: CRM & Marketing → Sales → Deals → Sales settings → Authority settings → Proposal approval. Tick Require a manager's approval before a proposal goes out, choose Who approves and click Save. A proposal then says Needs approval, and Send asks for approval; it goes out once it is Approved, or comes back with the manager's note (Sent back). CRM & Marketing → Sales → Proposals → Needs my approval lists the ones waiting.",
      ],
    },
    {
      heading: "Property Maps (SPARK Pro) and smart pricing (OLIVER Pro) in proposals",
      open: { label: "Open Property Maps", route: "/app/services/spark_sales_property_measure" },
      asks: ["what is smart pricing in proposals", "what your past proposals say", "property maps widget in document studio", "add the map's lines to the proposal", "county facts parcel lot size and assessed value", "is looking up a property free", "which plan has property maps", "compare my price with proposals i sent before", "year built and building sq ft for a property", "which plan has smart pricing"],
      steps: [
        "Property Maps (SPARK Pro): CRM & Marketing → Sales → Property Maps lists every map you saved; Map a property makes a new one, and Measure in a deal card's dots menu (under Proposal) opens it already set to that deal. Type the address with its city and state, click Find the property and pick it. The map shows the shapes already known (parking lot, sidewalks, lawn, roof, lot line), and the county's facts where the county publishes them free: Parcel, Lot size, Property class, Assessed value, Last sold or deeded, Building sq ft and Year built. Keep what you price, Draw an area or Draw a line for the rest, price each shape and click Save. Looking it up is free.",
        "Property Maps in a proposal: in Document Studio, click Property Maps in the widgets on the left (Document group): the measuring box opens, and Add (the number of) lines to the proposal puts the map picture and one priced line per shape after the part you selected, or after your last priced line.",
        "Smart pricing (OLIVER Pro): in Document Studio, with nothing selected, What your past proposals say compares each price, and the total, with the proposals you sent before. It shows on the right while nothing is selected.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["does sales send anything to the person without me", "which sales buttons actually send", "does the sales walkthrough press send for me", "send it start the follow-up and send to customer", "make a deal from the lead inbox opens new deal"],
      text: [
        "Nothing goes to the person until you press a sending button: Send it (a booking link), Start the follow-up, or Send to customer (a proposal). The walkthrough never presses those for you, or the AI deal assistant's two buttons.",
        "From the Lead Inbox, a row's menu has Make a deal, which opens New deal with that person picked.",
      ],
    },
  ],
};
