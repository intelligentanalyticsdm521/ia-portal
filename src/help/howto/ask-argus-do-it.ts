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
// 11 Nov 2026 (approved Ask IDA mockup): the chat is Ask IDA (group ida, its own entry at the top of
// the left rail); the id is kept so every old link and Tour button still opens it. What ARGUS may do
// keeps its name until the screens' rename (plan item 1.9).
export const TOPIC: HelpTopic = {
  id: "ask-argus-do-it",
  group: "ida",
  title: "Ask IDA to do it",
  short: "Ask IDA to do it",
  answer:
    "Ask IDA anything about your business, or ask it to do the work, like chasing late invoices or writing and scheduling a campaign. It does it once you allow it. Use the Ask IDA bubble at the bottom right of any page, or {path} at the top of the left rail. Each new question starts a new chat, and each time you sign in Ask IDA opens on a new chat; your earlier chats stay in its list. The chat you are in is the same in the bubble, the side panel and the full page. IDA Basic answers for free; IDA Advanced does the work and uses your AI usage (very little when IDA does it without an outside AI), and IDA says roughly how much before you allow it.",
  learn: "To learn how to ask IDA to do something:",
  path: ["Ask IDA"],
  open: { label: "Open Ask IDA", route: "/app/services/argus_chat?view=new" },
  tour: ["argusdo.ask", "argusdo.proposal"],
  selfGuided: ["argusdo.ask", "argusdo.proposal"],
  asks: [
    "ask argus to do it for me",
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
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      asks: ["what work can ida do for me", "can ida send an invoice for me", "can ida chase late invoices", "can ida write and schedule a campaign", "can ida sort my bank inbox", "can ida answer a new inquiry", "will ida do things without asking me", "does ida doing work cost ai usage", "ida only answers and wont do the work", "what is a helper", "quote follow-up helper"],
      text: [
        "IDA answers questions about your business from your own data and can do the work for you: chase late invoices, create and send an invoice, make a proposal for a customer, answer a new inquiry, write and schedule an email campaign from a sentence, and sort the lines in your bank Inbox. It can also turn on a helper, like Quote follow-up, so the work happens on its own next time.",
        "Nothing goes out, is charged or is turned on until you allow it, unless you told IDA it may always do that kind of work (within its limit) in What IDA may do.",
        "Asking a question is free (IDA Basic). Doing work uses your AI usage (IDA Advanced), and each request says roughly how much before you allow it. Work IDA finishes on its own, without an outside AI, uses only a very small amount. IDA doing work is being turned on business by business; until it is on for yours, Ask IDA answers where things are and how they work, as before.",
      ],
    },
    {
      heading: "Steps: ask a question",
      asks: ["ask ida about my numbers", "ask a question about my business", "what are my projected sales next quarter", "ida is working on it", "link under idas answer", "ask ida how to do something", "tour self guided and read it buttons under an answer", "ask ida if linkedin is connected", "how can we increase sales", "suggestion cards from my numbers", "what does show me first do", "do it button on a suggestion", "turn it on button on a suggestion", "where does my new chat show up"],
      steps: [
        "Press Ask IDA at the bottom right of any page; the bigger panel opens beside the page. Or press Ask IDA at the top of the left rail for the full chat page, then + New chat.",
        "A question asked with no chat open starts a new chat, named from your question. It is listed under Chats (newest first) in the side panel and on the full page. Each chat has its own conversation with IDA.",
        "Type a question about your business, like What are my projected sales next quarter?, and press the arrow (or Enter). IDA is working on it shows while it reads your data.",
        "The answer is in your own numbers, with a link that opens where it lives, like Open the forecast in Insights, and a Looked at line that says what IDA read; Show work opens each of them, with Open. The link opens that page and the chat stays open.",
        "How do I and where is questions are answered from Help, free, with Tour, Self Guided and Read it, when a Help page says how to do exactly what you asked. Ask how to connect LinkedIn, Facebook or Instagram and IDA says whether it is connected for your business and gives the steps, with a Connect button. A question Help has no steps for goes to IDA, who answers from the How To pages.",
        "Ask how to do better, like How can we increase sales?, and IDA answers with suggestion cards from your own numbers. Do it asks IDA to do that one. Show me first shows you before anything is done. Turn it on turns on a helper.",
      ],
    },
    {
      heading: "Steps: make a proposal by asking",
      asks: ["make a proposal by typing it to ida", "have ida write a proposal", "tell ida new proposal for a customer", "ask ida in the chat for a proposal", "measure it on the map card", "write it with ai or ill write it", "save as the standard text", "also add on the draft card", "review and send from the chat", "open in the proposal builder", "ask ida how much did we invoice this month"],
      steps: [
        "Type who it is for and what, like New proposal for Billy Joe for snow removal, add sidewalk staking, and press the arrow.",
        "Answer each card as it comes: pick the customer (or add them; a quote or proposal for a name that is not a customer yet is drafted anyway and says Customer details needed until you press Finish the customer; a service that is not in your list becomes a line marked Price needed, and Send stays off until it is priced), the size if a service is priced by one (or Measure it on the map), the template, then the words (Write it with AI or I'll write it, with Save as the standard text ticked).",
        "The draft card shows the lines and Also add?. Review and send shows the allow card before anything goes out; Open in the proposal builder opens the draft. Every step is in the How To Make a quote or a proposal and send it.",
        "Ask How much did we invoice this month? and IDA answers with what you invoiced, what is paid and what is still open, with a link to Invoices.",
      ],
    },
    {
      heading: "Steps: allow it, change it or say no",
      asks: ["what does allow once mean", "what does always allow do", "change something button on idas card", "say no to ida", "stop ida before she sends", "see it link on the card", "send the change button", "say yes or no or ask something else", "can i just type yes to ida", "you said no nothing was done", "tell ida to send it a different day", "not now on a helper card", "approve what ida is about to do in the chat", "how much usage will it take before i allow", "ida is asking my permission"],
      steps: [
        "Before IDA sends, schedules, charges or turns anything on, it shows a card: what it will do, See it links to check first (the email, the list), roughly how much AI usage it uses, and how long you can undo it.",
        "Allow once does it this time.",
        "Always allow (the button says what, like Always allow campaigns under 200 people) does it now, and next time that kind of work goes ahead without asking, within its limit. You can change that any time in Settings (the gear) → IDA → What IDA may do.",
        "Change something opens a box. Type what to change, like Send it Wednesday instead, and press Send the change. IDA asks again with the new plan. While a card waits, the box at the bottom says Say yes or no, or ask something else: a plain yes there allows it once, a plain no says no, and anything else you type is a new question while the card keeps waiting.",
        "No stops it. The card says You said no. Nothing was done.",
        "A helper's card says Turn it on, Change something or Not now.",
      ],
    },
    {
      heading: "Steps: done, and Undo",
      asks: ["undo what ida did", "take back something ida sent", "undo until it sends", "how long can i undo", "what does not done mean on a card", "green done card", "open it button after ida finished", "ida used the wrong time zone", "what time zone does ida use for send times", "where is my old argus chat history", "ask ida history chat", "start another chat with new chat", "see what happened to a card i allowed", "you allowed it once"],
      steps: [
        "While it works, IDA lists its steps with a check mark as each one is done.",
        "When it is done, the green card says Done and what happened. Open it goes to the page where the work lives.",
        "Undo takes it back while it still can. The button says until when, like Undo (until it sends).",
        "If something could not be done, the card says Not done and why, in plain words, and nothing went out.",
        "Times are in your business's own time zone (Account menu (top right) → Business settings → Your business → What time zone is your business in?): say next Tuesday at 2pm and the card says Sends Tuesday, Nov 10 at 2:00 pm.",
        "Open the chat later, in the bubble, the side panel or the full page, and each card shows what happened to it: You allowed it once, You said no, or what Undo put back. Ask IDA opens the chat you were last in, in every size. A chat started on your phone is in the list on your computer.",
        "To start another chat, press + New chat in the side panel, or + New chat at the top left of the full page. Your earlier chats are still under Chats.",
        "Your conversation with IDA from before 9 Nov 2026 (then called ARGUS) is one chat in the list, named Ask IDA history.",
      ],
    },
    {
      heading: "Each morning on Home",
      open: { label: "Open Home", route: "/app/overview" },
      asks: ["ida this morning on home", "what did ida do yesterday", "morning summary from ida", "daily summary on the home page", "allow button on home", "anything worth a look", "what is waiting for me this morning", "ai usage on the home page"],
      text: [
        "Home shows IDA, this morning: what IDA did yesterday (your business's yesterday, on its own time zone), what is waiting for your OK with an Allow button that opens its card right there, anything worth a look from your numbers, and how much of this month's AI usage is used.",
      ],
    },
  ],
};
