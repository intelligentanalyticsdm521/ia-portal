import type { HelpTopic } from "./types";

// Gate B for the 16 Nov 2026 launch (pricing page: ARGUS plans bought, STELLA Free, SPARK volume and Leads,
// FORGE "Book a discovery call", yearly 10% off, no IA Consulting card). Words read 16 Nov 2026 from:
//   src/pages/signup/SignupPage.tsx   the platform cards, the Monthly / Annual switch, each product's step
//   src/lib/signupLink.ts             what a getida.ai button asks for (plan, volume, Leads, SEO level, billing)
//   src/lib/stellaPlans.ts            STELLA Free's words
//   oliver-api lib/signupPricing.js   the ARGUS plan cards (Free, Standard, Pro, Business)
//   platform-api lib/featureCatalog.js  argusLevel (Pro and Business come with any product's Pro or Business)
// The pricing page is public, so the Tour and Self Guided run from Plan & Pricing (journeys/content/accountPages.ts
// PICK_PLANS_STEPS). Amounts live in Stripe and are never written here.
export const TOPIC: HelpTopic = {
  id: "choose-your-plans",
  group: "start",
  title: "Pick your plans on the pricing page",
  short: "Pick your plans",
  answer:
    "You pick a plan for each product on the pricing page, with the full price shown before anything is charged. ARION, SPARK, OLIVER, STELLA, ARGUS and FORGE's HESTIA for Nonprofits are bought there, each with a Free plan where one exists; FORGE's other lines book a discovery call. A product you already have is changed in {path}. That page shows each product's card, its plan and what it includes.",
  learn: "To learn how plans work:",
  path: ["Account menu (top right)", "Business settings", "Plan & Pricing"],
  open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
  tour: [
    "settings.plans_where",
    "settings.plans_cards",
    "settings.plans_cycle_free",
    "settings.plans_arion_spark",
    "settings.plans_stella_argus",
    "settings.plans_after_payment",
    "settings.settings_plan_pricing",
  ],
  selfGuided: ["settings.settings_plan_pricing"],
  asks: [
    "which plan should I pick",
    "how do I sign up",
    "where is the pricing page",
    "is there a free plan",
    "how much is yearly billing",
    "what does argus cost",
    "what is argus free",
    "how many workflows do I get",
    "what is included in argus standard",
    "what is stella free",
    "how do I buy spark",
    "what is spark leads",
    "how do I get custom software",
    "book a discovery call",
  ],
  minutes: 4,
  updated: "2026-11-16", // 16 Nov 2026 later: the ARGUS card on Plan & Pricing (components/billing/ArgusPlanCardDetails.tsx)
  sections: [
    {
      heading: "Where you pick a plan",
      text: [
        "A product you do not have yet is bought on the pricing page. The Start and plan buttons on getida.ai open it with your choice already filled in, so you do not pick twice.",
        "A product you already have is changed in Account menu (top right) → Business settings → Plan & Pricing.",
        "Either way, you see the plan, what it includes and the full price on the payment page before anything is charged.",
      ],
    },
    {
      heading: "Steps: pick a product and a plan",
      steps: [
        "Open the pricing page. One card for each product: ARION, SPARK, OLIVER, STELLA, ARGUS and FORGE (HESTIA for Nonprofits). Press the one you want.",
        "Choose Monthly or Annual at the top. Annual takes 10% off, and each plan shows its yearly total.",
        "Pick the plan. A Free plan needs no card and says so on its button; you can move to a paid plan any time.",
        "Press the button at the bottom of the step. A paid plan goes on to the payment page, where the full price is shown first. A Free plan goes straight to setting up your account.",
        "After payment the page says Your payment went through. We are setting up your account. (After a Free plan: We are setting up your account.) It moves on by itself as soon as your account is ready, usually in under a minute. Check again asks at once.",
        "Then come the steps for everything you bought. ARION alone: create your sign-in, then build your website. ARION with another product: 1 Create your sign-in, 2 Your company (Tell us about your business, once for every product), 3 Build your website (ARION), 4 Open my portal. Any other product: Tell us about your business, then create your sign-in.",
      ],
    },
    {
      heading: "What each product asks you to pick",
      text: [
        "ARION: Free (one website on a free address; Start free opens Start your free website) or a paid plan. Under the plans are the SEO levels Essentials, Growth and Authority; each is priced on its own, and you can add one later.",
        "SPARK: Free, or two choices. First how much you send: the slider sets your contacts, emails and texts. Then the features you want, Pro or Business. A SPARK Leads card (Essentials, Growth or Authority) adds lead search. The total at the bottom updates as you move.",
        "OLIVER: plan cards side by side. OLIVER Payments is free.",
        "STELLA: STELLA Free comes first: real books, with bank data brought in by importing statements. Automatic bank sync and the paid plans are extra.",
        "FORGE: See HESTIA plans opens HESTIA for Nonprofits: Standard, Pro or Premium, with 5, 10 or 25 staff users; volunteers are free, and more staff users can be added. Custom Data Solutions and IDA Visual Analytics are built with you, so under the button they say Book a discovery call. Consulting is not on the pricing page.",
      ],
    },
    {
      heading: "ARGUS plans",
      text: [
        "ARGUS is the automations. Free comes with every account: workflow templates, Automations, Needs you, a health watch over your whole business and the accounts your products connect.",
        "Standard switches on 3 workflows and lets you build your own in the Workflow Builder. Pro switches on 10. Business switches on 50 and adds webhook connections, where another system starts a workflow or a workflow calls another system.",
        "Pro and Business are also included with any Pro or Business plan on any product, so you do not buy them twice. Outside apps for your workflows are coming soon.",
        "At your plan's number, Switch on says so and holds the next workflow back until you switch another off or move up a plan.",
        "Already have an account? Account menu (top right) → Business settings → Plan & Pricing: the ARGUS card says your ARGUS plan, or the level your Pro or Business plan includes. See plans shows the four plans, Monthly or Yearly, and Choose ARGUS and the plan you want. A paid ARGUS plan can move to ARGUS Free at the end of its period.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Nothing is charged until the payment page, and its price is the one you were shown.",
        "Changing or ending a paid plan is done in Plan & Pricing, on that product's card. This Tour and Self Guided only point at buttons; they never press one.",
        "When a paid STELLA or ARGUS plan ends, you drop to its Free plan, never off, and what you made stays.",
      ],
    },
  ],
};
