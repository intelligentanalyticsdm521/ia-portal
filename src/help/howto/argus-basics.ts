import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 (after the ARGUS navigation, SCOPE_ARGUS_NAVIGATION_2026-10-31) from
// src/components/SubNav.tsx (ARGUS_NAV: AI Projects and Chat | Agents | Workflows | Insights),
// src/lib/agentNav.ts (ROLE_NAV, ROLE_TABS, CHAT_VIEWS), src/pages/argus/ArgusAgentsOverviewPage.tsx,
// src/pages/argus/ArgusAgentPage.tsx with src/components/argus/team/RoleBanner.tsx, and
// src/pages/argus/AskArgusPage.tsx.
export const TOPIC: HelpTopic = {
  id: "argus-basics",
  group: "argus",
  title: "ARGUS basics: agents, Workflows and automations",
  short: "ARGUS basics",
  answer:
    "ARGUS is Agents & Automations: the agents that do work for you, the Workflows that run on their own, your automations, and Insights across all your products. You ask for work in Ask IDA, which sends it to the right product. The agents start at {path}. That page shows every agent, which of its roles are on, what it did this week and how much of your usage it used; each role has its own row under it.",
  learn: "To learn what each part does:",
  path: ["Agents & Automations", "Agents", "Overview"],
  open: { label: "Open Agents", route: "/app/services/argus_agents" },
  tour: [
    "argus.argus_agents",
    "argus.role_arion.social",
    "argus.argus_workflows",
    "argus.argus_automations",
    "argus.argus_health",
  ],
  selfGuided: ["argus.role_arion.social"],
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
        "ARGUS is the Agents & Automations part of the Portal. Its menu has three sections: Agents, Workflows and Insights. The chats and projects are Ask IDA, at the top of the left rail.",
        "Each product has an agent, and each agent has roles: one job each, with its own row under Agents. ARION's are ARION - Social, ARION - Blog, ARION - Reviews and ARION - SEO, with ARION - Social Marketing (boosted posts) and ARION - SE Marketing (Google search ads) coming. SPARK's are SPARK - Bulk Marketing (email and text campaigns), with Promotions coming. OLIVER's are Customer Outreach, Scheduling and Virtual Assistant. ARGUS's own role, ARGUS - Research, works inside AI Projects and Chat.",
        "A role does nothing until you switch it on, and every new role starts set to Ask me first: its drafts wait for your yes in Needs you.",
      ],
    },
    {
      heading: "Steps: find your way around",
      steps: [
        "Press Ask IDA at the top of the left rail: ask IDA about your own business, or have it send a piece of work to an agent. Its left side holds your chats and your projects.",
        "Open Agents & Automations → Agents → Overview: every agent, which roles are on, what each did this week and the usage it used.",
        "Press Open Your business under Tell your agents about the business. Every agent reads what you save there.",
        "Open a role, for example Agents & Automations → Agents → ARION - Social. The banner card at the top has How it works: Off, Ask me first or Automatic.",
        "Open the role's Needs you tab to read, approve, edit or skip what it wrote.",
        "Open Agents & Automations → Workflows → Workflows: everything that runs on its own. Agents & Automations → Workflows → Automations: every setting that makes something happen by itself.",
        "Open Agents & Automations → Insights → Insights: the Business Pulse and every product's scores.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Switching a role on is always your own step. Choose Ask me first until you trust what it writes.",
        "Agents and IDA Advanced use your AI and agent usage. The meter is in Account menu (top right) → Business settings → AI and agent usage.",
        "Ask IDA, the chat bubble at the bottom right of every page, answers where things are and how they work for free (IDA Basic).",
      ],
    },
  ],
};
