// argusPages.ts — teaching copy for the ARGUS nav.
//
// Added 2026-09-01. ARGUS had no authored pages. Where a page is genuinely a
// placeholder it SAYS so rather than being given invented teaching copy —
// filler is how a walkthrough loses the reader's trust.
import type { PageContentMap } from "../pageGuide";

export const ARGUS_PAGES: PageContentMap = {
  // The Insights row (its own section since 31 Oct 2026, SCOPE_ARGUS_NAVIGATION).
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

  // 11 Nov 2026: AI Projects and Chat left the ARGUS menu; the chats and projects are Ask IDA's full
  // page (approved Ask IDA mockup), taught by journeys/askIdaJourney.ts (askida.page, askida.projects).
  // argus_agents (the Agents Overview) is Settings > IDA > Agents since 11 Nov 2026: ida_agents below.

  argus_agent_arion: {
    body:
      "One of ARION's roles: ARION - Social, ARION - Blog, ARION - Reviews or ARION - SEO; ARION - Social Marketing (boosted posts) and ARION - SE Marketing (Google search ads) are coming, and will spend only within the budget you set. The banner card at the top says How it works (Off, Ask me first or Automatic), How it learns your business, and When it writes. Below it are the tabs Needs you, Plan, History, Playbook, Learnings and Settings. Every new role starts off, and set to Ask me first.",
  },

  "role_arion.social": {
    body:
      "ARION's social posts, on their own page. The banner card at the top says How it works (Off, Ask me first or Automatic), How it learns your business (Add your process document or Answer a few questions) and When it writes (its schedule, with Schedule and Write now). Below it: Needs you (drafts to approve, edit or skip), Plan (next month's posts), History, Playbook, Learnings and Settings. ARION - Blog works the same way.",
    onPage: [
      {
        title: "How it works",
        body: "Off, Ask me first or Automatic. Ask me first puts everything it writes in Needs you for your yes; Automatic lets it go on its own (where your plan does not include Automatic, it says which plan does). Choosing one is always your own step.",
        targetSelector: '[data-banner-part="how"]',
        placement: "bottom",
      },
      {
        title: "How it learns your business",
        body: "Add your process document (a .md or .txt file, or paste the words) or Answer a few questions. ARION shows Here's what I understood, and nothing is saved until you press Save and switch on. Under the buttons: where its Playbook came from.",
        targetSelector: '[data-banner-part="learns"]',
        placement: "bottom",
      },
      {
        title: "When it writes",
        body: "Its schedule, the next run and what it writes. Schedule opens the window: Only when I ask, Weekly, Every other week or Monthly, at your time. Write now writes straight away: on a Monthly schedule, all of next month; otherwise the next week's posts. What it writes lands in Needs you.",
        targetSelector: '[data-banner-part="when"]',
        placement: "bottom",
      },
      {
        title: "Needs you",
        body: "Every draft waiting for you, shown as it will look. Approve sends it on, Edit opens it (change the words, change When it goes out, or Tell ARION what to change to have it written again), Skip drops it. The number beside the role in the menu is how many wait.",
        targetSelector: '[data-role-tab="needs-you"]',
        placement: "bottom",
      },
      {
        title: "Plan",
        body: "Next month's posts. Plan next month gives each one a topic, a keyword and a date and time. Change or Remove any row, then Write these drafts: they arrive in Needs you, one at a time. Plan again replaces the rows not written yet.",
        targetSelector: '[data-role-tab="plan"]',
        placement: "bottom",
      },
      {
        title: "History",
        body: "Every time it ran, and what each run did.",
        targetSelector: '[data-role-tab="history"]',
        placement: "bottom",
      },
      {
        title: "Playbook",
        body: "ARION's knowledge base for this role: the steps, rules and settings it follows every time it works for you. Edit changes it (Save keeps it as a new version); History lists every version, who made it and what changed.",
        targetSelector: '[data-role-tab="playbook"]',
        placement: "bottom",
      },
      {
        title: "Learnings",
        body: "What ARION has learned from your results; a change it suggests to the Playbook, or a better day or time to post (with the numbers, and only when at least 4 posts on each day or time of day compared clearly say so), waits for your Approve or Not now. It never changes its day or time by itself. What it changed lists each change it made to its own settings, with Undo; Lock keeps a setting from ever being changed by it.",
        targetSelector: '[data-role-tab="learnings"]',
        placement: "bottom",
      },
      {
        title: "Settings",
        body: "How much: its limits, like how many posts. What I read about your business: each Set or Not set, with Change it. Notes and activity: every change to this role.",
        targetSelector: '[data-role-tab="settings"]',
        placement: "bottom",
      },
    ],
    // Self Guided for "Agents: roles, the Playbook and Needs you" (Help, 31 Oct 2026).
    // It looks and opens only: it never chooses Off / Ask me first / Automatic,
    // never saves a Schedule and never presses Save and switch on: those are the
    // owner's own steps.
    doIt: [
      {
        targetSelector: '[data-banner-part="how"]',
        advance: "next",
        waitForMs: 8000,
        title: "How it works",
        body: "Off, Ask me first or Automatic. Choosing one is your decision, so this practice doesn't touch it.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-banner-part="when"]',
        advance: "next",
        waitForMs: 6000,
        title: "When it writes",
        body: "Its schedule, the next run and what it writes. Schedule changes when it writes; Write now writes straight away (all of next month on a Monthly schedule). This practice doesn't change either.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-role-tab="playbook"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open the Playbook",
        body: "Press Playbook. It opens this role's knowledge base.",
        placement: "bottom",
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
        targetSelector: '[data-role-tab="needs-you"]',
        advance: "click",
        waitForMs: 4000,
        title: "Open Needs you",
        body: "Press Needs you. The number beside it is how many drafts are waiting. Each shows as it will look, with Approve, Edit and Skip. In Edit you can change When it goes out or Tell ARION what to change.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-role-tab="settings"]',
        advance: "click",
        waitForMs: 4000,
        title: "Open Settings",
        body: "Press Settings. What I read about your business lists what ARION reads, each Set or Not set, with Change it beside each one. That's the tour of a role: nothing was changed.",
        placement: "bottom",
      },
    ],
  },

  argus_agent_spark: {
    body:
      "One of SPARK's roles. Bulk Marketing writes your email and text campaigns; a campaign it writes is a draft until you approve it. Promotions (a landing page, an email and a post for a season) is coming. Boosted posts and Google search ads are ARION's roles (ARION - Social Marketing and ARION - SE Marketing). Each role's page has the banner card (How it works, How it learns your business, When it writes) and the tabs Needs you, Plan, History, Playbook, Learnings and Settings. Learnings shows what SPARK found, like a better Send day, with Approve or Not now. On Bulk Marketing, How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  argus_agent_oliver: {
    body:
      "One of OLIVER's roles. Customer Outreach follows up on quotes and invoices and asks for a review once a job is done; Scheduling suggests who takes each job; the Virtual Assistant answers new inquiries. How it works shows the switches OLIVER already uses, so changing one here changes it there. The Playbook tab shows each role's steps; Learnings shows what OLIVER found, with Approve or Not now. On Customer Outreach and the Virtual Assistant, How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  argus_agent_stella: {
    title: "STELLA — coming soon",
    body:
      "STELLA's roles, Accounting and Database Management, are listed so you can see what it will do. Nothing runs yet.",
  },

  argus_agent_argus: {
    body:
      "Research answers questions from your own data and the web, with where each answer came from, and drafts work the other agents can take. It works inside Ask IDA: the banner's Open Ask IDA goes there. It never acts on its own. How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  // Settings → ARGUS (2026-10-08) — replaced the argus_coming placeholder. 11 Nov 2026: What IDA may
  // do and the agents moved to Settings > IDA; ARGUS keeps its workflows, automations, connections and Insights.
  argus_settings: {
    title: "ARGUS settings: workflows, automations, connections and Insights",
    body:
      "Four places to set ARGUS up. Workflows lists everything that runs for your business; Automations every setting that makes something happen on its own; Connections your outside apps and webhook connections; Insights the health of the whole business. What IDA may do and the agents are in Settings > IDA.",
  },

  // Settings > IDA (Brandon, 11 Nov 2026, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html). Words
  // read from src/pages/ida/IdaSettingsPage.tsx and src/lib/idaSettings.ts. The Self Guided opens and
  // reads; it never presses Always, Ask first, Never or Save.
  // 12 Nov 2026 (approved walks/MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11.html): five rows, one per page,
  // no tabs. Each row is its own stop (ida_settings is What IDA may do, the id the IDA settings row had);
  // each job's stop starts on the Agents page, at its card (SubNav openFrom).
  ida_settings: {
    title: "What IDA may do: every agent's actions, Always, Ask first or Never",
    body:
      "IDA is the AI you talk to; each product is an agent she calls. Settings > IDA has five rows: What IDA may do, Agents, How IDA works for you, Usage and limits, and What IDA did. This one lists what each agent may do for IDA, each line Always, Ask first or Never.",
    onPage: [
      {
        title: "Five rows",
        body: "What IDA may do, Agents, How IDA works for you, Usage and limits, and What IDA did. Each row is its own page; the agents' jobs are on the Agents page.",
        targetSelector: '[data-subnav-group="settings_ida"]',
        placement: "right",
        whenMissing: "The five rows are in the Settings menu on the left, under IDA. Press Next.",
      },
      {
        title: "One list per agent",
        body: "Every product first (answers, drafts, switching on an agent's job), then ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. Each heading says how many things IDA can do there, how many are on Always, and how many are coming. Press a heading to open it.",
        targetSelector: '[data-tour="ida-permissions"]',
        placement: "top",
      },
      {
        title: "Always, Ask first, Never",
        body: "Pick one on any line and it saves. Always goes ahead within the limit; Ask first shows you a card and waits; Never says no. Default means nobody has changed it; otherwise it says when it was set and by whom.",
        targetSelector: '[data-rule-seg]',
        placement: "bottom",
        whenMissing: "The switches show once IDA can do work for your business. Press Next.",
      },
      {
        title: "A limit for anything that can't be undone",
        body: "Sending invoices, proposals, payment reminders, inquiry replies and campaigns can be Always only with a limit in the Limit column: the most per invoice or proposal (in dollars), the most per day, or the most people per send. Anything bigger still asks you. Type it and press Save.",
        targetSelector: '[data-tour="ida-permissions"]',
        placement: "top",
      },
      {
        title: "Coming lines have no switch",
        body: "A line marked Coming is listed so you can see what is next. It has no switch until IDA can do it.",
        targetSelector: '[data-rule-coming]',
        placement: "left",
        whenMissing: "Open ARION to see its Coming lines. Press Next.",
      },
      {
        title: "Always asks the owner",
        body: "Whatever is set, IDA never does these on her own: users and sign-in, deleting data, paying out of the bank, plans and billing.",
        targetSelector: '[data-owner-always]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-ida-product-toggle="arion"]',
        advance: "click",
        waitForMs: 8000,
        title: "Open ARION",
        body: "Press ARION. Its lines are grouped by area: Website, Social, Reviews and Google profile, SEO and ads.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-rule="website.edit"]',
        advance: "next",
        waitForMs: 4000,
        title: "Edit pages",
        body: "IDA can propose changes to your pages; nothing changes on your website until you press Approve. It is Always by default. Leave it as it is for this practice. Press Next on this tip.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-rule="arion.social_post"]',
        advance: "next",
        waitForMs: 4000,
        title: "Coming",
        body: "Write and schedule posts is Coming: listed, with no switch yet. Press Next on this tip.",
        placement: "bottom",
      },
      {
        targetSelector: "a[href='/app/services/argus_settings?view=ida&tab=log']",
        advance: "click",
        waitForMs: 6000,
        title: "What IDA did",
        body: "Press What IDA did in the menu on the left: everything IDA finished, newest first, with what allowed it. This practice saves nothing: pick Always, Ask first or Never on a line only when you want to keep a change.",
        placement: "right",
      },
    ],
  },

  // Settings > IDA > Agents (11 Nov 2026): the old Agents Overview (argus_agents redirects here).
  // 12 Nov 2026: a card per agent with its jobs inside; the job rows left the menu.
  ida_agents: {
    title: "Agents: each product's agent and its jobs",
    body:
      "A card for each agent IDA calls: ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. Each says what it does and whether it is switched on, and holds its jobs, like Social Media on the ARION card, each On, Off, Coming or In Ask IDA, with how many need you. The number on the Agents row in the menu adds them all up. Open a job to switch it on and to choose Ask me first or Automatic.",
    onPage: [
      {
        title: "Tell your agents about the business",
        body: "Services, prices, service area and how you talk: the four answers your agents can't work without, each Done or Not yet. Press Open the brief to fill one in.",
        targetSelector: '[data-brief-card]',
        placement: "bottom",
      },
      {
        title: "One card per agent",
        body: "Each card has the agent's name and color, what it does, whether it is switched on, how many jobs it has and how many are on, then its jobs: each with its status and, when something waits for you, its Needs you count. FORGE works in the custom software built for your business; ARGUS runs your automations and connections.",
        targetSelector: '[data-tour="ida-agents"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-ida-job="arion.social"] a',
        advance: "click",
        waitForMs: 8000,
        title: "Open a job",
        body: "Press Social Media on the ARION card. ARION - Social opens: How it works (Off, Ask me first or Automatic), When it writes, and the tabs Needs you, Plan, History, Playbook, Learnings and Settings. Back to Agents, top left, comes back here. This practice changes nothing.",
        placement: "bottom",
      },
    ],
  },

  // Settings > IDA > How IDA works for you (12 Nov 2026: its own row; was a tab).
  ida_about: {
    title: "How IDA works for you: your plan, how she talks, what she sees",
    body:
      "Your IDA plan: IDA Basic on every plan (answers, guides and drafts, free) and IDA Advanced (IDA does the work and uses your AI usage). How IDA talks: in your business's voice, from your Brand kit. What IDA can see: every product you have, never bank details or passwords.",
    onPage: [
      {
        title: "Your plan and your voice",
        body: "Open AI and agent usage shows your plan and this month's meter. Open Brand kit is where IDA's voice comes from. Talk to IDA (voice) is coming soon.",
        targetSelector: '[data-ida-about]',
        placement: "top",
      },
    ],
  },

  // Settings > IDA > Usage and limits (12 Nov 2026: its own row; was a tab).
  ida_usage: {
    title: "Usage and limits: this month's AI usage",
    body:
      "This month's AI usage, as a meter. IDA Basic answers are free and do not count. When this month's usage is used up, IDA stops and asks: work waits until the month starts again or you add a boost. Nothing is charged automatically.",
    onPage: [
      {
        title: "The meter and the rule",
        body: "How much of this month's usage is used. Open AI and agent usage for your plan, boosts and every agent's share.",
        targetSelector: '[data-ida-usage]',
        placement: "top",
      },
    ],
  },

  // Settings > IDA > What IDA did (12 Nov 2026: its own row; was a tab).
  ida_log: {
    title: "What IDA did: the work she finished",
    body:
      "Everything IDA finished for you, newest first: when, what she did (and in which product), and what allowed it, like Always, you set it, or your yes on Ask first.",
    onPage: [
      {
        title: "When, what, and what allowed it",
        body: "Each row is one piece of work. Allowed by says why IDA could do it: a line you set to Always, the default, or your yes.",
        targetSelector: '[data-ida-history]',
        placement: "top",
        whenMissing: "Nothing yet: when IDA does work for you, it shows here with what allowed it. Press Next.",
      },
    ],
  },
  // ARGUS > Connections (11 Nov 2026: moved from FORGE's Integrations & Software; the keys are unchanged).
  forge_integrations: {
    title: "Integrations: your outside apps",
    body:
      "What connects to your business today: Connected Accounts (Google, Bing, Stripe and your lead sources) and the webhook connections your workflows use. Connecting QuickBooks, an outside website and more is coming, through ARGUS.",
  },
  // Process-flow phase 3 (2026-10-15).
  flow_custom_steps: {
    title: "Webhook connections: a web address in or out",
    body:
      "Make a connection once and use it in any workflow. Incoming: another system calls the address you get here, and a workflow that starts on it runs for each call. Outgoing: a workflow calls their address with the Call a webhook step, signed so they know it is you. The secret is shown once, when the connection is made.",
  },

  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  argus_automations: {
    title: "Automations — everything that happens by itself",
    body:
      "Every setting that makes something happen on its own, one per feature and grouped by product: review requests after a job, invoice reminders, lifecycle rules. Each row says whether it is on and links to the page where it is set.",
  },
};
