import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/pages/argus/ArgusAgentsOverviewPage.tsx, src/pages/argus/ArgusAgentPage.tsx,
// src/components/argus/team/JobRow.tsx, src/lib/team.ts (ROLES, AGENT_TABS), src/pages/argus/AskArgusPage.tsx
// and src/components/SubNav.tsx (the Agents & Automations menu).
export const TOPIC: HelpTopic = {
  id: "argus-basics",
  group: "argus",
  title: "ARGUS basics: agents, ARGUS AI and Workflows",
  short: "ARGUS basics",
  answer:
    "ARGUS is Agents & Automations: the agents that do work for you, ARGUS AI (your AI assistant), Insights across all your products, and the Workflows that run on their own. The agents start at {path}. That page shows every agent, which of its roles are on, what it did this week and how much of your usage it used.",
  learn: "To learn what each part does:",
  path: ["Agents & Automations", "Agents", "Overview"],
  open: { label: "Open Agents", route: "/app/services/argus_agents" },
  tour: [
    "argus.argus_agents",
    "argus.argus_agent_arion",
    "argus.argus_chat",
    "argus.argus_health",
    "argus.argus_workflows",
    "argus.argus_automations",
  ],
  selfGuided: ["argus.argus_agent_arion"],
  asks: [
    "what do agents do",
    "what is argus",
    "what are agents and automations",
    "what are my agents doing",
    "which agents are on",
    "ai agents",
    "what runs automatically",
    "who writes my posts",
    "where are my workflows",
  ],
  minutes: 4,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What ARGUS is",
      text: [
        "ARGUS is the Agents & Automations part of the Portal. It has four parts: the agents, ARGUS AI, Insights, and Workflows.",
        "Each product has an agent, and each agent has roles: one job each. ARION's roles are SEO, Social Media, Blog Posts and Reviews. SPARK's is Bulk Marketing (email and text campaigns). OLIVER's are Customer Outreach, Virtual Assistant and Scheduling. STELLA's are coming soon. ARGUS's own role, Research, is ARGUS AI.",
        "A role does nothing until you switch it on, and every new role starts set to Ask me first: its drafts wait for your yes in Needs you.",
      ],
    },
    {
      heading: "Steps: find your way around",
      steps: [
        "Open Agents & Automations → Agents → Overview: every agent, which roles are on, what each did this week and the usage it used.",
        "Press Open Your business under Tell your agents about the business. Every agent reads what you save there.",
        "Open an agent, for example Agents & Automations → Agents → ARION. Each role's card has its On switch and Ask me first or Automatic.",
        "Open the agent's Needs you tab to read, approve, edit or skip what it wrote.",
        "Open Agents & Automations → Agents → ARGUS AI: ask about your own business, or have an agent do a piece of work.",
        "Open Agents & Automations → Agents → Insights: the Business Pulse and every product's scores.",
        "Open Agents & Automations → Workflows → Workflows: everything that runs on its own. Agents & Automations → Workflows → Automations: every setting that makes something happen by itself.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Switching a role on is always your own step. Choose Ask me first until you trust what it writes.",
        "Agents and ARGUS AI use your AI and agent usage. The meter is in Account menu (top right) → Business settings → AI and agent usage.",
        "Ask ARGUS, the chat bubble at the bottom right of every page, answers where things are and how they work, and is free.",
      ],
    },
  ],
};
