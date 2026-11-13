// argusPages.ts — teaching copy for the ARGUS nav.
//
// Added 2026-09-01. ARGUS had no authored pages. Where a page is genuinely a
// placeholder it SAYS so rather than being given invented teaching copy —
// filler is how a walkthrough loses the reader's trust.
import type { PageContentMap } from "../pageGuide";

export const ARGUS_PAGES: PageContentMap = {
  // The Insights row (its own section since 31 Oct 2026, SCOPE_ARGUS_NAVIGATION); on the Insights BI pages since 11 Nov 2026.
  argus_health: {
    title: "Insights: how the whole business is doing, across your products",
    body:
      "ARGUS Insights fits on one screen, like each product's Insights. The Business Pulse first (one score for the whole business, from the products that have numbers), then the numbers that run across products: total impressions, website visits, leads, new customers and the lead to customer rate. Every one is your own: impressions and visits come from ARION, leads and customers from SPARK. A number nothing counts yet (attributed revenue, events, automation runs, connected accounts) says Not enough data yet instead of a made-up line, and a business with no numbers in any product sees what will fill the page. Click any number for its 12-month trend against the months you compare with. Doing well and Focus are the biggest moves either way, each opening What this means in plain words and, for Focus, what to do. Then six charts: Score by product (each product's score; the arrow opens that product's own Insights), Score by area, Biggest changes, Found to paid, Leads by source and Impressions by channel. Trends and Intelligence are the tabs at the top; All reports opens every ARGUS report as a full table.",
    onPage: [
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months and what to compare with. Every change on the page, in the numbers, in Doing well and Focus and in the charts, uses this one comparison.", targetSelector: '[data-tour="insights-slicers"]', placement: "bottom" },
      { title: "The Business Pulse and your numbers", body: "The Business Pulse is out of 100, from the score of every product that has numbers. The numbers after it come from ARION and SPARK. Click any of them for its 12-month trend.", targetSelector: '[data-tour="insights-kpis"]', placement: "bottom" },
      { title: "Doing well and Focus", body: "Across your products, what is moving the right way and what needs you, biggest first. Each opens What this means.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
      { title: "Every product", body: "Score by product shows each product's score; the arrow opens that product's own Insights. A product with no score yet (STELLA) is listed under it.", targetSelector: '[data-tour="insights-first-visual"]', placement: "bottom" },
      { title: "All reports", body: "Every ARGUS report as a full table: search, sort, filter and export.", targetSelector: '[data-tour="insights-all-reports"]', placement: "left" },
    ],
    // Self Guided for "Insights basics" (Help): look and open only.
    doIt: [
      {
        targetSelector: '[data-tour="insights-kpis"]',
        advance: "next",
        waitForMs: 8000,
        title: "Your Business Pulse",
        body: "The Business Pulse is out of 100. Click a number after it, Website Visits for example, for its trend over the year; close it with the X, then click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-first-visual"]',
        advance: "next",
        waitForMs: 8000,
        title: "Each product's score",
        body: "Score by product: the lowest product is the one to look at first. Its arrow opens that product's Insights.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-ida-says"]',
        advance: "next",
        waitForMs: 8000,
        title: "Doing well and Focus",
        body: "Click any item for what it means; on a Focus item, What to do gives a small change to try and a bigger rethink. Click Finish.",
        placement: "right",
      },
    ],
  },

  argus_trends: {
    title: "ARGUS Trends: how each cross-product area is moving",
    body:
      "One screen: each area's score and main number over 12 months (Cross-Platform Performance, Customer Journey, and Automation & Data Health), Doing well and Focus for them, Score by area and Biggest changes. Click an area's chart to open it. Cross-Platform Performance shows each product's score and each product's areas, and each area opens on that product's own Insights; a product with no numbers yet shows as not connected. Customer Journey is built from ARION's and SPARK's own numbers. Automation & Data Health says Not enough data yet: nothing counts events, automation runs or connected accounts month by month yet.",
    onPage: [
      { title: "Each area", body: "One small chart per area: its score and its main number over 12 months. Click one to open the area.", targetSelector: '[data-tour="insights-first-visual"]', placement: "bottom" },
      { title: "Doing well and Focus", body: "Across the ARGUS Trends areas, the biggest moves either way, in the comparison picked at the top.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
    ],
  },

  argus_cross_platform: {
    title: "ARGUS Intelligence: where the whole business is heading",
    body:
      "The modeled view, in the same one-screen shape: Revenue Journey and Platform Connectivity & Data Quality, each with its history and the next three months projected (the likely range shaded), what is heading the right way and the wrong way, and the months that were unusual. A projection is a reading of your last 12 months, not a promise.",
    onPage: [
      { title: "Each area", body: "Its score, its main number and the next three months projected. Click one to open the area.", targetSelector: '[data-tour="insights-first-visual"]', placement: "bottom" },
      { title: "What the models read", body: "What is heading the right way and the wrong way across your products, with what to do about it.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
    ],
  },

  argus_workflows: {
    title: "Workflows — what runs for you, and what needs you",
    body:
      "Each workflow starts with something that happens — a visitor writes in the chat on your website — and runs its steps. Choose Automatic, or Ask me first to check anything before it goes to a customer. Needs you is where those wait, along with chat messages ARGUS couldn't place. Automations lists every setting on your products that makes something happen on its own, with a link to each.",
  },

  // 11 Nov 2026: AI Projects and Chat left the ARGUS menu; the chats and projects are Ask IDA's full
  // page (approved Ask IDA mockup), taught by journeys/askIdaJourney.ts (askida.page, askida.projects).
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
      "Research answers questions from your own data and the web, with where each answer came from, and drafts work the other agents can take. It works inside Ask IDA: the banner's Open Ask IDA goes there. It never acts on its own. How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  // Settings → ARGUS (2026-10-08) — replaced the argus_coming placeholder.
  // 13 Nov 2026 (Brandon): the opt-out row under the cards (pages/argus/ArgusSettingsPage.tsx LearningRow,
  // help how-ida-learns). The Self Guided shows the box and never ticks it.
  argus_settings: {
    title: "ARGUS settings — your agents, your workflows, your usage",
    body:
      "Three places to set ARGUS up. Agents has one page for each agent and its roles; Workflows lists everything that runs for your business; AI and agent usage says how much of this month you have used, what each agent used, and how to add a boost or a bigger plan. Under them is the box Opt out: don't use my data to make IDA smarter.",
    onPage: [
      {
        title: "How IDA learns",
        body: "IDA learns from what happens in your business, using the ID each customer already has, never their names, emails or phone numbers. Your data is never sold or shared. Everyone is in the learning across businesses unless they tick Opt out: don't use my data to make IDA smarter. IDA still learns your own business, only for you. The line under it says who changed it last and when.",
        targetSelector: '[data-tour="ida-learning-row"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="ida-learning-row"]',
        advance: "next",
        waitForMs: 8000,
        title: "The opt-out box",
        body: "Ticking the box saves at once and keeps your data out of what IDA learns across businesses (it still learns your own business, only for you); unticking it puts you back in. This practice changes nothing: leave the box as it is and press Next to finish.",
        placement: "top",
      },
    ],
  },
  // Settings → ARGUS → What ARGUS may do (6 Nov 2026, SCOPE_ARGUS_DOES_IT_2026-11-06, approved
  // mockup tab 6). Words read from src/pages/argus/ArgusPermissionsPage.tsx and src/lib/argusDo.ts.
  // Only a business ARGUS can do work for has the row; the Self Guided never presses Save.
  argus_permissions: {
    title: "What IDA may do",
    body:
      "The rules IDA follows before it does anything for you: for each kind of work, Always, Ask first or Never. You build the list by answering IDA (Always allow ...), and you can change any line here. The defaults are marked; refunds are Never unless you change them yourself. Only an admin can change these.",
    onPage: [
      {
        title: "Kind of work, IDA may, Limit",
        body: "Each line is one kind of work: looking at your data to answer, writing drafts, sorting bank lines, sending campaigns, sending invoices and payment reminders, answering inquiries, publishing the website, refunds, and turning on a helper. IDA may shows Always, Ask first or Never. Default means nobody has changed it; otherwise it says when it was set and by whom. Looking at your data to answer is always on and can't change.",
        targetSelector: '[data-tour="argus-permissions-table"]',
        placement: "top",
        whenMissing: "This page shows once IDA can do work for your business. Press Next.",
      },
      {
        title: "Always needs a limit for anything that goes out",
        body: "Anything that goes out to your customers or moves money can be Always only with its limit in the Limit column: Up to a number of people for a campaign, Up to an amount each for an invoice or a refund, Up to a number a day for payment reminders and inquiry replies. Anything bigger still asks you. Save stays off until the limit is set. Refunds say Only you can change this.",
        targetSelector: '[data-rule="send.campaign"], [data-tour="argus-permissions-table"]',
        placement: "top",
        whenMissing: "This page shows once IDA can do work for your business. Press Next.",
      },
      {
        title: "Save",
        body: "Change a line and press Save on it. Saved. means IDA follows it from now on. If it can't be saved, the line says why and keeps what you had.",
        targetSelector: '[data-tour="argus-permissions-table"]',
        placement: "top",
        whenMissing: "This page shows once IDA can do work for your business. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-rule="send.campaign"] [data-rule-select], [data-tour="argus-permissions-table"]',
        advance: "next",
        waitForMs: 8000,
        title: "Pick what IDA may do",
        body: "On Send campaigns, open IDA may and look at Always, Ask first and Never. Leave it as it is for this practice, or pick one. Press Next on this tip.",
        placement: "bottom",
        whenMissing: "This page shows once IDA can do work for your business. Press Next.",
      },
      {
        targetSelector: '[data-rule="send.campaign"] [data-rule-max], [data-tour="argus-permissions-table"]',
        advance: "next",
        waitForMs: 4000,
        title: "Set the most people",
        body: "With Always, Up to sets the most people a campaign may go to without asking you. Invoices, refunds, payment reminders and inquiry replies have their own Up to. Save stays off until it is set. Press Next on this tip.",
        placement: "bottom",
        whenMissing: "This page shows once IDA can do work for your business. Press Next.",
      },
      {
        targetSelector: '[data-rule="money.refund"], [data-tour="argus-permissions-table"]',
        advance: "next",
        waitForMs: 4000,
        title: "Refunds",
        body: "Never, and Only you can change this. IDA never refunds anything unless you change this line yourself. This practice saves nothing: press Save on a line only if you want to keep a change. Press Next to finish.",
        placement: "top",
        whenMissing: "This page shows once IDA can do work for your business. Press Next.",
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
