// askIdaJourney.ts - Ask IDA's walkthrough (Tour and Self Guided), its own group in
// Help after Getting started, as Ask IDA is its own entry at the top of the left rail.
//
// The approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html (Brandon, 11 Nov 2026:
// "This is a fantastic design ... Approved"). Words read 11 Nov 2026 from
// src/lib/askIda.ts, src/lib/idaRouting.ts, src/components/argus/ArgusChatbot.tsx,
// src/components/argus/AskArgusPanel.tsx, src/components/ida/IdaParts.tsx and
// src/pages/argus/AskArgusPage.tsx.
//
//   Section "Ask IDA: bubble, side panel, full page"
//     askida.bubble    the bubble and the small chat (state A); Self Guided opens it
//     askida.panel     Panel: the chat docks on the right, the page narrows beside it (B)
//     askida.page      the full page (C): projects and chats, the conversation, Where this went;
//                      Self Guided "Write your first post" (moved from ARGUS's AI Projects and Chat)
//     askida.projects  Projects: plain folders you make; Self Guided makes one, leaves Save to you
//   Section "Ask IDA to do it" (journeys/argusDoJourney.ts; its step ids are unchanged)
//
// v2 (MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026; words read from the built src/lib/askIda.ts,
// src/components/argus/ArgusChatbot.tsx, AskArgusPanel.tsx, src/components/ida/IdaNeedsYou.tsx,
// IdaWork.tsx and src/pages/argus/AskArgusPage.tsx): the bubble opens the bigger panel (askida.bubble),
// the panel's Recent | Chats | Projects | Needs you and Hide the list (askida.panel), the full chat's
// Search chats, Needs you and the project strip (askida.page), Needs you (askida.needs, new) and How IDA
// did this (askida.work, new).
//
// The Strategic Business Plan (approved 17 Nov 2026, MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17; words read 18 Nov 2026
// from the built src/pages/ida/StrategicBusinessPlanPage.tsx and src/lib/businessPlan.ts): askida.plan, Ask IDA >
// Strategic Business Plan, pinned first on the left list (behind VITE_IDA_MANAGERS: until it is on, the stops say so).
//
// The strategy consultant flow (A-SBP-CONSULTANT-FLOW, approved 20 Nov 2026, MOCKUP_STRATEGY_CONSULTANT_FLOW_2026-11-20;
// words read 20 Nov 2026 from src/components/ida/StrategyFlow.tsx, src/lib/strategyFlow.ts FLOW_WORDS and
// src/lib/businessPlan.ts START_WORDS): askida.plan gains the start box (sbp-start) and the part written from the
// interview (sbp-part); askida.strategy (new) is the interview in the chat, one card at a time.
//
// The old step ids (argus.argus_chat_new, argus.argus_chat_chats, argus.argus_chat_projects)
// went with the ARGUS menu's AI Projects and Chat rows; help/topics.ts LEGACY points them here.
import type { Journey, JourneyStep } from "./types";
import { PLATFORM_BLUE } from "../config/productTheme";
import { ARGUS_DO_STEPS } from "./argusDoJourney";
import { SBP_TABS } from "../config/featureFlags";
import { SBP_PAGE_FLOW_START, SBP_PAGE_PLAN, SBP_PAGE_STRATEGY } from "./content/sbpPageTutorials";

const PAGE = "/app/services/argus_chat?view=chats";
const NEW_CHAT = "/app/services/argus_chat?view=new";
const PROJECTS = "/app/services/argus_chat?view=projects";
const NEEDS = "/app/services/argus_chat?view=needs";
const DOCUMENTS = "/app/services/argus_chat?view=documents";
const PLAN = "/app/services/argus_chat?view=plan";
const PLAN_OFF = "The Strategic Business Plan shows here once the IDA managers are switched on for your business and it has IDA Ultra.";
const FLOW_START = !SBP_TABS ? SBP_PAGE_FLOW_START : "The interview shows here once it is open: on your Strategic Business Plan pick a strategy, open its Strategy tab and press the interview button, or type Let's do my 2027 business plan in the chat. Press Next.";
export const ASK_IDA_SECTION = "Ask IDA: bubble, panel, full chat";

export const ASK_IDA_STEPS: JourneyStep[] = [
  {
    id: "askida.bubble",
    label: "The Ask IDA bubble",
    sectionLabel: ASK_IDA_SECTION,
    keywords: ["ask ida", "chat bubble", "ask a question", "ask argus", "where is the chat", "open the chat", "amber number on ask ida", "small chat"],
    explain: {
      title: "Ask IDA: the bubble at the bottom right",
      body: "Ask IDA is on every page, in a corner the page keeps clear. The amber number on it counts everything waiting for your OK. Press it and the bigger panel opens on the right; the page narrows beside it, so nothing is covered. Ask where something is or how it works, in your own words, or ask IDA to do something. IDA Basic answers and guides for free; IDA Advanced does the work and uses your AI usage, and IDA asks before it sends, posts or changes anything. On a phone, the Ask IDA tab at the bottom opens the chat as the whole screen, with the same number.",
      targetSelector: '[data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "The panel's top",
        body: "Its dark top says Ask IDA and the name of the chat that is open. Open full chat opens the full chat page with the same chat; Close puts the panel away and the bubble comes back. Each answer says where IDA sent the work, like IDA asked OLIVER, in that product's color. If you would rather have a small chat above the bubble first, turn on Open a small chat first in Settings > IDA > How IDA works for you.",
        targetSelector: '[data-tour="ask-argus-panel"], [data-tour="ask-argus-bubble"]',
        placement: "left",
        whenMissing: "Press the Ask IDA bubble at the bottom right to open the panel. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="ask-argus-bubble"]',
        advance: "click",
        title: "Open Ask IDA",
        body: "Press Ask IDA at the bottom right.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ask-argus-panel"]',
        advance: "next",
        waitForMs: 3000,
        title: "Ask it anything",
        body: "Type a question, like how do I create an email campaign, and press the arrow (or Enter). Your first question starts a new chat. Press Next when you have read the answer.",
        placement: "left",
      },
    ],
  },
  {
    id: "askida.panel",
    label: "The bigger panel",
    sectionLabel: ASK_IDA_SECTION,
    keywords: ["ask ida panel", "side panel", "bigger panel", "dock the chat", "see my chats", "chat beside the page", "recent chats", "hide the list"],
    explain: {
      title: "The bigger panel: the chat, recent chats and projects",
      body: "The panel sits on the right and the page narrows beside it, so you can keep working. Under its top, Recent, Chats, Projects and Needs you switch what it lists: Recent shows two projects and your three newest chats (All chats opens the full chat page), Chats every chat, Projects every project with its chats, and Needs you everything waiting for your OK. + New chat starts another. Hide the list gives the chat the full height; Show the list brings it back. On a phone the chat is the whole screen and Chats at its top left opens the list.",
      targetSelector: '[data-tour="ask-argus-panel"], [data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "Recent, Chats, Projects, Needs you",
        body: "Click a chat to open it here. Click a project to open its newest chat; under Projects, + New chat here starts a chat in that project, and + New project makes a new folder. Under Needs you, each thing waiting has its quick answers, like Allow once or Send them, and Review opens it.",
        targetSelector: '[data-tour="ida-panel-lists"], [data-tour="ask-argus-panel"]',
        placement: "left",
        whenMissing: "Open Ask IDA with the bubble at the bottom right to see the lists. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="ask-argus-bubble"]',
        advance: "click",
        waitForMs: 4000,
        title: "Open Ask IDA",
        body: "Press Ask IDA at the bottom right.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ida-panel-lists"], [data-tour="ask-argus-panel"]',
        advance: "next",
        waitForMs: 6000,
        title: "Switch the list",
        body: "Press Chats, then Projects, then Needs you, to see what each lists. Press Hide the list, then Show the list. Press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ida-full-chat"], [data-tour="ask-argus-panel"]',
        advance: "next",
        waitForMs: 4000,
        title: "Open full chat, or Close",
        body: "Open full chat at the top opens the full chat page with this chat. Close puts the panel away and the bubble comes back. Press Finish when you're done.",
        placement: "left",
      },
    ],
  },
  {
    id: "askida.page",
    label: "The full chat page",
    sectionLabel: ASK_IDA_SECTION,
    route: PAGE,
    keywords: ["ask ida full page", "full chat page", "open full chat", "all my chats", "search chats", "find a chat", "which product did the work", "ai assistant", "ai projects and chat", "argus ai", "project strip"],
    explain: {
      title: "Ask IDA's full page",
      body: "Ask IDA at the top of the left rail, or Open full chat in the panel, opens the full chat page, the same chat as the bubble and the panel. On the left, + New chat, Search chats, Needs you, your projects and your chats; in the middle, the conversation, where each thing IDA makes is a small document card; on the right, one pane: Documents (what this chat made, each opening right there; Hide approved and sent leaves only what still needs you, Show all brings the rest back), How IDA did this, and Hide. On a smaller screen one thing shows at a time.",
      targetSelector: '[data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Search chats",
        body: "Type a few words to find a chat by its name or by what was asked in it. It searches your own chats on this device, so it uses no AI usage.",
        targetSelector: '[data-tour="ida-search"], [data-tour="argus-chats"]',
        placement: "right",
      },
      {
        title: "Your chats and projects",
        body: "+ New chat starts a chat. Projects are folders you make for chats that belong together; click one to see Chats in it. Other chats are the rest, newest first. Archived chats and the chats of an archived project are not listed. In a project's chat, the line under its name shows the project's Instructions, Documents and Pinned things, with Edit the project.",
        targetSelector: '[data-tour="argus-chats"]',
        placement: "right",
      },
      {
        title: "Ask here",
        body: "Type what you want to know or have done, then press the arrow. The quick asks above the box, like Who owes me money?, send their words. IDA asks before it sends, posts or changes anything.",
        targetSelector: '[data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "Plan and write a month of posts, right here",
        body: "Type Plan my January posts and what the month should cover. Allow once on ARION's card and the plan comes into the chat: Planning January: Blog Posts... done, 15 posts. Social Media... planning now. Then Topics for January: nothing is written yet, each topic with Keep, View (every detail, read-only), Edit and Remove, and how it follows your words. If the plan has your Take series, pick 2 or 3 of ARION's 3 to 5 topics. Write these drafts writes the kept ones: the pieces that need your words come first, and each shows here one piece at a time: the first draft in full to read (the places for your own words are highlighted), a box for your notes on it, then its questions. Send my notes and answers and ARION rewrites it with both, in your style (a Take ends with its Take section); then the next piece shows. Each finished draft shows here as it will look (the article, or the post per network with its picture, reel or slides), numbered by date, with Approve. Then just say what you want in plain words: Approve 1 and 3, Make the Dec 8 post shorter, Move the Take to December 10, Write my Thanksgiving newsletter. The Plan tab is the same plan, if you want the full view.",
        targetSelector: '[data-tour="ida-content-plan-card"], [data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "Do your business plan, right here",
        body: "Type Let's do my 2027 business plan. Your Strategic Business Plan opens on Work on it with IDA, and the whole job runs there, inside the plan, as a conversation: 12 short questions, one at a time (type your answer; the buttons are example answers, and Skip leaves one out), your brief as a document, where you stand and a realistic goal, then the plan one step at a time with the actual text IDA wrote (Use it, Change it or Skip), your check-in day, and Write my 2027 plan. Your earlier plan is kept as its own version. It comes with IDA Ultra.",
        targetSelector: '[data-tour="ida-plan-interview"], [data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "How IDA did this",
        body: "Where this went: each product IDA sent work to, like SPARK for an email or ARION for a post, with Waiting for your OK, Waiting for your answer, Started, Done or Not done; each line opens that item in its own product. Under it, what IDA looked at, what this chat used and the rules IDA followed. If a request needs a product your business doesn't have, IDA says so plainly and links to that product's plans; nothing is bought in the chat.",
        targetSelector: '[data-tour="ida-routing"]',
        placement: "left",
      },
      {
        title: "Panel",
        body: "Panel at the top of the chat goes back to the page you were on with this chat docked beside it.",
        targetSelector: '[data-tour="ida-shrink"]',
        placement: "bottom",
      },
    ],
    // Self Guided: "Write your first post" (Brandon 1 Nov 2026: the agent walkthrough includes writing
    // your first post). The owner types and sends it; nothing is posted until they say yes.
    doIt: [
      {
        targetSelector: '[data-tour="argus-new-chat"]',
        advance: "click",
        waitForMs: 6000,
        title: "Write your first post: start a chat",
        body: "Press + New chat. This is where you ask IDA for work, like a social post or a blog article.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="argus-do-message"], [data-tour="argus-message"]',
        advance: "input",
        waitForMs: 6000,
        title: "Say what you want written",
        body: "Type it in your own words, for example: Write a Thanksgiving holiday social post for my business with a fun fact about the holiday. Holiday posts follow your rule: a fun fact or statistic about the holiday, or a personal post.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="argus-do-send"], [data-tour="argus-send"]',
        advance: "click",
        waitForMs: 4000,
        title: "Send it",
        body: "Press the arrow. IDA sends it to ARION, which writes the draft from your business's Playbook. This uses your IDA Advanced usage.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="ida-routing"], [data-tour="argus-do-message"], [data-tour="argus-message"]',
        advance: "next",
        waitForMs: 4000,
        title: "Read it, change it, then say yes",
        body: "The draft comes back in the chat, and How IDA did this shows ARION under Where this went. Ask for any change in your own words. A post you ask for in the chat is not put on your plan on its own: the card says Not on your plan yet, with a button Put it on and the next free day. Press it when you want it there, or name a day when you ask. Nothing is posted until you say yes, and approving still asks for a time.",
        placement: "left",
      },
    ],
  },
  {
    id: "askida.needs",
    label: "Needs you",
    sectionLabel: ASK_IDA_SECTION,
    route: NEEDS,
    keywords: ["needs you", "waiting for my ok", "approvals", "what is waiting for me", "approve", "held emails", "drafts to approve", "amber number"],
    explain: {
      title: "Needs you: everything waiting for your OK",
      body: "Needs you, at the top of the full chat's left column (and in the panel), lists everything waiting for your OK in one place: what IDA asked in your chats, your agents' drafts and the workflow sends held for you. The amber number on the bubble counts them. Answer each one here; the chat it came from shows your answer too. The same items are on Home (IDA, this morning) and in Automations & Integrations > Workflows > Needs you.",
      targetSelector: '[data-tour="ida-needs"], [data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Who it came from",
        body: "One row narrows the list. Held only shows the drafts a check held. Product and Type are dropdowns (From too, when items come from more than one place), and each choice says how many it would show. Your picks show as tags under the bar: click a tag's × to remove it, or Clear filters. On a phone, Filters opens the dropdowns. Each card says its product, where it came from and when.",
        targetSelector: '[data-ida-needs-filters], [data-tour="ida-needs"]',
        placement: "bottom",
      },
      {
        title: "Answer it here",
        body: "A chat's request has Allow once, Always allow (when it can), Change something and No, and Open the chat. An agent's draft has Review and approve, which opens it where you approve or change it. A workflow's held emails have Send them and Don't send. Back to the chat at the top goes back to your chat.",
        targetSelector: '[data-ida-needs="page"], [data-tour="ida-needs"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="ida-needs"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Needs you",
        body: "Press Needs you on the left.",
        placement: "right",
      },
      {
        targetSelector: '[data-ida-needs-filters], [data-ida-needs="page"]',
        advance: "next",
        waitForMs: 6000,
        title: "Read what is waiting",
        body: "Press Held only, then press it again. Read each card; nothing is sent until you press one of its buttons. This practice leaves them as they are. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-ida-back-to-chat], [data-ida-needs="page"]',
        advance: "next",
        waitForMs: 4000,
        title: "Back to the chat",
        body: "Back to the chat at the top goes back to your chat. Press Finish when you're done.",
        placement: "left",
      },
    ],
  },
  {
    id: "askida.documents",
    label: "Documents",
    sectionLabel: ASK_IDA_SECTION,
    route: DOCUMENTS,
    keywords: ["documents", "find a document", "preview a document", "my posts", "blog posts written", "search documents", "first drafts", "where is my article"],
    explain: {
      title: "Documents: every piece IDA and ARION wrote, in one list",
      body: "Documents, under Needs you in the full chat's left column, lists every blog and social piece written for you, from every chat and your plan, newest first. Search documents finds one by its title, kind or where it stands. Preview opens it in full in the Documents panel on the right. Each card says where the piece stands in words (Written, waiting for your yes; Approved, goes out Dec 21). A written piece waiting for your yes has Approve beside Preview; nothing goes out until you press it. Hide approved and sent names each piece it hides, and Show all brings them back.",
      targetSelector: '[data-tour="ida-documents"], [data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Search documents",
        body: "Type a word from a title or a status (snow, waiting for your yes) and the list narrows.",
        targetSelector: '[data-ida-documents-search], [data-tour="ida-documents"]',
        placement: "bottom",
      },
      {
        title: "Preview",
        body: "Preview opens the piece in the Documents panel on the right, with Back and Next through the list. All documents brings the list back. The same Preview is on each plan row (Settings > IDA > Agents > ARION > Plan).",
        targetSelector: '[data-doc-preview], [data-tour="ida-documents"]',
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="ida-documents"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Documents",
        body: "Press Documents on the left.",
        placement: "right",
      },
      {
        targetSelector: '[data-ida-documents-search], [data-ida-documents]',
        advance: "next",
        waitForMs: 6000,
        title: "Find a piece",
        body: "Type a word from a title in Search documents, then press Preview on one. It opens on the right; nothing is approved by reading it. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-ida-documents-back], [data-ida-documents]',
        advance: "next",
        waitForMs: 4000,
        title: "Back to the chat",
        body: "Back to the chat goes back to your chat. Press Finish when you're done.",
        placement: "left",
      },
    ],
  },
  {
    id: "askida.work",
    label: "How IDA did this",
    sectionLabel: ASK_IDA_SECTION,
    route: PAGE,
    keywords: ["how ida did this", "show work", "looked at", "what did ida read", "what did it cost", "what did this chat use", "rules ida followed", "where this went", "why did it ask me"],
    explain: {
      title: "How IDA did this: IDA shows its work",
      body: "In the pane on the right of the full chat, press How IDA did this (the second button, beside Documents). It answers what IDA did, what it read and why it asked you. Where this went: each product IDA sent work to, with where it stands. What IDA looked at: each page, report or list IDA read, with Open. Rules IDA followed: the What IDA may do lines this chat touched, with a link to Settings > IDA. Each answer that read something also says Looked at, with Show work to open the list under it.",
      targetSelector: '[data-tour="ida-routing"], [data-pane-tab="how"], [data-tour="ida-pane"], [data-tour="ida-pane-show"]',
      placement: "left",
    },
    onPage: [
      {
        title: "Documents: what this chat made",
        body: "Documents is the pane's first button. It lists everything this chat made: drafts, a newsletter, your brief, your plan. Press one and it opens right there, with All documents, Back and Next. Hide closes the pane; Documents at the top of the chat brings it back.",
        targetSelector: '[data-pane-tab="docs"], [data-tour="ida-pane"], [data-tour="ida-pane-show"]',
        placement: "left",
      },
      {
        title: "Show work on an answer",
        body: "Under an answer, Looked at says what IDA read. Show work opens the list, each with Open; Hide work closes it. On a phone, Show work opens its own screen with Back.",
        targetSelector: '[data-ida-looked], [data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-pane-tab="docs"], [data-tour="ida-pane"], [data-tour="ida-pane-show"]',
        advance: "next",
        waitForMs: 6000,
        title: "Open a document",
        body: "Open a chat where IDA made something. Under Documents on the right, press a document: it opens right there. Back and Next step through them; All documents returns to the list. Press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-pane-tab="how"], [data-tour="ida-pane"], [data-tour="ida-pane-show"]',
        advance: "next",
        waitForMs: 6000,
        title: "Read How IDA did this",
        body: "Press How IDA did this, the second button of the pane, then read its three parts: Where this went, What IDA looked at and Rules IDA followed. Press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-ida-show-work], [data-tour="ida-routing"]',
        advance: "next",
        waitForMs: 4000,
        title: "Show work",
        body: "Press Show work under an answer to see what it read, then Hide work. Press Finish when you're done.",
        placement: "top",
      },
    ],
  },
  {
    id: "askida.plan",
    label: "Strategic Business Plan",
    sectionLabel: ASK_IDA_SECTION,
    route: PLAN,
    ...(SBP_TABS ? {
    keywords: ["strategic business plan", "business plan", "ida business manager", "my plan for next year", "actionable plan", "what do we do next year", "updates to the platforms", "your focus", "focus watch off", "run again", "how it's counted", "plan tabs", "90 days", "forecast", "budget", "monthly review", "needs you", "plan pdf", "where you stand"],
    // THE PLAN AS PLAN PILLS + SEVEN TABS (approved by Brandon 7 Dec 2026; pages/ida/PlanTabsPage.tsx; mockup
    // walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07). One screen for the whole-business plan and the four strategies.
    explain: {
      title: "Strategic Business Plan: every plan on one screen",
      body: "Strategic Business Plan is pinned first on Ask IDA's left list. It is one screen for all five plans. The pills across the top pick the plan: Whole business, Digital Brand, Growth, Operations and Financial, the ones on Focus first and the ones on Watch dimmed. Under them are the same seven tabs on every plan, in the order of the document your consultant hands you: Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review. Each tab fits one screen; the small pills inside a tab switch its parts. Needs you, Ask IDA and PDF sit in the header, one press from any tab. Each product's Insights also has a Strategy row, and it opens this same screen with that plan picked.",
      targetSelector: '[data-tour="ida-business-plan"], [data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      { title: "Pick the plan", body: "Whole business is the IDA Business Manager's plan for the year. Digital Brand, Growth, Operations and Financial are the four strategies it is built from. Focus plans come first; a Watch plan is dimmed: its manager reads it every month and raises a flag only if something moves. Set to Focus on a Watch plan switches it.", targetSelector: '[data-tour="pt-pills"]', placement: "bottom", whenMissing: PLAN_OFF },
      { title: "The same seven tabs", body: "Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review, on every plan. On a phone the row slides sideways. The tab you are on stays when you pick another plan.", targetSelector: '[data-tour="pt-tabs"]', placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Summary: the verdict", body: "One sentence that says how this plan is doing, with its status. On Whole business it is where the business stands and the one focus; on a strategy it is that manager's verdict and your goal.", targetSelector: '[data-tour="pt-verdict"]', placement: "bottom", whenMissing: PLAN_OFF },
      { title: "The headline numbers", body: "The plan in a few numbers, each with the number before. They are the same numbers every time, read from your own data.", targetSelector: '[data-tour="report-headlines"]', placement: "bottom", whenMissing: "The numbers show once IDA has read your business for this plan. Press Next." },
      { title: "The top moves", body: "The three things to do next. See initiative opens that step in the Strategy tab. The pills above switch the Summary's parts: The four strategies, and Going well and needs improving (the top five each; a row opens Where you stand at that finding).", targetSelector: '[data-tour="pt-moves"]', placement: "top", whenMissing: PLAN_OFF },
      { title: "Where you stand", body: "One area at a time. Each chart is borrowed from Insights, so the plan and the app always show the same number; under it is where it comes from, with a link that opens it. Working / not lists every finding with its verdict (On track, Keep an eye on or Needs attention: one verdict per finding, the same on every page). Not read this run, at the foot, says what IDA could not read.", targetSelector: '[data-tour="pt-stand-subs"]', route: `${PLAN}&tab=stand`, placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Strategy", body: "On Whole business: Your actionable plan, one ranked step at a time (Approve, Skip with a reason, Change, Mark it done, Undo), Your focus, Changes and History. On a strategy: The plan with each initiative (What, Who, Expected, See its tasks, Change it with IDA), Your goal, Who does what, and Changes: each change is Was, Now and Why with Approve, Change something and Decline.", targetSelector: '[data-tour="pt-strategy-seg"]', route: `${PLAN}&tab=strategy`, placement: "bottom", whenMissing: PLAN_OFF },
      { title: "90 days", body: "The tasks for the month. Each one's status comes from your plan's own records: Waiting on you, Scheduled, Live or Done. Scheduled means no record proves more yet; a task is never marked Done by hand. Do it opens the exact screen. The month buttons and Rest of the year pick the month.", targetSelector: '[data-tour="pt-tasks"]', route: `${PLAN}&tab=days`, placement: "top", whenMissing: PLAN_OFF },
      { title: "Forecast", body: "The measured line is from Insights. No change holds the last three months flat. With the plan is a straight line to your goal, drawn only when the plan has a goal for that measure. The pills pick the measure.", targetSelector: '[data-tour="pt-forecast"]', route: `${PLAN}&tab=forecast`, placement: "top", whenMissing: PLAN_OFF },
      { title: "Budget", body: "Only what is stored: the Growth Strategy's budget, channels and lines, and consultant work you asked for, which says to price until you say yes to a quote. Whole business adds every plan into one total.", targetSelector: '[data-tour="pt-budget"]', route: `${PLAN}&tab=budget`, placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Monthly review", body: "On a strategy: the month's forecast beside what Insights measured, what happened, what we changed and next month's focus; Check-ins and Track hold your check-in day and any change waiting for your yes. On Whole business: one review covering every plan.", targetSelector: '[data-tour="pt-review"]', route: `${PLAN}&tab=review`, placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Needs you", body: "Everything waiting on you, from every plan and every tab, in one list. Each item says where it came from. Approve is the same yes as on its tab; Open where takes you there; Not now takes it off the list for this visit.", targetSelector: '[data-tour="pt-needs"]', route: PLAN, placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Ask IDA", body: "Ask IDA opens beside the plan (a sheet on a phone). It reads the plan and the tab you are on, and the questions under Reading start from them. A strategy's interview also runs here.", targetSelector: '[data-tour="pt-ida"]', placement: "bottom", whenMissing: PLAN_OFF },
      { title: "PDF, and More", body: "PDF opens the client document for the plan you are on: the same seven tabs with your agency's logo; choose Save as PDF in the print window. More holds Run again (writes all five reports again), How it's counted (a side panel from any tab) and the old plan page.", targetSelector: '[data-tour="pt-more"], [data-tour="pt-pdf"]', placement: "bottom", whenMissing: PLAN_OFF },
    ],
    // Self Guided: open the plan, pick a plan, walk the seven tabs, open Needs you and How it's counted. Approving the
    // plan, a step, a change and the focus are left to you.
    doIt: [
      { targetSelector: '[data-tour="ida-business-plan"]', advance: "click", waitForMs: 6000, title: "Open your plan", body: "Click Strategic Business Plan at the top of Ask IDA's left list.", placement: "right", whenMissing: PLAN_OFF },
      { targetSelector: '[data-tour="pt-verdict"]', advance: "next", waitForMs: 10000, title: "Where we stand", body: "Read the sentence and the short lines under it: how the business is doing, the one focus, and why. Click Next.", placement: "bottom", whenMissing: PLAN_OFF },
      { targetSelector: '[data-plan-pill="arion"]', advance: "click", waitForMs: 8000, title: "Pick a plan", body: "Click Digital Brand in the row of plan pills. The same seven tabs now show that strategy.", placement: "bottom", whenMissing: PLAN_OFF },
      { targetSelector: '[data-seven-tab="stand"]', advance: "click", waitForMs: 8000, title: "Where you stand", body: "Click Where you stand.", placement: "bottom" },
      { targetSelector: '[data-sub="wl"]', advance: "click", waitForMs: 8000, title: "Working / not", body: "The pills switch the area; each chart says which Insights view it is from. Click Working / not to see every finding with its verdict.", placement: "bottom" },
      { targetSelector: '[data-seven-tab="strategy"]', advance: "click", waitForMs: 8000, title: "Strategy", body: "Click Strategy: the goal and each initiative. Click an initiative to open it; See its tasks goes to 90 days.", placement: "bottom" },
      { targetSelector: '[data-seven-tab="days"]', advance: "click", waitForMs: 8000, title: "90 days", body: "Click 90 days.", placement: "bottom" },
      { targetSelector: '[data-tour="pt-tasks"]', advance: "next", waitForMs: 8000, title: "Your tasks", body: "Each task shows who does it, a Do it link to the exact screen, and its status from your plan's records. Click Next.", placement: "top" },
      { targetSelector: '[data-seven-tab="forecast"]', advance: "click", waitForMs: 8000, title: "Forecast", body: "Click Forecast: measured, No change and, where the plan has a goal, With the plan.", placement: "bottom" },
      { targetSelector: '[data-seven-tab="budget"]', advance: "click", waitForMs: 8000, title: "Budget", body: "Click Budget: what is planned to be spent, and what is still to price.", placement: "bottom" },
      { targetSelector: '[data-seven-tab="review"]', advance: "click", waitForMs: 8000, title: "Monthly review", body: "Click Monthly review: forecast beside actual for the month, and your check-ins.", placement: "bottom" },
      { targetSelector: "[data-plan-needs]", advance: "click", waitForMs: 8000, title: "Needs you", body: "Click Needs you. The list covers every plan; this walk does not press Approve.", placement: "bottom" },
      { targetSelector: '[data-panel-close="needs"]', advance: "click", waitForMs: 8000, title: "Close the list", body: "Each item says where it came from; Open where takes you there. Click Close.", placement: "left" },
      { targetSelector: "[data-plan-more]", advance: "click", waitForMs: 8000, title: "More", body: "Click More.", placement: "bottom" },
      { targetSelector: "[data-plan-counted]", advance: "click", title: "How it's counted", body: "Click How it's counted: your minutes per call, email and visit, how overhead is shared and Too few to judge, one place read by every report. Close it and click Finish when you are done.", placement: "left" },
    ],
    } : SBP_PAGE_PLAN),
  },
  {
    // The interview INSIDE THE PLAN (approved mockup walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html v6, 22 Nov 2026;
    // Brandon: "it also started a digital brand chat instead of keeping it inside the business plan"): Ask IDA >
    // Strategic Business Plan > Work on it with IDA (components/ida/PlanWork.tsx: the four strategies with their status,
    // the five steps, the You're on line; the right pane's What's happening). The conversation is components/ida/PlanInterview.tsx
    // (data-tour="ida-plan-interview"); its documents open in the right pane (data-tour="ida-pane").
    id: "askida.strategy",
    label: "Work on your plan with IDA",
    sectionLabel: ASK_IDA_SECTION,
    route: PLAN,
    keywords: ["let's do my 2027 business plan", "start the interview", "continue in chat", "business plan interview", "strategy interview", "digital brand strategy interview", "work on it with ida", "is anything running", "am i done with my plan", "what's happening", "step 2 of 5", "which strategy am i on", "answer a question", "skip a question", "right now line", "my brief", "write my brief", "where you are", "your goal", "use it change it skip", "ask ia about this", "check-in day", "write my 2027 plan", "write it from my data only", "documents pane"],
    explain: SBP_TABS ? {
      title: "Work on your plan with IDA, like a consultant would",
      body: "Open your Strategic Business Plan, pick a strategy's pill, open its Strategy tab and press Start the interview (or Continue, or Open the interview), or type Let's do my 2027 business plan in Ask IDA. The interview opens in the Ask IDA panel beside your plan, never as a separate chat in your list. The line under Ask IDA names the strategy you are in; the plan's tabs beside it show where it stands. The conversation is in the middle: short questions, one at a time; your brief as a document; where you stand and a realistic goal; then the plan one step at a time, each showing the actual text IDA wrote; your check-in day; and Write my 2027 plan. On the right, Documents holds the brief, Where you are today and the plan, and What's happening says what is waiting on you, running or done. Digital Brand is first, then Growth (your revenue goal), Operations (8 questions, a margin goal in percent) and Financial (9 questions, books first, a profit goal in dollars). If your books are missing invoices, IDA says she can't write the Financial plan yet: Open Ledger > Transactions, then Read my books again.",
      targetSelector: '[data-tour="pt-ida-panel"], [data-tour="sbp-work-head"], [data-tour="pt-pills"], [data-tour="ida-business-plan"], [data-tour="rail-ask-ida"]',
      placement: "bottom",
    } : SBP_PAGE_STRATEGY.explain,
    onPage: [
      { title: "Where you are, at the top", body: "The four strategies each say where they are: not started, step 2 of 5, or done. Press one to work on it. Under them are the five steps of the one you are in, with a check on the ones that are done, and one line: where you are, like You're on: Discover, question 2 of 12, and whether anything is running.", targetSelector: '[data-tour="sbp-work-head"]', placement: "bottom", whenMissing: FLOW_START },
      { title: "IDA's question", body: "IDA asks one question at a time; the small line under it starts with Right now: and gives your real numbers, or says why IDA asks.", targetSelector: '[data-tour="ida-plan-interview"], [data-tour="argus-do-chat"]', placement: "left", whenMissing: FLOW_START },
      { title: "Answer by typing", body: "Type your answer in the box and send it, like any reply. The buttons under the question are example answers: a tap puts the words in the box for you to change. Skip, the last one, leaves the question out for this year. To ask IDA something instead, type a question; nothing is saved.", targetSelector: '[data-interview-chips], [data-tour="argus-do-message"]', placement: "top", whenMissing: "The example answers show while a question waits for you. Press Next." },
      { title: "Your brief is a document", body: "After question 12 IDA writes your brief from your answers and shows it as a card in the chat. Open shows it in the pane on the right (the whole screen on a phone), its parts as tabs, with Download. Looks right goes on.", targetSelector: '[data-interview-brief], [data-tour="ida-pane"], [data-tour="ida-pane-show"]', placement: "left", whenMissing: "Your brief shows after question 12. If IDA could not write it, Write my brief writes it from your saved answers. Press Next." },
      { title: "Where you are, and your goal", body: "IDA says where you stand in one line with a few numbers; See all checks opens the report. Then a realistic goal: press the Use button, or type a different number. Show me the math opens the numbers behind it.", targetSelector: '[data-interview-stage="goal"], [data-interview-where], [data-tour="ida-plan-interview"]', placement: "left", whenMissing: "Where you are and your goal come after your brief. Press Next." },
      { title: "The plan, one step at a time", body: "Each step is one message. Where IDA can write the thing itself, the message shows the actual text: Use it, Change it (say what to change in the box and IDA writes it again) or Skip. A step that is yours says I'll do it; a consultant's step has Ask IDA about this, or your agency's name when an agency runs your account. Nothing is posted, sent or switched on without your yes.", targetSelector: '[data-interview-stage="card"], [data-tour="ida-plan-interview"]', placement: "left", whenMissing: "The plan steps come once you have a goal. A strategy on Watch offers Make it a Focus first. Press Next." },
      { title: "Operations and Financial: your goal", body: "In Operations the goal is a margin in percent: of every 100 dollars you bill, how many dollars should be left after crew pay and job costs. Press Use 40% or type another like 45%. In Financial the goal is a profit in dollars. Financial asks about your books first; while invoices billed in OLIVER are missing from them, IDA says I can't write your Financial plan yet, with Read my books again and Open Ledger > Transactions.", targetSelector: '[data-interview-stage="goal"], [data-interview-stage="blocked"], [data-tour="ida-plan-interview"]', placement: "left", whenMissing: "This shows in Operations and Financial once you reach the goal. Press Next." },
      { title: "You said, Your data shows", body: "At your check-in step IDA puts You said beside Your data shows. When an answer and your numbers disagree she shows one change at a time: Yes, change it or Keep what I said. She never changes your plan without your yes, and your answer is kept either way. This is the same in all four strategies.", targetSelector: '[data-interview-stage="check"], [data-interview-compare], [data-tour="ida-plan-interview"]', placement: "left", whenMissing: "This shows at your check-in step when an answer and your data disagree. Press Next." },
      { title: "Documents", body: "The pane on the right lists what this strategy made: your brief, Where you are today, and your plan once it is written. Press one to open it; Back and Next step through them, All documents returns to the list, Hide closes the pane.", targetSelector: '[data-pane-tab="docs"], [data-tour="ida-pane"], [data-tour="ida-pane-show"]', placement: "left", whenMissing: FLOW_START },
      { title: "What's happening", body: "The pane's second tab. Each thing is Waiting on you, Running (in which product, and since when), Done, or Not started yet with the reason. A draft plan runs nothing: its steps start once you approve your plan, and then only while that product's manager is switched on. After this, at the bottom, says what comes next.", targetSelector: '[data-pane-tab="prog"], [data-plan-open-happening], [data-tour="ida-pane"]', placement: "left", whenMissing: FLOW_START },
    ],
    // Self Guided: open the interview's chat and read each part as it comes. Every answer, Use it, Skip, Write my brief
    // and Write my plan is the owner's own press; this walk only points.
    doIt: [
      ...(SBP_TABS ? ([
      { targetSelector: '[data-seven-tab="strategy"]', advance: "click", waitForMs: 8000, title: "Open Strategy", body: "Pick a strategy's pill first if you are on Whole business, then click the Strategy tab.", placement: "bottom", whenMissing: PLAN_OFF },
      { targetSelector: "[data-sbp-start-interview], [data-sbp-work]", advance: "click", waitForMs: 8000, title: "Open the interview", body: "Click Start the interview, Continue the interview or Open the interview. It opens in the Ask IDA panel beside your plan. Nothing is sent or written by opening it.", placement: "bottom", whenMissing: "Pick a strategy's pill (Digital Brand, Growth, Operations or Financial) and open its Strategy tab: the interview button is at the top. Press Next." },
      { targetSelector: '[data-tour="pt-ida-panel"], [data-tour="sbp-work-head"]', advance: "next", waitForMs: 15000, title: "Where you are", body: "The line under Ask IDA names the strategy this interview is for. To switch, pick another plan's pill and open its interview. Click Next.", placement: "left", whenMissing: FLOW_START },
      ] as NonNullable<JourneyStep["doIt"]>) : SBP_PAGE_STRATEGY.firstSteps),
      { targetSelector: '[data-tour="ida-plan-interview"]', advance: "next", waitForMs: 15000, title: "IDA's message", body: "This is the one thing waiting for you: a question, your brief, your goal or a plan step. Everything before it is above, with your answers. Click Next.", placement: "left", whenMissing: FLOW_START },
      { targetSelector: '[data-tour="argus-do-message"]', advance: "next", waitForMs: 8000, title: "Answer here", body: "Type your answer and send it, or tap an example under the question to start from its words. Skip leaves a question out. Answer as many as you like, then click Next.", placement: "top" },
      { targetSelector: '[data-tour="ida-plan-interview"]', advance: "next", waitForMs: 6000, title: "After the questions", body: "When all the questions are answered, IDA shows your brief as a document card (Open, then Looks right), then where you stand and a goal to use or change, then the plan one step at a time: Use it, Change it or Skip on each. Each press is yours; this walk does not press them. Click Next.", placement: "left", whenMissing: FLOW_START },
      { targetSelector: '[data-interview-stage="goal"], [data-interview-stage="blocked"], [data-tour="ida-plan-interview"]', advance: "next", waitForMs: 6000, title: "Operations and Financial: goal and books", body: "Operations asks for a margin goal in percent (Use 40% or type your own); Financial asks for a profit goal in dollars, and stops with I can't write your Financial plan yet while invoices are missing from your books. Read my books again checks again; Open Ledger > Transactions is where you post them. Open either from its button at the top, or type Let's do my Operations Strategy for 2027. This walk does not press them. Click Next.", placement: "left", whenMissing: FLOW_START },
      { targetSelector: '[data-interview-stage="check"], [data-interview-compare], [data-tour="ida-plan-interview"]', advance: "next", waitForMs: 6000, title: "You said, Your data shows", body: "At the check-in step IDA shows You said beside Your data shows. When they disagree she offers one change at a time: Yes, change it or Keep what I said. Nothing changes without your yes. Click Next.", placement: "left", whenMissing: FLOW_START },
      { targetSelector: '[data-pane-tab="docs"], [data-tour="ida-pane"], [data-tour="ida-pane-show"]', advance: "next", waitForMs: 6000, title: "Your documents", body: "Your brief, Where you are today and your plan show here as they are made. Press one to open it; its parts are tabs, and Download keeps a copy. Click Next.", placement: "left" },
      { targetSelector: '[data-pane-tab="prog"], [data-plan-open-happening]', advance: "click", waitForMs: 6000, title: "What's happening", body: "Click What's happening: what is waiting on you, what is running and in which product, what is done, and what comes after this. Click Finish when you are done; open this walk again any time.", placement: "left" },
    ],
  },
  {
    id: "askida.projects",
    label: "Projects",
    sectionLabel: ASK_IDA_SECTION,
    route: PROJECTS,
    keywords: ["make a project", "new project", "project folder", "archive a project", "archive a chat", "restore a chat", "archived chats", "project documents", "where are my documents in a project"],
    explain: {
      title: "Projects: folders you make",
      body: "A project is a plain folder for chats that belong together, like Winter snow routes. You make it yourself; none are made for you. Its instructions and documents, if you add any, go with every question asked in it. + New project on the left makes one; Edit, archive or delete projects opens the list, where Archive puts a project away with its chats (out of your chat list; Restore brings them back) and Delete removes the project (its chats stay, under Other chats). One chat can be archived on its own too: the box icon at the top of the open chat.",
      targetSelector: '[data-tour="argus-new-project"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Your projects",
        body: "Each row has Open, Edit, Archive and Delete. An archived project is listed under Archived: it and its chats are out of your chat list and the Project picker, its chats and documents kept.",
        targetSelector: '[data-tour="argus-projects-view"]',
        placement: "top",
      },
      {
        title: "Archived chats",
        body: "A chat you archive on its own waits here under Archived chats, with Open, Restore and Delete. Restore puts it back in your chat list; Delete removes it for good.",
        targetSelector: '[data-tour="argus-archived-chats"], [data-tour="argus-projects-view"]',
        placement: "top",
      },
      {
        title: "Move a chat into a project",
        body: "At the top of an open chat, pick a project in the Project box, or No project to take it out.",
        targetSelector: 'select[aria-label="Project"], [data-tour="argus-projects-view"]',
        placement: "bottom",
      },
    ],
    // Self Guided: fills in a new project and leaves Save to the owner.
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
        body: "Type a name for the work it holds, like Spring promo. Then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="argus-project-instructions"]',
        advance: "input",
        waitForMs: 4000,
        title: "Tell it how to work (if you like)",
        body: "Instructions are optional, up to 2,000 characters. They go with every question in this project, like: Keep it friendly. Mention the spring discount. Then press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="argus-project-documents"]',
        advance: "next",
        waitForMs: 4000,
        title: "Documents",
        body: "Once the project is saved, Add a document takes a PDF, a Word document (.docx), or a text, Markdown or CSV file, up to 10 MB. IDA reads them whenever you work in this project: the first 20,000 characters of each and 60,000 across them, so split a long one into parts.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="argus-project-save"]',
        advance: "next",
        waitForMs: 4000,
        title: "Save, or close",
        body: "Press Save to keep the project. Or close the window with the × and nothing is kept.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="argus-chat-archive"], [data-tour="argus-chats"]',
        advance: "next",
        waitForMs: 4000,
        title: "Archive a chat you are done with",
        body: "At the top of an open chat, the box icon archives it: it leaves your chat list and waits under Archived chats (Edit, archive or delete projects, or the Archived chats link on the left), where Restore brings it back. The trash can deletes a chat for good.",
        placement: "bottom",
      },
    ],
  },
];

export const ASK_IDA_JOURNEY: Journey = {
  product: "ida",
  productLabel: "Ask IDA",
  // The chat's dark (IDA Midnight on the IDA address, IA Core Blue on IA's), the color its rail group takes in Help.
  accent: PLATFORM_BLUE,
  tourId: "journey_ask_ida_tour_v1",
  interactiveId: "journey_ask_ida_interactive_v1",
  tourTitle: "Ask IDA: Tour",
  interactiveTitle: "Ask IDA: Self Guided",
  oneLiner: "The bubble, the bigger panel, the full chat, Needs you, how IDA did it, projects, and asking IDA to do it",
  steps: [...ASK_IDA_STEPS, ...ARGUS_DO_STEPS],
};
