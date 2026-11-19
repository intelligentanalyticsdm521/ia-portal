import type { HelpTopic } from "./types";

// Business groups, phase 1 (approved mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html, built
// 11 Nov 2026, Gate B). Words read 11 Nov 2026 from:
//   src/components/BusinessPicker.tsx            the top bar: Business: <name>, Your businesses,
//                                                All businesses, + Add a business to your group
//   src/pages/businesses/AllBusinessesPage.tsx   All businesses: a tile per business with Open,
//                                                AI usage, one allowance for the group
//   src/pages/businesses/AddBusinessPage.tsx     Add a business: Business name, Products, the
//                                                discount line, Add <name>
// The Tour and Self Guided are the Settings walkthrough's Your businesses steps
// (journeys/content/accountPages.ts). The practice stops before Add, which makes a real business.
export const TOPIC: HelpTopic = {
  id: "business-group",
  group: "start",
  title: "Run several businesses from one sign-in",
  short: "Your businesses",
  answer:
    "When you own more than one company, they are a business group under one sign-in. The business picker at the top of every page (beside your name, from {path} on) switches between them; All businesses shows them side by side with one AI usage allowance; and Add a business to your group adds another company with its own plans. Each business keeps its own customers, money, books and websites.",
  learn: "To learn how to switch businesses, see them together and add one:",
  path: ["Home"],
  open: { label: "Open All businesses", route: "/app/businesses" },
  tour: ["settings.settings_business_picker", "settings.settings_all_businesses", "settings.settings_add_business"],
  selfGuided: ["settings.settings_business_picker", "settings.settings_add_business"],
  asks: [
    "i have two businesses",
    "second business",
    "sister company",
    "add a business",
    "add another company",
    "all businesses",
    "business group",
    "manage two companies",
  ],
  minutes: 4,
  updated: "2026-11-11", // phase 2 (same day): IDA's card and Money across your businesses
  sections: [
    {
      heading: "What a business group is",
      asks: [
        "what is a business group",
        "i own two companies can i use one login",
        "is a second location a second business",
        "a new brand of the same company",
        "what is shared across my businesses",
        "what stays separate for each business",
        "two llcs under one sign-in",
        "do my businesses share customers",
      ],
      text: [
        "A business group is two or more companies with the same owner, each its own business (its own LLC, its own books), under one sign-in. A new location or brand of the same company is not a second business: it stays in that business, with a website or a location of its own.",
        "Shared across the group: the sign-in, the business picker, All businesses, one bill where the lower plan of each product is half price, and one AI usage allowance. Kept per business: customers, lists and consent, campaigns, quotes and invoices, books and bank feeds, websites, and each business's own plans.",
      ],
    },
    {
      // 17 Nov 2026: switching has its own How To now, for everyone with two or more businesses
      // (help/howto/switch-businesses.ts); the steps live there, once.
      heading: "Good to know: switching between them",
      asks: ["the picker shows each business's plan", "a business from the other brand opens at its own address", "where are the steps to switch in a group"],
      text: [
        "The business picker at the top of the page lists each business you run, with its plan for each product. Press one to work in it; a business from the other brand opens at its own address. The steps, and what to do when a business is missing, are in Switch between your businesses.",
      ],
    },
    {
      heading: "See all your businesses together",
      asks: [
        "total revenue across both companies",
        "all businesses page",
        "compare my businesses side by side",
        "combined numbers for my companies",
        "money across your businesses",
        "open button on a business tile",
        "which business used the ai usage",
        "one allowance for the group",
        "new contacts were already customers of my other business",
        "show me on ida's card",
        "not now on ida's card",
        "income expenses and net for each business",
        "open invoices across all my businesses",
      ],
      steps: [
        "Open the business picker and press All businesses.",
        "Each business has a tile with this month's key numbers from the products it has: revenue and open invoices from OLIVER, new contacts from SPARK, website leads from ARION.",
        "Press Open on a tile to work in that business.",
        "AI usage, one allowance for the group: your businesses share one AI usage allowance, each business's included allowance added together. The bar and the sentence under it show how much each business used this month.",
        "IDA's card shows when this month's new contacts of one business were already customers of another: Show me opens a list of the others in SPARK > Lists (see Customers of more than one of your businesses); Not now hides it for this month.",
        "Money across your businesses: OLIVER's revenue this month and open invoices, and STELLA's income, expenses and net this month, for each business and added up. It is read only: each business keeps its own books, invoices and payment account. Open a business to change anything.",
      ],
    },
    {
      heading: "Add a business to your group",
      asks: [
        "start a second company under my login",
        "add a sister company",
        "add a new llc",
        "pick products for the new business",
        "the green line about half price",
        "create another business",
        "set up my other company here",
        "leave a product off for the new business",
      ],
      open: { label: "Open Add a business", route: "/app/businesses/add" },
      steps: [
        "Open the business picker and press Add a business to your group.",
        "Type the new company's name under Business name.",
        "Under Products, pick a plan for each product it needs and leave the rest Off.",
        "Read the green line: it says which of the new plans are the lower plans in your group, and so half price.",
        "Press Add with the company's name. The business is made under your sign-in and joins your group. Press Open to work in it.",
      ],
    },
    {
      heading: "Who can do this",
      asks: [
        "who can add a business to the group",
        "why can't i add a business",
        "can a team member see all my businesses",
        "owner or admin of every business",
        "who can link a business to my group",
      ],
      text: [
        "Only someone who is an owner or admin of every business in the group can add or link a business. Each business can add its own team members, and a team member sees only the businesses they were invited to.",
      ],
    },
  ],
};
