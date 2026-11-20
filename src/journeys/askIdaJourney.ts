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

const PAGE = "/app/services/argus_chat?view=chats";
const NEW_CHAT = "/app/services/argus_chat?view=new";
const PROJECTS = "/app/services/argus_chat?view=projects";
const NEEDS = "/app/services/argus_chat?view=needs";
const PLAN = "/app/services/argus_chat?view=plan";
const PLAN_OFF = "The Strategic Business Plan shows here once the IDA managers are switched on for your business and it has IDA Ultra.";
const FLOW_START = "IDA's card shows here once the interview is started: press Start the interview on the Digital Brand Strategy row, or type Let's do my 2027 business plan in the chat. Press Next.";
export const ASK_IDA_SECTION = "Ask IDA: bubble, panel, full chat";

export const ASK_IDA_STEPS: JourneyStep[] = [
  {
    id: "askida.bubble",
    label: "The Ask IDA bubble",
    sectionLabel: ASK_IDA_SECTION,
    keywords: ["ask ida", "chat bubble", "ask a question", "ask argus", "where is the chat", "open the chat", "amber number on ask ida", "small chat"],
    explain: {
      title: "Ask IDA: the bubble at the bottom right",
      body: "Ask IDA is on every page, in a corner the page keeps clear. The amber number on it counts everything waiting for your OK. Press it and the bigger panel opens on the right; the page narrows beside it, so nothing is covered. Ask where something is or how it works, in your own words, or ask IDA to do something. IDA Basic answers and guides for free; IDA Advanced does the work and uses your AI usage, and IDA asks before it sends, posts or charges anything. On a phone, the Ask IDA tab at the bottom opens the chat as the whole screen, with the same number.",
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
      body: "Ask IDA at the top of the left rail, or Open full chat in the panel, opens the full chat page, the same chat as the bubble and the panel. On the left, + New chat, Search chats, Needs you, your projects and your chats; in the middle, the conversation, where each thing IDA makes is a small document card; on the right, one pane: Documents (what this chat made, each opening right there), How IDA did this, and Hide. On a smaller screen one thing shows at a time.",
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
        body: "Type what you want to know or have done, then press the arrow. The quick asks above the box, like Who owes me money?, send their words. IDA asks before it sends, posts or charges anything.",
        targetSelector: '[data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "Plan and write a month of posts, right here",
        body: "Type Plan my January posts and what the month should cover. Allow once on ARION's card and the plan comes into the chat: Planning January: Blog Posts... done, 15 posts. Social Media... planning now. Then Topics for January: nothing is written yet, each topic with Keep, View (every detail, read-only), Edit and Remove, and how it follows your words. If the plan has your Take series, pick 2 or 3 of ARION's 3 to 5 topics. Write these drafts writes the kept ones: the pieces that need your words come first, and their questions show here one piece at a time; Send my answers and ARION rewrites it in your style. Each finished draft shows here as it will look (the article, or the post per network with its picture, reel or slides), numbered by date, with Approve. Then just say what you want in plain words: Approve 1 and 3, Make the Dec 8 post shorter, Move the Take to December 10, Write my Thanksgiving newsletter. The Plan tab is the same plan, if you want the full view.",
        targetSelector: '[data-tour="ida-content-plan-card"], [data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "Do your business plan, right here",
        body: "Type Let's do my 2027 business plan. IDA answers with one card and the whole job runs in the chat: Discover (12 questions, one at a time, each with Approve, Change or Skip), Where you are, Your goal (Accept this goal or Adjust), Who does what (your cards, IDA's in your products, and Ask IA about this on a Consultant card) and Track. Then Write my 2027 plan from my answers writes a new version of your Strategic Business Plan; your earlier plan is kept as its own version. It comes with IDA Ultra.",
        targetSelector: '[data-tour="ida-strategy-flow-card"], [data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "How IDA did this",
        body: "Where this went: each product IDA sent work to, like SPARK for an email or ARION for a post, with Waiting for your OK, Done or Not done; each line opens that item in its own product. Under it, what IDA looked at, what this chat used and the rules IDA followed. If a request needs a product your business doesn't have, IDA says so plainly and links to that product's plans; nothing is bought in the chat.",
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
        body: "The draft comes back in the chat, and How IDA did this shows ARION under Where this went. Ask for any change in your own words. Nothing is posted until you say yes; then it goes to Social Hub, where you pick when it goes out.",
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
      body: "Needs you, at the top of the full chat's left column (and in the panel), lists everything waiting for your OK in one place: what IDA asked in your chats, your agents' drafts and the workflow sends held for you. The amber number on the bubble counts them. Answer each one here; the chat it came from shows your answer too. The same items are on Home (IDA, this morning) and in Automations > Workflows > Needs you.",
      targetSelector: '[data-tour="ida-needs"], [data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Who it came from",
        body: "All, From your chats, From your agents and From workflows narrow the list. Each card says its product, where it came from and when.",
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
        body: "Press From your chats, then All. Read each card; nothing is sent until you press one of its buttons. This practice leaves them as they are. Press Next.",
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
    keywords: ["strategic business plan", "business plan", "ida business manager", "my plan for next year", "actionable plan", "what do we do next year", "updates to the platforms", "your focus", "focus watch off", "run again", "how it's counted"],
    explain: {
      title: "Strategic Business Plan: the IDA Business Manager's report",
      body: "Strategic Business Plan is pinned first on Ask IDA's left list. It is your IDA Business Manager's report on the whole business for the year: she reads all four strategies (Digital Brand, Growth, Operations and Financial), gives each finding one verdict for the whole business, and turns it into one plan you approve. Her chat sits beside the report. The plan, How it's counted and History are its three buttons; Year picks the plan's year. The plan is built from four strategies, and each starts with a short interview in the chat: Start the interview, or type Let's do my 2027 business plan. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade.",
      targetSelector: '[data-tour="ida-business-plan"], [data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      { title: "Your plan is built from four strategies", body: "The four strategies, each with its own short interview: about 10 to 12 questions, one at a time, in the chat. Start the interview on the Digital Brand Strategy row opens it in the chat beside this page; once started it says Continue, and Open the interview after the plan is written. Growth, Operations and Financial say Comes next: their interviews are not open yet. No plan words are written before your interview. The small link Write it from my data only writes a plan without asking you anything, labeled Written from your data only, before your interview. This box calls no AI.", targetSelector: '[data-tour="sbp-start"]', placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Digital Brand Strategy, from your interview", body: "Once the plan is written from your answers, this box holds that strategy's part: the goal and how to reach it, what you told IDA, the gaps it closes, what's working, your cards under You, IDA's under IDA, in your products, and any Consultant work asked for. Open the strategy opens its full page.", targetSelector: '[data-tour="sbp-part"]', placement: "top", whenMissing: "This box shows once your plan is written from your interview. Press Next." },
      { title: "Where the business stands", body: "Her summary of the year in a few sentences, then the cards and What each kind of job really earns: each kind of job's jobs, price, crew hours, touches to win, days to paid and what it earns for every hour of all the work. Click a kind of job to open its money and hours.", targetSelector: '[data-tour="sbp-stands"]', placement: "bottom", whenMissing: PLAN_OFF },
      { title: "Your actionable plan", body: "Three to five steps, ranked by what each is worth to you, each with why, who does it and how we will know. Approve sends a step to the manager who does it; Skip, with a reason asks why; Change asks her in the chat beside; Undo brings the buttons back; Mark it done closes a step, and a price, discount or spend step asks for your own second yes.", targetSelector: '[data-tour="sbp-steps"]', placement: "top", whenMissing: PLAN_OFF },
      { title: "The four strategies", body: "Each strategy's status (On track, Keep an eye on or Needs attention), its manager, your focus and its quarter, with Open the strategy.", targetSelector: '[data-tour="sbp-strategies"]', placement: "top", whenMissing: PLAN_OFF },
      { title: "One verdict per finding", body: "Every finding has one verdict, set after she reads all four products, and every page shows that same one. Where looking downstream changed a product's own reading, her note sits under the finding and names the products it came from.", targetSelector: '[data-tour="sbp-findings"]', placement: "top", whenMissing: PLAN_OFF },
      { title: "Updates to the platforms", body: "One card per platform, each Was, Now and Why. Approve puts it in that strategy's Adjustments as a new version, marked from your Strategic Business Plan; Change something asks her in the chat; Decline keeps your note.", targetSelector: '[data-tour="sbp-updates"]', placement: "top", whenMissing: PLAN_OFF },
      { title: "Your focus", body: "Focus, Watch or Off for each strategy. Focus: the full strategy, the manager's weekly work and changes proposed. Watch: the report only. Off is only offered for a product you do not have. IDA never picks it for you. On a Business plan, picking Focus while that manager is switched off offers to switch it on; nothing is switched unless you press it.", targetSelector: '[data-tour="sbp-focus"]', placement: "top", whenMissing: PLAN_OFF },
      { title: "Her chat", body: "Talk the plan through here. She can propose an update to any strategy; it shows as an update card on the report for your yes.", targetSelector: '[data-tour="sbp-chat"]', placement: "left", whenMissing: PLAN_OFF },
    ],
    // Self Guided: open the plan, approve one step and skip another with a reason (Undo reverses both), then How it's
    // counted and History. Approving the plan, the updates and the focus are left to you.
    doIt: [
      { targetSelector: '[data-tour="ida-business-plan"]', advance: "click", waitForMs: 6000, title: "Open your plan", body: "Click Strategic Business Plan at the top of Ask IDA's left list.", placement: "right", whenMissing: PLAN_OFF },
      { targetSelector: '[data-tour="sbp-start"]', advance: "next", waitForMs: 8000, title: "The four strategies", body: "Read the box: each strategy starts with a short interview in the chat. Start the interview (or Continue) is on the Digital Brand Strategy row; the others say Comes next. Write it from my data only writes a plan without the interview. This walk does not press them: the walk named Your business plan, in the chat does the interview with you. Click Next.", placement: "bottom", whenMissing: PLAN_OFF },
      { targetSelector: "[data-sbp-step-approve]", advance: "click", waitForMs: 8000, title: "Approve one step", body: "Click Approve on a step you want done. It goes to the manager who does it. Undo takes it back.", placement: "top", whenMissing: "The steps show once IDA has written your plan. Start the interview on the Digital Brand Strategy row, or press Write it from my data only; or press Next." },
      { targetSelector: "[data-sbp-step-skip]", advance: "click", waitForMs: 8000, title: "Skip another", body: "Click Skip, with a reason on a step you do not want.", placement: "top" },
      { targetSelector: "[data-sbp-skip-reason]", advance: "next", waitForMs: 8000, title: "Say why", body: "Pick why: Not for us, Not now, ask me next month, The numbers look wrong or Something else. Click Next.", placement: "top" },
      { targetSelector: "[data-sbp-skip-ok]", advance: "click", title: "Skip it", body: "Click Skip it. IDA keeps your reason; Undo brings the step back.", placement: "top" },
      { targetSelector: '[data-sbp-tab="counted"]', advance: "click", title: "How it's counted", body: "Click How it's counted: your minutes per call, email and visit, how overhead is shared, drive time and Too few to judge, one place read by every report.", placement: "bottom" },
      { targetSelector: '[data-sbp-tab="history"]', advance: "click", title: "History", body: "Click History: your decisions, with your reasons, and this plan's version. Versions of this plan lists every version written, each with its label, like Written from your interview; an earlier plan is never deleted. Click Finish when you are done.", placement: "bottom" },
    ],
  },
  {
    // The interview in the chat (A-SBP-CONSULTANT-FLOW, approved 20 Nov 2026). Digital Brand first; the card is
    // components/ida/StrategyFlow.tsx (data-tour="ida-strategy-flow-card"), drawn in the chat beside the plan page.
    id: "askida.strategy",
    label: "Your business plan, in the chat",
    sectionLabel: ASK_IDA_SECTION,
    route: PLAN,
    keywords: ["let's do my 2027 business plan", "start the interview", "business plan interview", "strategy interview", "digital brand strategy interview", "discover", "where you are", "your goal", "who does what", "track", "approve change skip a question", "why ida asks", "accept this goal", "ask ia about this", "set my check-in", "write my plan from my answers", "write it from my data only"],
    explain: {
      title: "Your business plan, built in the chat like a consultant would",
      body: "Type Let's do my 2027 business plan in Ask IDA, or press Start the interview on the Digital Brand Strategy row. IDA answers in the chat with one card and the whole job runs there, five steps across the top: Discover (12 questions, one at a time), Where you are, Your goal, Who does what and Track. Then Write my 2027 plan from my answers writes a new version of your Strategic Business Plan; your earlier plan is kept as its own version. Digital Brand is first; Growth, Operations and Financial say Comes next.",
      targetSelector: '[data-tour="sbp-start"], [data-tour="ida-business-plan"], [data-tour="rail-ask-ida"]',
      placement: "bottom",
    },
    onPage: [
      { title: "IDA's card in the chat", body: "One card holds the interview. The five steps are across its top, the one you are on in dark, the finished ones with a check. Open the full view opens the same steps on Digital Presence > Insights > Digital Brand Strategy; you never need it to finish the job.", targetSelector: '[data-tour="ida-strategy-flow-card"]', placement: "left", whenMissing: FLOW_START },
      { title: "Discover: 12 questions, one at a time", body: "Each question is one card. All 12 questions under it lists every answer, with Change my answer. When the last card is answered or skipped, one short pass writes Your brief. No AI is used for a card.", targetSelector: '[data-tour="strategy-step-discover"]', placement: "left", whenMissing: FLOW_START },
      { title: "Approve, Change or Skip", body: "The card shows the question, Why IDA asks, What IDA already has (your real numbers, each with a Source link to its screen; a number IDA does not have says Not measured yet) and IDA's draft answer when your data answers it. Approve keeps IDA's draft word for word, and only shows when there is a draft. Change lets you type your own; Save my answer keeps it. Skip means it is never asked again this year.", targetSelector: '[data-tour="strategy-card-decide"]', placement: "left", whenMissing: "The question card shows while a question waits for you. When all 12 are answered or skipped, All 12 questions lists them with Change my answer. Press Next." },
      { title: "Where you are", body: "The headline numbers, In one line, then What's working and Gaps, the top five of each, each with its verdict (On track, Keep an eye on or Needs attention), the details and its Source. Compared with others uses public sources only: search ranking data and AI answers, never another IDA customer's data. What we can't control is said plainly. Open the full report lists every check, its source, and what is Not measured yet. See my goal moves on.", targetSelector: '[data-tour="strategy-step-assess"]', placement: "left", whenMissing: "Where you are is built when all 12 questions are answered or skipped. Press Next." },
      { title: "Your goal, with the math", body: "Website quote requests a quarter. Today's visits and leads are tagged Your data; your goal is tagged You said. Up to three ways to get there: a way that needs 3 times today's number or more says Not realistic in one year, and the realistic one says IDA recommends. Under it, the supporting numbers and What we can't promise. Accept this goal keeps it; Adjust changes your goal only and the math redoes itself. With no number yet, it asks What's your goal: how many website quote requests each quarter? with Set my goal.", targetSelector: '[data-tour="strategy-goal-accept"]', placement: "left", whenMissing: "Your goal is built from your answers, after Where you are. Press Next." },
      { title: "Who does what", body: "Three groups: You, IDA, in your products (each card names the product, like ARION SEO) and Consultant: IA can do this for you. Each card says what it is, Closes: the gap, Know it by: the number, and the time or AI usage. On your cards and IDA's: Approve, Change or Skip; Skip asks why, and the reason is optional. Anything you said you will not do is left out of every card. A strategy on Watch stops at the goal, with Make it a Focus or Keep it on Watch.", targetSelector: '[data-tour="strategy-plan-columns"]', placement: "left", whenMissing: "The cards are built to reach your goal: press Accept this goal first. A strategy on Watch has no cards. Press Next." },
      { title: "Ask IA about this", body: "On a Consultant card, Ask IA about this sends your request to IA. IA sends a quote first; the work is billed by the hour in 15-minute steps, and each card says the rate. Nothing is billed until you approve IA's proposal.", targetSelector: '[data-tour="strategy-consultant-ask"]', placement: "left", whenMissing: "Ask IA about this is on each Consultant card of Who does what. Press Next." },
      { title: "Track", body: "Pick the day of the month IDA checks in, then Set my check-in. Your goal, month by month starts with today's numbers; later months say not measured yet until they are measured. Then Write my 2027 plan from my answers: one words pass writes the plan, and your earlier plan is kept as its own version.", targetSelector: '[data-tour="strategy-track"]', placement: "left", whenMissing: "Track shows once the Who does what cards are decided. Press Next." },
    ],
    // Self Guided: start (or continue) the interview and read each step as it comes. Every Approve, Change, Skip,
    // Accept this goal, Ask IA about this and Write my plan is the owner's own press; this walk only points.
    doIt: [
      { targetSelector: '[data-sbp-start-interview="arion"]', advance: "click", waitForMs: 8000, title: "Start the interview", body: "Click Start the interview on the Digital Brand Strategy row (Continue if you have started). It opens in the chat beside this page. Nothing is written yet.", placement: "bottom", whenMissing: PLAN_OFF },
      { targetSelector: '[data-tour="ida-strategy-flow-card"]', advance: "next", waitForMs: 15000, title: "IDA's card", body: "IDA answers with one card. The five steps are across its top: Discover, Where you are, Your goal, Who does what and Track. Click Next.", placement: "left", whenMissing: FLOW_START },
      { targetSelector: '[data-tour="strategy-card-decide"]', advance: "next", waitForMs: 8000, title: "Answer a question", body: "Read the question, Why IDA asks and What IDA already has. Then press Approve to keep IDA's draft, Change to type your own (Save my answer keeps it), or Skip. The next question comes by itself. Answer as many as you like, then click Next.", placement: "left", whenMissing: "No question is waiting: all 12 are answered or skipped. All 12 questions lists them with Change my answer. Press Next." },
      { targetSelector: '[data-tour="strategy-step-assess"]', advance: "next", waitForMs: 4000, title: "Where you are", body: "Read What's working and Gaps, each with its verdict and its Source, and Compared with others (public sources only). Open the full report lists every check. Press See my goal when you are ready, then click Next.", placement: "left", whenMissing: "Where you are is built when all 12 questions are answered or skipped. Come back to this walk then, or press Next to read on." },
      { targetSelector: '[data-tour="strategy-goal-accept"]', advance: "next", waitForMs: 4000, title: "Your goal", body: "Read the math and the ways to get there. Accept this goal keeps it; Adjust changes your goal only. It is your decision; this walk does not press them. Click Next.", placement: "left", whenMissing: "Your goal shows after Where you are. Press Next." },
      { targetSelector: '[data-tour="strategy-plan-columns"]', advance: "next", waitForMs: 4000, title: "Who does what", body: "Read the three groups: You, IDA, in your products and Consultant. Approve, Change or Skip each of your cards and IDA's; Ask IA about this on a Consultant card asks IA for a quote, and nothing is billed until you approve IA's proposal. Click Next.", placement: "left", whenMissing: "The cards show once you press Accept this goal. Press Next." },
      { targetSelector: '[data-tour="strategy-track"]', advance: "next", waitForMs: 4000, title: "Track, then write the plan", body: "Pick the day IDA checks in and press Set my check-in. Write my 2027 plan from my answers writes the plan when you are ready; your earlier plan is kept as its own version. Click Finish when you are done.", placement: "left", whenMissing: "Track shows once the Who does what cards are decided. Click Finish; open this walk again any time." },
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
