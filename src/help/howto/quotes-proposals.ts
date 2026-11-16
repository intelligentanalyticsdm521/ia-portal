import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "quotes-proposals",
  group: "oliver",
  title: "Make a quote or a proposal and send it",
  short: "Quotes and proposals",
  answer:
    "Quotes price a job; proposals pitch the work with written sections and click-to-accept. Both live in {path}. That page lists every quote and proposal with its status, and has Create a quote and Create a proposal.",
  learn: "To learn how to make and send one:",
  path: ["Invoicing & Administration", "Billing", "Quotes & Proposals"],
  open: { label: "Open Quotes & Proposals", route: "/app/services/oliver_quotes" },
  tour: ["oliver.oliver_quotes", "settings.oliver_templates", "argusdo.proposal"],
  selfGuided: ["oliver.oliver_quotes", "argusdo.proposal"],
  asks: [
    "how do I make a quote",
    "how do I send a quote",
    "how do I send a proposal",
    "where are proposal templates",
    "make an estimate",
    "create a proposal",
    "how do I mark a quote accepted",
    "turn a quote into an invoice",
    "where are my quotes",
    "proposal template",
    "make a proposal by asking argus",
    "ask argus for a proposal",
    "standard text for a service",
  ],
  minutes: 5,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What quotes and proposals are",
      text: [
        "A quote is a price for a known job: line items and a total the customer can accept. A proposal is a pitch document with written sections, services from your catalog and click-to-accept, for when you are selling the work, not just pricing it. Both sit in one list with their status: Draft, Sent, Viewed, Accepted or Declined.",
      ],
    },
    {
      heading: "Make and send a quote",
      steps: [
        "Open Invoicing & Administration → Billing → Quotes & Proposals and click Create a quote.",
        "Keep Quote a customer and pick the customer, or click From an existing job and pick the job.",
        "Optional: pick a saved quote under Start from template (optional).",
        "Set Valid until (optional).",
        "Add lines: pick a service under Add from your service catalog (optional), or type a Description, Qty and Unit price.",
        "Add a Quote discount or Sales tax if you need them, and any terms under Notes (optional).",
        "Click Create & send to email it to the customer now, or Save as draft to send it later.",
        "To send a draft later, click it in the list and click Send to customer.",
      ],
    },
    {
      heading: "Make a proposal by asking IDA",
      steps: [
        "Press Ask IDA at the bottom right of any page (or Ask IDA at the top of the left rail for the full chat page: the same chat).",
        "Type who it is for and what, like New proposal for Billy Joe for snow removal, add sidewalk staking, and press Send.",
        "Pick the customer from the list IDA shows, or Someone else. When nobody matches, IDA asks to add them: fill in Name, Phone or email and Service address, then press Add.",
        "If a service is priced by a size, IDA asks only for that size, like Sidewalk (ft): type it and press Use these. A saved measurement is offered first (Use it). Or press Measure it on the map: Property Maps opens on the customer's address; save your shapes, come back and press I saved it.",
        "Your default proposal template is picked, in your brand kit. Tap another to change it, then press Use this template.",
        "Each service uses its standard text. For one with none yet, press Write it with AI (it writes only from your service list) or I'll write it. Leave Save as the standard text for that service ticked to reuse it next time, then press Use these words.",
        "The draft card shows the proposal number and each line priced from your service list. Lines charged per visit and one-time lines are never added into one total. Tick Also add? to add the add-on you usually sell with it.",
        "Press Review and send: IDA shows the allow card first (Allow once, Change something or No). Or press Open in the proposal builder to change anything by hand in Document Studio. The draft is in Quotes & Proposals either way, and nothing is sent until you say yes.",
        "A whole proposal uses a very small part of your AI usage, or none; the draft card says which. Write it with AI uses a little more, once. Saved standard text costs nothing to reuse.",
      ],
    },
    {
      heading: "Make and send a proposal",
      steps: [
        "On Invoicing & Administration → Billing → Quotes & Proposals, click Create a proposal.",
        "Document Studio opens on the start screen every studio has: your saved proposal templates and the ready-made ones, each with its picture. Click the one closest to the job and press Load, or press Start from an empty page.",
        "On the right, with nothing selected, This proposal: type a customer's name under Customer and pick them, tick the locations it covers, and set Good until. Then change the sections, the services and the prices: click a part to change it on the right; Have IDA write a section (on the right) or Ask IDA (top bar) writes for you.",
        "Product Cards and Product Line Items (widgets on the left, Document group) open your Products & Services: tick what goes on the page and press Add; the lines land after what you have selected. With SPARK Pro, Property Maps (the same group) opens the measuring box: click Add (the number of) lines to the proposal and the map picture and one priced line per shape land after what you selected, or after your last priced line. Without SPARK Pro it says which plan it comes with.",
        "Click Send to customer (top right) to email it. Or click Save draft to keep working on it later; Document Studio stays open and says it saved.",
        "To reuse it, click Save as template and name it. Next time it is on the start screen under Your templates. Right-click one section and Save as template keeps just that section, as a block.",
        "Changing a proposal's layout, sections and signatures by hand is for a tablet or computer. On a phone Document Studio says Open this on a tablet or computer, with Email me the link and Or ask IDA to change it; the list of proposals and each proposal's details stay on the phone.",
      ],
    },
    {
      heading: "After the customer answers: accept it and turn it into an invoice",
      steps: [
        "Click the quote in the list to open it.",
        "If they said yes by phone or email, click Mark accepted. If they accepted online, it already shows Accepted.",
        "Click Convert to invoice to bill it, or make the job on Invoicing & Administration → Jobs → Job Board to schedule the work first.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Where are proposal templates? On the Start your document step of Create a proposal. How your quotes, invoices and proposals look (your logo and colors) is set under Settings (the gear) → OLIVER → Document Design.",
        "A proposal opens in Document Studio, the same Design Studio as Website, Email and Newsletter Studio: widgets on the left (the Basic ones, the General ones, and the Document ones: Product Cards, Product Line Items, Totals, Signature, Property Maps, Custom Field, Terms), the document in the middle, and on the right This proposal (customer, the locations it covers, Good until, the total) with nothing selected, or the selected part's settings. Print / Save as PDF prints it.",
        "What you change on a part's Style tab (size, weight, color, spacing, a section's background) is on the customer's copy and the PDF they sign too, exactly as you see it in Document Studio.",
        "Duplicate on an open quote copies it into a new draft. Delete removes a quote; a proposal already sent to a customer is archived instead, so the record of what you offered is kept.",
      ],
    },
  ],
};
