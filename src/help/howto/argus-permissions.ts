import type { HelpTopic } from "./types";

// Words read 6 Nov 2026 from src/pages/argus/ArgusPermissionsPage.tsx and src/lib/argusDo.ts
// (PERMISSIONS_*, MODE_LABELS, LIMIT_WORDS, FIXED_NOTE, REFUND_NOTE, ruleProblem), matched to
// LUMEN's kinds (src/services/argus/doer/kinds.js on feat/argus-does-it) (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, approved mockup tab 6). Its Tour and Self Guided are the
// page's stop in the Settings walkthrough (journeys/content/argusPages.ts argus_permissions);
// the Self Guided never presses Save.
// 11 Nov 2026 (plan 1.9, Brandon 10 Nov: IDA is the AI you talk to): the page is What IDA may do;
// the id, the route and the Settings section (ARGUS) stay, so every old link still opens it.
export const TOPIC: HelpTopic = {
  id: "argus-permissions",
  group: "argus",
  title: "What IDA may do",
  short: "What IDA may do",
  answer:
    "What IDA may do is the list of rules IDA follows before it does anything for you: for each kind of work, Always, Ask first or Never. It lives in {path}. You build it by answering IDA with Always allow, and you can change any line there.",
  learn: "To learn how to set what IDA may do:",
  path: ["Settings (the gear)", "ARGUS", "What IDA may do"],
  open: { label: "Open What IDA may do", route: "/app/services/argus_settings?view=permissions" },
  tour: ["settings.argus_permissions"],
  selfGuided: ["settings.argus_permissions"],
  asks: [
    "what ida may do",
    "what can ida do without asking",
    "what argus may do",
    "what can argus do without asking",
    "stop argus from sending without asking",
    "let argus send campaigns on its own",
    "change argus permissions",
    "argus always allow",
    "can argus give refunds",
    "argus limit",
  ],
  minutes: 3,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What it is",
      text: [
        "Before IDA does any work for you, it checks this list. Always means it goes ahead (within the limit). Ask first means it shows you a card and waits for Allow once, Always allow, Change something or No. Never means it does not do that kind of work and says so.",
        "The list starts with the defaults: looking at your data to answer and writing drafts are Always, refunds are Never, and everything else is Ask first. When you press Always allow on one of IDA's cards, that line changes here.",
        "Only an admin can change these. Every action IDA takes is recorded with who allowed it and when.",
      ],
    },
    {
      heading: "Steps: change a line",
      steps: [
        "Open Settings (the gear) → ARGUS → What IDA may do. The table has Kind of work, IDA may and Limit.",
        "Each line says Default, or when it was set and by whom.",
        "In IDA may, pick Always, Ask first or Never.",
        "Anything that goes out to your customers or moves money can be Always only with its limit, in the Limit column: Up to a number of people for campaigns, Up to an amount each for invoices and refunds (in dollars), and Up to a number a day for payment reminders and inquiry replies. Anything bigger still asks you.",
        "Press Save on the line. Saved. means IDA follows it from now on. If it can't be saved (the limit is missing, or you are not an admin), the line says why and keeps what you had.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Looking at your data to answer is always on and can't change: that is how IDA answers your questions.",
        "Refunds are Never and say Only you can change this. IDA never refunds anything unless you change this line yourself.",
        "Turn on a helper is Ask first, so IDA never turns one on until you allow it, unless you set that line to Always yourself.",
      ],
    },
  ],
};
