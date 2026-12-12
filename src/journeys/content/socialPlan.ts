// journeys/content/socialPlan.ts: Gate B for "IDA runs your social media" (approved by Brandon
// 16 Nov 2026: "yeah that mockup looks great ... But yes this is approved." =
// walks/MOCKUP_IDA_RUNS_YOUR_SOCIALS_2026-11-16, all 13 Recommended answers).
// The Tour explains the whole path, from the plan chat to approving a week; the Self Guided points at
// each door and button and presses none that saves, switches on or approves (memory
// feedback_never_set_agent_cadence: the owner sets the day and the switch in his own walk).
//
// Words read 16 Nov 2026 from src/pages/myBrand/SocialCalendarPage.tsx (Social Hub's tabs and Plan with
// IDA), src/components/myBrand/SocialPlanTab.tsx (Plan), src/components/myBrand/SocialDraftsTab.tsx
// (Drafts), src/components/argus/do/ArgusDoParts.tsx (the question chips, the plan card, Save it and the
// switch-on card's day and time), src/pages/argus/AskArgusPage.tsx (Start: Plan my social media),
// src/components/ida/IdaNeedsYou.tsx (Approve the week in Needs you) and LUMEN
// services/argus/doer/socialTools.js (what IDA reads and asks).
import type { JourneyStep } from "../types";
import { MANAGER_NAMES } from "../../lib/managerNames";

const HUB = "/app/services/my_brand_calendar";
const CHAT = "/app/services/argus_chat";
const SECTION = "IDA runs your social media";

export const SOCIAL_PLAN_FIRST_STEP = "arion.social_plan_start";

export const SOCIAL_PLAN_STEPS: JourneyStep[] = [
  {
    id: SOCIAL_PLAN_FIRST_STEP, label: "Plan with IDA", sectionLabel: SECTION, route: HUB,
    keywords: ["plan my social media", "plan with ida", "social media plan", "ida run my social media", "social plan", "talk it through with ida"],
    explain: {
      title: "Plan your social media with IDA",
      body: "Talk your social media through with IDA and it becomes your Social plan: who your posts are for, what social should do, the series, the mix of reels and posts, when they go out, the reel look, and what is never posted. Three doors open the same chat: Plan with IDA here in Social Hub, Start: Plan my social media in Ask IDA, and Talk it through with IDA on ARION - Social's banner. Nothing is saved, posted or switched on until you say so.",
      targetSelector: '[data-tour="social-plan-with-ida"]',
      placement: "bottom",
      whenMissing: "Plan with IDA shows in Social Hub for a business with ARION.",
    },
    doIt: [
      { targetSelector: '[data-tour="social-plan-with-ida"]', route: HUB, advance: "next", waitForMs: 6000, title: "The door in Social Hub", body: "Plan with IDA opens Ask IDA on a new chat named for your plan. This practice does not open it: press Next.", placement: "bottom", whenMissing: "Plan with IDA shows in Social Hub for a business with ARION. Press Next." },
    ],
  },
  {
    id: "arion.social_plan_chat", label: "The plan chat", sectionLabel: SECTION, route: CHAT,
    // PBP-41 (28 Nov 2026): this stop is in Ask IDA, so the Digital Presence Tour no longer goes there for it
    // (foldInTour). Its How To, its Self Guided and the topic's own Tour keep it; it joins the Ask IDA Tour
    // when that Tour is rewritten with the chat redesign (PBP-22, PBP-49, held).
    foldInTour: true,
    keywords: ["social plan chat", "save my social plan", "ida asks one question at a time", "switch on social media", "write next week's drafts on"],
    explain: {
      title: "IDA reads first, then asks one question at a time",
      body: `IDA first says what it looked at: your business profile, your website's pages, your connected accounts, the last 90 days of posts, your current Social Media playbook, and SPARK's ${MANAGER_NAMES.spark.plan}; anything it could not read is said, never filled in. Then it asks one question at a time, with answer chips taken from your own pages; Skip is always there. When you have answered, the draft plan comes back as a card. Save this as your Social plan? asks every time: Save it, Change something or Not now. Every save is a new version you can go back to. Then IDA asks Switch on Social Media (Ask me first)?, with Write next week's drafts on, a day and a time that start empty: you pick them, IDA never does.`,
      targetSelector: '[data-tour="ida-plan-social-start-page"]',
      placement: "right",
      whenMissing: "Start: Plan my social media shows in the full chat for a business with ARION.",
    },
    doIt: [
      { targetSelector: '[data-tour="ida-plan-social-start-page"]', route: CHAT, advance: "next", waitForMs: 6000, title: "Start the chat", body: "Plan my social media, under Start, opens a new chat and asks IDA for you. Answering costs a little of this month's IDA Advanced usage, said under the save card. This practice does not start it: press Next.", placement: "right", whenMissing: "Start: Plan my social media shows for a business with ARION. Press Next." },
    ],
  },
  {
    id: "arion.social_plan_tab", label: "Your Social plan", sectionLabel: SECTION, route: `${HUB}?tab=plan`,
    keywords: ["social plan tab", "edit my social plan", "social plan history", "change it with ida", "playbook social media"],
    explain: {
      title: "Social Hub > Plan: one document, two doors",
      body: "Your Social plan is the same document as ARION - Social's Playbook, shown here under the same headings for every business: Who it's for, What social should do, Accounts, Voice, Series, Mix, When, Reels, Pictures, Rules, Approvals and How we judge it. The words under them are yours. IDA reads it before every draft. Change it with IDA opens the chat; Edit opens the Playbook editor; History lists every version. A series written as a table shows as one. Under it, the month's list of topics stays: Plan next month and Write these drafts.",
      targetSelector: '[data-tour="social-plan-tab"]',
      placement: "top",
      whenMissing: "Your Social plan shows here once you save one.",
    },
    doIt: [
      { targetSelector: '[data-tour="social-plan-edit"]', route: `${HUB}?tab=plan`, advance: "next", waitForMs: 6000, title: "Change it yourself or with IDA", body: "Edit opens the Playbook editor (every save is a version in History); Change it with IDA opens the chat and shows each change as was and now before Save it. This practice changes nothing: press Next.", placement: "bottom", whenMissing: "Edit shows once you have a Social plan. Press Next." },
      { targetSelector: '[data-tour="social-post-style"]', route: `${HUB}?tab=plan`, advance: "next", waitForMs: 6000, title: "Post style: what your posts look like", body: "Your posts are infographics unless your plan says otherwise: one picture or one real chart with one or two short sentences, about 8 seconds of motion, made as a video and a still picture. The background is your own Media Library photo when one fits, else a photo IDA makes (no words, logos or faces). A chart is drawn only from a real number with its source. To change the style, say so in your plan's Pictures section. This practice changes nothing: press Next.", placement: "top", whenMissing: "The Post style line shows under your plan. Press Next." },
    ],
  },
  {
    id: "arion.social_drafts", label: "This week's drafts", sectionLabel: SECTION, route: `${HUB}?tab=drafts`,
    keywords: ["social drafts", "approve the week", "reels", "reel drafts", "canvas studio reel", "post it yourself tiktok", "skip a draft"],
    explain: {
      title: "Social Hub > Drafts: IDA writes, Canvas Studio draws",
      body: "With Social Media on, IDA writes next week's drafts on the day you picked, from your plan. A post is an infographic: IDA writes one or two short sentences and the caption, and Canvas Studio draws them over a picture or a real chart as an 8-second video with a still picture. For a reel IDA writes only the words of each screen and the captions; Canvas Studio makes the 10-second, silent video from your reel templates and brand kit, by code; it counts on your AI usage as part of the same IDA job as the words. Each card shows the reel playing (click it to pause), the screens, the caption for each network, where it goes and the day and time from your plan, with Approve, Change something, Open in Canvas Studio and Skip. A post you write yourself comes as IDA's prompt, never words made up for you. The line at the top says what writing the week used. Approve the week approves every waiting draft: each goes out at its planned time.",
      targetSelector: '[data-tour="social-drafts-tab"]',
      placement: "top",
      whenMissing: "Drafts shows next week's posts once IDA has written them.",
    },
    doIt: [
      { targetSelector: '[data-tour="social-approve-week"]', route: `${HUB}?tab=drafts`, advance: "next", waitForMs: 6000, title: "Approve the week", body: "Approve the week schedules every waiting draft at its planned time, on its planned accounts. TikTok drafts say Post it yourself, with the MP4 to download, until TikTok can be connected. This practice approves nothing: press Next.", placement: "bottom", whenMissing: "Approve the week shows when drafts are waiting. Press Next." },
    ],
  },
  {
    id: "arion.social_approve_anywhere", label: "Approve anywhere", sectionLabel: SECTION, route: `${CHAT}?view=needs`,
    // PBP-41 (28 Nov 2026): in Ask IDA; out of the Digital Presence Tour (see arion.social_plan_chat).
    foldInTour: true,
    keywords: ["approve social posts from my phone", "needs you social", "ida this morning posts", "approve posts in ask ida"],
    explain: {
      title: "The same drafts, in three places",
      body: "Write and schedule posts starts at Ask me first for every business, so nothing goes out until you approve it. The week's drafts wait in Social Hub > Drafts, in Ask IDA > Needs you (From your agents: Approve the week, Open in Social Hub) and on Home under IDA, this morning. Answer in any one; the others follow. A switch-on card you left in the chat waits there too: Choose a day opens it, Not now leaves Social Media off. On a phone, the Ask IDA tab's Needs you does the same.",
      targetSelector: '[data-tour="ida-needs"]',
      placement: "right",
    },
  },
];
