import type { HelpTopic } from "./types";

// Words read 16 Nov 2026 from the built Ask IDA v2 (MOCKUP_IDA_CHAT_2026-11-16, built with each question's
// Recommended answer): src/lib/askIda.ts (the names, the buttons, the lists, IDA Basic and IDA Advanced,
// Needs you, How IDA did this, Search chats, the small chat switch), src/lib/idaRouting.ts (IDA asked /
// IDA sent this to, the statuses, a product the business does not have), src/components/argus/ArgusChatbot.tsx
// and AskArgusPanel.tsx (the bubble, the bigger panel, the phone), src/components/ida/IdaNeedsYou.tsx and
// IdaWork.tsx (Needs you, Show work, How IDA did this) and src/pages/argus/AskArgusPage.tsx (the full chat).
// v1's words (11 Nov 2026) are replaced: the small chat, Panel and Full page. Its Tour and Self Guided are
// Ask IDA's walkthrough (journeys/askIdaJourney.ts). It takes in the old "Ask ARGUS and Projects"
// (ask-argus-projects, help/topics.ts MERGED_TOPICS).
export const TOPIC: HelpTopic = {
  id: "ask-ida",
  group: "ida",
  title: "Ask IDA: the bubble, the bigger panel and the full chat",
  short: "Ask IDA, chats, projects and Needs you",
  answer:
    "Ask IDA is one chat in every size: the bubble at the bottom right of every page opens the bigger panel beside the page, and Open full chat opens the full chat page ({path}, at the top of the left rail) with Search chats, Needs you, your projects and chats on the left and How IDA did this on the right. Needs you lists everything waiting for your OK. IDA Basic answers and guides for free; IDA Advanced does the work and uses your AI usage. Projects are folders you make for chats that belong together.",
  learn: "To learn the bubble, the bigger panel, the full chat, Needs you, How IDA did this and projects:",
  path: ["Ask IDA"],
  open: { label: "Open Ask IDA", route: "/app/services/argus_chat?view=chats" },
  tour: ["askida.bubble", "askida.panel", "askida.page", "askida.needs", "askida.work", "askida.projects"],
  selfGuided: ["askida.bubble", "askida.panel", "askida.page", "askida.needs", "askida.work", "askida.projects"],
  // Fourteen ways to ask at most (test/ask-argus-help-index.test.mjs); "where is ai projects and chat" and
  // "full chat page" are the full chat page's own entry's (help/helpTerms.ts argus_chat).
  asks: [
    "what is ask ida",
    "how do I ask ida a question",
    "open full chat",
    "where are my chats",
    "search my chats",
    "what is needs you",
    "what is waiting for my ok",
    "how did ida do this",
    "how do I start a project",
    "make a project",
    "where are my documents in a project",
    "archive a chat or a project",
    "what does where this went mean",
    "which product did the work",
  ],
  minutes: 6,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "IDA is the AI you talk to. It reads what you ask, sends each part to the product that does that kind of work, and shows you where it went: ARION for the website, social posts, SEO, your Google profile, reviews and ads; SPARK for customers, email and text campaigns, journeys and leads; OLIVER for quotes and proposals, jobs, invoices, payments and booking; STELLA for your books, bank activity, expenses and reports; ARGUS for automations, watches and alerts.",
        "It is one chat in every size, and the same chat follows you from the panel to the full chat and to your phone.",
        "IDA Basic answers where things are and how they work, and questions about your own setup, for free. IDA Advanced does the work (drafts, sends, schedules) and uses your AI usage. IDA asks before it sends, posts or charges anything.",
      ],
    },
    {
      heading: "Steps: the bubble and the bigger panel",
      steps: [
        "Press Ask IDA at the bottom right of any page. The bigger panel opens on the right and the page narrows beside it; nothing is covered, so you can keep working. The bubble sits in a corner the page keeps clear and steps aside while a window is open.",
        "The amber number on the bubble counts everything waiting for your OK.",
        "Type your question and press the arrow (or Enter). Your first question starts a new chat, named from it. The panel's top shows the chat's name.",
        "Each answer says where IDA sent the work, in that product's color: IDA asked OLIVER when it only looked something up, or IDA sent this to with a card for each product and where it stands, like Waiting for your OK.",
        "When IDA is about to do something, its card has Allow once, Always allow, Change something and No. Nothing happens until you press one.",
        "An answer that read something says Looked at, with Show work: it opens what IDA read, each with Open, and how much of this month's AI usage the chat has used so far.",
        "Recent, Chats, Projects and Needs you under the top switch what the panel lists. Recent shows two projects and your three newest chats, with All chats to open the full chat page; Chats shows every chat; Projects every project with its chats (+ New chat here starts one in it, + New project makes a folder); Needs you everything waiting for your OK.",
        "Hide the list gives the chat the full height of the panel; Show the list brings it back. + New chat starts another chat.",
        "Open full chat opens the full chat page with this chat. Close puts the panel away and the bubble comes back.",
        "Would you rather have a small chat above the bubble first, as it was before? Turn on Open a small chat first in Settings > IDA > How IDA works for you. Its top has Panel, Open full chat and Close.",
      ],
    },
    {
      heading: "Steps: the full chat",
      steps: [
        "Press Ask IDA at the top of the left rail, or Open full chat in the panel.",
        "On the left: + New chat, Search chats, Needs you with its number, your Projects, + New project, Chats in the project you have open, and Other chats.",
        "Search chats finds a chat by its name or by what was asked in it. It searches your own chats on this device, so it uses no AI usage.",
        "In the middle: the conversation. In a project's chat, the line under its name shows the project's Instructions, Documents and Pinned things, with Edit the project. The quick asks above the box, like Who owes me money?, send their words. The line under the box says how much of this month's IDA Advanced usage is used.",
        "On the right: How IDA did this. Where this went lists IDA, then each product it sent part of your request to, in that product's color, with Waiting for your OK, Done or Not done; each line opens that item in its own product. What IDA looked at lists each page, report or list it read, with Open. What this chat used shows IDA Basic answers (free) and IDA Advanced jobs with their share of the month. Rules IDA followed lists the What IDA may do lines this chat touched, with a link to Settings > IDA.",
        "Panel at the top of the chat goes back to the page you were on with this chat docked beside it.",
        "On a smaller screen the three parts stack in one column: the chats, the conversation, then How IDA did this.",
      ],
    },
    {
      heading: "Steps: Needs you",
      steps: [
        "Needs you lists everything waiting for your OK: what IDA asked in your chats, your agents' drafts, and workflow sends held for you. It is in the panel, on the full chat's left, and on your phone.",
        "On the full chat, All, From your chats, From your agents and From workflows narrow the list.",
        "A chat's request has Allow once, Always allow (when it can), Change something and No, and Open the chat. The chat it came from shows your answer too.",
        "An agent's draft has Review and approve, which opens it where you approve or change it. A workflow's held emails have Send them and Don't send, and Open the workflow.",
        "Back to the chat goes back to your chat. The same items are on Home (IDA, this morning, with Open Needs you) and in Automations > Workflows > Needs you.",
      ],
    },
    {
      heading: "Steps: on a phone",
      steps: [
        "There is no floating bubble on a phone: the Ask IDA tab at the bottom opens the chat as the whole screen, and carries the same amber number.",
        "Chats at the top left opens one list: + New chat, Search chats, Needs you, your projects and your chats. Tap a chat to open it.",
        "Show work under an answer opens How IDA did this on its own screen; Back returns to the chat.",
      ],
    },
    {
      heading: "Steps: start a project",
      steps: [
        "A project is a plain folder you make yourself for chats that belong together, like Winter snow routes. None are made for you.",
        "Press + New project on the left of the full chat. Type a name. Instructions are optional, up to 2,000 characters: they go with every question asked in the project. Press Save.",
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
        "Your chats are kept with your account, so a chat started on your phone is in the list on your computer. The panel and the full chat open the chat you were last in.",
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
    // 17 Nov 2026 (the question bank written from the screens): Settings > IDA, read from src/lib/idaSettings.ts,
    // src/lib/askIda.ts (How Ask IDA opens) and src/pages/ida/IdaSettingsPage.tsx (How IDA works for you, Usage and limits).
    {
      heading: "Steps: How IDA works for you (your IDA plan, how she talks, what she can see, how the bubble opens)",
      asks: ["where are ida's settings", "make the ask ida bubble open small", "what can ida see"],
      steps: [
        "Open Settings (the gear) → IDA → How IDA works for you.",
        "Your IDA plan says what you have: IDA Basic on every plan (answers, guides and drafts, free) and IDA Advanced (IDA does the work and uses your AI usage, after she says roughly how much and you say OK). Open AI and agent usage goes to the meter.",
        "How IDA talks: she writes in your business's voice, from your Brand kit. Open Brand kit goes there to change it. Talking to IDA out loud says coming soon.",
        "What IDA can see: every product you have, for answers and work. Bank details and passwords never.",
        "How Ask IDA opens: the bubble opens the bigger panel beside the page. Turn on Open a small chat first to get the small chat above the bubble instead; Panel at its top docks it.",
        "The IDA Learning switch is on this page too. What IDA is allowed to do on her own is a different page: Settings (the gear) → IDA → What IDA may do.",
      ],
    },
    {
      heading: "Steps: see how much AI usage IDA has used (Usage and limits)",
      asks: ["how much has ida used this month", "what happens when ida runs out", "ida usage and limits"],
      steps: [
        "Open Settings (the gear) → IDA → Usage and limits.",
        "AI usage this month shows the bar and how much of the month is used. IDA Basic answers are free and do not count.",
        "When this month's usage is used up, IDA stops and asks: work waits until the month starts again or you add a boost. Nothing is charged automatically.",
        "Press Open AI and agent usage for what each agent used, the usage plans and the boosts.",
        "In a chat, the line under the box says how much of this month's IDA Advanced usage is used, and Show work under an answer says what that chat used.",
      ],
    },
    {
      heading: "Which is which: Ask IDA, an agent, a workflow and the Help page",
      asks: ["what is the difference between ida and argus", "is ida the same as an agent", "ask ida or help"],
      steps: [
        "Ask IDA is the chat: the bubble at the bottom right of every page, and the full page at the top of the left rail. You ask, she answers or does the work after you allow it.",
        "An agent's job is steady work IDA hands off, like writing your posts each week. Jobs are switched on in Settings (the gear) → IDA → Agents.",
        "A workflow is a set of steps that runs for each person who enters it, like a follow-up after a booking. Workflows are in Automations → Workflows → Workflows.",
        "Help (the ? at the top) lists every Tour, Self Guided walk and How To. Ask IDA answers from the same How Tos.",
      ],
    },
  ],
};
