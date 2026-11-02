import type { HelpTopic } from "./types";

// Sell with the SPARK Sales add-on (2 Nov 2026). Brandon: "Do we have a tutorial for
// the Sales Add-on? ... I thought there was like a whole new area but all I see is that
// pipelines and deals were unlocked." So this How To says first that the add-on has no
// menu of its own, then what each plan adds and exactly where it is. Its Tour and Self
// Guided are the SPARK Sales add-on section of the CRM & Marketing walkthrough
// (journeys/salesAddonJourney.ts); Help lists it under that section (`section`).
// The step by step for adding and moving deals stays in pipeline-deals.ts; the two
// point at each other.
//
// Plans from the feature catalog (help/helpIndex.json, the spark_sales_* rows). Words
// checked against the same screens as salesAddonJourney.ts, 2 Nov 2026.
export const TOPIC: HelpTopic = {
  id: "sales-addon",
  group: "spark",
  title: "Sell with the SPARK Sales add-on",
  short: "SPARK Sales add-on",
  answer:
    "The SPARK Sales add-on has no menu of its own: it turns on Pipelines and Deals, and adds tools to each deal card and to the proposals you make from a card. It lives in {path}. That page is your Sales pipeline board, with Sales settings at its top right; Pipelines, just above it in the menu, is where you make your pipeline's columns.",
  learn: "To learn the add-on, plan by plan:",
  path: ["CRM & Marketing", "Sales", "Deals"],
  section: "SPARK Sales add-on",
  open: { label: "Open Deals", route: "/app/services/spark_deals" },
  tour: ["salesaddon.pipeline", "salesaddon.board", "salesaddon.card", "salesaddon.settings"],
  selfGuided: ["salesaddon.pipeline", "salesaddon.board", "salesaddon.card"],
  asks: [
    "what does the spark sales add-on do",
    "where is the sales add-on",
    "how do I use the sales add-on",
    "what is in spark sales essentials",
    "what is in spark sales growth",
    "what is in spark sales authority",
    "how do I measure a property for a quote",
    "where are the county assessor facts",
    "how do I see why deals are lost",
    "how do I turn on round robin",
    "how do I require approval before a proposal goes out",
  ],
  minutes: 12,
  updated: "2026-11-02",
  sections: [
    {
      heading: "What it is, and where it is",
      text: [
        "The SPARK Sales add-on has no menu of its own. It turns on two pages you already see in the menu, Pipelines and Deals under CRM & Marketing → Sales, and adds tools in three places: the Deals board, the buttons on each deal card, and the proposals you make from a card.",
        "It comes in three plans, each with everything in the one before: Essentials, Growth and Authority. Which buttons you see on a card depends on your plan; a part your plan does not include says what it comes with. The plans are on Account menu (top right) → Business settings → Plan & Pricing.",
        "To learn it by doing, take the Tour or the Self Guided walk of the SPARK Sales add-on (Help, under CRM & Marketing). For adding and moving deals step by step, read Track sales with your pipeline and deals.",
      ],
    },
    {
      heading: "Essentials: your pipeline, the board and proposals",
      steps: [
        "Make your pipeline: open CRM & Marketing → Sales → Pipelines → New pipeline, type a Name and click Create pipeline. Essentials includes one pipeline, Growth up to five, Authority as many as you need.",
        "Add its columns: on CRM & Marketing → Sales → Pipelines → Add stage, type a Stage name (New, Visit booked, Proposal sent, Negotiation) and its Win probability, and click Add stage. Tick This is the \"Won\" stage or This is the \"Lost\" stage for the two closing ones.",
        "The board: CRM & Marketing → Sales → Deals is your Sales pipeline. The top shows Open deals, Open value, Expected (each open deal's value times its win chance), Won and Lost; the Forecast below adds up your open deals by close date and win chance.",
        "Add a deal: CRM & Marketing → Sales → Deals → New deal. Pick who it is for from your Lead Inbox or your contacts, type the Deal, Value (USD) and Close date, pick its Starting stage and click Make the deal.",
        "Make a proposal: CRM & Marketing → Sales → Deals → a deal card → Make a proposal opens the proposal builder with that person picked. Signing it makes them a Customer and the deal Won.",
        "Follow the proposal: the card's chip says Sent, Opened, Viewed again or Gone quiet (no view or reply in 5 days), then Accepted or Declined.",
        "Quiet deals: a card says Quiet N days when nothing has happened on it in 7 days, and its owner is told once.",
        "Booking link: CRM & Marketing → Sales → Deals → a deal card → Booking link. Pick a booking page and the stage the deal moves to When it is sent and When they book, then Send it (it emails them) or Copy the link. Booking pages are made in Invoicing & Administration → Customers → Booking.",
        "Change the quiet days: CRM & Marketing → Sales → Deals → Sales settings, type the two numbers and click Save.",
      ],
    },
    {
      heading: "Growth: calls, sequences, the forecast by rep, renewals and upsells",
      steps: [
        "Call: CRM & Marketing → Sales → Deals → a deal card → Call. Your phone or computer dials their number; then choose how it went (Connected, Voicemail, No answer or Call back), add the Next step and Notes, and click Save the call. It goes on the deal's history.",
        "Sequence: CRM & Marketing → Sales → Deals → a deal card → Sequence. Write up to six follow-up emails, days apart, sent from your business's address and signed by you; Start the sequence sends them. It stops by itself when they reply, book a time, accept a proposal, or the deal is won or lost.",
        "Forecast by rep: the Forecast on CRM & Marketing → Sales → Deals gets one line per rep, with their deals, open value and expected value.",
        "Renewals and upsells: the Renewals and upsells card on CRM & Marketing → Sales → Deals makes a Renewal deal before one of your OLIVER customers' yearly plans renews or ends (30 days ahead to start; change the number and click Save), and a Suggested upsell when their history points to a service they don't have yet. Find them now runs it at once. It needs OLIVER.",
      ],
    },
    {
      heading: "Authority: reasons, measuring, smart pricing, the AI assistant, round robin and approval",
      steps: [
        "Why deals are won and lost: on CRM & Marketing → Sales → Deals → a deal card → Lost, choose why (or Other with a few words; a reason is required) and click Mark lost. Won asks why too, if you want to say. The Why deals are won and lost card counts the reasons, the usual days in each stage and the deals that have stalled.",
        "Measure the property: CRM & Marketing → Sales → Deals → a deal card → Measure. Type the address with its city and state, click Find the property and pick it. The map shows the shapes already known (parking lot, sidewalks, lawn, roof, lot line), and beside it the county's facts where the county publishes them free: Parcel, Lot size, Property class, Assessed value, Last sold or deeded, Building sq ft and Year built. Tick what you price, Draw an area or Draw a line for the rest, put a rate on each and click Save measurements. Looking it up is free.",
        "Measure in a proposal: in the proposal builder, Measure in the top bar opens the same box; Use these brings back what you saved on the deal, and Add (the number of) lines to the proposal puts one priced line per shape in it.",
        "Smart pricing: in the proposal builder, What your past proposals say compares each price, and the total, with the proposals you sent before. It shows on the right while nothing is selected.",
        "AI deal assistant: CRM & Marketing → Sales → Deals → a deal card → Summarize this deal or Draft my next email. Each press uses your AI usage; the draft is for you to copy and send yourself.",
        "Round robin: CRM & Marketing → Sales → Deals → Sales settings → Authority settings → Round robin. Tick Give new deals to reps in turn, then Add a rep; deals made without an owner go to the next rep who is not away.",
        "Proposal approval: CRM & Marketing → Sales → Deals → Sales settings → Authority settings → Proposal approval. Tick Require a manager's approval before a proposal goes out, choose Who approves and click Save. A proposal then says Needs approval, and Send asks for approval; it goes out once it is Approved, or comes back with the manager's note (Sent back).",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Nothing goes to the person until you press a sending button: Send it (a booking link), Start the sequence, or Send to customer (a proposal). The walkthrough never presses those for you, or the AI deal assistant's two buttons.",
        "From the Lead Inbox, a row's menu has Make a deal, which opens New deal with that person picked.",
      ],
    },
  ],
};
