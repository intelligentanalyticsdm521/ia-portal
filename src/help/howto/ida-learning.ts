import type { HelpTopic } from "./types";

// IDA Learning (Brandon, 16 Nov 2026, CHANGED DECISION: "IDA Learning" is ON by default with an opt-out,
// and it is ONE switch). It replaced two How Tos: How IDA learns (the 13 Nov opt-out, Settings > IDA) and
// Help improve IDA (the 16 Nov opt-in, off by default); their old ids open this one (help/topics.ts
// MERGED_TOPICS). The How To for Account menu > Business settings > IDA Learning
// (components/ida/IdaLearningPanel.tsx, words in lib/idaLearning.ts; platform-api /me/ida-learning,
// migration 199) and the same switch on Settings > IDA > How IDA works for you. Words match what the code
// does: LUMEN services/il/learningPopulation.js (pooled learning: on, told, not healthcare),
// lib/argus/trainingEligibility.js (on and told, a person wrote or rewrote most of it, approved, not
// pasted) and lib/argus/writerAccess.js (IDA's own AI writes only while it is on).
// Its Tour and Self Guided are the settings walkthrough's IDA Learning stop
// (journeys/content/accountPages.ts settings_ida_learning); the Self Guided never changes the switch.
export const TOPIC: HelpTopic = {
  id: "ida-learning",
  group: "argus",
  title: "IDA Learning",
  short: "IDA Learning",
  answer:
    "IDA Learning is how IDA learns your business and industry so it works better for you. It is on for every business unless an owner or admin turns it off, in {path}. IDA never learns from your customers' names, emails or phone numbers, never uses AI drafts nobody changed or text pasted in, and never sells your data. Opting out means IDA never uses your business to learn, and only the established AI providers write your content.",
  learn: "To turn IDA Learning off or back on:",
  path: ["Account menu (top right)", "Business settings", "IDA Learning"],
  open: { label: "Open IDA Learning", route: "/app/settings/ida-learning" },
  tour: ["settings.settings_ida_learning"],
  selfGuided: ["settings.settings_ida_learning"],
  asks: [
    "ida learning",
    "how do I turn off ida learning",
    "does ida learn from my business",
    "how does ida learn",
    "opt out of ida learning",
    "stop ida learning from my business",
    "does ida train on my content",
    "do you sell my data",
    "is my data shared",
    "don't use my data",
    "help improve ida",
    "is my pasted text used",
    "who owns my data",
  ],
  minutes: 2,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What IDA Learning is",
      asks: ["does ida learn from my business", "how does ida learn", "what is ida learning", "does ida use my data", "is my data sold or shared", "does ida learn from customer names or emails", "what does ida learn from", "are ai drafts used for learning", "is pasted text used for learning", "healthcare patient details and ida learning", "what happens if i opt out", "can another business see my data", "is ida learning on by default", "who writes my content if i opt out"],
      text: [
        "IDA uses a specialized AI model which learns your business and industry standards. That is IDA Learning, and it is on for every business unless an owner or admin turns it off. Opting out of IDA Learning means IDA cannot use your business to learn and grow.",
        "IDA uses a combination of AI models, and IDA herself is learning all the time. While IDA Learning is on, she learns from what happens in your business (the inquiries that come in, the quotes and jobs that follow, which follow-up got a reply), using the ID each customer already has, never their names, emails or phone numbers. She also learns from the posts, articles, emails and website text someone on your team wrote, or edited and approved, and how they did, with names, emails and phone numbers taken out first.",
        "Never used: AI drafts nobody changed, and text pasted in from somewhere else as one block, because nobody can say who wrote it. Dental, medical and other healthcare businesses' patient details are left out. Your data is never sold, never shared, and nothing of yours is ever shown to another business.",
        "If you opt out, IDA never uses your business to learn, and IDA's own AI never writes any of your content: only the established AI providers IDA works with do. IDA still uses your own data to run your own account for you, such as your lead scores, only for you.",
      ],
    },
    {
      heading: "Steps: turn IDA Learning off or back on",
      asks: ["how do I turn off ida learning", "opt out of ida learning", "turn ida learning back on", "switch ida learning off", "see full details link", "read the full terms", "who changed ida learning and when", "stop ida training on my business", "opt out box when i sign up", "where is the ida learning switch", "dont use my business to learn"],
      steps: [
        "Does IDA learn from my business? Yes, while IDA Learning is on, which it is unless an owner or admin turns it off. It learns your business and industry from what happens in your business and from writing your team wrote or approved, never from names, emails or phone numbers, and never from AI drafts nobody changed or pasted text.",
        "Open Account menu (top right) → Business settings → IDA Learning.",
        "Read the sentence under the switch, and press See full details for the rest. Read the full terms opens the IDA Learning part of the Terms.",
        "Switch IDA Learning to Off. It saves the moment you switch it, and the line under it says who changed it and when.",
        "To turn it back on, switch it to On.",
        "The same switch is on Settings (the gear) → IDA → How IDA works for you, and the box Opt out of IDA Learning is on the step where you check your business's information when you sign up.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with IDA Learning",
      asks: ["I'm having problems with ida learning", "I can't turn off ida learning", "the ida learning switch is greyed out", "ida learning won't save", "this setting cant be saved here yet", "the ida learning switch flips back", "drafts still sound like my business after i opted out", "can an ai model unlearn my data"],
      steps: [
        "The switch is greyed out and says only an owner or admin can change it: you are signed in as a user, read-only person, consultant or agency. Ask an owner or admin of the business to change it.",
        "It says this setting can't be saved here yet, or the switch flips back: nothing was saved. Refresh the page and try again; if it still won't save, ask IDA for help and say IDA Learning would not save.",
        "You turned it off but older drafts still sound like your business: turning it off works from then on. An AI model already trained cannot unlearn, and IDA still uses your own data to run your own account.",
        "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["what was the weve updated how ida learns notice", "got it on the how ida learns notice", "one-time notice about how ida learns", "can my consultant or agency turn it off for me", "does ida note if words were typed or pasted", "does my brand check use idas shared ai", "who is allowed to change ida learning", "when did ida learning become on by default"],
      text: [
        "Only an owner or admin can change it. A consultant or agency working in your account can see it but can't change it for your business.",
        "When IDA Learning became on by default (16 Nov 2026), owners and admins of businesses that were already here saw a one-time notice: We've updated how IDA learns. Got it closes it for you.",
        "IDA notes, for each post, article, email and web page, whether its words were typed or pasted in. That note is how pasted text is kept out; your words themselves are never sent anywhere for it.",
        "Your brand check learns from the posts you mark on or off brand, for your business only. It is not IDA's shared AI and nothing crosses to another business.",
      ],
    },
  ],
};
