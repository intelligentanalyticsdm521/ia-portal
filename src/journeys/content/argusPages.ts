// argusPages.ts — teaching copy for the ARGUS nav.
//
// Added 2026-09-01. ARGUS had no authored pages. Where a page is genuinely a
// placeholder it SAYS so rather than being given invented teaching copy —
// filler is how a walkthrough loses the reader's trust.
import type { PageContentMap } from "../pageGuide";
import { MANAGER_NAMES } from "../../lib/managerNames";
// 25 Nov 2026: the Integrations stops teach the per-app pages and Reconnect straight to the sign-in only
// when the build has them (the app-pages switch).
import { INTEGRATIONS_APP_PAGES } from "../../config/featureFlags";
import { HUB_HEALTH_STOP } from "./integrationsLater";

export const ARGUS_PAGES: PageContentMap = {
  // The Insights row (its own section since 31 Oct 2026, SCOPE_ARGUS_NAVIGATION); on the Insights BI pages since 11 Nov 2026.
  argus_health: {
    title: "Insights: how the whole business is doing, across your products",
    body:
      "ARGUS Insights fits on one screen, like each product's Insights. The Business Pulse first (one score for the whole business, from the products that have numbers), then the numbers that run across products: total impressions, website visits, leads, new customers and the lead to customer rate.",
    more:
      "Every one is your own: impressions and visits come from ARION, leads and customers from SPARK. A number nothing counts yet (attributed revenue, events, automation runs, connected accounts) says Not enough data yet instead of a made-up line, and a business with no numbers in any product sees what will fill the page. Click any number for its 12-month trend against the months you compare with. Doing well and Focus are the biggest moves either way, each opening What this means in plain words and, for Focus, what to do. Then six charts: Score by product (each product's score; the arrow opens that product's own Insights), Score by area, Biggest changes, Found to paid, Leads by source and Impressions by channel. Trends and Intelligence are the tabs at the top; All reports opens every ARGUS report as a full table.",
    onPage: [
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months and what to compare with. Every change on the page, in the numbers, in Doing well and Focus and in the charts, uses this one comparison.", targetSelector: '[data-tour="insights-slicers"]', placement: "bottom" },
      { title: "The Business Pulse and your numbers", body: "The Business Pulse is out of 100, from the score of every product that has numbers. The numbers after it come from ARION and SPARK. Click any of them for its 12-month trend.", targetSelector: '[data-tour="insights-kpis"]', placement: "bottom" },
      { title: "Doing well and Focus", body: "Across your products, what is moving the right way and what needs you, biggest first. Each opens What this means.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
      { title: "Every product", body: "Score by product shows each product's Score, the same number as its card on Home; the arrow opens that product's own Insights. A product with no score yet (STELLA) is listed under it.", targetSelector: '[data-tour="insights-first-visual"]', placement: "bottom" },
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
      { title: "Each area", body: "Its score, its main number and the next three months projected. Click one to open the area. The cards above it say what each number is: in 3 months is the projection, this month is the latest month.", targetSelector: '[data-tour="insights-first-visual"]', placement: "bottom" },
      { title: "What the models read", body: "What is heading the right way and the wrong way across your products, with what to do about it.", targetSelector: '[data-tour="insights-ida-says"]', placement: "right" },
    ],
  },

  argus_workflows: {
    title: "Workflows: what runs for you, and what needs you",
    body:
      "Each workflow starts with something that happens, a visitor writes in the chat on your website, and runs its steps. Choose Automatic, or Ask me first to check anything before it goes to a customer. Needs you is where those wait, along with chat messages ARGUS couldn't place. How many workflows can be switched on at once depends on your ARGUS plan: 3 on Standard, 10 on Pro and 50 on Business (Pro and Business are also included with any Pro or Business plan on any product). Automations lists every setting on your products that makes something happen on its own, with a link to each.",
  },

  // 11 Nov 2026: AI Projects and Chat left the ARGUS menu; the chats and projects are Ask IDA's full
  // page (approved Ask IDA mockup), taught by journeys/askIdaJourney.ts (askida.page, askida.projects).
  // argus_agents (the Agents Overview) is Settings > IDA > Agents since 11 Nov 2026: ida_agents below.

  argus_agent_arion: {
    // PBP-41 (28 Nov 2026): every role row of this agent showed this same paragraph as its own Tour stop (ten
    // in a row across ARION, SPARK and OLIVER). They have no stop of their own in the Settings Tour now; the
    // stop "Every other role works the same way" (role_arion.social, below) speaks for them. Each role's own
    // page, its How To and its Explain this page keep these words.
    foldInTour: true,
    body:
      `One of ARION's roles: ARION - Social, ARION - Blog, ARION - Reviews or ARION - SEO; ARION - Social Marketing (boosted posts) and ARION - SE Marketing (Google search ads) are coming, and will spend only within the budget you set. The banner card at the top says How it works (Off, Ask me first or Automatic), How it learns your business, and When it writes. Below it are the tabs Needs you, Plan, History, Playbook, Learnings and Settings. Every new role starts off, and set to Ask me first. With IDA Ultra (every Business plan has it), ARION - ${MANAGER_NAMES.arion.name} is first: its page keeps only its switch, its modes and the day and time you pick; its plan is on Digital Presence → Insights → ${MANAGER_NAMES.arion.plan}.`,
  },

  "role_arion.social": {
    body:
      "ARION's social posts, on their own page. The banner card at the top says How it works (Off, Ask me first or Automatic), How it learns your business (Add your process document, Answer a few questions, or Talk it through with IDA, which opens the plan chat in Ask IDA) and When it writes (its schedule, with Schedule and Write now). Below it: Needs you (drafts to approve, edit or skip), Plan (next month's posts), History, Playbook, Learnings and Settings. ARION - Blog works the same way.",
    onPage: [
      {
        title: "How it works",
        body: "Off, Ask me first or Automatic. Ask me first puts everything it writes in Needs you for your yes; Automatic lets it go on its own (where your plan does not include Automatic, it says which plan does). Choosing one is always your own step.",
        targetSelector: '[data-banner-part="how"]',
        placement: "bottom",
      },
      {
        title: "How it learns your business",
        body: "Add your process document (a .md or .txt file, or paste the words) or Answer a few questions. ARION shows Here's what I understood, and nothing is saved until you press Save and switch on. On Social Media, Talk it through with IDA opens the same plan chat as Social Hub's Plan with IDA; the plan it saves is this Playbook (Social Hub > Plan shows it too). Under the buttons: where its Playbook came from.",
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
        body: "Every draft waiting for you, shown as it will look. Approve sends it on, Edit opens it (change the words, change When it goes out, or Tell ARION what to change to have it written again), Skip drops it. The number beside the role in the menu is how many wait. A piece written as you never carries a memory or opinion you did not give: where your own story belongs it says [Your name: add your story here], and Approve waits until you write it or take the line out.",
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
      {
        // PBP-41 (28 Nov 2026): the one stop for the ten role stops that followed (see argus_agent_arion).
        title: "Every other role works the same way",
        body: "Each agent's card on Agents lists its roles: ARION's Blog, Reviews and SEO, SPARK's Bulk Marketing, and OLIVER's Customer Outreach, Scheduling and Virtual Assistant. Each opens a page like this one: the banner card, then Needs you, Plan, History, Playbook, Learnings and Settings. Every new role starts off, set to Ask me first.",
        // Clicked 28 Nov 2026: the whole Agents area is taller than the screen, so no ring showed; one agent's card is lit.
        targetSelector: '[data-ida-agent="arion"], [data-tour="ida-agents"]',
        route: "/app/services/argus_settings?view=ida&tab=agents",
        placement: "top",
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
        body: "Press Needs you. The number beside it is how many drafts are waiting. Each shows as it will look, with Approve, Edit and Skip. In Edit you can change When it goes out or Tell ARION what to change. A line that says [Your name: add your story here] is yours to write: Approve waits until you do or take it out.",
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
    // PBP-41 (28 Nov 2026): every role row of this agent showed this same paragraph as its own Tour stop (ten
    // in a row across ARION, SPARK and OLIVER). They have no stop of their own in the Settings Tour now; the
    // stop "Every other role works the same way" (role_arion.social, below) speaks for them. Each role's own
    // page, its How To and its Explain this page keep these words.
    foldInTour: true,
    body:
      "One of SPARK's roles. Bulk Marketing writes your email and text campaigns; a campaign it writes is a draft until you approve it. Promotions (a landing page, an email and a post for a season) is coming. Boosted posts and Google search ads are ARION's roles (ARION - Social Marketing and ARION - SE Marketing). Each role's page has the banner card (How it works, How it learns your business, When it writes) and the tabs Needs you, Plan, History, Playbook, Learnings and Settings. Learnings shows what SPARK found, like a better Send day, with Approve or Not now. On Bulk Marketing, How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  argus_agent_oliver: {
    // PBP-41 (28 Nov 2026): every role row of this agent showed this same paragraph as its own Tour stop (ten
    // in a row across ARION, SPARK and OLIVER). They have no stop of their own in the Settings Tour now; the
    // stop "Every other role works the same way" (role_arion.social, below) speaks for them. Each role's own
    // page, its How To and its Explain this page keep these words.
    foldInTour: true,
    body:
      "One of OLIVER's roles. Customer Outreach follows up on quotes and invoices and asks for a review once a job is done; Scheduling suggests who takes each job; the Virtual Assistant answers new inquiries. How it works shows the switches OLIVER already uses, so changing one here changes it there. The Playbook tab shows each role's steps; Learnings shows what OLIVER found, with Approve or Not now. On Customer Outreach and the Virtual Assistant, How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  argus_agent_stella: {
    title: "STELLA: coming soon",
    body:
      "STELLA's roles, Accounting and Database Management, are listed so you can see what it will do. Nothing runs yet.",
  },

  argus_agent_argus: {
    body:
      "Research answers questions from your own data and the web, with where each answer came from, and drafts work the other agents can take. It works inside Ask IDA: the banner's Open Ask IDA goes there. It never acts on its own. How it learns your business has Add your process document and Answer a few questions: your words become its Playbook, and you read them before you press Save.",
  },

  // Settings → ARGUS (2026-10-08) — replaced the argus_coming placeholder. 11 Nov 2026: What IDA may
  // do and the agents moved to Settings > IDA; ARGUS keeps its workflows, automations, connections and Insights.
  // 13 Nov 2026 (Brandon): the opt-out row sat under the cards; 14 Nov 2026 it moved to Settings > IDA >
  // How IDA works for you (ida_about below), where he asked for it.
  argus_settings: {
    title: "ARGUS settings: workflows, automations, connections and Insights",
    body:
      "Four places to set ARGUS up. Workflows lists everything that runs for your business; Automations every setting that makes something happen on its own; Connections your outside apps and webhook connections; Insights the health of the whole business. What IDA may do, the agents and IDA Learning are in Settings > IDA.",
    onPage: [
      {
        title: "Four places",
        body: "Workflows, Automations, Connections and Insights each open their own page. What IDA may do, the agents and the IDA Learning switch are in Settings > IDA.",
        targetSelector: '[data-argus-settings-ida]',
        placement: "top",
      },
    ],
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
      "IDA is the AI you talk to; each product is an agent she calls. Settings > IDA has a row for each part: What IDA may do, Agents, How IDA works for you, Usage and limits, and What IDA did, plus Connect your AI where it is switched on. This one lists what each agent may do for IDA, each line Always, Ask first or Never.",
    onPage: [
      {
        title: "The IDA rows",
        body: "What IDA may do, Agents, How IDA works for you, Usage and limits, and What IDA did, plus Connect your AI where it is switched on. Each row is its own page; the agents' jobs are on the Agents page.",
        targetSelector: '[data-subnav-group="settings_ida"]',
        placement: "right",
        whenMissing: "The rows are in the Settings menu on the left, under IDA. Press Next.",
      },
      {
        title: "One list per agent",
        body: "Every product first (answers, drafts, switching on an agent's job), then ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. Each heading says how many things IDA can do there, how many are on Always, and how many are coming. Press a heading to open it.",
        // PBP-32 (28 Nov 2026): it lit the whole list, taller than the screen, so no ring showed. It lights one agent's heading.
        targetSelector: '[data-ida-product-toggle="arion"], [data-ida-product-toggle]',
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
        // PBP-32 (28 Nov 2026): it lit the whole list (no ring on screen). It lights the Limit column's heading.
        targetSelector: '[data-limit-head]',
        placement: "top",
      },
      {
        // PLAN_IDA_WORK 7.6 (16 Nov 2026): the website change card's line, behind IDA_WEBSITE_CHANGES.
        title: "Publish website changes",
        body: "Under ARION, Website: when IDA can change a website built in Website Studio, IDA shows you each change in Ask IDA and waits for your Approve. Ask first (the default) or Never; it is never Always, so nothing goes on your website without your Approve. Until it is on for your business, it says Coming.",
        targetSelector: '[data-rule="website.publish"]',
        placement: "bottom",
        whenMissing: "Open ARION to see the Website lines. Press Next.",
      },
      {
        // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): the consultant column of IdaPermissionsView.tsx.
        title: "When a consultant's IDA works in your business",
        body: "The last column says what happens when your consultant uses their own IDA in your business. The owner approves: it waits for your Approve in Ask IDA, Needs you, whatever the line is set to (adding crew, inviting crew, every send). Done, with the consultant's name on it: it is done and the record says who did it. Never stays Never.",
        targetSelector: '[data-in-client-head]',
        placement: "bottom",
        whenMissing: "Open any agent's list to see the last column. Press Next.",
      },
      {
        // 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): Save your plan, Save your Social plan, Close a month's books.
        title: "Asks you each time",
        body: "Save your plan, Save your Social plan and Close a month's books say Asks you each time. IDA shows you a card and waits for your own press every time; they have no switch and can't be Always.",
        targetSelector: '[data-rule-each-time]',
        placement: "left",
        whenMissing: "Save your plan is under Every product, Agents. Press Next.",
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
      // 17 Nov 2026 (D-ASK-IDA-POST-CATEGORY-MISROUTE): IDA Advanced changes a post's categories and tags on Allow once.
      {
        targetSelector: '[data-rule="website.post_terms"]',
        advance: "next",
        waitForMs: 4000,
        title: "Change a post's categories and tags",
        body: "IDA can move a post to another category or change its tags. It is Ask first by default: she shows you the post before and after and waits for Allow once. Undo puts the old ones back. Press Next on this tip.",
        placement: "bottom",
      },
      // 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): Write and schedule posts is live (Ask first since 16 Nov).
      {
        targetSelector: '[data-rule="arion.social_post"]',
        advance: "next",
        waitForMs: 4000,
        title: "Write and schedule posts",
        body: "IDA writes your social posts and schedules them. It is Ask first by default: approve the week, or each post. Leave it as it is for this practice. Press Next on this tip.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-rule="social.plan_save"]',
        advance: "next",
        waitForMs: 4000,
        title: "Save your Social plan",
        body: "Asks you each time: the Social plan steers every post, so IDA waits for your own press every time she saves it. There is no switch. Press Next on this tip.",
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

  // Settings > IDA > Connect your AI (16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html): its row
  // shows only where Connect your AI is switched on. Words read from src/lib/connectYourAi.ts and
  // src/pages/ida/ConnectYourAiView.tsx. No AI app's name in these words (help-safety): "your AI app".
  // The Self Guided copies nothing and disconnects nothing.
  ida_connect: {
    title: "Connect your AI: use IDA from the AI app you already use",
    // Clicked 28 Nov 2026: where Connect your AI is not switched on for the business its menu row is not there, and the stop said only "isn't visible".
    whenMissing: "Connect your AI is in the Settings menu, under IDA, once it is switched on for your business.",
    body:
      "If you already work in your own AI app, add IDA to it as a connector. Your app can then look at this business and ask IDA to do work, under the same rules as IDA. It only ever sees this one business.",
    more:
      "Every plan can connect; on IDA Basic your app can look things up, and doing work through IDA is IDA Advanced. Anything IDA does for your app follows What IDA may do: set to Ask first, it waits for your OK in Ask IDA, in a chat named for the app, and your phone is told. Your app can never allow its own request. Each time your app asks IDA for something, it uses this business's IDA usage, look-ups included; if your app answers on its own without asking IDA, nothing is used. Disconnect stops it within 15 minutes.",
    onPage: [
      {
        title: "Your connector address",
        body: "Copy this address and paste it into your AI app where it adds a connector. Your app then asks you to sign in to IDA and pick the business; you choose Allow (look and ask to do work), Look only, or Cancel.",
        targetSelector: '[data-tour="connect-ai-address"]',
        placement: "bottom",
      },
      {
        title: "Where each app adds a connector",
        body: "Each card shows the three steps in that AI app's own settings, ending with pasting the address.",
        targetSelector: '[data-tour="connect-ai-apps"]',
        placement: "bottom",
      },
      {
        title: "Connected apps",
        body: "Every app connected to this business: which app, who connected it, whether it can look and do work or only look, when it was connected and last used. Disconnect stops that app within 15 minutes.",
        targetSelector: '[data-tour="connect-ai-connected"]',
        placement: "top",
      },
      {
        title: "What your AI may do",
        body: "Your app follows the same rules as IDA, on What IDA may do: sending invoices, reminders and campaigns waits for your OK unless you set Always with a limit, and refunds never happen.",
        targetSelector: '[data-tour="connect-ai-rules"]',
        placement: "top",
      },
      {
        title: "Who may connect",
        body: "Admins and members by default: anyone in this business can connect their own AI app, and it uses this business's IDA usage. An admin can choose Only admins; that disconnects members' apps within 15 minutes.",
        targetSelector: '[data-tour="connect-ai-policy"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="connect-ai-address"]',
        advance: "next",
        waitForMs: 8000,
        title: "Find your address",
        body: "This is the address your AI app needs. Copy puts it on your clipboard when you are ready to add it in your app. This practice copies nothing: press Next.",
        placement: "bottom",
        whenMissing: "Connect your AI is not switched on for this business yet. Press Next.",
      },
      {
        targetSelector: '[data-tour="connect-ai-connected"]',
        advance: "next",
        waitForMs: 8000,
        title: "Check who is connected",
        body: "Read the list: each app, who connected it and what it can do. Disconnect is here when you want an app gone; this practice disconnects nothing. Press Next.",
        placement: "top",
        whenMissing: "Connect your AI is not switched on for this business yet. Press Next.",
      },
      {
        targetSelector: "a[href='/app/services/argus_settings?view=ida&tab=do']",
        advance: "click",
        waitForMs: 6000,
        title: "The rules your app follows",
        body: "Press What IDA may do in the menu on the left: the same list decides what your AI app may do. A line on Ask first means your app's request waits for your OK in Ask IDA.",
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
        // Clicked 28 Nov 2026: the whole Agents area is taller than the screen, so no ring showed; one agent's card is lit.
        targetSelector: '[data-ida-agent="arion"], [data-tour="ida-agents"]',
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

  // Settings > IDA > Voice (10 Dec 2026, IDA voice phase 2; approved reviews/IDA_VOICE_SIMPLE_CALIBRATION_2026-12-10.md
  // and mockup-ida-voice-step-2026-12-10.html). Words read from src/components/ida/VoiceCalibration.tsx and
  // src/lib/voiceStyle.ts. The Self Guided ranks nothing and pays for nothing: it reads the steps and the results.
  ida_voice: {
    title: "Voice: how IDA writes and what your posts look like",
    body:
      "Six short steps: a few brand and voice questions (each with I'm not sure), then you rank five short samples for social text and blog text, then two look questions for your social posts and blog images: the picture first, then the design around it. Each part takes 2 or 3 topics or rounds and stops once your order is the same twice in a row. Rank 1 (most like you) to 5; ties are fine. Redo this one sends a sample back with a reason, and Not a topic I'd post skips a topic. Each topic and round saves on its own. IDA writes each new draft in one of your top styles; about 2 in 10 try something new and say so, and what you approve, edit or send back moves your order. Mix it up sets how often. Re-run starts again and keeps your answers. Email voice is set in SPARK.",
    onPage: [
      {
        title: "The six steps",
        body: "Interview, Social text, Blog text, Social look, Blog images and Done. A tick shows a step you have finished. We don't blog: skip this turns off both blog steps.",
        targetSelector: '[data-tour="voice-cal"]',
        placement: "top",
      },
      {
        title: "Back and Continue",
        body: "Continue moves to the next step once every topic or round on this one is saved or skipped. Back goes to the step before. Nothing you saved is lost either way.",
        targetSelector: '[data-tour="voice-nav"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="voice-cal"]',
        advance: "next",
        waitForMs: 8000,
        title: "Read where you are",
        body: "The heading says which step you are on and how many there are. On Done you see your top pick for social text, blog text, social look and blog image, Mix it up and Re-run. This practice ranks nothing: press Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="voice-nav"]',
        advance: "next",
        waitForMs: 8000,
        title: "Moving between steps",
        body: "Back and Continue move between the six steps. Continue waits until each topic or round on the step is saved or skipped. Press Next to finish.",
        placement: "top",
      },
    ],
  },

  // Settings > IDA > How IDA works for you (12 Nov 2026: its own row; was a tab).
  ida_about: {
    title: "How IDA works for you: your plan, how she talks, what she sees",
    // PBP-32 (28 Nov 2026): the menu stop's card sat on the card it describes (Settings > IDA stops 21 and 23).
    keepClear: '[data-ida-about]',
    body:
      "Your IDA plan: IDA Basic on every plan (answers, guides and drafts, free) and IDA Advanced (IDA does the work and uses your AI usage). How IDA talks: in your business's voice, from your Brand kit. What IDA can see: every product you have, never bank details or passwords. Under it is the IDA Learning switch.",
    onPage: [
      {
        title: "Your plan and your voice",
        body: "Open AI and agent usage shows your plan and this month's meter. Open Brand kit is where IDA's voice comes from. Talk to IDA (voice) is coming soon.",
        targetSelector: '[data-ida-about]',
        placement: "top",
      },
      {
        title: "IDA Learning",
        body: "IDA uses a specialized AI model which learns your business and industry standards. It is on unless an owner or admin turns it off; opting out means IDA cannot use your business to learn and grow. It never learns from names, emails or phone numbers, and your data is never sold or shared. The line under it says who changed it last and when; Open IDA Learning has the full page.",
        targetSelector: '[data-tour="ida-learning-row"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="ida-learning-row"]',
        advance: "next",
        waitForMs: 8000,
        title: "The IDA Learning switch",
        body: "Switching it saves at once: Off means IDA never uses your business to learn and only the established AI providers write your content; On puts it back. This practice changes nothing: leave the switch as it is and press Finish.",
        placement: "top",
      },
    ],
  },

  // Settings > IDA > Usage and limits (12 Nov 2026: its own row; was a tab).
  ida_usage: {
    title: "Usage and limits: this month's AI usage",
    // PBP-32 (28 Nov 2026): the menu stop's card sat on the card it describes (Settings > IDA stops 21 and 23).
    keepClear: '[data-ida-usage]',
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
        body: "Each row is one piece of work; press it to open what IDA tried, when, the result and the exact error, and for a failure what to do next. Allowed by says why IDA could do it: a line you set to Always, the default, or your yes. Press the Failed chip to see only the work that did not work, or type a date like Nov 6 in Search.",
        targetSelector: '[data-ida-history]',
        placement: "top",
        whenMissing: "Nothing yet: when IDA does work for you, it shows here with what allowed it. Press Next.",
      },
      {
        title: "Find an older one",
        body: "Search looks in what IDA did. What happened set to Failed only shows just the work that did not work. From day and To day pick a day or a stretch. Load older under the list adds the next 50. Clear puts everything back.",
        targetSelector: '[data-ida-history-filter]',
        placement: "bottom",
        whenMissing: "The search and day pickers show once IDA has done some work. Press Next.",
      },
    ],
  },
  // ARGUS > Connections (11 Nov 2026: moved from FORGE's Integrations & Software; the keys are unchanged).
  // 19 Nov 2026: the Integrations hub (approved MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16, screens 1, 2,
  // 3, 6, 8; pages/argus/IntegrationsHubPage.tsx). Tour: the stops below. Self Guided: opens the Connected
  // tab, then Ask for an app, and leaves with Cancel (nothing is sent).
  forge_integrations: {
    title: "Integrations: every app your business uses",
    body:
      "One hub for your outside apps, with three tabs. Browse opens on Your apps (what you have connected, plus Accounting), with a chip for each category and All, and lists each app with its logo: Connected or Open for the ones working today, Not set up yet while IDA finishes an app's approval, and Coming with the quarter for the rest, each with Tell me when it's ready. Connected shows every connection your business has and its health. Requests is where you ask for an app we don't have yet.",
    onPage: [
      {
        title: "Browse, Connected, Requests",
        body: "Browse is the full list. Connected is what your business has connected, with an amber Needs you count when one stopped working. Requests holds the apps you asked for and every Tell me when it's ready you pressed.",
        targetSelector: '[data-tour="integrations-hub-tabs"]',
        placement: "bottom",
        whenMissing: "This page has not finished opening. The tabs sit under the Integrations title.",
      },
      {
        title: "Search and categories",
        body: "Type an app's name or what you need, like payroll, my bank or taxes. Browse opens on Your apps: the apps your business has connected, plus Accounting. Each chip switches to its own pane (All shows every app) and shows how many apps it has. When nothing matches, the page says so and offers Ask for it.",
        targetSelector: '[data-tour="integrations-hub-chips"]',
        placement: "bottom",
        whenMissing: "Open the Browse tab: search and the chips are at the top. Your apps is the first chip.",
      },
      {
        title: "An app's tile",
        body: INTEGRATIONS_APP_PAGES
          ? "Each tile has the app's logo, what it does for you, which products use it, and its state. QuickBooks Online says Not set up yet while IDA finishes its approval with Intuit: Why? explains it and Open shows its page. Google Analytics, Search Console, Bing, Google Business Profile, Stripe and the Lead intake address each open their own page too: what IDA reads and writes, your connection, what needs you, and its settings."
          : "Each tile has the app's logo, what it does for you, which products use it, and its state. QuickBooks Online says Not set up yet while IDA finishes its approval with Intuit: Why? explains it and Open shows its page.",
        targetSelector: '[data-tour="integrations-hub-tile"]',
        placement: "bottom",
        whenMissing: "Open the Browse tab: Your apps opens with Accounting, and QuickBooks Online is the first tile.",
      },
      {
        title: "Payroll",
        body: "Gusto and Import a payroll report open your Payroll page: import your payroll service's report now (any STELLA plan), or connect Gusto once Gusto approves IDA. ADP RUN, Paychex Flex, QuickBooks Payroll, Rippling, OnPay and Square Payroll say Import now, with Tell me when it's ready. Read only: IDA never pays anyone or changes your payroll.",
        targetSelector: '[data-tour="argus-payroll-card"]',
        placement: "top",
        whenMissing: "Click the Payroll chip: the payroll apps are listed together in their own pane.",
      },
      ...(INTEGRATIONS_APP_PAGES ? [HUB_HEALTH_STOP] : []),
      {
        title: "Can't find your app?",
        body: "Press Ask for it, type the app's name and what you would use it for. We tell you when it's ready.",
        targetSelector: '[data-tour="integrations-hub-ask"]',
        placement: "top",
        whenMissing: "Open the Browse tab: the Ask for it line is under the last tile of every pane.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-hub-tab="connected"]',
        advance: "click",
        title: "Open Connected",
        body: "Click Connected to see every connection your business has and its health.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="integrations-hub-strip"]',
        advance: "next",
        waitForMs: 1500,
        title: "Your connections at a glance",
        body: INTEGRATIONS_APP_PAGES
          ? "How many are connected, how many need you, how many wait on IDA, and when IDA last checked. A connection that needs you is amber with the reason in one sentence. Reconnect opens that app's own sign-in straight away, and Use a different account under it lets you sign in as someone else. Click Next."
          : "How many are connected, how many need you, and how many wait on IDA. A connection that needs you is amber with the reason and Reconnect. Click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-hub-tab="requests"]',
        advance: "click",
        title: "Open Requests",
        body: "Click Requests. This is where the apps you asked for are listed.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="integrations-hub-requests"]',
        advance: "next",
        waitForMs: 1500,
        title: "Ask for an app",
        body: "Ask for an app opens a short form: which app, and what you would use it for. You can try it now and leave with Cancel; nothing is sent until you press Send. Click Next to finish.",
        placement: "bottom",
      },
    ],
  },
  // Process-flow phase 3 (2026-10-15).
  flow_custom_steps: {
    title: "Webhook connections: a web address in or out",
    body:
      "Make a connection once and use it in any workflow. Incoming: another system calls the address you get here, and a workflow that starts on it runs for each call. Outgoing: a workflow calls their address with the Call a webhook step, signed so they know it is you. The secret is shown once, when the connection is made.",
    // D-PBP-S6-WEBHOOKCONN (29 Nov 2026): the page's Tour stops and its Self Guided. The practice opens the incoming
    // form and stops before Make the address, which makes a real address; Cancel closes it with nothing made.
    onPage: [
      { title: "Incoming", body: "Another system calls your address. A workflow that starts with A web address receives a call runs for each call. New incoming connection makes one.", targetSelector: '[data-connections="in"]', placement: "bottom", whenMissing: "Webhook connections come with the ARGUS Business plan." },
      { title: "Outgoing", body: "Their web address. A workflow calls it with the step Call a webhook, signed so they know it is you. New outgoing connection adds one.", targetSelector: '[data-connections="out"]', placement: "top", whenMissing: "Webhook connections come with the ARGUS Business plan." },
    ],
    doIt: [
      { targetSelector: '[data-connections-new="in"]', advance: "click", waitForMs: 8000, title: "Make an incoming connection", body: "Press New incoming connection.", placement: "left", whenMissing: "Webhook connections come with the ARGUS Business plan." },
      { targetSelector: '[data-connections-name="in"]', advance: "next", waitForMs: 4000, title: "Name it", body: "Type a name like the system that will call it, for example Typeform sign-ups. Don't press Enter: Enter makes the address. Then press Next.", placement: "bottom" },
      { targetSelector: '[data-connections-make="in"]', advance: "next", waitForMs: 4000, title: "Make the address is your step", body: "Make the address makes a real address and shows its secret once, to copy into the other system. This practice doesn't press it: press Next.", placement: "bottom" },
      { targetSelector: '[data-connections-cancel="in"]', advance: "click", waitForMs: 4000, title: "Close it", body: "Press Cancel. Nothing is made.", placement: "bottom" },
      { targetSelector: '[data-connections="out"]', advance: "next", waitForMs: 4000, title: "Outgoing works the same way", body: "New outgoing connection takes a name and their web address, then Save the address. A workflow reaches it with the Call a webhook step. Press Finish.", placement: "top" },
    ],
  },
  // 12 Nov 2026 (Brandon): SPARK's Webhooks page moved here, beside Webhook connections, with its
  // delivery log as a second tab (pages/argus/ArgusWebhooksPage). SPARK's plan still gates it. Inbound webhooks (other systems sending leads in) joined as a third group the same day.
  spark_webhooks: {
    title: "Webhooks: tell another system when something happens",
    body:
      "One page for your web addresses. Workflow webhook connections opens the connections your workflows use. SPARK events tells another system the moment something happens in SPARK, like a new contact, a new lead or a booked call: Event subscriptions is where you add one, and Deliveries is the log of every message sent, with Retry. Inbound webhooks is the other direction: other systems, like Stripe, Typeform or Zapier, send leads in.",
    onPage: [
      {
        title: "Workflow webhook connections",
        body: "The web addresses your workflows use, in or out. Open Webhook connections to make or change one.",
        targetSelector: '[data-webhooks-group="connections"]',
        placement: "bottom",
        whenMissing: "This page has not finished opening. Workflow webhook connections is the first box.",
      },
      {
        title: "Event subscriptions",
        body: "Press New webhook, give it a name and the web address, and pick what to tell it about. Each one has Use in a flow, Send test, Edit, Turn off and What we sent it. The signing secret shows once, when you make it.",
        targetSelector: '[data-webhooks-tab="subscriptions"]',
        placement: "bottom",
        whenMissing: "SPARK events is not on this page: your SPARK plan does not include webhooks.",
      },
      {
        title: "Deliveries",
        body: "Every message sent, for the last 1, 7 or 30 days: filter by status or event, open a row for what was sent and what came back, and press Retry on one that failed.",
        targetSelector: '[data-webhooks-tab="deliveries"]',
        placement: "bottom",
        whenMissing: "SPARK events is not on this page: your SPARK plan does not include webhooks.",
      },
      {
        title: "Inbound webhooks",
        body: "Other systems send leads and events in. Press New receiver, name it and pick what it does: make or update a contact, start an automation, or only log what arrives. Copy the web address and the signing secret then; the secret shows once. Pause or Activate a receiver, and open one to see its recent events.",
        targetSelector: '[data-webhooks-group="inbound"]',
        placement: "top",
        whenMissing: "Inbound webhooks is not on this page: your SPARK plan does not include it.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-webhooks-tab="deliveries"]',
        advance: "click",
        waitForMs: 8000,
        title: "Open the delivery log",
        body: "Press Deliveries. Pick 30 in Days to see a month; a row that failed has Retry. This practice changes nothing.",
        placement: "bottom",
      },
    ],
  },

  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  argus_automations: {
    title: "Automations: everything that happens by itself",
    body:
      "Every setting that makes something happen on its own, one per feature and grouped by product: lead rules, payment reminders, the customer lifecycle. Each row says what it does and has Open, to the page where it is switched on or off.",
    // D-PBP-S6-AUTOMATIONS (29 Nov 2026): the page's Tour stops and its Self Guided. Nothing is changed on this
    // page, so the practice points at a group and a row and ends; Open on a row is the person's own choice.
    onPage: [
      { title: "Grouped by product", body: "Each product's settings that run on their own, under its name.", targetSelector: "[data-automations-group]", placement: "top" },
      { title: "One row, one setting", body: "What it does, and Open, to the page where it is switched on, off or changed. A row with a lock says which plan it needs.", targetSelector: "[data-automation-knob]", placement: "bottom" },
    ],
    doIt: [
      { targetSelector: "[data-automations-group]", advance: "next", waitForMs: 6000, title: "Find a product", body: "The list is grouped by product, each with its own settings that run on their own. Press Next.", placement: "top" },
      { targetSelector: "[data-automation-knob]", advance: "next", waitForMs: 4000, title: "Open a setting", body: "Each row says what it does. Pressing a row opens the page where that setting is switched on, off or changed; nothing changes here. Press Finish, then open any row you want to change.", placement: "bottom" },
    ],
  },
};
