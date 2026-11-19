import type { HelpTopic } from "./types";

// Business groups, phase 1 (approved mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html, tab 4,
// built 11 Nov 2026, Gate B). Words read 11 Nov 2026 from
// src/components/billing/GroupBillCard.tsx (One bill for your group, at the top of Plan & Pricing:
// Product, Business, Plan, A month, 50% off, lower plan, Total, one card, You save ...).
// 12 Nov 2026 (Brandon, walk 2.7): the bill reads like the invoice, one block per business with
// its lines, Subtotal, Group discount, <business> total; then Subtotal, all businesses, Group
// discounts, Total a month, one card. Words below re-read from the new GroupBillCard.tsx. The Tour
// and Self Guided are the Settings walkthrough's Your group's bill step
// (journeys/content/accountPages.ts GROUP_BILL_STEP); the practice only previews a plan.
export const TOPIC: HelpTopic = {
  id: "group-bill",
  group: "start",
  title: "One bill for your business group",
  short: "Your group's bill",
  answer:
    "When your businesses are in a group, Plan & Pricing ({path}) starts with One bill for your group: each business with its plans as they appear on the invoice, its subtotal, its discount and its total, then the total for the group. For each product two or more of your businesses use, the highest plan is full price and every other business pays half. A product only one business uses is full price.",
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
  updated: "2026-11-12",
  sections: [
    {
      heading: "How the bill works",
      asks: [
        "how does billing work with two businesses",
        "which business pays half",
        "who gets the 50% off",
        "both businesses are on the same plan",
        "discount with three businesses",
        "the discount follows the lower plan",
        "is a product only one business uses discounted",
        "multi business discount",
      ],
      text: [
        "Each business picks its own plan for each product. For each product that two or more of your businesses use, the business on the highest plan pays full price and every other business pays half on that product. The discount follows the lower plan, whichever business it is.",
        "A product only one business uses is full price. With three or more businesses, the highest plan of each product is full price and every other business pays half. When two businesses are on the same plan, one of them pays half.",
      ],
    },
    {
      heading: "Read your group's bill",
      asks: [
        "one bill for your group",
        "where is the group bill",
        "group discount line",
        "total a month one card",
        "subtotal all businesses",
        "what do my businesses pay together each month",
        "each business's block on the bill",
        "what does my other company cost me",
      ],
      steps: [
        "Open the account menu (top right) and press Plan & Pricing. One bill for your group is at the top when your business is in a group.",
        "Each business has its own block: its plans as they appear on the invoice (for example ARION Pro, SPARK 50k Standard, OLIVER Standard) and what each costs a month.",
        "Under them: the business's Subtotal, its Group discount (which plans are at 50% off) and the business's total.",
        "At the bottom: Subtotal, all businesses, Group discounts, and Total a month, one card: what your businesses pay together each month.",
      ],
    },
    {
      heading: "See what a different plan would cost",
      asks: [
        "what would the group pay if i change a plan",
        "preview a plan change on the group bill",
        "change next to a plan on the bill",
        "undo button on the group bill",
        "open with the business's name",
        "does trying a plan on the bill change it",
      ],
      steps: [
        "Next to any plan, use Change to pick a different plan.",
        "The bill shows what it would be: the discount moves to whichever business is now on the lower plan.",
        "Nothing has changed yet. To change the plan, press Open with that business's name: its own Plan & Pricing opens, where the plan is changed and paid for.",
        "Press Undo to put the bill back.",
      ],
    },
    {
      heading: "AI usage",
      asks: ["do my businesses share ai usage", "one pool of ai usage for the group", "ai allowance added together", "where do i see the group's ai usage"],
      open: { label: "Open All businesses", route: "/app/businesses" },
      text: [
        "AI usage is one pool for the group: each business's included allowance added together, and every business draws from it. See it on All businesses in the business picker.",
      ],
    },
  ],
};
