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

  // ARGUS → AI Projects and Chat (31 Oct 2026, SCOPE_ARGUS_NAVIGATION): three rows
  // on one page, ARGUS AI's (pages/argus/AskArgusPage.tsx). argus_chat is the
  // New chat row's copy (and the page's); the Chats and Projects rows have their
  // own (journeys/pageGuide.ts reads a row's id first). "Ask ARGUS" is the chat bubble.
  // Words read 31 Oct 2026 from AskArgusPage.tsx (the views, the list, ProjectsView, the project window).
  argus_chat: {
    title: "New chat — ask ARGUS AI",
    body:
      "AI Projects and Chat is where you work with ARGUS AI, your AI assistant. New chat opens an empty chat. Ask about your own numbers, posts, customers and reports, or the web; every answer says where it came from. Ask for work and ARGUS hands it to the agent that does it: the post goes to Social Studio, the campaign to Campaigns, and nothing is posted or sent until you say yes. For quick how-do-I questions, use Ask ARGUS, the chat bubble at the bottom right of every page, which is free. Every answer counts in your AI and agent usage.",
    onPage: [
      {
        title: "New chat",
        body: "Starts a fresh chat. It is kept once you send the first question: under Chats on the left, or under its project.",
        targetSelector: '[data-tour="argus-new-chat"]',
        placement: "right",
      },
      {
        title: "Ask here",
        body: "Type your question or the work you want done, then Send. A draft comes back for you to read; ask for a change in your own words, and nothing is posted or sent until you say yes.",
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
    // Self Guided: "Write your first post" (Brandon 1 Nov 2026: the agent walkthrough
    // includes writing your first post). The owner types and sends it themselves;
    // the practice never sends for them, and nothing is posted until they say yes.
    doIt: [
      {
        targetSelector: '[data-tour="argus-new-chat"]',
        advance: "click",
        waitForMs: 6000,
        title: "Write your first post: start a chat",
        body: "Press New chat. This is where you ask ARGUS AI for work, like a social post or a blog article.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="argus-message"]',
        advance: "input",
        waitForMs: 6000,
        title: "Say what you want written",
        body: "Type it in your own words, for example: Write a Thanksgiving holiday social post for my business with a fun fact about the holiday. Holiday posts follow your rule: a fun fact or statistic about the holiday, or a personal post.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="argus-send"]',
        advance: "click",
        waitForMs: 4000,
        title: "Send it",
        body: "Press Send. ARGUS hands it to ARION - Social, which writes the draft from your business's Playbook. This uses your AI usage.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="argus-message"]',
        advance: "next",
        waitForMs: 4000,
        title: "Read it, change it, then say yes",
        body: "The draft comes back here. Ask for any change in your own words, or answer its questions. Nothing is posted until you say yes; then it goes to Social Studio, where you pick when it goes out.",
        placement: "top",
      },
    ],
  },

  argus_chat_chats: {
    title: "Chats — every chat you've had",
    body:
      "Your chats, newest first, including every chat started in the Ask ARGUS window. The ones outside a project are on the left under Chats; the ones in a project are under the project's name. Click one to carry on where you left off. On a phone the list comes first; a chat opens across the screen with Back to chats at the top left.",
    onPage: [
      {
        title: "Your chats",
        body: "Click a chat to open it. Each row says where it started and when, like Started in Ask ARGUS · just now. The Ask ARGUS window shows the chat you open here. At the top of an open chat, the pencil renames it and the trash can deletes it.",
        targetSelector: '[data-tour="argus-chats"]',
        placement: "right",
      },
      {
        title: "Move a chat into a project",
        body: "Pick a project in the Project box at the top of the chat, or None to take it out. The project's instructions and documents then go with every question in it.",
        targetSelector: 'select[aria-label="Project"]',
        placement: "bottom",
      },
    ],
  },

  argus_chat_projects: {
    title: "Projects — chats that belong together",
    body:
      "Every project, with how many chats it holds. A project is a folder for chats that belong together, like a spring promotion: its instructions and documents go with every question asked in it. Open goes to its newest chat, Edit changes it, Archive puts it away and Delete removes it; its chats move to Chats.",
    onPage: [
      {
        title: "New project",
        body: "Makes a project: a Name, and Instructions that go with every question in it. Once it is saved, Edit adds its documents.",
        targetSelector: '[data-tour="argus-projects-new"]',
        placement: "left",
      },
      {
        title: "Your projects",
        body: "Each row has Open, Edit, Archive and Delete. An archived project is listed under Archived: out of your chat list and the Project picker, its chats and documents kept. Restore brings it back.",
        targetSelector: '[data-tour="argus-projects-view"]',
        placement: "top",
      },
    ],
    // Self Guided for "Ask ARGUS and Projects" (Help, 31 Oct 2026): fills in a
    // new project and leaves Save to the owner.
    doIt: [
      {
        targetSelector: '[data-tour="argus-projects-new"]',
        advance: "click",
        waitForMs: 8000,
        title: "Make a project",
        body: "Press New project.",
        placement: "left",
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
        body: "Press Save to keep the project, then press Edit on its row to add documents. Or close the window with the × and nothing is kept. Later, Archive on its row puts it away (Restore brings it back), and Delete removes it; its chats move to Chats.",
        placement: "top",
      },
    ],
  },

  // ARGUS → Agents (2026-10-15; one row per role since 31 Oct 2026, SCOPE_ARGUS_NAVIGATION).
  // The Overview, then each role's page: argus_agent_<agent> is the copy of
  // every row of that agent; ARION - Social ("role_arion.social") has its own,
  // with the page's stops and the Self Guided, so the menu-wide tour shows
  // them once. Words read 31 Oct 2026 from pages/argus/ArgusAgentPage.tsx,
  // components/argus/team/RoleBanner.tsx (lib/roleBanner.ts BANNER_WORDS),
  // RoleSchedule.tsx (lib/roleSchedule.ts SCHEDULE_WORDS), RoleSettingsPanel.tsx,
  // RoleChanges.tsx, NeedsYouCard.tsx, knowledge/ArionSetupPanel.tsx,
  // RoleKnowledgeModal.tsx (RoleKnowledgePanel) and ContentPlanPanel.tsx.
  // How it learns your business on every role that reads its Playbook (31 Oct
  // 2026: lib/agentKnowledge.ts PLAYBOOK_READERS, lib/roleBanner.ts offersSetup).
  argus_agents: {
    title: "Agents — who works for you, and what they did",
    body:
      "Each product has an agent, and each agent has roles: one job each. Here is every agent, switched on or not, which of its roles are on, what it did this week and how much of your usage it used. Each role has its own row under Agents, like ARION - Social: open it to choose Off, Ask me first or Automatic.",
  },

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
      "Research answers questions from your own data and the web, with where each answer came from, and drafts work the other agents can take. It works inside AI Projects and Chat: the banner's Open AI Projects and Chat goes there. It never acts on its own. How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  // Settings → ARGUS (2026-10-08) — replaced the argus_coming placeholder.
  argus_settings: {
    title: "ARGUS settings — your agents, your workflows, your usage",
    body:
      "Three places to set ARGUS up. Agents has one page for each agent and its roles; Workflows lists everything that runs for your business; AI and agent usage says how much of this month you have used, what each agent used, and how to add a boost or a bigger plan.",
  },
  // Settings → ARGUS → What ARGUS may do (6 Nov 2026, SCOPE_ARGUS_DOES_IT_2026-11-06, approved
  // mockup tab 6). Words read from src/pages/argus/ArgusPermissionsPage.tsx and src/lib/argusDo.ts.
  // Only a business ARGUS can do work for has the row; the Self Guided never presses Save.
  argus_permissions: {
    title: "What ARGUS may do",
    body:
      "The rules ARGUS follows before it does anything for you: for each kind of work, Always, Ask first or Never. You build the list by answering ARGUS (Always allow ...), and you can change any line here. The defaults are marked; refunds are Never unless you change them yourself. Only an admin can change these.",
    onPage: [
      {
        title: "Kind of work, ARGUS may, Limit",
        body: "Each line is one kind of work: looking at your data to answer, writing drafts, sorting bank lines, sending campaigns, sending invoices and payment reminders, answering inquiries, publishing the website, refunds, and turning on a helper. ARGUS may shows Always, Ask first or Never. Default means nobody has changed it; otherwise it says when it was set and by whom. Looking at your data to answer is always on and can't change.",
        targetSelector: '[data-tour="argus-permissions-table"]',
        placement: "top",
        whenMissing: "This page shows once ARGUS can do work for your business. Press Next.",
      },
      {
        title: "Always needs a limit for anything that goes out",
        body: "Anything that goes out to your customers or moves money can be Always only with its limit in the Limit column: Up to a number of people for a campaign, Up to an amount each for an invoice or a refund, Up to a number a day for payment reminders and inquiry replies. Anything bigger still asks you. Save stays off until the limit is set. Refunds say Only you can change this.",
        targetSelector: '[data-rule="send.campaign"], [data-tour="argus-permissions-table"]',
        placement: "top",
        whenMissing: "This page shows once ARGUS can do work for your business. Press Next.",
      },
      {
        title: "Save",
        body: "Change a line and press Save on it. Saved. means ARGUS follows it from now on. If it can't be saved, the line says why and keeps what you had.",
        targetSelector: '[data-tour="argus-permissions-table"]',
        placement: "top",
        whenMissing: "This page shows once ARGUS can do work for your business. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-rule="send.campaign"] [data-rule-select], [data-tour="argus-permissions-table"]',
        advance: "next",
        waitForMs: 8000,
        title: "Pick what ARGUS may do",
        body: "On Send campaigns, open ARGUS may and look at Always, Ask first and Never. Leave it as it is for this practice, or pick one. Press Next on this tip.",
        placement: "bottom",
        whenMissing: "This page shows once ARGUS can do work for your business. Press Next.",
      },
      {
        targetSelector: '[data-rule="send.campaign"] [data-rule-max], [data-tour="argus-permissions-table"]',
        advance: "next",
        waitForMs: 4000,
        title: "Set the most people",
        body: "With Always, Up to sets the most people a campaign may go to without asking you. Invoices, refunds, payment reminders and inquiry replies have their own Up to. Save stays off until it is set. Press Next on this tip.",
        placement: "bottom",
        whenMissing: "This page shows once ARGUS can do work for your business. Press Next.",
      },
      {
        targetSelector: '[data-rule="money.refund"], [data-tour="argus-permissions-table"]',
        advance: "next",
        waitForMs: 4000,
        title: "Refunds",
        body: "Never, and Only you can change this. ARGUS never refunds anything unless you change this line yourself. This practice saves nothing: press Save on a line only if you want to keep a change. Press Next to finish.",
        placement: "top",
        whenMissing: "This page shows once ARGUS can do work for your business. Press Next.",
      },
    ],
  },
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  argus_automations: {
    title: "Automations — everything that happens by itself",
    body:
      "Every setting that makes something happen on its own, one per feature and grouped by product: review requests after a job, invoice reminders, lifecycle rules. Each row says whether it is on and links to the page where it is set.",
  },
};
