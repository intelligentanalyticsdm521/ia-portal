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
    "A deal is one sale you are working on, with its value, close date and chance of winning; your sales pipeline is the board those deals move across. It lives in {path}. That page shows every open deal as a card in its column. A line of buttons above the board opens the forecast (open value, expected this month and in the next 90 days, and your win rate), the renewals and upsells due, and the proposals waiting for your approval. Each card has one next step, and a click on a card opens the deal.",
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
  updated: "2026-11-29",
  sections: [
    {
      heading: "What it is",
      asks: ["what is a deal", "what is a sales pipeline", "what happens when a customer signs the proposal", "how does a deal become won", "is it one deal per person", "sales board with columns"],
      text: [
        "One deal per person, with money attached. Each deal sits in a column of your sales process (for example Discovery, Proposal Sent, Negotiation) and moves across the board until it is Won or Lost.",
        "Make a proposal from any card; when the customer signs it, they become a Customer and the deal is Won.",
      ],
    },
    {
      heading: "Add a deal",
      asks: ["new deal button", "who is this deal for", "type a deal's value and close date", "what is win chance on a new deal", "give a deal an owner", "make the deal button", "start tracking a sale i am working on", "create an opportunity", "which column does a new deal start in", "do i have to retype the person for a deal"],
      steps: [
        "Open CRM & Marketing → Sales → Deals. The page is called Deals.",
        "Click New deal.",
        "Under Who is this deal for?, the search box is ready to type in and the list under it starts with the eight people added most recently; type a name or email to search everyone, then click the person. They come from your Lead Inbox or your contacts, so nothing is typed twice. The line under each name (their email, or phone when there is no email, then their town and the day they were added) tells two people with one name apart.",
        "Type the Deal (its name; the box asks What are you selling them?), the Value (USD) and the Close date.",
        "Owner is a list of your team and starts as you; pick someone else, or Nobody yet to let round robin choose. Win chance is optional; leave it empty to use the column's own chance.",
        "Pick the Starting stage (the column it starts in), and click Make the deal. The board then scrolls to the new deal and rings it for a few seconds, and a confirmation card above the board shows who it is for, the amount and the stage. The New leads button beside Board and List shows only the deals for people still in your Lead Inbox. Home's + New deal opens the New deal box directly. In the box, people with no open deal come first under No deal yet, and a person who already has an open deal shows it in their row, for example 1 open deal: Spring cleanup with its value, before you press Make the deal. Each card has Log a call (how it went and a note; Call logged shows the new call at the top of the history, and the card then reads the latest call in one line, for example Called Dec 9: left voicemail) and Open deal beside the next-step button. Make a proposal for someone still in your Lead Inbox first says This moves them to Contacts and asks you to confirm, with Open deal beside it and an Undo after. Each stage heading shows its count and value and stays at the top while you scroll, and each card is two lines. While no one is picked the button is grey and says Pick a customer first beside it.",
        "Open a deal and click the person's name to open that person's own window (their contact, or their Lead Inbox lead).",
      ],
    },
    {
      heading: "Move it along",
      asks: ["move a deal to the next column", "mark a deal won", "mark a deal lost when it closes", "proposal button on a deal card", "change which column a deal is in", "push a card across the board", "advance a sale to the next step", "what is the blue button on a deal card", "where are the other buttons on a deal card", "open a deal's window", "the three dots on a deal card", "one stage at a time on my phone"],
      steps: [
        "Each card has one main button, named for the next step and picked from its proposal. No proposal yet: Make a proposal. Sent and not opened, or gone quiet: Follow up. Opened: Call. Signed: Mark won.",
        "To move the deal, pick another column in the card's Move to list.",
        "The card's ... button holds the rest in four groups: Close it (Won, Lost), Reach out (Call, Follow up, Booking link, Draft my next email), Proposal (Make a proposal, Measure) and About this deal (Summarize this deal, History).",
        "Click the card itself to open the deal's window: who it is for, the value, close date, win chance, owner and stage. Its foot has Lost on the left, the next step on the right, Won and Move to beside it, and More for the rest.",
        "On a phone the board shows one stage at a time: tap a stage's tab to see its deals.",
      ],
    },
    {
      heading: "Set up the columns",
      open: { label: "Open Pipelines", route: "/app/services/spark_pipelines" },
      asks: ["make a pipeline", "add stages to my pipeline", "deals says you have no pipeline yet", "this pipeline has no stages yet", "make your pipeline button", "add its stages button", "new pipeline for a different kind of customer", "how many columns should a pipeline have", "mark one column as won and one as lost", "set up the steps of my sales process", "do i need more than one pipeline"],
      steps: [
        "Open CRM & Marketing → Sales → Pipelines.",
        "If Deals says You have no pipeline yet, click Make your pipeline. If it says This pipeline has no stages yet, click Add its stages. Both take you to this page.",
        "Most businesses need one pipeline. New pipeline adds another, for a kind of customer with a different sales cycle.",
        "Pick the pipeline and add the columns of your sales process; mark one as Won and one as Lost. Four or five columns you would recognize is plenty.",
      ],
    },
    {
      heading: "With SPARK Pro: follow each proposal",
      asks: ["has my customer opened the proposal", "what does gone quiet mean on a card", "quiet n days on a deal", "viewed again on a proposal", "sales settings button", "change the days before a deal counts as gone quiet", "booking link button on a card", "send a booking link from a deal", "full report on the forecast", "did they look at what i sent", "is the deal's owner told when it goes quiet"],
      text: [
        "Each card shows its proposal: Sent, Opened, Viewed again (how many times and when) or Gone quiet. \"Quiet N days\" means nothing has happened on the deal in that long, and its owner is told once.",
      ],
      steps: [
        "Open CRM & Marketing → Sales → Deals.",
        "Click Sales settings (top right) to set the days before a sent proposal, and a deal, count as gone quiet (5 and 7 to start), and click Save.",
        "In a card's ... menu, under Reach out, click Booking link. Your sales booking page is picked to start with (set it up in CRM & Marketing → Sales → Deals → Sales settings → Your sales booking page); pick the pipeline steps the deal moves to when it is sent and when they book, then Send it or Copy the link.",
        "Every proposal is also listed on CRM & Marketing → Sales → Proposals, with where each one stands.",
        "Above the board, the button with your open value on it opens the forecast; its Full report opens the whole forecast by close month, lead source, rep and why deals are won and lost.",
      ],
    },
    {
      heading: "Call and Follow up (SPARK Pro)",
      asks: ["call button on a deal card", "log how a sales call went", "connected voicemail no answer or call back", "follow up button on a deal", "start the follow-up", "when does a follow-up stop by itself", "pause a deal's follow-up", "renewals and upsells card", "find them now button", "ring a prospect from their deal", "does the call go on the deal's history"],
      steps: [
        "In a card's ... menu, under Reach out, click Call (it is the card's main button when they have opened the proposal). Your phone or computer dials the number; then read the Last call line at the top (it shows the last call and its next step), choose how it went (Connected, Voicemail, No answer or Call back), add the next step and notes, and save. The call goes on the deal's history.",
        "In a card's ... menu, under Reach out, click Follow up (the card's main button when the proposal has gone quiet), pick one of the Sales templates and click Start the follow-up. It emails as the deal's owner and stops by itself when they reply, book, sign the proposal, or the deal is won or lost. It shows in Journeys, where you can pause it.",
        "The summary line above the board says Renewals due with each renewal's name and date; press a name to open that deal, or the words Renewals due to see the list. Each deal card also says its next step, the day it closes and its owner, so you rarely need to open it. In New deal the name filled in from the customer is marked suggested and is selected when you click it, so typing replaces it. A renewal date that has passed says renewal date passed, with the year. Each Board column shows its first 6 deals as short cards; press Show more at the foot to see the rest, and open a deal for its buttons. After Mark lost the page says Lost. See it in Lost deals, and that link opens the Lost deals list on that one deal. Press the Renewals chip beside All deals and New leads to see only the renewal deals as a short list (name, value and the full renewal date with its year, soonest first). Press List above the board for a table of open deals (stage and value) that starts with the open total. A deal with no owner shows No owner yet and an Assign button. With SPARK Business, the renewals button above the board opens Renewals and upsells (a renewal whose date has passed says so on the button, for example 2 renewals due, both overdue: Nov 4 and Nov 12), which makes Renewal deals before a yearly OLIVER plan renews and suggests upsells; Find them now runs it at once.",
      ],
    },
    {
      heading: "Measure the property (Property Maps, SPARK Pro)",
      asks: ["measure button on a deal", "find the property for a deal", "draw an area or draw a line from a deal","use these lines in the proposal", "map a property already set to this deal", "size up the job site from the deal card"],
      steps: [
        "In a card's ... menu, under Proposal, click Measure. CRM & Marketing → Sales → Property Maps opens on Map a property, already set to this deal and its person.",
        "Type the property's address and click Find the property, then pick it.",
        "Tick the parking lot, sidewalks, lawn or roof you will price, or click Draw an area or Draw a line for your own.",
        "Price each shape, then click Save. A proposal made from this card can add those lines with Use these. Read Measure a property and price it with Property Maps for the rest.",
      ],
    },
    {
      heading: "Why a deal was lost (SPARK Business)",
      asks: ["record why we lost a deal", "is a lost reason required", "mark lost button", "say why we won a sale", "why deals are won and lost report", "authority settings in sales settings", "which deals have stalled", "usual days in each pipeline step", "lost reason other", "count the reasons we lose sales"],
      steps: [
        "Click Lost (in the card's ... menu under Close it, or on the left of the deal's window). Choose why from the list, or Other with a few words; a reason is required. Then click Mark lost.",
        "Click Won (the ... menu, or beside the next step in the deal's window) to say why you won it, if you want to, and click Mark won.",
        "CRM & Marketing → Sales → Deals → Full report → Why deals are won and lost counts the reasons, the usual days in each pipeline step and the deals that have stalled.",
        "In Sales settings, Authority settings holds Proposal approval (a manager approves before a proposal goes out) and Round robin (new deals without an owner go to reps in turn).",
      ],
    },
    {
      heading: "Good to know",
      asks: ["make a deal from a lead's row menu", "open deals open value and expected at the top of the board", "what does expected mean on the deals board", "won and lost totals on the board", "where do i read everything sales adds plan by plan"],
      text: [
        "From the Lead Inbox, a row's menu has Make a deal, which opens this page with that lead picked.",
        "The forecast button above the board reads your open value, what is expected this month and your win rate; press it for the forecast's four numbers and its chart.",
        "Everything Sales adds, plan by plan, and where each part is: read Sell with Sales in SPARK Pro and Business, or take its Tour or Self Guided walk (Help, under CRM & Marketing).",
      ],
    },
    // 17 Nov 2026 (question bank from the screens): SparkDealsPage.tsx and SparkPipelinesPage.tsx have no delete call.
    {
      heading: "Steps: close or change a deal (deleting a deal, a stage or a pipeline: what exists today)",
      asks: ["how do I delete a deal", "how do I remove a pipeline stage", "how do I get a dead deal off my board", "is there a delete button on a deal", "delete a stage from a pipeline", "delete a pipeline for good", "history on a deal", "add stage and new pipeline buttons", "clear old deals off the open board", "does a lost deal stay in my reports", "deal row with stage value proposal and activity"],
      steps: [
        "Open CRM & Marketing → Sales → Deals. Each deal is a card (or a row with Deal, Person, Stage, Value, Proposal and Activity).",
        "A deal has no Delete button. To take a dead deal off your open board, click Lost on it (the card's ... menu, or the deal's window); a deal you won, click Won. Both leave the open deals and stay in your Won and Lost totals and reports.",
        "To move a deal, pick another stage in its card's Move to list. History (the ... menu, About this deal) shows what happened on it.",
        "Stages and pipelines are added on CRM & Marketing → Sales → Pipelines with Add stage and New pipeline. That page has no button to delete a stage or a pipeline.",
        "Need a deal, a stage or a pipeline removed for good? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer.",
      ],
    },
    {
      heading: "Which is which: a deal, a proposal in Sales, and a quote in Invoicing",
      asks: ["what is the difference between a deal and a quote", "where do I write a proposal", "is a proposal the same as a quote", "deal vs proposal vs quote", "make a proposal on a deal card", "where are quotes kept", "does an accepted quote turn into an invoice", "is a lead a deal yet", "does document studio open from a deal", "accepted or declined on a proposal"],
      steps: [
        "A deal is one sale you are chasing, with a value and a stage. It lives on CRM & Marketing → Sales → Deals.",
        "A proposal is the document you send for a deal. Click Make a proposal on a deal card (its main button when there is no proposal yet, or the ... menu under Proposal): Document Studio opens with that person picked. Every proposal and where it stands (Sent, Opened, Viewed again, Gone quiet, Accepted or Declined) is listed on CRM & Marketing → Sales → Proposals.",
        "A quote is a short priced offer with no deal behind it. Quotes are made and kept in Invoicing & Administration → Billing → Quotes & Proposals, where an accepted one turns into an invoice.",
        "A lead is a person who is not a deal yet: CRM & Marketing → Leads → Lead Inbox, where a row's menu has Make a deal.",
      ],
    },
    // DRAFT 25 Nov 2026 (page-by-page review of 7 Dec, projects/PAGE_BY_PAGE_2026-12-07.md): words read from the page's code; not merged until Brandon's yes.
    {
      heading: "Steps: find a proposal and see where it stands (Sales: Proposals)",
      open: { label: "Open Proposals", route: "/app/services/spark_sales_quote_tracking" },
      asks: ["where are all my proposals", "which proposals have gone quiet", "list of every proposal I sent", "proposals page tabs", "needs my approval tab on proposals", "preview a draft proposal as the customer sees it", "new proposal button on the proposals page", "which proposals were accepted", "has my customer opened the proposal", "what is missing before I can send my proposal", "difference between the proposals page and quotes", "I'm having problems finding a proposal I made"],
      steps: [
        "Open CRM & Marketing → Sales → Proposals. It comes with SPARK Pro. It is one list of every proposal you made and where each one stands.",
        "The tabs are All, Gone quiet, Accepted and Drafts, each with how many it holds. With SPARK Business, Needs my approval lists the proposals waiting for a manager.",
        "Each row shows the Customer, the Proposal, the Deal it belongs to, the Total, the Status (Draft, Needs approval, Sent, Opened, Viewed again, Gone quiet, Accepted or Declined) and when it was Sent.",
        "Click a row to open the proposal in Document Studio. On a draft's row, Preview shows it as the customer will see it, with what is missing before it can be sent.",
        "New proposal opens the same start as Make a proposal on a deal card: pick a template or start from an empty page, then the customer. Nothing is sent until you press Send to customer.",
        "Gone quiet means no view or reply in 5 days: that is the tab to work first. Open the proposal's deal on CRM & Marketing → Sales → Deals and follow up from its card.",
        "Quotes are not here: a short priced offer with no deal behind it stays in Invoicing & Administration → Billing → Quotes & Proposals.",
        "On a phone each proposal is a card with its Customer, Total and Status, then the Proposal, Deal and Sent lines, and Preview (and Update information on a sent one) at the foot. Previous and Next show ten at a time.",
      ],
    },
  ],
};
