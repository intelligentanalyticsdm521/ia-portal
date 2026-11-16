import type { HelpTopic } from "./types";

// Help improve IDA (Brandon, 16 Nov 2026: "get our terms updated ... and then the other changes for
// our training"; Terms of Service section "Help improve IDA", getida.ai/terms/#help-improve-ida).
// The How To for Account menu > Business settings > Help improve IDA
// (components/ida/HelpImproveIdaPanel.tsx, words in lib/idaTraining.ts; platform-api
// /me/ida-training, migration 196). Words match what the code does: LUMEN
// lib/argus/trainingEligibility.js (opted in, a person wrote it or rewrote most of an AI draft,
// approved, not pasted) and lib/argus/textOrigin.js (the paste count every editor sends).
// Its Tour and Self Guided are the settings walkthrough's Help improve IDA stop
// (journeys/content/accountPages.ts settings_help_improve_ida); the Self Guided never ticks it.
export const TOPIC: HelpTopic = {
  id: "help-improve-ida",
  group: "argus",
  title: "Help improve IDA",
  short: "Help improve IDA",
  answer:
    "Help improve IDA is your business's yes to let IDA's own AI learn from your writing: posts, articles, emails and website text someone on your team wrote, or edited and approved, with names, emails and phone numbers taken out first. It is off unless an owner or admin turns it on, in {path}. AI drafts nobody changed and text pasted in as one block are never used, and you can turn it off any time.",
  learn: "To turn Help improve IDA on or off:",
  path: ["Account menu (top right)", "Business settings", "Help improve IDA"],
  open: { label: "Open Help improve IDA", route: "/app/settings/help-improve-ida" },
  tour: ["settings.settings_help_improve_ida"],
  selfGuided: ["settings.settings_help_improve_ida"],
  asks: [
    "help improve ida",
    "does ida train on my content",
    "train ida on my posts",
    "use my writing to train ida",
    "ai training opt in",
    "turn off ai training",
    "stop training on my content",
    "is my pasted text used",
  ],
  minutes: 2,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "IDA is building its own AI, so that more of its writing is done by IDA itself. Help improve IDA lets that AI learn from your business's writing. It is a separate permission in the Terms, and it is off until an owner or admin of your business turns it on.",
        "When it is on, the posts, articles, emails and website text that someone on your team wrote, or edited and approved, help train IDA's own AI, along with how they did (visits, replies and engagement). Names, email addresses, phone numbers and other details that identify you or your customers are taken out first.",
        "Never used: AI drafts nobody changed (and drafts a person only touched lightly), and text pasted in from somewhere else as one block, because nobody can say who wrote it. Never sold, and never shown to another business as yours.",
        "It is not the same as Opt out: don't use my data to make IDA smarter (Settings, the gear, then IDA). That one is about learning from activity, like which follow-up got a reply. See the How To How IDA learns.",
      ],
    },
    {
      heading: "Steps: turn it on or off",
      steps: [
        "Open Account menu (top right) → Business settings → Help improve IDA.",
        "Read what it means, and Read the full terms if you want the Terms section itself.",
        "Tick Help improve IDA: let IDA's own AI learn from our business's writing. It saves the moment you tick it, and means you agree to the Help improve IDA part of the Terms.",
        "To turn it off, untick it. Nothing new is used after that, and your writing is left out of every training run that starts after you turn it off.",
        "The line under the switch says who changed it last and when; Changes lists the last few.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Only an owner or admin can change it. A consultant or agency working in your account can see it but can't turn it on for your business.",
        "IDA notes, for each post, article, email and web page, whether its words were typed or pasted in. That note is how pasted text is kept out; your words themselves are never sent anywhere for it.",
        "An AI model already trained cannot unlearn, so models trained while it was on keep what they learned.",
      ],
    },
  ],
};
