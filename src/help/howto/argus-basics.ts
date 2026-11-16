import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 (after the ARGUS navigation, SCOPE_ARGUS_NAVIGATION_2026-10-31) from
// src/components/SubNav.tsx (ARGUS_NAV: AI Projects and Chat | Agents | Workflows | Insights),
// src/lib/agentNav.ts (ROLE_NAV, ROLE_TABS, CHAT_VIEWS), src/pages/argus/ArgusAgentsOverviewPage.tsx,
// src/pages/argus/ArgusAgentPage.tsx with src/components/argus/team/RoleBanner.tsx, and
// src/pages/argus/AskArgusPage.tsx.
// 11 Nov 2026 (Brandon, approved Settings > IDA: "IDA = AI, platforms = agents"): ARGUS is the rail's
// Automations (Workflows, Automations, Connections, Insights); the agents and their jobs are in
// Settings > IDA (src/lib/idaSettings.ts, src/pages/ida/IdaSettingsPage.tsx), the same role pages.
// 12 Nov 2026 (Brandon): SPARK's Webhooks page moved to Automations > Connections > Webhooks
// (src/lib/argusWebhooks.ts, src/pages/argus/ArgusWebhooksPage.tsx).
// 12 Nov 2026 (approved simple Settings > IDA menu): the jobs are on the agents' cards in Settings > IDA > Agents, not in the menu.
export const TOPIC: HelpTopic = {
  id: "argus-basics",
  group: "argus",
  title: "ARGUS basics: Workflows, automations, connections and agents",
  short: "ARGUS basics",
  answer:
    "IDA is the AI you talk to, and each product is an agent she calls. ARGUS is Automations in the left rail: the Workflows that run on their own, your automations, the connections to your outside apps, and Insights across all your products. The agents and their jobs are in {path}.",
  learn: "To learn what each part does:",
  path: ["Settings (the gear)", "IDA", "Agents"],
  open: { label: "Open Agents", route: "/app/services/argus_settings?view=ida&tab=agents" },
  tour: [
    "settings.ida_agents",
    "settings.role_arion.social",
    "argus.argus_workflows",
    "argus.argus_automations",
    "argus.spark_webhooks",
    "argus.argus_health",
  ],
  selfGuided: ["settings.role_arion.social", "argus.spark_webhooks"],
  asks: [
    "what do agents do",
    "what is argus",
    "what are automations",
    "what are agents and automations",
    "what are my agents doing",
    "which agents are on",
    "ai agents",
    "what runs automatically",
    "who writes my posts",
    "where are my workflows",
    "where are my integrations",
    "where are webhooks",
    "where are spark webhooks",
    "webhook deliveries",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What ARGUS is",
      text: [
        "IDA is the AI you talk to. Each product is an agent she calls: ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. ARGUS is also what runs behind the scenes: its menu, Automations in the left rail, has Workflows, Connections and Insights. The chats and projects are Ask IDA, at the top of the left rail.",
        "Each agent has jobs, on its card in Settings (the gear) → IDA → Agents. ARION's are Social Media, Blog Posts, Reviews and SEO, with Social Marketing (boosted posts) and SE Marketing (Google search ads) coming. SPARK's are SPARK - Bulk Marketing (email and text campaigns), with Promotions coming. OLIVER's are Customer Outreach, Scheduling and Virtual Assistant. ARGUS - Research works inside Ask IDA. FORGE works in the custom software built for your business.",
        "A job does nothing until you switch it on, and every new job starts set to Ask me first: its drafts wait for your yes in Needs you.",
      ],
    },
    {
      heading: "Steps: find your way around",
      steps: [
        "Press Ask IDA at the top of the left rail: ask IDA about your own business, or have her send a piece of work to an agent. Its left side holds your chats and your projects.",
        "Open Settings (the gear) → IDA → Agents: a card for every agent with its jobs, and whether each is On, Off or Coming.",
        "Press Open the brief under Tell your agents about the business. Every agent reads what you save there.",
        "Open a job: press Social Media on the ARION card. ARION - Social opens, and its banner card at the top has How it works: Off, Ask me first or Automatic. Back to Agents, top left, goes back to the cards.",
        "Open the job's Needs you tab to read, approve, edit or skip what it wrote.",
        "Open Automations → Workflows → Workflows: everything that runs on its own. Automations → Workflows → Automations: every setting that makes something happen by itself.",
        "Open Automations → Connections → Webhook connections: the web addresses your workflows use to reach other systems.",
        "Open Automations → Connections → Webhooks: one page for your web addresses. Workflow webhook connections opens the page above; SPARK events has two tabs, Event subscriptions (New webhook, Use in a flow, Send test, Edit, Turn off) and Deliveries (every message sent, with Retry). Inbound webhooks, the third box, is the other direction: New receiver gives you a web address (and a signing secret, shown once) that another system, like Stripe, Typeform or Zapier, sends leads to. It needs SPARK.",
        "Open Automations → Insights → Insights: the Business Pulse and every product's scores.",
      ],
    },
    {
      heading: "ARGUS plans",
      text: [
        "ARGUS Free comes with every account: workflow templates, Automations, Needs you, a health watch over your whole business and the accounts your products connect.",
        "Standard switches on 3 workflows and lets you build your own in the Workflow Builder. Pro switches on 10. Business switches on 50 and adds webhook connections. Pro and Business are also included with any Pro or Business plan on any product. Outside apps are coming soon.",
        "At your plan's number, Switch on says so and holds the next workflow back. Buy a plan on the pricing page, or change it in Account menu (top right) → Business settings → Plan & Pricing. The How To Pick your plans shows how.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Switching a job on is always your own step. Choose Ask me first until you trust what it writes.",
        "What IDA may do, in Settings (the gear) → IDA → What IDA may do, says what IDA may do on her own in each product.",
        "Agents and IDA Advanced use your AI and agent usage. The meter is in Account menu (top right) → Business settings → AI and agent usage.",
        "Ask IDA, the chat bubble at the bottom right of every page, answers where things are and how they work for free (IDA Basic).",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: workflows and automations",
      steps: [
        "A workflow isn't running: open Automations → Workflows → Workflows and check it is switched on. A paused workflow moves nobody. At your plan's number of workflows, Switch on holds the next one back until you switch another off or move up a plan.",
        "A workflow is waiting for you: if it asks you first, its send days wait in Needs you until you approve them.",
        "Ask IDA \"how does my workflow work\" to see its steps in plain words, with whether it is on and how many people are in it.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
