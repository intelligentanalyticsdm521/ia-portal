import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 (after the ARGUS navigation, SCOPE_ARGUS_NAVIGATION_2026-10-31) from
// src/components/SubNav.tsx and src/lib/agentNav.ts (AI Projects and Chat: New chat | Chats | Projects),
// src/pages/argus/AskArgusPage.tsx (the page, its chats, ProjectsView with Archive and Restore, and the
// project window), src/components/argus/ProjectDocuments.tsx and src/lib/askArgus.ts (the
// Documents words and limits), src/components/argus/ArgusChatbot.tsx and
// src/components/argus/AskArgusPanel.tsx with src/lib/askArgusBubble.ts (the Ask ARGUS bubble).
// 9 Nov 2026 (SCOPE_ARGUS_RUNS_THE_BUSINESS sections 2 and 5): every Ask ARGUS is a new chat, listed in
// Chats with "Started in Ask ARGUS" (lib/askArgus.ts chatListLine, STARTED_IN_ASK_ARGUS); the bubble and
// the page show the same chat (lib/askArgusSession.ts); on a phone the list comes first and a chat opens
// full width with Back to chats (AskArgusPage.tsx).
export const TOPIC: HelpTopic = {
  id: "ask-argus-projects",
  group: "argus",
  title: "Ask ARGUS, AI Projects and Chat, and Projects",
  short: "Ask ARGUS and Projects",
  answer:
    "There are two ways to ask. Ask ARGUS is the chat bubble at the bottom right of every page: it answers where things are and how they work, and it is free. ARGUS AI is your AI assistant, in AI Projects and Chat ({path}): it answers questions about your own business, has agents do the work, and keeps chats together in Projects with their own instructions and documents. ARGUS AI uses your AI usage.",
  learn: "To learn how to ask and how to set up a project:",
  path: ["Agents & Automations", "AI Projects and Chat", "New chat"],
  open: { label: "Open AI Projects and Chat", route: "/app/services/argus_chat?view=new" },
  tour: ["argus.argus_chat_new", "argus.argus_chat_chats", "argus.argus_chat_projects"],
  selfGuided: ["argus.argus_chat_projects"],
  asks: [
    "how do I ask argus a question",
    "how do I start a project",
    "how do I make a project in argus",
    "what is argus ai",
    "where are my documents in a project",
    "what is ask argus",
    "add a document to a project",
    "where are my chats",
    "is ask argus free",
    "start a new chat",
    "archive a project",
    "where is ai projects and chat",
    "what does started in ask argus mean",
    "argus chats on my phone",
  ],
  minutes: 5,
  updated: "2026-11-09",
  sections: [
    {
      heading: "Ask ARGUS and ARGUS AI (AI Projects and Chat)",
      text: [
        "Ask ARGUS is the Ask ARGUS button at the bottom right of every page. Ask where something is, how it works, or about your own setup (your call list, workflows, leads and plan). It knows the page you are on. It uses no AI usage.",
        "ARGUS AI is the full assistant, in Agents & Automations → AI Projects and Chat. Its three rows are New chat, Chats and Projects. Ask about your own numbers, posts, customers and reports, or the web; every answer says where it came from. Ask it for work, like a post or a campaign, and it hands the job to the agent that does it. Nothing is posted or sent until you say yes. Every answer counts in your AI and agent usage.",
      ],
    },
    {
      heading: "Steps: ask a question",
      steps: [
        "For a quick question, press Ask ARGUS at the bottom right, type it in Ask where something is, or how it works, and press Send. Open goes to the page it names; Show me starts that page's tour.",
        "A question asked in Ask ARGUS with no chat open starts a new chat, named from your question. It is listed in Agents & Automations → AI Projects and Chat → Chats with the line Started in Ask ARGUS, like Started in Ask ARGUS · just now. Chats started on the page say AI Projects and Chat instead.",
        "For anything about your own business or for work, open Agents & Automations → AI Projects and Chat → New chat (or press New chat at the top left of the page).",
        "Type in Ask ARGUS AI anything about your business, and press Send.",
        "If it wrote a draft, read it. Ask for a change in your own words and it revises the same draft. Say yes to post or send it, or no.",
        "Your chats are kept on the left under Chats (Agents & Automations → AI Projects and Chat → Chats opens the chat you were last in, else the newest). Each row shows the chat's name, where it started and when. A chat started in Ask ARGUS has the green Started in Ask ARGUS tag at its top. At the top of an open chat, the pencil renames it; the trash can deletes it.",
      ],
    },
    {
      heading: "Every Ask ARGUS is a new chat",
      steps: [
        "The Ask ARGUS window always opens the chat you were last in, here or there. Open a chat on AI Projects and Chat and the Ask ARGUS window shows the same chat; ask in the window and the answer is in that chat on the page too.",
        "Press + New chat in the Ask ARGUS window (or New chat at the top left of the page) to start another chat. The next question names it.",
        "Your chats are kept on your account, so a chat started on your phone is in the list on your computer: open it there and carry on.",
      ],
    },
    {
      heading: "On a phone",
      steps: [
        "Open Agents & Automations → AI Projects and Chat → Chats. The phone shows your chat list first.",
        "Tap a chat. It opens across the whole screen.",
        "Press Back to chats at the top left to go back to the list.",
        "On a tablet or a computer the list stays on the left beside the open chat.",
      ],
    },
    {
      heading: "Steps: make a project",
      steps: [
        "Open Agents & Automations → AI Projects and Chat → Projects and press New project (or New project under Projects on the left).",
        "Type a Name, like Spring promotion.",
        "Type Instructions that go with every question in the project, like Keep it friendly. Mention the spring discount.",
        "Press Save.",
        "To add documents, press Edit on the project's row (or the pencil beside it on the left), then Add a document under Documents. It takes a PDF, a Word document (.docx), or a text, Markdown or CSV file, up to 10 MB each.",
        "ARGUS AI and its agents read the project's documents whenever you work in it. Documents: shows how much of your storage is used; near the limit, Request more storage asks us for more.",
        "To start a chat inside the project, press the + beside its name (New chat here). To move a chat in, pick the project in the Project box at the top of the chat.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A document is removed with Remove, then Yes, remove it. ARGUS AI stops reading it.",
        "In the project window, Pinned lists the posts, reports and links you pinned from chats in the project.",
        "On the Projects page, Archive puts a project away: it leaves your chat list and the Project picker, and its chats and documents are kept. It is listed under Archived, where Restore brings it back.",
        "Delete (or Delete the project in its window) keeps its chats: they move to Chats.",
      ],
    },
  ],
};
