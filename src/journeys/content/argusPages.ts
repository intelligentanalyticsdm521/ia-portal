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
    onPage: [
      { title: "The Business Pulse", body: "One score for the whole business, from your Digital Presence, CRM & Marketing and Invoicing & Administration scores, with one sentence on which product moved it.", targetSelector: '[data-tour="insights-scores"]', placement: "bottom" },
      { title: "Every product's areas", body: "ARGUS's own areas first (across your products), then each product's areas. Each product's heading links to that product's Insights.", targetSelector: '[data-tour="insights-area-card"]', placement: "bottom" },
      { title: "All reports", body: "Every report in one list, searchable by name, question or area.", targetSelector: '[data-tour="insights-all-reports"]', placement: "top" },
    ],
    // Self Guided for "Insights basics" (Help, 31 Oct 2026): look and open only.
    doIt: [
      {
        targetSelector: '[data-tour="insights-scores"]',
        advance: "next",
        waitForMs: 8000,
        title: "Your Business Pulse",
        body: "The Business Pulse is out of 100. The sentence under it says which product moved it since last month: that is the product to look at first.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-area-card"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open an area",
        body: "Click any area card. It opens on its Summary: the score, the one sentence on what moved it, its sections and the top priorities.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-area-tabs"]',
        advance: "next",
        waitForMs: 8000,
        title: "Sections and reports are tabs",
        body: "Each section is a tab, and each report is a tab under it. Press Back in your browser to come back to all your scores.",
        placement: "bottom",
      },
    ],
  },

  argus_trends: {
    title: "An ARGUS Trends area — how the machinery is behaving over time",
    body:
      "Automation health, event flow, workflow performance and the chains where one product triggers another. This is where you notice something has been quietly failing for two weeks, which is exactly the class of problem nobody notices from a single day's view.",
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
      "Your AI assistant. Ask about your own numbers, posts, customers and reports, or the web; every answer says where it came from. For quick how-do-I questions, use Ask ARGUS, the chat bubble at the bottom right of every page, which is free. Ask for work and ARGUS hands it to the agent that does it: the post goes to Social Studio, the campaign to Campaigns, and nothing is posted or sent until you say yes. Make a project when chats belong together: its instructions and documents go with every question asked in it. Every answer counts in your AI and agent usage.",
    onPage: [
      {
        title: "New chat",
        body: "Starts a fresh conversation. Your chats are listed under Chats, and the ones in a project under Projects.",
        targetSelector: '[data-tour="argus-new-chat"]',
        placement: "right",
      },
      {
        title: "Projects",
        body: "A folder for chats that belong together, like a spring promotion. Its instructions and its documents go with every question asked in it. New project makes one; the pencil beside a project edits it.",
        targetSelector: '[data-tour="argus-new-project"]',
        placement: "right",
      },
      {
        title: "Ask here",
        body: "Type your question or the work you want done, then Send. A draft comes back for you to read; nothing is posted or sent until you say yes.",
        targetSelector: '[data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "Ask ARGUS is the free one",
        body: "The chat bubble at the bottom right of every page answers where things are and how they work, and uses no AI usage.",
        targetSelector: '[data-tour="ask-argus-bubble"]',
        placement: "left",
      },
    ],
    // Self Guided for "Ask ARGUS and Projects" (Help, 31 Oct 2026): fills in a
    // new project and leaves Save to the owner.
    doIt: [
      {
        targetSelector: '[data-tour="argus-new-project"]',
        advance: "click",
        waitForMs: 8000,
        title: "Make a project",
        body: "Press New project, under Projects on the left.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="argus-project-name"]',
        advance: "input",
        waitForMs: 6000,
        title: "Name it",
        body: "Type a name for the work it holds, like Spring promotion. Then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="argus-project-instructions"]',
        advance: "input",
        waitForMs: 4000,
        title: "Tell it how to work",
        body: "Instructions go with every question in this project, like: Keep it friendly. Mention the spring discount. Then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="argus-project-documents"]',
        advance: "next",
        waitForMs: 4000,
        title: "Documents",
        body: "Once the project is saved, Add a document takes a PDF, a Word document (.docx), or a text, Markdown or CSV file, up to 10 MB. ARGUS AI and its agents read them whenever you work in this project.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="argus-project-save"]',
        advance: "next",
        waitForMs: 4000,
        title: "Save, or close",
        body: "Press Save to keep the project, then open it again with the pencil to add documents. Or close the window with the × and nothing is kept. Edit → Delete the project removes it later; its chats move to Chats.",
        placement: "top",
      },
    ],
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
      "Set up ARION at the top writes down how each role should work, from your own process document or a few questions. Then the roles: SEO, Social Media, Blog Posts and Reviews, each with its own On switch and Ask me first or Automatic; every new role starts off and set to Ask me first. Social Media and Blog Posts each have a Playbook (the steps and rules the role follows), What I've learned, and Plan next month. The tabs: Today (what it did and what it changed), Needs you (drafts to approve, edit or skip), History, and What I know (only what you saved on Your business).",
    onPage: [
      {
        title: "Set up ARION",
        body: "Give ARION your process document (.md or .txt, or paste the words) or Answer a few questions. You read everything before anything is saved. Save and switch on saves it and switches the roles on: that press is yours.",
        targetSelector: '[data-tour="arion-setup"]',
        placement: "bottom",
      },
      {
        title: "The roles",
        body: "Each role's card has its On switch and Ask me first or Automatic. Ask me first puts every draft in Needs you for your yes; Automatic lets it go on its own (where your plan does not include Automatic, the card says which plan does).",
        targetSelector: '[data-tour="agent-roles"]',
        placement: "top",
      },
      {
        title: "Playbook",
        body: "ARION's knowledge base for this role: the steps, rules and settings it follows every time it works for you. Edit changes it; History lists every version, who made it and what changed.",
        targetSelector: '[data-tour="role-playbook"]',
        placement: "top",
      },
      {
        title: "What I've learned",
        body: "What ARION noticed from your results, like which posts did well. A change it suggests waits for your Approve or Not now.",
        targetSelector: '[data-tour="role-learnings"]',
        placement: "top",
      },
      {
        title: "Plan next month",
        body: "ARION plans next month's posts: a topic, a keyword and a date for each. Change or remove any row, then Write these drafts. They arrive in Needs you, one at a time.",
        targetSelector: '[data-tour="role-plan-next-month"]',
        placement: "top",
      },
      {
        title: "Needs you",
        body: "Every draft waiting for you, shown as it will look. Approve sends it on, Edit opens it (change the words, change When it goes out, or Tell ARION what to change to have it written again), Skip drops it.",
        targetSelector: '[data-tour="agent-tab-needs-you"]',
        placement: "bottom",
      },
      {
        title: "What I know",
        body: "What ARION reads about your business: only what you saved on Your business. Change it opens that field.",
        targetSelector: '[data-tour="agent-tab-know"]',
        placement: "bottom",
      },
    ],
    // Self Guided for "Agents (Playbook and Needs you)" (Help, 31 Oct 2026). It never
    // switches a role on, never changes Ask me first / Automatic, and never presses
    // Save and switch on: those are the owner's own steps.
    doIt: [
      {
        targetSelector: '[data-tour="agent-roles"]',
        advance: "next",
        waitForMs: 8000,
        title: "ARION's roles",
        body: "SEO, Social Media, Blog Posts and Reviews. Each card has an On switch and Ask me first or Automatic. Switching a role on is your decision, so this practice doesn't touch them.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="role-playbook"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open a Playbook",
        body: "Press Playbook on Social Media or Blog Posts. It opens that role's knowledge base.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="playbook-about"]',
        advance: "next",
        waitForMs: 6000,
        title: "What the Playbook is",
        body: "The steps, rules and settings the role follows every time. Edit changes it (Save keeps it as a new version); History shows every version. This practice doesn't edit it.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="modal-close"]',
        advance: "click",
        waitForMs: 4000,
        title: "Close it",
        body: "Press the × at the top right of the window.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="agent-tab-needs-you"]',
        advance: "click",
        waitForMs: 4000,
        title: "Open Needs you",
        body: "Press Needs you. The number beside it is how many drafts are waiting. Each shows as it will look, with Approve, Edit and Skip. In Edit you can move its date or tell ARION what to change.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="agent-tab-know"]',
        advance: "click",
        waitForMs: 4000,
        title: "Open What I know",
        body: "Press What I know. It lists what ARION reads about your business, each Set or Not set, with Change it beside each one. That's the tour of an agent: nothing was changed.",
        placement: "bottom",
      },
    ],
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
