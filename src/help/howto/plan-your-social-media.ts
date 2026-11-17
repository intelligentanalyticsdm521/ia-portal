import type { HelpTopic } from "./types";
import { MANAGER_NAMES } from "../../lib/managerNames";

// IDA runs your social media (approved by Brandon 16 Nov 2026: "yeah that mockup looks great ... But yes this
// is approved." = walks/MOCKUP_IDA_RUNS_YOUR_SOCIALS_2026-11-16, all 13 Recommended answers).
// Words read 16 Nov 2026 from src/pages/myBrand/SocialCalendarPage.tsx, src/components/myBrand/SocialPlanTab.tsx,
// src/components/myBrand/SocialDraftsTab.tsx, src/components/argus/do/ArgusDoParts.tsx, src/pages/argus/AskArgusPage.tsx,
// src/components/ida/IdaNeedsYou.tsx and src/components/argus/do/ArgusDailySummary.tsx, and from LUMEN
// services/argus/doer/socialTools.js + registry.js and arion-api lib/socialPlan/*. Its Tour and Self Guided are
// journeys/content/socialPlan.ts; the Self Guided saves, switches on and approves nothing.
export const TOPIC: HelpTopic = {
  id: "plan-your-social-media",
  group: "arion",
  title: "Plan your social media with IDA",
  short: "Plan your social media with IDA",
  answer:
    "Talk your social media through with IDA and it becomes your Social plan, shown in {path} > Plan. From the plan, IDA writes next week's posts and reels on the day you pick; Canvas Studio makes the reels and pictures from your templates and brand kit, and every draft waits for your OK in Social Hub > Drafts, in Ask IDA > Needs you and on Home.",
  learn: "To learn how IDA plans and drafts your social media:",
  path: ["Digital Presence", "Creative Studio", "Social Hub"],
  open: { label: "Open Social Hub > Plan", route: "/app/services/my_brand_calendar?tab=plan" },
  tour: ["arion.social_plan_start", "arion.social_plan_chat", "arion.social_plan_tab", "arion.social_drafts", "arion.social_approve_anywhere"],
  selfGuided: ["arion.social_plan_start", "arion.social_plan_chat", "arion.social_plan_tab", "arion.social_drafts"],
  asks: [
    "plan my social media",
    "can ida run my social media",
    "make a social media plan",
    "where is my social plan",
    "change my social plan",
    "ida writes my social posts",
    "make reels for my business",
    "10 second reels",
    "approve next week's posts",
    "approve the week",
    "where do my social drafts wait",
    "post a reel to tiktok",
    "how much ai usage do my social posts use",
  ],
  minutes: 8,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "IDA can run your social media from a plan you own. You talk it through with IDA once; IDA saves it as your Social plan only when you say Save it. It is the same document as the Playbook of ARION - Social (Settings > IDA > Agents), so there is one plan with two doors.",
        "The plan has the same headings for every business: Who it's for, What social should do, Accounts, Voice, Series, Mix, When, Reels, Pictures, Rules, Approvals and How we judge it. The words under them are yours.",
        "IDA writes the words. Canvas Studio makes every reel and picture by code, from your Canvas Studio reel templates and your brand kit, so the video uses no IDA usage. A reel is 10 seconds, with no sound, 1080 by 1920, up to 4 screens of 8 words or fewer, ending on your logo, your web address and one call to action; the caption repeats the point. Your plan can change any of these. AI pictures are used only when your plan says AI pictures: yes.",
        "Nothing goes out on its own: Write and schedule posts starts at Ask me first for every business.",
      ],
    },
    {
      heading: "Steps: make your Social plan",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub and press Plan with IDA (or, in Ask IDA, Start: Plan my social media, or Talk it through with IDA on ARION - Social's banner). A new chat opens.",
        `IDA first says what it read: your business profile, your website's pages, your connected accounts, the last 90 days of posts, your current Social Media playbook and SPARK's ${MANAGER_NAMES.spark.plan}. Anything it could not read is named.`,
        "Answer one question at a time. The chips under each question come from your own pages; press one, type your own answer, or Skip.",
        "IDA shows the draft plan as a card. Under it, Save this as your Social plan? says it becomes ARION - Social's playbook (the next version), that it shows in Social Hub > Plan, and that nothing is posted or switched on. It also says what the chat used.",
        "Press Save it, or Change something and say what to change, or Not now.",
      ],
    },
    {
      heading: "Steps: switch on Social Media and pick its day",
      steps: [
        "After the save, IDA asks Switch on Social Media (Ask me first)?.",
        "Under Write next week's drafts on, choose a day and a time. Both start empty; IDA never picks them.",
        "Press Turn it on. On the day you picked, IDA writes next week's drafts from your plan. Write now on ARION - Social still writes them right away.",
        "If you leave the chat first, the card waits in Ask IDA's Needs you list: Choose a day opens it, Not now leaves Social Media off.",
      ],
    },
    {
      heading: "Steps: approve a week",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub and press the Drafts tab. The top line says the week and what is in it (for example Week of Mon 23 Nov · 3 reels, 1 post) and what writing it used.",
        "Each card plays the reel (click it to pause) or shows the picture, with the screens' words, the caption for each network, where it goes and the day and time from your plan.",
        "Press Approve on a card, or Approve the week to approve every waiting draft. Each goes out at its planned time on its planned accounts.",
        "Change something opens a chat about that one draft: say what to change (for example Make screen 2 shorter); IDA changes the words and Canvas Studio makes the reel again. Open in Canvas Studio lets you change it by hand. Skip leaves it out.",
        "The same waiting drafts are in Ask IDA's Needs you list (Approve the week, Open in Social Hub) and on Home under IDA, this morning.",
      ],
    },
    {
      heading: "Steps: change your plan later",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub and press the Plan tab.",
        "Press Change it with IDA and say what to change (for example Make the CRM series every other week). IDA asks Save this as your Social plan? again; it is a new version.",
        "Or press Edit to change the words yourself, or History to see every version.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A post you write yourself (for example an owner's monthly take) arrives as IDA's prompt, Yours to write, never as words IDA made up for you.",
        "LinkedIn takes the reel as a video. TikTok drafts say Post it yourself, with the MP4 to download, until TikTok can be connected.",
        "Each business has its own plan, voice, accounts, templates and media. IDA never reads one business from inside another.",
        "Four things are called a plan. Your Social plan is this one: Digital Presence → Creative Studio → Social Hub, the Plan tab. Your subscription plan (what you pay for) is Account menu (top right) → Business settings → Plan & Pricing. The Digital Brand Strategy is IDA managing all of your digital presence: Digital Presence → Insights → Digital Brand Strategy. The Strategic Business Plan covers the whole business and is under Ask IDA.",
        "The plan chat and the Plan tab come with Social Hub (ARION Pro and up). Writing the week uses IDA Advanced; the line on Drafts says about how much of this month's IDA Advanced usage, and your plan's Approvals can ask you first when a week would use more than a number you type.",
      ],
    },
  ],
};
