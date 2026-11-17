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
      heading: "Steps: buy a product and pick its plan",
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
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: change your plan",
      // 18 Nov 2026: the payment fees section (invoices-getting-paid) pulled "switch to a bigger plan" toward the card-on-file steps.
      asks: ["move up to a bigger plan", "upgrade or downgrade my plan", "how do I change my plan", "move to the free plan"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing.",
        "On the product's card, press Manage plan. The product's plan page opens with every plan side by side.",
        "Pick the plan you want and press its button. Moving up starts now and is prorated; moving down starts when the paid period ends, and the card says so (for example OLIVER Pro until November 1, then Payments). Keep my plan undoes a move down before it starts.",
        "STELLA's card has See other plans, and Move to STELLA Free with its own confirm: at the end of the paid period you drop to Free, and your books, reports and files stay.",
        "Only an admin of the business sees these buttons. A team member who is not an admin sees the plan and one sentence saying why there is no button.",
      ],
    },
    {
      heading: "Steps: end one product (cancel a subscription)",
      asks: ["stop paying for one product", "remove a product from my plan", "cancel one product"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing.",
        "On the product's card, press Remove (it names the product, for example Remove SPARK).",
        "The card asks first: SPARK stays on until the end of the period you paid for, then it ends. Your other products are not changed. Press Yes, remove SPARK, or Keep SPARK to leave it as it is.",
        "Until that day everything works as before. The card then says SPARK Standard until the end date, then it ends, with Keep SPARK to undo it.",
        "After it ends, the card says Your SPARK subscription ended, with Re-subscribe to pick up where you left off.",
      ],
    },
    {
      heading: "Steps: close your account",
      asks: ["cancel my whole account", "shut down my account", "delete my account"],
      steps: [
        "There is no single Close my account button: an account closes when every paid product is removed. First, if you want a copy of your data, open Account menu (top right) → Data & Privacy and press Request data export (a person prepares it and emails you).",
        "Open Account menu (top right) → Business settings → Plan & Pricing and press Remove on each paid product's card, then Yes, remove. Each one runs to the end of the period you paid for. Free plans cost nothing and need no removing.",
        "Your data is kept while you have a subscription and for 90 days after the last one ends, then it is deleted for good (Data & Privacy, Data retention policy).",
        "To have everything deleted sooner, or to close the account now, ask IDA \"close my account\" and press Open a support ticket under the answer: say you want the account closed and the data deleted, and our team does it and confirms at your account email.",
      ],
    },
    {
      heading: "Steps: get a copy of all your data",
      steps: [
        "Open Account menu (top right) → Data & Privacy.",
        "Under Data export, press Request data export. It files a request and emails you a confirmation with a reference number.",
        "A person puts the export together, so it is not an instant download. The page shows Export request open until it is ready, and you get an email when it is.",
        "Single lists export where they live: for example Export on a report, or the CSV downloads on a STELLA statement.",
      ],
    },
    {
      heading: "Steps: change your card on file or download your bill from us",
      asks: ["how do I update my card on file", "how do I change the card you charge each month", "where do I download my bill from you"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing.",
        "Press Payment method & invoices (on a product's card, or under Combined monthly subtotal). The payment page opens in a new tab.",
        "Change the card on file there, or open any invoice and download its PDF.",
        "Only an admin of the business sees the button.",
      ],
    },
    {
      heading: "Troubleshooting: your plan and billing",
      steps: [
        "A card says Your last payment didn't go through: press Update card on that card and put in a card that works. The plan stays on while you do.",
        "To see or download an invoice, or change the card on file, press Payment method & invoices on Plan & Pricing. The payment page opens in a new tab.",
        "A button you need is not there: billing buttons show only for an admin of the business. Ask an admin, or have one change your role in Account menu (top right) → Business settings → Team Members.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): the words that sit next to "plan" and "cancel".
    {
      heading: "Which plan is which: your subscription, your AI usage plan, your Strategic Business Plan and your Social plan",
      asks: ["which plan do you mean", "is my plan the same as my business plan", "where is my plan"],
      steps: [
        "The plan you pay for on each product (ARION, SPARK, OLIVER, STELLA, ARGUS, HESTIA): Account menu (top right) → Business settings → Plan & Pricing. Changing a plan, ending one and your bill from us are all there.",
        "Your AI usage plan (Standard, Extra or Max: how much AI and agent work a month): Account menu (top right) → Business settings → AI and agent usage.",
        "Your Strategic Business Plan is the plan IDA writes for the whole business. Press Ask IDA at the top of the left rail, then Strategic Business Plan at the top of the left list.",
        "Your Social plan is what you post and when, made with IDA. Open Digital Presence → Creative Studio → Social Hub and press the Plan tab.",
        "Your Financial Strategy (what each kind of job really earns, with its plan steps): Ledger & Reporting → Insights → Financial Strategy.",
        "Add-ons are extras on top of a plan (extra users, storage, mailboxes, texts). They are under the product cards on Plan & Pricing.",
      ],
    },
    {
      heading: "Which cancel is which: a plan, an add-on, the whole account, an invoice or a job",
      asks: ["what am I canceling", "cancel my subscription or close my account", "does canceling my plan delete my data"],
      steps: [
        "One product's plan: Account menu (top right) → Business settings → Plan & Pricing, then Remove on that product's card. It runs to the end of the period you paid for, and your other products are not changed.",
        "An add-on: on the same page, press Remove on the add-on's row.",
        "The whole account: there is no single button. Remove every paid product, and ask for your data first in Account menu (top right) → Data & Privacy. Your data is kept for 90 days after the last subscription ends.",
        "An invoice you sent a customer is not your plan: open it in Invoicing & Administration → Billing → Invoices and click Void.",
        "A job for a customer: open it from Invoicing & Administration → Jobs → Job Board. A canceled job moves to the Canceled tile.",
        "A subscription you bill a customer for (their recurring service, not yours with us): Invoicing & Administration → Billing → Subscriptions.",
      ],
    },
    {
      heading: "Steps: see which plans you have and what you pay",
      asks: ["what plan am I on", "how much am I paying a month", "when does my plan renew"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing.",
        "Each product you have has a card with its plan, its monthly price and a line saying when it renews (or the day it ends, if you removed it).",
        "Combined monthly subtotal adds the cards up. Payment method & invoices under it opens the payment page in a new tab, with the card on file and every bill we sent you.",
        "Manage plan on a card opens that product's plan page: this month's usage at the top, then every plan side by side with Your plan on the one you have.",
        "Add-ons you pay for are under the product cards, marked On your plan.",
        "A business in a group has One bill for your group at the top, with each business's plans and the group discount.",
      ],
    },
  ],
};
