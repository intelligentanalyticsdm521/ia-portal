// argusDoJourney.ts - "Ask ARGUS to do it": one section of the Agents &
// Automations walkthrough (argusJourney.ts places it after the menu's pages),
// the way the Sales section sits in CRM & Marketing's (salesAddonJourney.ts).
//
// Scope SCOPE_ARGUS_DOES_IT_2026-11-06, approved mockup 6 Nov 2026 (tabs 1 to 5
// and 7). Words read 6 Nov 2026 from src/lib/argusDo.ts (DO_* words, the
// permission buttons), src/components/argus/do/ArgusDoParts.tsx,
// ArgusDoChat.tsx, ArgusDoPanel.tsx and ArgusDailySummary.tsx.
//
//   Tour         AI Projects and Chat > New chat, a new chat with its own conversation
//                (9 Nov 2026: every Ask ARGUS is a new chat, and the bubble and the
//                page show the same chat): the box, a question with its link, the suggestion
//                cards, the permission card and each of its buttons, the done card
//                and Undo, What ARGUS may do, and Home's ARGUS, this morning
//   Self Guided  asks one question (free: a question about the business, never
//                work), reads the answer, and shows where a permission card would
//                be. It never presses Allow once, Always, Do it or Turn it on.
//
// 11 Nov 2026 (approved Ask IDA mockup): this section moved to Ask IDA's walkthrough
// (askIdaJourney.ts) with the chat; the words say IDA (ARGUS is a product IDA routes work to);
// What ARGUS may do keeps its name until the screens' rename (plan item 1.9).
//
// Only a business ARGUS can do work for sees these screens (GET
// /argus/do/enabled); for everyone else each stop says so (whenMissing) and
// the Tour goes on.
import type { JourneyStep } from "./types";

const NEW_CHAT = "/app/services/argus_chat?view=new";
export const ARGUS_DO_SECTION = "Ask IDA to do it";
// 19 Nov 2026: IDA does the work by the business's IDA level (Pro = IDA Advanced, Business = IDA Ultra), not a list.
const NOT_ON = "IDA does the work on IDA Advanced and IDA Ultra (Pro and Business plans). On IDA Basic, this shows the chat that answers questions and where things are, and a request for work says it is IDA Advanced. Press Next.";
// "Your IDA, working in a client's business" (17 Nov 2026): the Needs you list, and the line for anyone who is not a consultant in a client's business.
const NEEDS_YOU = "/app/services/argus_chat?view=needs";
const IN_CLIENT_ONLY = "This strip shows only while you work in a client's business as their consultant (Consulting, Clients, View as). Press Next.";

export const ARGUS_DO_STEPS: JourneyStep[] = [
  {
    id: "argusdo.ask",
    label: "Ask IDA to do it",
    sectionLabel: ARGUS_DO_SECTION,
    route: NEW_CHAT,
    keywords: ["ask argus to do it", "have argus do it", "argus do it for me", "allow argus", "argus permission", "turn something on with argus", "undo what argus did"],
    explain: {
      title: "Ask IDA to do it",
      body: "Ask IDA anything about your business, or ask it to do the work: chase late invoices, send an invoice, answer an inquiry, write and schedule a campaign, or sort your bank lines. It does it once you allow it. Each question asked with no chat open starts a new chat, here or in the Ask IDA button at the bottom right of every page, and the chat you are in is the same in both. IDA Basic answers for free; IDA Advanced does the work and uses your AI usage, and IDA says roughly how much before you allow it.",
      targetSelector: '[data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Ask anything, or ask IDA to do it",
        body: "Type in the box and press the arrow (or Enter). A question about your business is answered from your own data with a link that opens where it lives, like Open the forecast in Insights, and where the answer came from. How do I and where is questions are answered from Help, free.",
        targetSelector: '[data-tour="argus-do-message"]',
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        title: "Suggestions you can act on",
        body: "Ask how to do better, like How can we increase sales?, and IDA answers with cards from your own numbers. Do it asks IDA to do that one; Show me first shows you before anything is done; Turn it on turns on a helper, like Quote follow-up, so it happens on its own next time.",
        targetSelector: '[data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: NOT_ON,
      },
      {
        title: "Nothing goes out until you allow it",
        body: "Before IDA sends, schedules or turns anything on, it shows a card: what it will do, See it links to check first, roughly how much AI usage it uses and how long you can undo it. Allow once does it this time. Always allow (with its limit, like campaigns under 200 people) lets that kind go ahead next time. Change something opens a box: say what to change and IDA asks again. No stops it, and nothing is done.",
        targetSelector: '[data-tour="argus-do-permission"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The card shows when IDA is about to do something. Ask it to do something to see one. Press Next.",
      },
      {
        title: "Done, with Undo",
        body: "When it is done, IDA lists its steps and says Done with what it did. Open it goes to the page where the work lives, and the chat stays open. Undo takes it back while it still can, for example until a campaign sends. If something could not be done, the card says Not done and why, and nothing went out. Times are in your business's own time zone.",
        targetSelector: '[data-tour="argus-do-done"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The Done card shows after IDA does something. Press Next.",
      },
      // IDA jobs + weather (approved 9 Dec 2026): moving jobs waits for Move these, never Always; the free forecast.
      {
        title: "Move jobs, with your press",
        body: "Ask Move the Hendricks job to Friday, or Push everything next week back two days. IDA puts each job on a card with its old day, its new day and who is emailed the new time. Nothing moves until you press Move these, every time. Jobs that can't move (finished, invoiced, or a day you're closed) are listed apart. Ask Will the rain hit Thursday's jobs? and IDA gives the free US weather forecast and chance of rain at each job's address.",
        targetSelector: '[data-tour="argus-do-permission"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The Move these card shows when you ask IDA to move jobs. Press Next.",
      },
      {
        title: "A new chat for each ask",
        body: "+ New chat at the top left of the full page starts another chat (+ New chat in the side panel does the same). Each chat has its own conversation with IDA and is listed under Chats, newest first, with when it was last used.",
        targetSelector: '[data-tour="argus-new-chat"]',
        placement: "right",
      },
      {
        title: "The same chat on every page",
        body: "Press Ask IDA at the bottom right of any page to carry on: it opens the chat you were last in, and a link it gives opens that page with the chat still open. A chat started on your phone is in the list on your computer. What IDA may do, under Settings (the gear) → IDA, is the list of what it may do without asking. Each morning Home shows IDA, this morning: what it did yesterday, what is waiting for your OK with Allow, and this month's AI usage.",
        targetSelector: '[data-tour="ask-argus-bubble"]',
        placement: "left",
      },
    ],
    // Self Guided: one free question, never work. It stops before any button that does something.
    doIt: [
      {
        targetSelector: '[data-tour="argus-do-message"]',
        advance: "input",
        waitForMs: 8000,
        title: "Ask a question about your business",
        body: "Type a question, for example: What are my projected sales next quarter? A question is free; nothing is done for you.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-send"]',
        advance: "click",
        waitForMs: 4000,
        title: "Send it",
        body: "Press the arrow. IDA is working on it shows while it reads your data.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-chat"]',
        advance: "next",
        waitForMs: 20000,
        title: "Read the answer",
        body: "The answer is in your own numbers, with a link that opens where it lives and a Looked at line that says what IDA read (Show work opens each one). Press the link any time; this chat stays where it is. Press Next on this tip.",
        placement: "left",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-chat"]',
        advance: "next",
        waitForMs: 4000,
        title: "When you ask for work",
        body: "Ask for work, like Chase my late invoices, and IDA shows a card before it does anything: Allow once, Always allow, Change something or No. This practice stops here and presses none of them. Press Next to finish.",
        placement: "left",
        whenMissing: NOT_ON,
      },
    ],
  },
  // ARGUS runs the business (approved 9 Nov 2026): a proposal by asking. Words read 9 Nov 2026 from
  // src/components/argus/do/ArgusDoCards.tsx and LUMEN services/argus/doer/playbooks/proposal.js.
  {
    id: "argusdo.proposal",
    label: "Make a proposal by asking IDA",
    sectionLabel: ARGUS_DO_SECTION,
    route: NEW_CHAT,
    keywords: ["make a proposal by asking argus", "argus make a proposal", "new proposal for a customer", "proposal by talking", "write a proposal with argus", "standard text for a service", "save as the standard text"],
    explain: {
      title: "Make a proposal by asking IDA",
      body: "Press Ask IDA at the bottom right of any page and say who it is for and what, like New proposal for Billy Joe for snow removal, add sidewalk staking. IDA finds the customer (or adds them), asks only the sizes your services are priced by (or opens Property Maps), picks your default template in your brand kit, uses each service's standard text, and makes a draft in Quotes & Proposals. Nothing is sent until you say yes. A whole proposal uses a very small part of your AI usage, or none.",
      targetSelector: '[data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "Who it is for",
        body: "IDA looks for the customer in your customers by name, nickname or company. Pick the right one, or Someone else. When nobody matches, IDA drafts the quote or proposal anyway with the name only: the draft says Customer details needed, Send stays off, and Finish the customer asks for the email, phone and service address. A service that is not in your service list becomes a line named from your words and marked Price needed; Send stays off until it is priced.",
        targetSelector: '[data-tour="argus-do-card-customer_pick"], [data-tour="argus-do-card-customer_form"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The pick list shows after you ask for a proposal. Press Next.",
      },
      {
        title: "How big is it?",
        body: "IDA asks only for the sizes your services are priced by, like Sidewalk (ft). A saved measurement is offered first. Or press Measure it on the map: Property Maps opens on the customer's address; save your shapes there, come back and press I saved it.",
        targetSelector: '[data-tour="argus-do-card-sizes"], [data-tour="argus-do-card-measured"], [data-tour="argus-do-card-map"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "This card shows when a service is priced by a size. Press Next.",
      },
      {
        title: "Template and words",
        body: "Your default proposal template is picked; tap another and press Use this template. The theme is your brand kit. Each service uses its standard text. A service without one offers Write it with AI (written only from your service list) or I'll write it, with Save as the standard text ticked so the next proposal reuses it. Press Use these words.",
        targetSelector: '[data-tour="argus-do-card-template"], [data-tour="argus-do-card-words"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "These cards show as IDA builds the proposal. Press Next.",
      },
      {
        title: "Your draft",
        body: "The draft card shows the proposal number, each line priced from your service list, and Also add? when you usually sell an add-on with it (tick it to add it). Lines charged per visit and one-time lines are never added into one total. Review and send shows the allow card first, like every send (it is off while the customer's details are needed, with Finish the customer in its place, and while any line says Price needed: price it in the proposal builder first). Open in the proposal builder opens it in Quotes & Proposals to change anything by hand.",
        targetSelector: '[data-tour="argus-do-card-draft"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The draft card shows once the words are chosen. Press Next.",
      },
    ],
    // Self Guided: ask for one, read the first card, and stop there. Nothing is added, made or sent.
    doIt: [
      {
        targetSelector: '[data-tour="argus-do-message"]',
        advance: "input",
        waitForMs: 8000,
        title: "Ask for a proposal",
        body: "Type who it is for and what, for example: New proposal for Billy Joe for snow removal, add sidewalk staking.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-send"]',
        advance: "click",
        waitForMs: 4000,
        title: "Send it",
        body: "Press the arrow. IDA looks for the customer and your services.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-chat"]',
        advance: "next",
        waitForMs: 20000,
        title: "Read the first card",
        body: "IDA asks who it is for. For a name that is not a customer yet it drafts first (Customer details needed, Finish the customer), and a service not in your list is drafted as a line marked Price needed. Each card you answer is the next step. This practice stops here and presses nothing, so no customer is added and no proposal is made. Press Next to finish.",
        placement: "left",
        whenMissing: NOT_ON,
      },
    ],
  },
  // PLAN_IDA_WORK 7.6 (16 Nov 2026, mockup walks/MOCKUP_WEBSITE_CHANGES_BY_ARGUS_2026-11-10.html): change a
  // Website Studio website by asking IDA. Words read 16 Nov 2026 from src/components/argus/do/WebsiteChangeCard.tsx
  // and src/lib/idaWebsiteChanges.ts. Behind IDA_WEBSITE_CHANGES (LUMEN and arion-api): off, each stop says so.
  {
    id: "argusdo.website",
    label: "Change your website by asking IDA",
    sectionLabel: ARGUS_DO_SECTION,
    route: NEW_CHAT,
    keywords: ["change my website by asking ida", "ask ida to change my website", "change our hours on the website", "add a page to my website", "ida website change", "approve a website change", "preview the page", "keep as a draft", "undo a website change"],
    explain: {
      title: "Change your website by asking IDA",
      body: "Tell IDA what to change on your website, like Change our hours on the Contact page to 7 to 5, Monday to Saturday, or Add a page for gutter cleaning. IDA only proposes: you see the change, Preview the page, then Approve puts it on your site through Website Studio, and Undo takes it back. It works on websites built in Website Studio, on Pro plans and up (IDA Advanced), and never on a free website.",
      targetSelector: '[data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "The change",
        body: "Here is the change for the page: the words now, struck out, and the new words under them. Only words change this way; pictures, forms and links stay as they are, and IDA never writes reviews or facts your business did not give.",
        targetSelector: '[data-tour="ida-website-diff"], [data-tour="ida-website-change"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The change card shows after you ask IDA to change your website. Press Next.",
      },
      {
        title: "Preview the page",
        body: "Preview the page shows the whole page with the change in it, before anything is saved.",
        targetSelector: '[data-tour="ida-website-preview"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "Preview the page is on the change card. Press Next.",
      },
      {
        title: "Approve, Change it or No",
        body: "Approve saves the change in Website Studio (the earlier version is kept in Versions) and publishes your website. Change it tells IDA what to do differently. No throws the change away. On a new page the buttons are Approve and publish, Preview the page and Keep as a draft. After Approve, Undo puts the earlier words back.",
        targetSelector: '[data-tour="ida-website-buttons"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The buttons are on the change card. Press Next.",
      },
    ],
    // Self Guided: ask for a change and read the card. It never presses Approve, so nothing goes on the website.
    doIt: [
      {
        targetSelector: '[data-tour="argus-do-message"]',
        advance: "input",
        waitForMs: 8000,
        title: "Ask for a change",
        body: "Type what to change, for example: Change our hours on the Contact page to 7 to 5, Monday to Saturday.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-send"]',
        advance: "click",
        waitForMs: 4000,
        title: "Send it",
        body: "Press the arrow. IDA reads the page and writes the new words. This uses a little of your AI usage this month.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="ida-website-change"], [data-tour="argus-do-chat"]',
        advance: "next",
        waitForMs: 30000,
        title: "Read the change",
        body: "The card shows the words now and the new words. This practice stops here and presses nothing, so nothing changes on your website. Press No on the card when you are done, or Approve if you want the change. Press Next to finish.",
        placement: "left",
        whenMissing: NOT_ON,
      },
    ],
  },
  // "Your IDA, working in a client's business", Request 1 (approved by Brandon 17 Nov 2026, mockup
  // walks/MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 1 to 3). Words read 17 Nov 2026 from
  // src/components/ida/InClientCards.tsx, src/lib/idaInClient.ts and src/components/ida/IdaNeedsYou.tsx; the
  // cards' sentences are LUMEN's (services/argus/doer/crewTools.js, ownerApproval.js).
  // The agency's side: only a consultant working in a client's business sees the strip and these cards; for
  // everyone else each stop says so and the Tour goes on.
  {
    id: "argusdo.in_client",
    label: "Use your IDA in a client's business",
    sectionLabel: ARGUS_DO_SECTION,
    route: NEW_CHAT,
    keywords: ["use my ida in a client's business", "ida in a client business", "add a contractor to a client's crew", "sent to the owner for approval", "take it back", "whose ai usage when I work in a client", "consultant mode ida"],
    explain: {
      title: "Use your IDA in a client's business",
      body: "When you work in a client's business as their consultant (Consulting, Clients, View as), Ask IDA is your own IDA: your plan, your features and your AI usage, never the client's. The work lands in the client's business with your name on it. What is the owner's to decide, like adding a crew member or sending an invite, goes to the owner for approval.",
      targetSelector: '[data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "Working in the client",
        body: "The strip at the top of the chat says Your IDA and your name, then: Working in the client. On your plan and your usage. What needs the owner goes to the owner.",
        targetSelector: '[data-tour="ida-working-in"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: IN_CLIENT_ONLY,
      },
      {
        title: "Here is what I understood",
        body: "Ask in your own words, like add this person as a 1099 contractor with their email, phone and what they work on. IDA reads it back on a card: Name, Type, Email, Phone, Works on, Crew app invite (held until the owner approves) and W-9. If their line of work is not on the client's crew list, IDA asks once: Add it, Use another line, or Skip the line.",
        targetSelector: '[data-tour="ida-readback"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The card shows after you ask IDA to add someone in a client's business. Press Next.",
      },
      {
        title: "Sent to the owner for approval",
        body: "IDA adds the person as Waiting for approval: they cannot sign in or be put on a job, and no invite was sent. The owner has a card in Needs you and one email. Open on the crew list shows the person; Take it back withdraws the request and takes them off the crew list. The last line says whose AI usage it was: yours, none of the client's.",
        targetSelector: '[data-tour="ida-sent-for-approval"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The Sent for approval card shows once IDA has sent something to the owner. Press Next.",
      },
      {
        title: "The owner's answer",
        body: "When the owner approves, the same chat says so: the person is active and whether the crew app invite went out. If they decline, it gives their reason and says the person was removed. You cannot approve it yourself.",
        targetSelector: '[data-tour="ida-owner-answer"], [data-tour="argus-do-chat"]',
        placement: "left",
        whenMissing: "The owner's answer shows in this chat after they approve or decline. Press Next.",
      },
    ],
    // Self Guided: one question about what IDA can do here. A question is free, and it never adds anyone.
    doIt: [
      {
        targetSelector: '[data-tour="argus-do-message"]',
        advance: "input",
        waitForMs: 8000,
        title: "Ask a question",
        body: "Type a question, for example: What can you do for me in this business? A question is free and changes nothing.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="argus-do-send"]',
        advance: "click",
        waitForMs: 4000,
        title: "Send it",
        body: "Press the arrow. IDA answers from the client's own data, on your plan.",
        placement: "top",
        whenMissing: NOT_ON,
      },
      {
        targetSelector: '[data-tour="ida-working-in"], [data-tour="argus-do-chat"]',
        advance: "next",
        waitForMs: 30000,
        title: "Read the answer",
        body: "In a client's business the strip at the top says Working in the client, on your plan and your usage. This practice stops here: it adds nobody and sends nothing. When you ask IDA to add a crew member for a client, the owner approves it. Press Next to finish.",
        placement: "left",
        whenMissing: NOT_ON,
      },
    ],
  },
  // The client owner's side (mockup section 2): the card in Needs you. The Self Guided reads it and presses nothing.
  {
    id: "argusdo.owner_approval",
    label: "Approve work your consultant asked IDA to do",
    sectionLabel: ARGUS_DO_SECTION,
    route: NEEDS_YOU,
    keywords: ["approve what my consultant asked", "my consultant needs my ok", "approve a new crew member", "approve but don't invite yet", "decline my consultant's request", "waiting for approval", "from your consultant"],
    explain: {
      title: "Approve work your consultant asked IDA to do",
      body: "When your consultant asks their IDA to do something in your business that is yours to decide, like adding a crew member or inviting someone to your crew app, it waits for you in Needs you. You also get one email, and one reminder after 2 days. It runs on your consultant's plan: none of your AI usage is used, and nothing happens until you answer.",
      targetSelector: '[data-tour="ida-needs"], [data-tour="ask-argus-bubble"]',
      placement: "right",
    },
    onPage: [
      {
        title: "From your consultant",
        body: "The card says who asked and when, then the question, like Add this person to your crew as a 1099 contractor? Under it: what they work on, their email and phone, If you approve, and Cost to you (your crew seats, and that no AI usage of yours was used).",
        targetSelector: '[data-tour="ida-owner-card"], [data-ida-needs="page"]',
        placement: "left",
        whenMissing: "A card shows here when your consultant's IDA has sent you something to approve. Press Next.",
      },
      {
        title: "Approve, Decline, or ask first",
        body: "Approve makes the person active on your crew list and sends their crew app invite in one press. The link under the buttons, Approve, but don't invite yet, makes them active with no invite. Decline takes them off your crew list and tells your consultant why. Ask a question opens an email to your consultant; the card keeps waiting.",
        targetSelector: '[data-ida-owner-choice="approve"], [data-ida-needs="page"]',
        placement: "left",
        whenMissing: "The buttons are on the card your consultant's IDA sends. Press Next.",
      },
      {
        title: "Nothing happens until you answer",
        body: "While it waits, the person is on your crew list as Waiting for approval: they cannot sign in to your crew app or be put on a job, and no invite has been sent. Only an owner or admin of your business can answer; your consultant cannot.",
        targetSelector: '[data-ida-owner-foot], [data-ida-needs="page"]',
        placement: "left",
        whenMissing: "The line under the card says nothing happens until you answer. Press Next.",
      },
    ],
    // Self Guided: open Needs you and read. It never presses Approve or Decline.
    doIt: [
      {
        targetSelector: '[data-ida-needs="page"]',
        advance: "next",
        waitForMs: 8000,
        title: "Needs you",
        body: "Everything waiting for your OK is here. A card from your consultant starts with From your consultant and who asked.",
        placement: "left",
        whenMissing: "Needs you is under Ask IDA. Press Next.",
      },
      {
        targetSelector: '[data-tour="ida-owner-card"], [data-ida-needs="page"]',
        advance: "next",
        waitForMs: 8000,
        title: "Read the card",
        body: "Read If you approve and Cost to you. This practice stops here and presses nothing, so nothing is approved or declined. Press Approve, the link under it, or Decline on the card when you have decided. Press Next to finish.",
        placement: "left",
        whenMissing: "There is no card from your consultant right now. Press Next to finish.",
      },
    ],
  },
];
