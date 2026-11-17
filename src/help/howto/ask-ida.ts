import type { HelpTopic } from "./types";

// Words read 11 Nov 2026 from the built Ask IDA chat (approved mockup
// walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html; Brandon 11 Nov 2026: "Approved"):
// src/lib/askIda.ts (the names, the buttons, the lists, IDA Basic and IDA Advanced),
// src/lib/idaRouting.ts (IDA asked / IDA sent this to, the statuses, a product the business
// does not have), src/components/argus/ArgusChatbot.tsx and AskArgusPanel.tsx (the bubble,
// the small chat, the side panel), src/components/ida/IdaParts.tsx (Where this went) and
// src/pages/argus/AskArgusPage.tsx (the full page). Its Tour and Self Guided are Ask IDA's
// walkthrough (journeys/askIdaJourney.ts). It takes in the old "Ask ARGUS and Projects"
// (ask-argus-projects, help/topics.ts MERGED_TOPICS).
export const TOPIC: HelpTopic = {
  id: "ask-ida",
  group: "ida",
  title: "Ask IDA: the bubble, the side panel and the full page",
  short: "Ask IDA, chats and projects",
  answer:
    "Ask IDA is one chat in three sizes: the bubble at the bottom right of every page opens a small chat, Panel docks it on the right beside the page, and Full page opens the full chat page ({path}, at the top of the left rail) with your projects and chats on the left and Where this went on the right. IDA Basic answers and guides for free; IDA Advanced does the work and uses your AI usage. Projects are folders you make for chats that belong together.",
  learn: "To learn the three sizes of the chat, projects and Where this went:",
  path: ["Ask IDA"],
  open: { label: "Open Ask IDA", route: "/app/services/argus_chat?view=chats" },
  tour: ["askida.bubble", "askida.panel", "askida.page", "askida.projects"],
  selfGuided: ["askida.bubble", "askida.panel", "askida.page", "askida.projects"],
  asks: [
    "what is ask ida",
    "how do I ask ida a question",
    "open the side panel",
    "full chat page",
    "where are my chats",
    "make a project",
    "how do I start a project",
    "where are my documents in a project",
    "archive a chat or a project",
    "what does where this went mean",
    "which product did the work",
    "what is ida basic",
    "where is ai projects and chat",
    "what is ask argus",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "IDA is the AI you talk to. It reads what you ask, sends each part to the product that does that kind of work, and shows you where it went: ARION for the website, social posts, SEO, your Google profile, reviews and ads; SPARK for customers, email and text campaigns, journeys and leads; OLIVER for quotes and proposals, jobs, invoices, payments and booking; STELLA for your books, bank activity, expenses and reports; ARGUS for automations, watches and alerts.",
        "It is one chat in three sizes, and the same chat follows you from the bubble to the panel to the full page.",
        "IDA Basic answers where things are and how they work, and questions about your own setup, for free. IDA Advanced does the work (drafts, sends, schedules) and uses your AI usage. IDA asks before it sends, posts or charges anything.",
      ],
    },
    {
      heading: "Steps: the bubble and the small chat",
      steps: [
        "Press Ask IDA at the bottom right of any page. A small chat opens above it. The bubble sits in a corner the page keeps clear, so it never covers a list or a button, and it steps aside while a window is open.",
        "Type your question and press the arrow (or Enter). Your first question starts a new chat, named from it.",
        "Each answer says where IDA sent the work, in that product's color: IDA asked OLIVER when it only looked something up, or IDA sent this to with a card for each product and where it stands, like Waiting for your OK.",
        "When IDA is about to do something, its card has Allow once, Always allow, Change something and No. Nothing happens until you press one.",
        "Press the bubble again, or Close at the top, to put the small chat away. On a phone the small chat is the whole screen; Close puts it away.",
      ],
    },
    {
      heading: "Steps: the side panel",
      steps: [
        "In the small chat, press Panel at the top. The chat docks on the right and the page narrows beside it; nothing is covered, so you can keep working on the page.",
        "This chat, Chats and Projects at the top of the panel switch what it lists. This chat shows your projects and your recent chats; Chats shows every chat, newest first; Projects shows every project with how many chats it holds.",
        "Click a chat to open it in the panel. Under Projects, click a project to see its chats, and + New chat here to start a chat in it. + New project makes a new folder.",
        "+ New chat at the top right of the panel starts another chat.",
        "Full page opens the full chat page with this chat. Close puts the chat back in the bubble.",
      ],
    },
    {
      heading: "Steps: the full chat page",
      steps: [
        "Press Ask IDA at the top of the left rail, or Full page in the small chat or the panel.",
        "On the left: + New chat, your Projects, + New project, Chats in the project you have open, and Other chats.",
        "In the middle: the conversation. The quick asks above the box, like Who owes me money?, send their words. The line under the box says how much of this month's IDA Advanced usage is used.",
        "On the right: Where this went. IDA, then each product it sent part of your request to, in that product's color, with Waiting for your OK, Done or Not done. Each line opens that item in its own product.",
        "Panel at the top of the chat goes back to the page you were on with this chat docked beside it.",
        "On a smaller screen the three parts stack in one column: the chats, the conversation, then Where this went.",
      ],
    },
    {
      heading: "Steps: start a project",
      steps: [
        "A project is a plain folder you make yourself for chats that belong together, like Winter snow routes. None are made for you.",
        "Press + New project on the left of the full page. Type a name. Instructions are optional, up to 2,000 characters: they go with every question asked in the project. Press Save.",
        "Once it is saved, Edit adds documents (a PDF, a Word document (.docx), or a text, Markdown or CSV file, up to 10 MB) that IDA reads whenever you work in the project. IDA reads the first 20,000 characters of each document and 60,000 across them, newest first, so split a long document into parts; a longer one says so under its name.",
        "To put a chat in a project, open the chat and pick the project in the Project box at its top, or No project to take it out.",
        "Edit, archive or delete projects opens the list: Archive puts a project away with its chats, out of your chat list (Restore brings them back), and Delete removes the project; its chats stay, under Other chats.",
      ],
    },
    {
      heading: "Steps: archive or delete a chat",
      steps: [
        "Open the chat. At its top, press the box icon (Archive this chat). The chat leaves your chat list on every device; its messages are kept.",
        "To find it again, press Archived chats on the left of the full page (or Edit, archive or delete projects). Archived chats lists every chat you put away, with Open, Restore and Delete.",
        "Restore puts the chat back in your chat list. If its project is archived, it comes back under Chats, out of that project.",
        "To remove a chat for good, press the trash can at the top of the open chat, or Delete under Archived chats. A deleted chat cannot be brought back.",
        "Archiving a project puts all of its chats away with it; Restore on the project brings them back.",
      ],
    },
    {
      heading: "When a request needs a product you don't have",
      text: [
        "If everything you asked for is work for a product your business doesn't have yet, IDA says so plainly and gives a link to that product's plans. Nothing is used, charged or bought in the chat. A request that also needs a product you have goes ahead for that part.",
      ],
    },
    {
      heading: "Your chats on every device",
      text: [
        "Your chats are kept with your account, so a chat started on your phone is in the list on your computer. The bubble, the panel and the full page open the chat you were last in.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: when IDA's answer did not fix it",
      steps: [
        "Tell IDA what happened in your own words (for example \"that didn't work\" or \"still not posting\"). IDA remembers what you were talking about, so \"disconnect it\" means the thing you just asked about.",
        "For a problem, IDA gives one thing to try at a time. Press That didn't work and it gives the next one.",
        "When IDA isn't sure which you mean, it asks Do you mean ... or ...? with a button for each. Press the one you meant.",
        "After two tries, IDA offers Open a support ticket, filled in with your question, your business and what you tried. Press Send the ticket; the ticket number shows in the chat.",
      ],
    },
  ],
};
