import type { HelpTopic } from "./types";

// "Your IDA, working in a client's business", Request 1 (approved by Brandon 17 Nov 2026; mockup
// walks/MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 1 and 3). Words read 17 Nov 2026 from
// src/components/ida/InClientCards.tsx (the strip, the read-back card, Sent to ... for approval, the owner's
// answer), src/lib/idaInClient.ts, src/lib/workerHold.ts and src/components/oliver/WorkerRecordSummary.tsx; the
// cards' sentences are LUMEN's (services/argus/doer/crewTools.js, ownerApproval.js).
// Its Tour and Self Guided are the Use your IDA in a client's business stop of the Ask IDA to do it section
// (journeys/argusDoJourney.ts argusdo.in_client). The Self Guided asks a question only: it never adds anyone.
// The agency side. The client's side is help/howto/approve-consultant-work.ts.
export const TOPIC: HelpTopic = {
  id: "ida-in-client-business",
  group: "ida",
  title: "Use your IDA in a client's business",
  short: "Your IDA in a client's business",
  answer:
    "When you work in a client's business as their consultant, Ask IDA is your own IDA: your plan, your features and your AI usage, never the client's. The work lands in the client's business with your name on it, and anything that is the owner's to decide, like adding a crew member or sending an invite, goes to the owner for approval. Open the client from Consulting, Clients with View as, then use {path}.",
  learn: "To learn how to use your IDA in a client's business:",
  path: ["Ask IDA"],
  open: { label: "Open Ask IDA", route: "/app/services/argus_chat?view=new" },
  tour: ["argusdo.in_client"],
  selfGuided: ["argusdo.in_client"],
  asks: [
    "use my ida in a client's business",
    "ask ida to do work for a client",
    "add a contractor to a client's crew with ida",
    "ida add a 1099 contractor for my client",
    "whose ai usage pays when I work in a client",
    "sent to the owner for approval",
    "take back something I sent for approval",
    "why can't I approve it myself",
    "can my client read my ida chat",
    "I'm having problems getting ida to work in a client's business",
  ],
  minutes: 5,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What it is",
      asks: ["what is consultant mode in ask ida", "whose plan pays when ida works for a client", "what can my ida do in a client's portal"],
      text: [
        "A consultant works in a client's business from Consulting, Clients: View as opens the client's portal in a new tab, with the Consultant Mode bar across the top. In that tab Ask IDA is your own IDA.",
        "At the top of the chat it says Your IDA and your name, then: Working in the client's name. On your plan and your usage. What needs the owner goes to the owner's name.",
        "Your plan decides what IDA may do, and your AI usage pays for it. The client's AI usage is never used. The client's plan decides where a record can land: if their plan has no crew list, IDA says which piece is missing and does nothing.",
        "IDA reads only the client's own data for the client's work. Nothing from your own business or another client goes into it.",
        "Every record IDA writes for you says so on the record: Added by your name, your agency in brackets, via IDA.",
        "Today your IDA can answer from the client's data, add a crew member or contractor, and invite crew to the crew app. Other work in a client's business is not available yet, and IDA says so plainly when you ask.",
      ],
    },
    {
      heading: "Steps: add a contractor to a client's crew",
      asks: ["add a contractor for my client", "add a crew member to a client's business", "ida add someone to their crew list"],
      steps: [
        "Open Consulting → Clients and press View as beside the client. Their portal opens in a new tab with the Consultant Mode bar.",
        "Press Ask IDA at the bottom right of any page.",
        "Type the request in your own words with the details you have: the person's first and last name, their email (the crew app signs people in by email), their phone, and what they work on. For example: add Sam Lee as a 1099 contractor for snow plowing, with his email and phone, and don't invite him until the owner approves. Press the arrow.",
        "IDA says Here is what I understood and shows a card with Name, Type, Email, Phone, Works on, Crew app invite and W-9. The Crew app invite row says Held until the owner approves.",
        "If the line of work is not on the client's crew list, IDA asks once: the client has no such line on its crew list, Add it? Under it are their lines today and three answers: Add the line, Use another line, or Skip the line. Press one.",
        "IDA adds the person as Waiting for approval and says Sent to the owner for approval. The card says the person is on the crew list as Waiting for approval and cannot sign in or be put on a job yet, that no invite was sent, and that the owner has a card in Needs you and one email saying it is waiting.",
        "Press Open on the crew list on that card to see the person on Invoicing & Administration → Team → Workers.",
      ],
    },
    {
      heading: "Steps: see what the owner answered, or take it back",
      asks: ["did the owner approve it", "take it back", "cancel something I sent to the owner"],
      steps: [
        "When the owner approves, the same chat says it: the owner's name approved, the person is active on the crew list, and whether the crew app invite went out. If the owner declines, the chat says so with their reason, and that the person was removed from the crew list and nothing was sent.",
        "Until the owner answers, the request also sits in your Needs you list as Waiting on the owner (pressing Needs you reads the list again, so it is there straight after IDA sends it). You cannot approve it yourself, even though you can do other work in the client's business.",
        "To withdraw it, press Take it back on the Sent for approval card (or in Needs you). IDA takes the person off the crew list. Nothing was sent, and the owner's card goes away.",
        "One reminder email goes to the owner after 2 days if they have not answered. No text is sent.",
      ],
    },
    {
      heading: "Steps: invite someone already on the client's crew",
      asks: ["invite a client's crew member to the crew app", "send a crew app invite for my client", "ida invite their worker to the crew app"],
      steps: [
        "In the client's portal, ask IDA to invite the person to the crew app, by name or email.",
        "An invite gives a new person a sign-in, so it is always the owner's to approve: IDA says Sent to the owner for approval and no invite is sent until they approve.",
        "Someone who is still Waiting for approval cannot be invited. Their invite goes when the owner approves them.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["are my client chats kept on another computer", "does the client see my ida chats", "does the client's never rule apply to my ida"],
      text: [
        "Your chat is yours. The client cannot read it; they see the results, the cards sent to them and the line on each record. You do not see the client's own chats either.",
        "In a client's business your chats and projects are kept on the server as your own, filed under that client, so they follow you to another computer. The client's own chats stay theirs: you do not see them, and they do not see yours.",
        "Each line on the worker's record is also in the client's access log, so the owner can see everything your IDA did in their business.",
        "Asking a question is free. When work uses some of your AI usage, the card says how much and that none of the client's was used.",
        "What IDA may do in the client's business follows the client's own rules on Settings (the gear) → IDA → What IDA may do. A line the client set to Never stays Never for your IDA too.",
      ],
    },
    {
      heading: "Troubleshooting: your IDA in a client's business",
      asks: ["ida won't work in my client's business", "ida says she couldn't tell which business", "ida says the client's plan has no crew list"],
      steps: [
        "IDA says she can't do work for this business yet: your IDA does work only when it is switched on for your own business. Ask about it from your own business first.",
        "IDA says she couldn't tell which business your IDA works from: nothing was changed and nothing was charged. Close the tab, open the client again from Consulting → Clients with View as, and ask again.",
        "IDA says the client's plan has no crew list: the client's plan has no Team page (Invoicing & Administration → Team needs OLIVER Standard), so no one can be added there. Nothing was changed.",
        "The card says Crew app invite: None, the plan has no crew app: the client's plan has no crew app (OLIVER Pro), so the person is added for the owner to approve and no invite is ever sent. Asking IDA to invite someone there is refused in words.",
        "IDA says the person is already on the crew list: nobody was added twice. Open Invoicing & Administration → Team → Workers in the client's portal to see them.",
        "IDA says the client has no owner or admin on file who can approve this: the client's business has no admin to send the card to, so nothing was added. Ask the client to sign in once, or add an admin under Account menu (top right) → Business settings → Team Members.",
        "IDA says she can't do that one from your IDA in a client's business yet: today it is answers, adding a crew member or contractor, and inviting crew. The owner can ask their own IDA for the rest.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
