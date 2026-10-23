// argusPages.ts — teaching copy for the ARGUS nav.
//
// Added 2026-09-01. ARGUS had no authored pages. Where a page is genuinely a
// placeholder it SAYS so rather than being given invented teaching copy —
// filler is how a walkthrough loses the reader's trust.
import type { PageContentMap } from "../pageGuide";

export const ARGUS_PAGES: PageContentMap = {
  // One "Insights" row, under ARGUS AI, since 23 Oct 2026.
  argus_health: {
    title: "Insights — the Business Pulse, then every product",
    body:
      "The Business Pulse first, with one sentence on which product moved it, then ARGUS's cross-platform areas, then every product's areas, each card opening that area. Treat the Pulse as a dashboard light: it tells you where to look, and the areas take you to the report.",
  },

  argus_trends: {
    title: "An ARGUS Trends area — how the machinery is behaving over time",
    body:
      "Automation health, event flow, workflow performance and the chains where one product triggers another. This is where you notice something has been quietly failing for a fortnight, which is exactly the class of problem nobody notices from a single day's view.",
  },

  argus_cross_platform: {
    title: "An ARGUS Intelligence area — the questions no single product can answer",
    body:
      "Acquisition, marketing effectiveness, reputation impact, channel performance, customer lifetime value and business trajectory. Each needs data from more than one product at once — which is the entire reason these reports live here rather than inside ARION or SPARK.",
  },

  argus_workflows: {
    title: "Workflows — what runs for you, and what needs you",
    body:
      "Each workflow starts with something that happens — a visitor writes in the chat on your website — and runs its steps. Choose Automatic, or Ask me first to check anything before it goes to a customer. Needs you is where those wait, along with chat messages ARGUS couldn't place. Automations lists every setting on your products that makes something happen on its own, with a link to each.",
  },

  // ARGUS → ARGUS AI (agents phase B; renamed 21 Oct 2026). "Ask ARGUS" is the chat bubble.
  argus_chat: {
    title: "ARGUS AI — your AI assistant",
    body:
      "Your AI assistant. Uses your AI usage. Ask about your own numbers, posts, customers and reports, or the web; every answer says where it came from. For quick how-do-I questions, use Ask ARGUS, the chat bubble at the bottom right of every page, which is free. Ask for work and ARGUS hands it to the agent that does it: the post lands in Social Content, the campaign in Campaigns, and nothing is posted or sent until you say yes. Make a project when chats belong together; its instructions go with every question in it. Every answer counts in your AI and agent usage.",
  },

  // ARGUS → Agents (2026-10-15). The Overview, and the same page for each agent.
  argus_agents: {
    title: "Agents — who works for you, and what they did",
    body:
      "Each product has an agent, and each agent has roles: one job each. Here is every agent, switched on or not, which of its roles are on, what it did this week and how much of your usage it used. Open an agent to switch a role on, and to choose Ask me first or Automatic.",
  },

  argus_agent_arion: {
    title: "ARION — search, social posts, blog posts, review replies",
    body:
      "Each role has its own switch, and every new role starts off and set to Ask me first. Today says what it did this week and what it changed; Needs you is what it left for you to approve, change or skip; What I know is what it read from Your business — only what you saved there.",
  },

  argus_agent_spark: {
    title: "SPARK — campaigns, boosted posts, ads, promotions",
    body:
      "Bulk Marketing writes your email and text campaigns. A campaign it writes is a draft until you approve it. Boosted posts, ads and promotions are coming, and will spend only within the budget you set.",
  },

  argus_agent_oliver: {
    title: "OLIVER — new inquiries, follow-ups, reviews, scheduling",
    body:
      "The Virtual Assistant answers new inquiries; Customer Outreach follows up on quotes and invoices and asks for a review once a job is done; Scheduling suggests who takes each job. The follow-up switches are the same ones OLIVER uses, so changing one here changes it there.",
  },

  argus_agent_stella: {
    title: "STELLA — coming soon",
    body:
      "STELLA's roles, Accounting and Database Management, are listed so you can see what it will do. Nothing runs yet.",
  },

  argus_agent_argus: {
    title: "ARGUS — Research",
    body:
      "Research answers questions from your own data and the web, with where each answer came from, and drafts work the other agents can take. It never acts on its own.",
  },

  // Settings → ARGUS (2026-10-08) — replaced the argus_coming placeholder.
  argus_settings: {
    title: "ARGUS settings — your agents, your workflows, your usage",
    body:
      "Three places to set ARGUS up. Agents has one page for each agent and its roles; Workflows lists everything that runs for your business; AI and agent usage says how much of this month you have used, what each agent used, and how to add a boost or a bigger plan.",
  },
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  argus_automations: {
    title: "Automations — everything that happens by itself",
    body:
      "Every setting that makes something happen on its own, one per feature and grouped by product: review requests after a job, invoice reminders, lifecycle rules. Each row says whether it is on and links to the page where it is set.",
  },
};
