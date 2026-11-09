import type { HelpTopic } from "./types";

// Words read 6 Nov 2026 from src/lib/argusDo.ts (the DO_* words and the permission buttons),
// src/components/argus/do/ArgusDoParts.tsx, ArgusDoChat.tsx, ArgusDoPanel.tsx and
// ArgusDailySummary.tsx, and src/pages/argus/AskArgusPage.tsx (DoSection) (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, approved by Brandon 6 Nov 2026: ARGUS answers from the
// business's data with a link, suggests, and does the work once the owner allows it;
// Allow once / Always allow this kind / Change something / No; asking is free, doing work
// uses AI usage and says roughly how much first). Its Tour and Self Guided are the Ask ARGUS
// to do it section of the Agents & Automations walkthrough (journeys/argusDoJourney.ts).
// 9 Nov 2026 (SCOPE_ARGUS_RUNS_THE_BUSINESS section 2): every Ask ARGUS is a new chat, each with its
// own conversation, listed in AI Projects and Chat with "Started in Ask ARGUS"; the bubble and the page
// show the same chat; Start over and "the same conversation" are gone (lib/askArgus.ts, AskArgusPanel.tsx).
export const TOPIC: HelpTopic = {
  id: "ask-argus-do-it",
  group: "argus",
  title: "Ask ARGUS to do it",
  short: "Ask ARGUS to do it",
  answer:
    "Ask ARGUS anything about your business, or ask it to do the work, like chasing late invoices or writing and scheduling a campaign. It does it once you allow it. Use the Ask ARGUS button at the bottom right of any page, or {path}. Each new question starts a new chat, listed in AI Projects and Chat, and the chat you are in is the same in both places. Asking is free; doing work uses your AI usage (very little when ARGUS does it without an outside AI), and ARGUS says roughly how much before you allow it.",
  learn: "To learn how to ask ARGUS to do something:",
  path: ["Agents & Automations", "AI Projects and Chat", "New chat"],
  open: { label: "Open AI Projects and Chat", route: "/app/services/argus_chat?view=new" },
  tour: ["argusdo.ask", "argusdo.proposal"],
  selfGuided: ["argusdo.ask", "argusdo.proposal"],
  asks: [
    "ask argus to do it for me",
    "can argus do it for me",
    "ask argus to do something",
    "have argus send my invoices",
    "argus chase late invoices",
    "allow argus",
    "what does allow once mean",
    "always allow argus",
    "undo what argus did",
    "argus campaign from a sentence",
    "how do I stop argus from sending",
    "where did my ask argus chat go",
    "start a new chat with argus",
    "argus make a proposal",
    "how much did we invoice this month",
  ],
  minutes: 5,
  updated: "2026-11-09",
  sections: [
    {
      heading: "What it is",
      text: [
        "ARGUS answers questions about your business from your own data and can do the work for you: chase late invoices, create and send an invoice, make a proposal for a customer, answer a new inquiry, write and schedule an email campaign from a sentence, and sort the lines in your bank Inbox. It can also turn on a helper, like Quote follow-up, so the work happens on its own next time.",
        "Nothing goes out, is charged or is turned on until you allow it, unless you told ARGUS it may always do that kind of work (within its limit) in What ARGUS may do.",
        "Asking a question is free. Doing work uses your AI and agent usage, and each request says roughly how much before you allow it. Work ARGUS finishes on its own, without an outside AI, uses only a very small amount. ARGUS doing work is being turned on business by business; until it is on for yours, Ask ARGUS answers where things are and how they work, as before.",
      ],
    },
    {
      heading: "Steps: ask a question",
      steps: [
        "Press Ask ARGUS at the bottom right of any page. The window says Ask ARGUS, Ask anything, or ask me to do it. Or open Agents & Automations → AI Projects and Chat → New chat.",
        "A question asked with no chat open starts a new chat, named from your question. It is listed in Agents & Automations → AI Projects and Chat → Chats with the line Started in Ask ARGUS and when, like Started in Ask ARGUS · just now. Each chat has its own conversation with ARGUS.",
        "Type a question about your business, like What are my projected sales next quarter?, and press Send (or Enter). ARGUS is working on it shows while it reads your data.",
        "The answer is in your own numbers, with a link that opens where it lives, like Open the forecast in Insights, and a From line that says where it came from. The link opens that page and the Ask ARGUS window stays open.",
        "How do I and where is questions are answered from Help, free, with Tour, Self Guided and Read it.",
        "Ask how to do better, like How can we increase sales?, and ARGUS answers with suggestion cards from your own numbers. Do it asks ARGUS to do that one. Show me first shows you before anything is done. Turn it on turns on a helper.",
      ],
    },
    {
      heading: "Steps: make a proposal by asking",
      steps: [
        "Type who it is for and what, like New proposal for Billy Joe for snow removal, add sidewalk staking, and press Send.",
        "Answer each card as it comes: pick the customer (or add them), the size if a service is priced by one (or Measure it on the map), the template, then the words (Write it with AI or I'll write it, with Save as the standard text ticked).",
        "The draft card shows the lines and Also add?. Review and send shows the allow card before anything goes out; Open in the proposal builder opens the draft. Every step is in the How To Make a quote or a proposal and send it.",
        "Ask How much did we invoice this month? and ARGUS answers with what you invoiced, what is paid and what is still open, with a link to Invoices.",
      ],
    },
    {
      heading: "Steps: allow it, change it or say no",
      steps: [
        "Before ARGUS sends, schedules, charges or turns anything on, it shows a card: what it will do, See it links to check first (the email, the list), roughly how much AI usage it uses, and how long you can undo it.",
        "Allow once does it this time.",
        "Always allow (the button says what, like Always allow campaigns under 200 people) does it now, and next time that kind of work goes ahead without asking, within its limit. You can change that any time in Settings (the gear) → ARGUS → What ARGUS may do.",
        "Change something opens a box. Type what to change, like Send it Wednesday instead, and press Send the change. ARGUS asks again with the new plan. While a card waits, the box at the bottom says Or tell me what to change, and what you type there is a change too.",
        "No stops it. The card says You said no. Nothing was done.",
        "A helper's card says Turn it on, Change something or Not now.",
      ],
    },
    {
      heading: "Steps: done, and Undo",
      steps: [
        "While it works, ARGUS lists its steps with a check mark as each one is done.",
        "When it is done, the green card says Done and what happened. Open it goes to the page where the work lives.",
        "Undo takes it back while it still can. The button says until when, like Undo (until it sends).",
        "If something could not be done, the card says Not done and why, in plain words, and nothing went out.",
        "Times are in your business's own time zone (Account menu (top right) → Business settings → Your business → What time zone is your business in?): say next Tuesday at 2pm and the card says Sends Tuesday, Nov 10 at 2:00 pm.",
        "Open the chat later, in AI Projects and Chat or in the Ask ARGUS window, and each card shows what happened to it: You allowed it once, You said no, or what Undo put back. The Ask ARGUS window opens the chat you were last in, and a chat opened on AI Projects and Chat is the one the window shows. A chat started on your phone is in the list on your computer.",
        "To start another chat, press + New chat in the Ask ARGUS window, or New chat at the top left of AI Projects and Chat. Your earlier chats are still under Chats.",
        "Your conversation with ARGUS from before 9 Nov 2026 is one chat in the list, named Ask ARGUS history.",
      ],
    },
    {
      heading: "Each morning on Home",
      text: [
        "Home shows ARGUS, this morning: what ARGUS did yesterday, what is waiting for your OK with an Allow button that opens its card right there, anything worth a look from your numbers, and how much of this month's AI usage is used.",
      ],
    },
  ],
};
