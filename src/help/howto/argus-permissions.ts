import type { HelpTopic } from "./types";

// Words read 11 Nov 2026 from src/pages/ida/IdaSettingsPage.tsx and src/lib/idaSettings.ts
// (Settings > IDA, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html: "IDA = AI, platforms = agents"),
// src/lib/argusDo.ts (MODE_LABELS, LIMIT_WORDS, FIXED_NOTE, ruleProblem), matched to LUMEN's registry
// (src/services/argus/doer/registry.js): one list per agent, live lines with Always / Ask first / Never,
// Coming lines with no switch, and the four things IDA never does on her own.
// Its Tour and Self Guided are the page's stop in the Settings walkthrough (journeys/content/argusPages.ts
// ida_settings); the Self Guided never presses Always, Ask first, Never or Save.
// The id stays argus-permissions so every old Help link still opens it.
// 12 Nov 2026 (approved simple Settings > IDA menu): What IDA may do is its own menu row (no tabs).
export const TOPIC: HelpTopic = {
  id: "argus-permissions",
  group: "argus",
  title: "What IDA may do",
  short: "What IDA may do",
  answer:
    "What IDA may do is the list of everything each agent can do for IDA, grouped by product and area: for each line, Always, Ask first or Never. It lives in {path}. A line marked Coming has no switch until IDA can do it, and IDA never does four things on her own: users and sign-in, deleting data, paying out of the bank, plans and billing.",
  learn: "To learn how to set what IDA may do:",
  path: ["Settings (the gear)", "IDA", "What IDA may do"],
  open: { label: "Open What IDA may do", route: "/app/services/argus_settings?view=ida&tab=do" },
  tour: ["settings.ida_settings"],
  selfGuided: ["settings.ida_settings"],
  asks: [
    "what ida may do",
    "what can ida do without asking",
    "ida settings",
    "ida permissions",
    "what argus may do",
    "what can argus do without asking",
    "stop ida from sending without asking",
    "let ida send campaigns on its own",
    "change ida permissions",
    "ida always allow",
    "can ida give refunds",
    "ida limit",
    "what did ida do",
  ],
  minutes: 4,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What it is",
      text: [
        "IDA is the AI you talk to. Each product is an agent she calls: ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. Before IDA does any work for you, she checks this list.",
        "Always means she goes ahead (within the limit). Ask first means she shows you a card and waits for Allow once, Always allow, Change something or No. Never means she does not do it and says so.",
        "The list starts with the defaults: looking at your data to answer, writing drafts, proposing changes to your website pages (nothing changes until you press Approve), sorting bank lines, and sending payment reminders up to 10 a day are Always; everything else that sends or charges is Ask first. When you press Always allow on one of IDA's cards, that line changes here.",
        "Only an admin can change these. Every action IDA takes is recorded with who allowed it and when, on What IDA did (Settings (the gear) → IDA → What IDA did).",
      ],
    },
    {
      heading: "Steps: change a line",
      steps: [
        "Open Settings (the gear) → IDA → What IDA may do.",
        "Each heading is one agent, with how many things IDA can do there, how many are on Always, and how many are coming. Every product is first; press ARION, SPARK, OLIVER, STELLA, FORGE or ARGUS to open it. The table has Area, What IDA can do, Allowed and Limit.",
        "Each line says Default, or when it was set and by whom.",
        "In Allowed, press Always, Ask first or Never. The line saves straight away and says Saved.",
        "Sending invoices, proposals, payment reminders, inquiry replies and campaigns can be Always only with a limit in the Limit column: the most per invoice or per proposal (in dollars), the most per day, or the most people per send. If you press Always before the limit is set, the line says so and the box is ready: type the limit and press Save. Anything bigger than the limit still asks you.",
        "If a line can't be saved (you are not an admin, or the limit is missing), it says why and keeps what you had.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "A line marked Coming is listed so you can see what is next, like writing and scheduling social posts or replying to reviews. It has no switch until IDA can do it.",
        "Whatever is set, IDA always asks you first before anything to do with users and sign-in, deleting data, paying out of the bank, or plans and billing. Always can't be chosen for those.",
        "Looking at your data to answer is always on and can't change: that is how IDA answers your questions.",
        "Refunds are Coming: IDA doesn't refund anything. You can refund a payment yourself in OLIVER under Invoices.",
        "Publish website changes (ARION, Website) is how IDA puts a change on a website built in Website Studio: each change waits for your Approve in Ask IDA, after you see it and can preview the page. It can be Ask first (the default) or Never, never Always. It says Coming until it is switched on for your business. The How To Change your website by asking IDA has every step.",
        "Change a post's categories and tags (ARION, Website) is Ask first: IDA shows the post with its categories and tags before and after, and changes nothing until you press Allow once. Undo puts the old ones back. Your website shows the change the next time you publish.",
        "Switch on an agent's job is Ask first, so IDA never switches one on until you allow it. The jobs themselves are on Settings (the gear) → IDA → Agents.",
      ],
    },
  ],
};
