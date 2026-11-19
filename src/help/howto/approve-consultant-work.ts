import type { HelpTopic } from "./types";

// "Your IDA, working in a client's business", Request 1 (approved by Brandon 17 Nov 2026; mockup
// walks/MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 2 and 3): the CLIENT's side. Words read
// 17 Nov 2026 from src/components/ida/InClientCards.tsx (OwnerApprovalCard), src/components/ida/IdaNeedsYou.tsx,
// src/lib/workerHold.ts and src/components/oliver/WorkerRecordSummary.tsx; the card's sentences and the email are
// LUMEN's (services/argus/doer/ownerApproval.js, crewTools.js).
// Its Tour and Self Guided are the Approve work your consultant asked IDA to do stop of the Ask IDA to do it
// section (journeys/argusDoJourney.ts argusdo.owner_approval). The Self Guided reads the card and presses nothing.
// The agency side is help/howto/ida-in-client-business.ts.
export const TOPIC: HelpTopic = {
  id: "approve-consultant-work",
  group: "ida",
  title: "Approve work your consultant asked IDA to do",
  short: "Approve your consultant's work",
  answer:
    "When your consultant asks their IDA to do something in your business that is yours to decide, like adding a crew member or inviting someone to your crew app, it waits for you. You get a card in Needs you and one email. The card says who asked, what will happen if you approve and what it costs you, and nothing happens until you answer. It is in {path}, under Needs you.",
  learn: "To learn how to approve what your consultant asked for:",
  path: ["Ask IDA"],
  open: { label: "Open Needs you", route: "/app/services/argus_chat?view=needs" },
  tour: ["argusdo.owner_approval"],
  selfGuided: ["argusdo.owner_approval"],
  asks: [
    "approve what my consultant asked ida to do",
    "my consultant needs my ok",
    "approve a new crew member my consultant added",
    "approve but don't invite yet",
    "decline what my consultant asked for",
    "who added this worker",
    "what does waiting for approval mean",
    "why can't this crew member sign in",
    "I got an email that my consultant needs my ok",
    "I'm having problems approving my consultant's request",
  ],
  minutes: 4,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What it is",
      asks: ["what is a card from my consultant", "my consultant's ida wants my ok", "why is my consultant asking me to approve"],
      text: [
        "Your consultant can ask their own IDA to do work in your business. It runs on their plan and their AI usage: none of your AI usage is used.",
        "Anything that reaches a person, adds a sign-in or can cost you money is yours to approve: a new crew member (it takes one of your crew seats), an invite to your crew app, a send. Your consultant cannot approve these for you.",
        "Until you answer, nothing happens. A new crew member is on your crew list as Waiting for approval: they cannot sign in to your crew app, cannot be put on a job, and no invite has been sent.",
        "You are told three ways: a card in Needs you, one email (your consultant's name at their agency needs your OK on 1 thing), and one reminder email after 2 days. No text is sent.",
      ],
    },
    {
      heading: "Steps: answer the card",
      asks: ["how do I approve it", "where is the card my consultant sent", "approve a crew member"],
      steps: [
        "Press Ask IDA at the bottom right of any page, then Needs you. The amber number on the bubble is how many things wait for you. Press Review under the item to see the whole card; it opens on any plan. From the email, press Review in your portal, sign in, then open Ask IDA and Needs you.",
        "The card starts with From your consultant, who asked and when, then the question, for example: Add this person to your crew as a 1099 contractor?",
        "Read the rows: Works on (a new line on your crew list is marked), Email, Phone, If you approve, and Cost to you. Cost to you says which of your crew seats this uses, like Uses 1 of your 5 crew seats (4 of 5 after this); when your plan's seats are already in use it says how many your plan includes and how many are in use, like Your plan includes 1 crew seat and 2 are in use. Approving never buys a seat: when none is left, Approve says so and the person stays waiting. It also says no AI usage of yours was used.",
        "Press Approve to say yes. The person becomes active on your crew list and gets an invite to your crew app by email, in one press. If your plan has no crew app, If you approve says so: the person becomes active and no invite is sent.",
        "Or press the link under the buttons, Approve, but don't invite yet: the person becomes active and no invite is sent. You can invite them later from Invoicing & Administration → Team → Workers. The link is not there when your plan has no crew app.",
        "Or press Decline. A box opens where you can say why (optional); press Decline it. The person is taken off your crew list, nothing is sent, and your consultant is told your reason.",
        "To ask first, press Ask a question: it opens a new email to your consultant about this card. The card keeps waiting.",
        "After you answer, the card leaves the list and what IDA did is said at the top of Needs you, for example: Declined. The person was taken off your crew list. Nothing was sent.",
      ],
    },
    {
      heading: "Steps: see who added a crew member and what happened",
      asks: ["who added this crew member", "see what ida did to a worker", "where is the activity for a worker"],
      steps: [
        "Open Invoicing & Administration → Team → Workers. Someone waiting for you shows an amber Waiting pill in the Status column and No invite sent under Crew app. They are in the first list with your active crew, not under Inactive.",
        "Click the person. The top of their record shows Waiting for approval, their Type, Email, Phone, Lines and Crew app (Not invited; the Invite button is off until they are approved).",
        "Under that is who added them: Added by your consultant's name, their agency in brackets, via IDA, with the date and time.",
        "Activity lists each thing that happened, newest first: the line that was added to your crew list, Added as a contractor waiting for approval, Sent to you for approval, then Approved by you and Invite sent on your approval.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["does approving cost me anything", "can my consultant approve it without me", "what happens if i never answer the card"],
      text: [
        "Only an owner or admin of your business can answer the card. Your consultant cannot, and a team member who is not an admin does not see it.",
        "The card does not expire. It waits until you answer, or until your consultant takes it back.",
        "You cannot make a waiting crew member active from the Workers page: Approve or Decline on the card does it, so the invite and the record stay in step.",
        "You do not see your consultant's chat with their IDA. You see the card, the record with who added it, and the Activity list.",
        "What a consultant's IDA may do in your business follows your own rules on Settings (the gear) → IDA → What IDA may do. The last column says what happens when a consultant's IDA works in your business: The owner approves, or Done with the consultant's name on it. A line you set to Never stays Never for them.",
      ],
    },
    {
      heading: "Troubleshooting: approving your consultant's request",
      asks: ["the approve button did not work", "I can't find the card from my consultant", "approve says no crew seat left"],
      steps: [
        "No card in Needs you: only an owner or admin sees it. If you are one, your consultant may have taken the request back; the email's card is then gone.",
        "Approve says your plan has no crew seat left: the person stays waiting and nothing is sent. Add a seat or make someone inactive on Invoicing & Administration → Team → Workers, then press Approve again.",
        "Approve says this is set to Never for your business: a rule on Settings (the gear) → IDA → What IDA may do says IDA may never do this. Decline the card, or change the rule and approve.",
        "The person was approved but says Never invited: you pressed Approve, but don't invite yet, or the invite could not be sent. Press Invite beside them on Invoicing & Administration → Team → Workers.",
        "It says the request was already answered: another admin of your business answered it first. Open the person on Workers to see what happened under Activity.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
