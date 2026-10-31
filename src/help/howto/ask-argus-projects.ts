import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/pages/argus/AskArgusPage.tsx (ARGUS AI, its chats and the
// project window), src/components/argus/ProjectDocuments.tsx and src/lib/askArgus.ts (the
// Documents words and limits), src/components/argus/ArgusChatbot.tsx and
// src/components/argus/AskArgusPanel.tsx with src/lib/askArgusBubble.ts (the Ask ARGUS bubble).
export const TOPIC: HelpTopic = {
  id: "ask-argus-projects",
  group: "argus",
  title: "Ask ARGUS, ARGUS AI and Projects",
  short: "Ask ARGUS and Projects",
  answer:
    "There are two ways to ask. Ask ARGUS is the chat bubble at the bottom right of every page: it answers where things are and how they work, and it is free. ARGUS AI is your AI assistant at {path}: it answers questions about your own business, has agents do the work, and keeps chats together in Projects with their own instructions and documents. ARGUS AI uses your AI usage.",
  learn: "To learn how to ask and how to set up a project:",
  path: ["Agents & Automations", "Agents", "ARGUS AI"],
  open: { label: "Open ARGUS AI", route: "/app/services/argus_chat" },
  tour: ["argus.argus_chat"],
  selfGuided: ["argus.argus_chat"],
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
  ],
  minutes: 5,
  updated: "2026-10-31",
  sections: [
    {
      heading: "Ask ARGUS and ARGUS AI",
      text: [
        "Ask ARGUS is the Ask ARGUS button at the bottom right of every page. Ask where something is, how it works, or about your own setup (your call list, workflows, leads and plan). It knows the page you are on. It uses no AI usage.",
        "ARGUS AI is the full assistant, in Agents & Automations → Agents → ARGUS AI. Ask about your own numbers, posts, customers and reports, or the web; every answer says where it came from. Ask it for work, like a post or a campaign, and it hands the job to the agent that does it. Nothing is posted or sent until you say yes. Every answer counts in your AI and agent usage.",
      ],
    },
    {
      heading: "Steps: ask a question",
      steps: [
        "For a quick question, press Ask ARGUS at the bottom right, type it in Ask where something is, or how it works, and press Send. Open goes to the page it names; Show me starts that page's tour.",
        "For anything about your own business or for work, open Agents & Automations → Agents → ARGUS AI.",
        "Press New chat, type in Ask ARGUS AI anything about your business, and press Send.",
        "If it wrote a draft, read it. Ask for a change in your own words and it revises the same draft. Say yes to post or send it, or no.",
        "Your chats are kept on the left under Chats. The pencil renames a chat; the trash can deletes it.",
      ],
    },
    {
      heading: "Steps: make a project",
      steps: [
        "In ARGUS AI, press New project under Projects on the left.",
        "Type a Name, like Spring promotion.",
        "Type Instructions that go with every question in the project, like Keep it friendly. Mention the spring discount.",
        "Press Save.",
        "To add documents, press the pencil beside the project, then Add a document under Documents. It takes a PDF, a Word document (.docx), or a text, Markdown or CSV file, up to 10 MB each.",
        "ARGUS AI and its agents read the project's documents whenever you work in it. Documents: shows how much of your storage is used; near the limit, Request more storage asks us for more.",
        "To start a chat inside the project, press the + beside its name (New chat here). To move a chat in, pick the project in the Project box at the top of the chat.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A document is removed with Remove, then Yes, remove it. ARGUS AI stops reading it.",
        "In the project window, Pinned lists the posts, reports and links you pinned from chats in the project.",
        "Delete the project keeps its chats: they move to Chats.",
      ],
    },
  ],
};
