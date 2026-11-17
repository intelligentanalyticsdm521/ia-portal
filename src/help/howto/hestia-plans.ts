import type { HelpTopic } from "./types";

// Gate B for HESTIA on the sign-up (16 Nov 2026; feat/hestia-selfserve-1116). Words read 16 Nov 2026 from:
//   src/pages/signup/SignupPage.tsx   the FORGE card (See HESTIA plans, Book a discovery call), the HESTIA step
//   oliver-api lib/signupPricing.js   the HESTIA plan cards (staff users, what each plan adds)
//   platform-api lib/hestiaStaff.js   the staff users each plan includes, what Invite teammate says when full
//   src/pages/settings/TenantSettings.tsx  Plan & Pricing's FORGE card (the HESTIA plans for a business that has none)
//   src/pages/forge/hestiaPlanLadder.json  which plan has which feature (17 Nov 2026, the plan ladder), and
//   src/pages/forge/ForgePlanLock.tsx      what a feature above the plan looks like (the Not in your plan card)
// The pricing page is public, so the Tour and Self Guided run from Plan & Pricing. Amounts live in Stripe
// and are never written here.
export const TOPIC: HelpTopic = {
  id: "hestia-plans",
  group: "start",
  title: "Buy HESTIA for your nonprofit",
  short: "HESTIA plans",
  answer:
    "HESTIA for Nonprofits is bought on the pricing page: press See HESTIA plans on the FORGE card and pick Standard, Pro or Premium. A business that already has an account adds it in {path}, on the FORGE card. Each plan includes a number of staff users; volunteers are free.",
  learn: "To learn how HESTIA's plans work:",
  path: ["Account menu (top right)", "Business settings", "Plan & Pricing"],
  open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
  tour: ["settings.settings_plan_pricing"],
  selfGuided: ["settings.settings_plan_pricing"],
  asks: [
    "how do I buy hestia",
    "how much is hestia",
    "hestia plans",
    "nonprofit software",
    "case management for my nonprofit",
    "how many staff users does hestia include",
    "do volunteers count as users",
    "add more staff users",
    "what is forge",
    "custom data solutions",
  ],
  minutes: 3,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What HESTIA is",
      text: [
        "HESTIA for Nonprofits is case management, volunteers, funders and grants in one place, with fundraising on the way. It is part of FORGE, the software built for you on the same platform, and it is one price for your whole organization.",
        "FORGE's other lines, Custom Data Solutions and IDA Visual Analytics, are set up with you, so their card says Book a discovery call instead.",
      ],
    },
    {
      heading: "Steps: buy HESTIA on the pricing page",
      steps: [
        "Open the pricing page. On the FORGE card, press See HESTIA plans.",
        "Choose Monthly or Annual at the top. Annual takes 10% off, and each plan shows its yearly total.",
        "Pick Standard, Pro or Premium. Each card says how many staff users it includes and what it adds.",
        "Type your email and press Continue to checkout. The payment page shows the full price before anything is charged.",
        "After payment, create your sign-in and answer Tell us about your business. HESTIA is then under Custom Software on the left, set up with its starter lists.",
      ],
    },
    {
      heading: "Steps: add HESTIA to a business you already have",
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing.",
        "On the FORGE card, press the HESTIA plan you want. You see the price on the payment page before you pay.",
      ],
    },
    {
      heading: "What each plan has",
      text: [
        "Every plan has Overview, Reports and the Board summary, Clients, Assistance and Services (with Assigned to and My clients), Funders and Funding Applications, Volunteers and Providers, Organization Setup and Customize, and the switches Documents, Volunteer hours, Outcomes and Payments on assistance.",
        "HESTIA Pro adds Fundraising (Donations, Campaigns, Pledges, Recurring Gifts, Funds, Acknowledgements and the fundraising reports), People with merging, Board review, Scheduled report emails and Email acknowledgements to donors.",
        "HESTIA Premium adds Intake and Roles (a role for each member, limiting staff to their own clients, and what board members see in Reports).",
      ],
    },
    {
      heading: "What you see for a feature above your plan",
      text: [
        "Nothing is hidden. The menu row stays where it is with a small lock, and its tip names the plan that has it.",
        "The page says Not in your plan over a greyed view of itself, with the feature's name, the plan that has it, that plan's monthly price and a View plans button that opens Plan & Pricing.",
        "Under HESTIA → Settings → Customize → Features, a switch above your plan shows locked and cannot be turned on. In Reports, the Fundraising tab and its reports show a small lock.",
        "Your records are never touched by a plan: moving up a plan opens the pages, and moving down only locks them.",
      ],
    },
    {
      heading: "Staff users and volunteers",
      text: [
        "Standard includes 5 staff users, Pro 10 and Premium 25. A staff user is anyone who signs in to your business, or has an invitation waiting. Volunteers are records in HESTIA and never sign in, so they are always free.",
        "When your plan is full, Invite teammate says so and holds the next invitation back. Nobody already on your team is ever switched off. To invite more, contact us to add staff users, or move to the next plan in Plan & Pricing.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Changing or ending HESTIA is done in Plan & Pricing, on the FORGE card. When it ends, HESTIA's pages go away from the menu; your records stay.",
        "This Tour and Self Guided only point at buttons; they never press one.",
      ],
    },
  ],
};
