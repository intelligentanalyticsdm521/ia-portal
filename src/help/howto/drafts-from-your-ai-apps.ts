import type { HelpTopic } from "./types";

// AI hand-off batches and IDA's own brand check (approved by Brandon 16 Nov 2026, all 13 Recommended answers:
// walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html; scope SCOPE_AI_HANDOFF_BATCHES_2026-11-16).
// Words read 19 Nov 2026 from src/components/myBrand/SocialDraftsTab.tsx, HandoffDraftsList.tsx, HandoffDraftPanel.tsx,
// HandoffHomeBar.tsx, HandoffBatchCards.tsx, VoiceProfileEditorModal.tsx, src/components/ida/IdaNeedsYou.tsx,
// src/lib/handoffBatches.ts (IDA Basic's answers) and LUMEN services/drafts/handoff.js + batches.js, lib/brandCheck
// (the door, the batch, the check, the marks, the quick fixes) and services/argus/doer/draftTools.js (Rewrite on brand).
// No AI app is named here (scripts/help-safety.mjs): the screens name the person's own app on its chip.
// 8 Dec 2026 (Ask IDA pass 5): Edit on a draft (HandoffDraftPanel opens SocialComposerModal in draft mode; LUMEN putVersion by person).
// Its Tour and Self Guided are journeys/content/handoffBatches.ts; the Self Guided approves, skips, marks and rewrites nothing.
export const TOPIC: HelpTopic = {
  id: "drafts-from-your-ai-apps",
  group: "arion",
  title: "Drafts from your AI apps and IDA's brand check",
  short: "Drafts from your AI apps",
  answer:
    "When the AI app you connected saves finished work to IDA, each piece lands as a draft in its own place (social posts in {path} > Drafts, blog posts in Website Studio > Posts, emails in SPARK > Campaigns) as one batch, with one card in Needs you. IDA's own brand check scores every draft and learns from your On brand and Off brand marks. Nothing is posted or sent until you approve it.",
  learn: "To learn how drafts from your AI apps land and how IDA's brand check works:",
  path: ["Digital Presence", "Creative Studio", "Social Hub"],
  open: { label: "Open Social Hub > Drafts", route: "/app/services/my_brand_calendar?tab=drafts" },
  tour: ["arion.handoff_batches", "arion.handoff_list", "arion.handoff_draft", "arion.handoff_needs_you", "arion.handoff_brand_kit"],
  selfGuided: ["arion.handoff_batches", "arion.handoff_list", "arion.handoff_draft", "arion.handoff_brand_kit"],
  asks: [
    "my ai app saved drafts to ida",
    "where do drafts from my ai app go",
    "save posts from my ai app",
    "batch of drafts",
    "is this draft on brand",
    "brand check score",
    "mark a draft off brand",
    "quick fixes for a post",
    "rewrite a post on brand",
    "hashtags per post",
  ],
  minutes: 6,
  updated: "2026-12-08",
  sections: [
    {
      heading: "What it is",
      asks: [
        "what happens when my ai app saves drafts",
        "does my ai app post for me",
        "does saving drafts use ida usage",
        "where do the blog posts from my ai app land",
        "does ida open a chat for drafts from my ai app",
        "what is a batch of drafts",
      ],
      text: [
        "The AI app you connected (Settings > IDA > Connect your AI) can save work it already wrote to IDA as drafts. Each piece lands in its own place: a social post in Social Hub > Drafts, a blog post in Website Studio > Posts, an email in SPARK > Campaigns. Your app can only save drafts: it cannot schedule, post, send or approve.",
        "Everything one app saves within half an hour is one batch, named for what it holds and where it came from. The chip on each draft says where it came from: From your app's name, Imported, Written by IDA or Written by you.",
        "Saving drafts is free (the writing was done by your own app) and capped at 100 drafts a day for a business. No chat with IDA is opened; the batch is part of your business's records, and IDA Basic can answer questions about it.",
      ],
    },
    {
      heading: "Steps: open a batch from Needs you",
      asks: [
        "where is the batch my ai app saved",
        "open the drafts from needs you",
        "not now on a batch card",
        "the batch card in needs you",
        "approve all drafts from my ai app",
      ],
      steps: [
        "A batch waits as one card in Ask IDA's Needs you (and on the Needs you tab of Automations & Integrations → Workflows → Workflows): its title, where it came from, where the drafts landed (each a link) and IDA's brand check counts.",
        "Press Open the drafts. Social Hub > Drafts opens on that batch. The open batches are also listed at the top of Social Hub > Drafts, under From your AI apps and imports.",
        "Not now brings the card back tomorrow; the drafts stay where they are. There is no approve-all on the card: you approve on the list.",
        "The card leaves Needs you when every draft in the batch is approved, skipped or deleted.",
      ],
    },
    {
      heading: "Steps: read, mark and approve a batch's drafts",
      asks: [
        "off brand drafts first",
        "why is this draft off brand",
        "mark a draft on brand",
        "tell ida a draft is not off brand",
        "approve selected drafts",
        "skip drafts from my ai app",
        "pick a time for the drafts",
        "brand fit filter",
      ],
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub, press Drafts, then Open the drafts on the batch.",
        "Open a draft and each network's tab says how many words IDA's brand check flagged on it (for example Facebook, 3 flagged). The words it flags are marked in that network's own text, and the line under the tabs says what it found, or that nothing is flagged, with a link to the other networks that have flags. The previews show each network's own words, the same ones the check reads and that go out.",
        "Off brand and drift are listed first. Why? on a row says what pushed IDA's brand check down, in plain words.",
        "Press On brand or Off brand on a draft. Off brand asks why: Too salesy, Not how we talk, Wrong facts, Too long, Words we don't use, Other. A mark never deletes or skips a draft; the line under the list says how many marks IDA has learned from.",
        "Use the filters to narrow the list: From (All, the batch, Written by IDA, Written by you) and Brand fit (All, Off brand or drift, Not marked).",
        "Nothing is selected at first. Tick the drafts you want, pick a time under When, and press Approve selected (social posts go to your connected accounts for their networks) or Skip selected.",
      ],
    },
    {
      heading: "Steps: quick fixes on a draft",
      asks: [
        "take out avoid list words",
        "keep three hashtags",
        "add my booking link to a post",
        "shorten a post for instagram",
        "remove emoji from a post",
        "undo a quick fix",
      ],
      steps: [
        "On a batch's list press Open on a social draft.",
        "The draft shows its words per network, the network's limit, IDA's brand check with Why? and your marks.",
        "Under Quick fixes (IDA Basic, instant), press Fix on the ones offered: Shorten for a network, Take out Avoid List words, Keep your number of hashtags, Add your link, Emoji, Dashes to commas. Each shows before and after.",
        "Undo takes a fix back. A fix is offered only when the draft needs it and your Brand kit has the rule.",
      ],
    },
    {
      heading: "Steps: edit a held draft's words yourself",
      asks: [
        "edit a held draft",
        "change the words of an off brand draft",
        "fix the draft myself",
        "reword a post from my ai app",
        "remove the word the brand check flagged",
        "edit a draft my ai app wrote",
      ],
      steps: [
        "On a batch's list press Open on a social draft. Why? names what the brand check flagged, such as a word on your Avoid List, too many hashtags or exclamation marks.",
        "Press Edit, beside Skip and Approve. The post builder opens with the draft's words, one tab for each network under Customize per platform, and a preview for each network.",
        "Change the words: take out what Why? named. Pictures and networks stay as they are; only the words change here.",
        "Press Save the draft. Your words go on the same draft and the words before them stay in its history. Nothing is posted.",
        "IDA's brand check runs again on your words. The draft says the new score and either what is still flagged, so you can press Edit again, or Nothing left to fix. Approve stays on the draft, beside Edit, for when it's ready.",
      ],
    },
    {
      heading: "Steps: rewrite a draft on brand",
      asks: [
        "rewrite this post in my voice",
        "my ai app wrote this post make it on brand",
        "does rewrite on brand use usage",
        "keep the original draft",
      ],
      steps: [
        "Open the draft and press Rewrite on brand. It uses IDA Advanced, and the line above it says this month's usage.",
        "Ask IDA opens with the draft. IDA rewrites it from your Brand kit and your approved posts and shows the new words with their brand check.",
        "Say yes to put the new words on the same draft. The original stays in the draft's history. Nothing is posted.",
        "On IDA Basic (Free and Standard plans) IDA answers with the quick fixes and how to add IDA Advanced; the rewrite itself is IDA Advanced.",
      ],
    },
    {
      heading: "How IDA's brand check scores and learns",
      asks: [
        "how does the brand check work",
        "what does the brand score mean",
        "does the brand check learn from my marks",
        "does my mark change other businesses",
        "brand check uses an outside ai",
      ],
      text: [
        "IDA's brand check is IDA's own scorer, one for each business. It reads your Brand kit rules (Avoid List, Brand Keywords, Hashtags per post, Emoji, Default link, length for each network, long dashes, all capitals, exclamation marks) and compares the draft with how your approved posts and Voice Examples sound. The score is 0 to 1: 0.7 and up is On brand, 0.5 to 0.7 Some drift, under 0.5 Off brand. It never writes; it scores.",
        "Each mark you make retrains your scorer at once, for your business only; nothing crosses to another business. On a draft another company's AI wrote, it learns only your mark and the rule results, never the draft's words.",
        "The same score shows in the composer's Brand Voice chip, with Why? and, on a saved post, On brand and Off brand.",
      ],
    },
    {
      heading: "Steps: set the Brand kit rules the check reads",
      asks: [
        "set hashtags per post",
        "no emoji in my posts",
        "default link for my posts",
        "where is the avoid list",
      ],
      steps: [
        "Open Settings (the gear) → ARION → Brand kit and press Edit voice profile.",
        "Under the Avoid List, fill in Hashtags per post (a number), Emoji (None, A few or Any) and Default link.",
        "Press Save. A field left empty means that quick fix is not offered.",
      ],
    },
    {
      heading: "Ask IDA about your drafts",
      asks: [
        "what is waiting from my ai app",
        "which drafts are off brand",
        "what came in this week",
        "what did ida learn from my marks",
      ],
      text: [
        "IDA Basic answers these from your own records, with no AI usage: what is waiting from your app (each batch, where its drafts landed and the brand counts), which drafts are off brand (newest first, with the reasons), what came in this week, and what IDA learned from your marks. Each answer has an Open button to the list.",
      ],
    },
  ],
};
