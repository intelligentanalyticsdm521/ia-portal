import type { HelpTopic } from "./types";

// Business groups, phase 1 (approved mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html, tab 4,
// built 11 Nov 2026, Gate B). Words read 11 Nov 2026 from
// src/components/billing/GroupBillCard.tsx (One bill for your group, at the top of Plan & Pricing:
// Product, Business, Plan, A month, 50% off, lower plan, Total, one card, You save ...). The Tour
// and Self Guided are the Settings walkthrough's Your group's bill step
// (journeys/content/accountPages.ts GROUP_BILL_STEP); the practice only previews a plan.
export const TOPIC: HelpTopic = {
  id: "group-bill",
  group: "start",
  title: "One bill for your business group",
  short: "Your group's bill",
  answer:
    "When your businesses are in a group, Plan & Pricing ({path}) starts with One bill for your group: every business's plan for each product and what it costs a month. For each product two or more of your businesses use, the highest plan is full price and every other business pays half. A product only one business uses is full price.",
  learn: "To learn how to read the bill and what the discount follows:",
  path: ["Account menu (top right)", "Business settings", "Plan & Pricing"],
  open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
  tour: ["settings.settings_group_bill"],
  selfGuided: ["settings.settings_group_bill"],
  asks: [
    "group bill",
    "one bill for my businesses",
    "discount for a second business",
    "half price plan",
    "50% off",
    "why is one plan half price",
    "what do my businesses cost",
    "sister company discount",
  ],
  minutes: 3,
  updated: "2026-11-11",
  sections: [
    {
      heading: "How the bill works",
      text: [
        "Each business picks its own plan for each product. For each product that two or more of your businesses use, the business on the highest plan pays full price and every other business pays half on that product. The discount follows the lower plan, whichever business it is.",
        "A product only one business uses is full price. With three or more businesses, the highest plan of each product is full price and every other business pays half. When two businesses are on the same plan, one of them pays half.",
      ],
    },
    {
      heading: "Read your group's bill",
      steps: [
        "Open the account menu (top right) and press Plan & Pricing. One bill for your group is at the top when your business is in a group.",
        "Each row is one business and one product, with its plan and what it costs a month.",
        "A half-price row shows the full price crossed out, what it costs now, and 50% off, lower plan.",
        "Total, one card is what your businesses pay together each month. The green line says what the half-price plans save you.",
      ],
    },
    {
      heading: "See what a different plan would cost",
      steps: [
        "In the Plan column, pick a different plan in any row.",
        "The bill shows what it would be: the discount moves to whichever business is now on the lower plan.",
        "Nothing has changed yet. To change the plan, press Open with that business's name: its own Plan & Pricing opens, where the plan is changed and paid for.",
        "Press Undo to put the bill back.",
      ],
    },
    {
      heading: "AI usage",
      text: [
        "AI usage is one pool for the group: each business's included allowance added together, and every business draws from it. See it on All businesses in the business picker.",
      ],
    },
  ],
};
