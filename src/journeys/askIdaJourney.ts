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
// The old step ids (argus.argus_chat_new, argus.argus_chat_chats, argus.argus_chat_projects)
// went with the ARGUS menu's AI Projects and Chat rows; help/topics.ts LEGACY points them here.
import type { Journey, JourneyStep } from "./types";
import { PLATFORM_BLUE } from "../config/productTheme";
import { ARGUS_DO_STEPS } from "./argusDoJourney";

const PAGE = "/app/services/argus_chat?view=chats";
const NEW_CHAT = "/app/services/argus_chat?view=new";
const PROJECTS = "/app/services/argus_chat?view=projects";
export const ASK_IDA_SECTION = "Ask IDA: bubble, side panel, full page";

export const ASK_IDA_STEPS: JourneyStep[] = [
  {
    id: "askida.bubble",
    label: "The Ask IDA bubble",
    sectionLabel: ASK_IDA_SECTION,
    keywords: ["ask ida", "chat bubble", "ask a question", "ask argus", "where is the chat", "open the chat"],
    explain: {
      title: "Ask IDA: the bubble at the bottom right",
      body: "Ask IDA is on every page, in a corner the page keeps clear. Press it and a small chat opens above it. Ask where something is or how it works, in your own words, or ask IDA to do something. IDA Basic answers and guides for free; IDA Advanced does the work and uses your AI usage, and IDA asks before it sends, posts or charges anything. Press the bubble again to close the small chat. On a phone the chat opens as the whole screen.",
      targetSelector: '[data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "The small chat",
        body: "Its dark top says Ask IDA, with three buttons: Panel docks the chat on the right, Full page opens the full chat page, and Close puts it away. Each answer says where IDA sent the work, like IDA asked OLIVER, in that product's color.",
        targetSelector: '[data-tour="ask-argus-panel"], [data-tour="ask-argus-bubble"]',
        placement: "left",
        whenMissing: "Press the Ask IDA bubble at the bottom right to open the small chat. Press Next.",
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
    label: "The side panel",
    sectionLabel: ASK_IDA_SECTION,
    keywords: ["ask ida panel", "side panel", "dock the chat", "see my chats", "chat beside the page"],
    explain: {
      title: "Panel: see a bit more",
      body: "Press Panel at the top of the small chat. The same chat docks on the right and the page narrows beside it, so nothing is covered and you can keep working. At the top, This chat, Chats and Projects switch what the panel lists: This chat shows your projects and recent chats, Chats every chat, Projects every project with its chats. + New chat starts another. Full page opens the full chat page; Close puts the chat back in the bubble. On a phone the panel takes the whole screen.",
      targetSelector: '[data-tour="ida-panel-button"], [data-tour="ask-argus-panel"], [data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    onPage: [
      {
        title: "This chat, Chats, Projects",
        body: "Click a chat to open it here. Click a project to open its newest chat; under Projects, + New chat here starts a chat in that project, and + New project makes a new folder.",
        targetSelector: '[data-tour="ida-panel-lists"], [data-tour="ask-argus-panel"]',
        placement: "left",
        whenMissing: "Open Ask IDA and press Panel to see the lists. Press Next.",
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
        targetSelector: '[data-tour="ida-panel-button"]',
        advance: "click",
        waitForMs: 6000,
        title: "Dock it",
        body: "Press Panel. The chat moves to the right side and the page narrows beside it.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ida-panel-lists"], [data-tour="ask-argus-panel"]',
        advance: "next",
        waitForMs: 4000,
        title: "Switch the list",
        body: "Press Chats, then Projects, to see what each lists. Press Close at the top to put the chat back in the bubble. Press Finish when you're done.",
        placement: "left",
      },
    ],
  },
  {
    id: "askida.page",
    label: "The full chat page",
    sectionLabel: ASK_IDA_SECTION,
    route: PAGE,
    keywords: ["ask ida full page", "full chat page", "all my chats", "where this went", "which product did the work", "ai assistant", "ai projects and chat", "argus ai"],
    explain: {
      title: "Ask IDA's full page",
      body: "Ask IDA at the top of the left rail opens the full chat page, the same chat as the bubble and the panel. On the left, + New chat, your projects and your chats; in the middle, the conversation; on the right, Where this went: IDA, then each product it sent part of your request to, in that product's color, with where it stands. On a smaller screen the three parts stack.",
      targetSelector: '[data-tour="rail-ask-ida"]',
      placement: "right",
    },
    onPage: [
      {
        title: "Your chats and projects",
        body: "+ New chat starts a chat. Projects are folders you make for chats that belong together; click one to see Chats in it. Other chats are the rest, newest first. Archived chats and the chats of an archived project are not listed.",
        targetSelector: '[data-tour="argus-chats"]',
        placement: "right",
      },
      {
        title: "Ask here",
        body: "Type what you want to know or have done, then press the arrow. The quick asks above the box, like Who owes me money?, send their words. IDA asks before it sends, posts or charges anything. The line under the box says how much of this month's IDA Advanced usage is used.",
        targetSelector: '[data-tour="argus-do-message"], [data-tour="argus-message"]',
        placement: "top",
      },
      {
        title: "Where this went",
        body: "Each product IDA sent work to, like SPARK for an email or ARION for a post, with Waiting for your OK, Done or Not done. Each line opens that item in its own product. If a request needs a product your business doesn't have, IDA says so plainly and links to that product's plans; nothing is bought in the chat.",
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
        body: "The draft comes back in the chat, and Where this went shows ARION. Ask for any change in your own words. Nothing is posted until you say yes; then it goes to Social Hub, where you pick when it goes out.",
        placement: "left",
      },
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
  oneLiner: "The bubble, the side panel, the full page, projects, and asking IDA to do it",
  steps: [...ASK_IDA_STEPS, ...ARGUS_DO_STEPS],
};
