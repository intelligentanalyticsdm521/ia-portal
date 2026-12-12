// journeys/content/handoffBatches.ts: Gate B for "AI hand-off batches and IDA's own brand check" (approved by
// Brandon 16 Nov 2026, all 13 Recommended answers: walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html).
// The Tour explains the whole path: drafts your own AI app saved land in their homes as one batch, one card in
// Needs you, the drafts list with the marks, a draft's Why and quick fixes, Rewrite on brand, and the Brand kit's
// three fields. The Self Guided points at each door and button and presses none that approves, skips, marks or
// rewrites (the owner does that in his own run).
//
// Words read 19 Nov 2026 from src/components/myBrand/SocialDraftsTab.tsx (From your AI apps and imports),
// HandoffDraftsList.tsx (the list), HandoffDraftPanel.tsx (a draft), src/components/ida/IdaNeedsYou.tsx (the card),
// src/components/myBrand/VoiceProfileEditorModal.tsx (Hashtags per post, Emoji, Default link) and LUMEN
// services/drafts/handoff.js + batches.js + lib/brandCheck (what the door and the check do). No AI app is named
// (scripts/help-safety.mjs): the screens name the person's own app on its chip.
import type { JourneyStep } from "../types";

const HUB = "/app/services/my_brand_calendar";
const KIT = "/app/services/my_brand_voice";
const SECTION = "Drafts from your AI apps";

export const HANDOFF_FIRST_STEP = "arion.handoff_batches";

export const HANDOFF_STEPS: JourneyStep[] = [
  {
    id: HANDOFF_FIRST_STEP, label: "Drafts from your AI apps", sectionLabel: SECTION, route: `${HUB}?tab=drafts`,
    keywords: ["drafts from my ai app", "save drafts to ida", "my ai app wrote posts", "batch of drafts", "from your ai apps and imports", "open the drafts"],
    explain: {
      title: "Work from your own AI app lands as drafts",
      body: "When the AI app you connected (Settings > IDA > Connect your AI) saves finished work to IDA, each piece lands as a draft in its own place: social posts in Social Hub > Drafts, blog posts in Website Studio > Posts, emails in SPARK > Campaigns. Everything one app saves within half an hour is one batch with where it came from, and one card waits in Needs you: Open the drafts or Not now. Nothing is posted or sent until you approve it, and saving drafts uses no IDA usage. The open batches are listed here, above next week's drafts.",
      targetSelector: '[data-tour="handoff-open-batches"]',
      placement: "bottom",
      whenMissing: "From your AI apps and imports shows here once an AI app you connected saves drafts.",
    },
    doIt: [
      { targetSelector: '[data-tour="handoff-open-batches"]', route: `${HUB}?tab=drafts`, advance: "next", waitForMs: 6000, title: "A batch from your AI app", body: "Each line is one batch: its title, where it came from, where the drafts landed and IDA's brand check. Open the drafts shows the batch's list. This practice opens nothing: press Next.", placement: "bottom", whenMissing: "This shows once an AI app you connected saves drafts. Press Next." },
    ],
  },
  {
    id: "arion.handoff_list", label: "The batch's drafts", sectionLabel: SECTION, route: `${HUB}?tab=drafts`,
    keywords: ["on brand off brand", "mark a draft off brand", "approve selected", "skip selected", "brand fit filter", "off brand drafts first"],
    explain: {
      title: "Social Hub > Drafts: one batch, off brand first",
      body: "Open the drafts shows the batch: its title and where it came from, then each draft with its networks, its series and IDA's brand check (On brand, Some drift or Off brand, with the score). Off brand and drift are listed first, so they are read before anything is approved. Why? says what pushed the score down, in plain words. On brand and Off brand are your marks: Off brand asks why (Too salesy, Not how we talk, Wrong facts, Too long, Words we don't use, Other), and IDA's brand check learns from each mark at once, for your business only. A mark never deletes or skips a draft. Nothing is selected at first; tick the drafts you want, pick a time under When, and press Approve selected or Skip selected.",
      targetSelector: '[data-tour="handoff-drafts-list"]',
      placement: "top",
      whenMissing: "The batch's list opens from Open the drafts on its card.",
    },
    doIt: [
      { targetSelector: '[data-tour="handoff-approve-selected"]', route: `${HUB}?tab=drafts`, advance: "next", waitForMs: 6000, title: "Approve selected", body: "Approve selected approves only the drafts you ticked, at the time you pick; social posts go to your connected accounts for their networks. Blog posts and emails are approved as drafts in their own place, to publish or send there. This practice approves nothing: press Next.", placement: "top", whenMissing: "Approve selected shows on a batch's list. Press Next." },
    ],
  },
  {
    id: "arion.handoff_draft", label: "A draft: quick fixes and Rewrite on brand", sectionLabel: SECTION, route: `${HUB}?tab=drafts`,
    keywords: ["quick fixes", "take out avoid list words", "keep hashtags", "add your link", "rewrite on brand", "undo a fix"],
    explain: {
      title: "A draft: Why, quick fixes, Rewrite on brand",
      body: "Open on a row shows the draft: its words per network, the network's limit, IDA's brand check with Why?, and your marks. Quick fixes are IDA Basic and instant, each with Undo: Shorten for a network, Take out Avoid List words, Keep your number of hashtags, Add your link, Emoji, and Dashes to commas. A fix is offered only when the draft needs it and your Brand kit has the rule. Rewrite on brand is IDA Advanced and runs only when you press it: it opens Ask IDA with this draft, IDA rewrites it in your voice, and the new words go back on this same draft when you say so; the original stays in its history.",
      targetSelector: '[data-tour="handoff-rewrite"]',
      placement: "left",
      whenMissing: "A draft opens from Open on its row.",
    },
    doIt: [
      { targetSelector: '[data-tour="handoff-rewrite"]', route: `${HUB}?tab=drafts`, advance: "next", waitForMs: 6000, title: "Rewrite on brand", body: "This button opens Ask IDA with the draft and uses IDA Advanced. This practice does not press it: press Next.", placement: "left", whenMissing: "Rewrite on brand shows on an open social draft. Press Next." },
    ],
  },
  {
    id: "arion.handoff_needs_you", label: "The batch in Needs you", sectionLabel: SECTION, route: "/app/services/argus_chat?view=needs",
    // PBP-41 (28 Nov 2026): in Ask IDA; out of the Digital Presence Tour (foldInTour). Its How To and Self
    // Guided keep it; it joins the Ask IDA Tour at that Tour's rewrite (PBP-22, PBP-49, held).
    foldInTour: true,
    keywords: ["needs you batch card", "drafts from my ai in needs you", "not now on a batch", "one card per batch"],
    explain: {
      title: "Needs you: one card per batch",
      body: "Ask IDA > Needs you and Automations & Integrations > Workflows > Needs you show one card per batch still waiting: where it came from, when and who connected the app, where the drafts landed (each a link), the brand check counts, Open the drafts and Not now. There is no approve-all on the card. Not now brings it back tomorrow and leaves the drafts where they are. The card leaves when every draft in it is approved, skipped or deleted. Ask IDA never opens a chat about it unless you ask.",
      targetSelector: '[data-tour="handoff-needs-card"]',
      placement: "right",
      whenMissing: "The card shows in Needs you while a batch waits.",
    },
    doIt: [
      { targetSelector: '[data-tour="handoff-needs-card"]', route: "/app/services/argus_chat?view=needs", advance: "next", waitForMs: 6000, title: "The batch's card", body: "Open the drafts goes to Social Hub > Drafts on this batch. This practice presses nothing: press Next.", placement: "right", whenMissing: "The card shows while a batch waits. Press Next." },
    ],
  },
  {
    id: "arion.handoff_brand_kit", label: "Brand kit: hashtags, emoji, link", sectionLabel: SECTION, route: `${KIT}?tab=voice`,
    // PBP-41 (28 Nov 2026): in Settings; out of the Digital Presence Tour (foldInTour). The same words are a
    // stop of Brand kit's own page now (Settings > ARION > Brand kit, journeys/content/arionPages.ts my_brand_voice).
    foldInTour: true,
    keywords: ["hashtags per post", "emoji in my posts", "default link", "brand kit for the brand check", "avoid list brand check"],
    explain: {
      title: "Brand kit > Edit voice profile: the rules the check reads",
      body: "IDA's brand check reads your Brand kit: the Avoid List and Brand Keywords, and three fields for social posts: Hashtags per post (a number), Emoji (None, A few or Any) and Default link (the link your posts end with). The quick fixes use them; a field left empty means that fix is not offered. An Avoid List entry written as word -> word names the word to use instead. The check also compares a draft with your own approved posts and Voice Examples, in IDA's own code, with no outside service.",
      targetSelector: '[data-tour="brand-kit-edit-voice"]',
      placement: "bottom",
      whenMissing: "Edit voice profile shows on Brand kit.",
    },
    doIt: [
      { targetSelector: '[data-tour="brand-kit-edit-voice"]', route: `${KIT}?tab=voice`, advance: "next", waitForMs: 6000, title: "Edit voice profile", body: "Hashtags per post, Emoji and Default link are under the Avoid List. This practice opens nothing: press Next.", placement: "bottom", whenMissing: "Edit voice profile shows on Brand kit. Press Next." },
    ],
  },
];
