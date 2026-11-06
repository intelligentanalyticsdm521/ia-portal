import type { HelpTopic } from "./types";

// Words read 6 Nov 2026 from src/pages/argus/ArgusPermissionsPage.tsx and src/lib/argusDo.ts
// (PERMISSIONS_*, MODE_LABELS, LIMIT_WORDS, FIXED_NOTE, REFUND_NOTE, ruleProblem), matched to
// LUMEN's kinds (src/services/argus/doer/kinds.js on feat/argus-does-it) (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06, approved mockup tab 6). Its Tour and Self Guided are the
// page's stop in the Settings walkthrough (journeys/content/argusPages.ts argus_permissions);
// the Self Guided never presses Save.
export const TOPIC: HelpTopic = {
  id: "argus-permissions",
  group: "argus",
  title: "What ARGUS may do",
  short: "What ARGUS may do",
  answer:
    "What ARGUS may do is the list of rules ARGUS follows before it does anything for you: for each kind of work, Always, Ask first or Never. It lives in {path}. You build it by answering ARGUS with Always allow, and you can change any line there.",
  learn: "To learn how to set what ARGUS may do:",
  path: ["Settings (the gear)", "ARGUS", "What ARGUS may do"],
  open: { label: "Open What ARGUS may do", route: "/app/services/argus_settings?view=permissions" },
  tour: ["settings.argus_permissions"],
  selfGuided: ["settings.argus_permissions"],
  asks: [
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
  updated: "2026-11-06",
  sections: [
    {
      heading: "What it is",
      text: [
        "Before ARGUS does any work for you, it checks this list. Always means it goes ahead (within the limit). Ask first means it shows you a card and waits for Allow once, Always allow, Change something or No. Never means it does not do that kind of work and says so.",
        "The list starts with the defaults: looking at your data to answer and writing drafts are Always, refunds are Never, and everything else is Ask first. When you press Always allow on one of ARGUS's cards, that line changes here.",
        "Only an admin can change these. Every action ARGUS takes is recorded with who allowed it and when.",
      ],
    },
    {
      heading: "Steps: change a line",
      steps: [
        "Open Settings (the gear) → ARGUS → What ARGUS may do. The table has Kind of work, ARGUS may and Limit.",
        "Each line says Default, or when it was set and by whom.",
        "In ARGUS may, pick Always, Ask first or Never.",
        "Anything that goes out to your customers or moves money can be Always only with its limit, in the Limit column: Up to a number of people for campaigns, Up to an amount each for invoices and refunds (in dollars), and Up to a number a day for payment reminders and inquiry replies. Anything bigger still asks you.",
        "Press Save on the line. Saved. means ARGUS follows it from now on. If it can't be saved (the limit is missing, or you are not an admin), the line says why and keeps what you had.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Looking at your data to answer is always on and can't change: that is how ARGUS answers your questions.",
        "Refunds are Never and say Only you can change this. ARGUS never refunds anything unless you change this line yourself.",
        "Turn on a helper is Ask first, so ARGUS never turns one on until you allow it, unless you set that line to Always yourself.",
      ],
    },
  ],
};
