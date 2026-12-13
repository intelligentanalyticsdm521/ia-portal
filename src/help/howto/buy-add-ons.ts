import type { HelpTopic } from "./types";

// Add-ons bought in the app (item 3.8, walks/MOCKUP_ADDON_PURCHASE_2026-11-10.html, built 16 Nov 2026, Gate B).
// Words read 16 Nov 2026 from:
//   src/components/billing/AddonsSection.tsx     the cards, the buttons, the window that shows the price, the notices
//   src/lib/addonOffers.ts                        every sentence the section and the window show
//   src/components/spark/SparkUsagePastPlan.tsx   "Past your plan in <month>" on the SPARK plan page
// The Tour and Self Guided are the Settings walkthrough's Add-ons step (journeys/content/accountPages.ts
// ADDONS_STEP); the practice opens Add and stops before the button that buys. Amounts live in the catalog
// and Stripe and are never written here.
export const TOPIC: HelpTopic = {
  id: "buy-add-ons",
  group: "start",
  title: "Add or remove an add-on",
  short: "Add-ons",
  answer:
    "Add-ons are extras for the products you have: extra users, crew-only members (a crew member with no business login, billed past your included users), storage, Booking pages, the custom domain, mailboxes and senders, Digital Marketing, the IDA Shop, Newsletter Studio and SPARK texts. They live in {path}, one card for OLIVER, ARION and SPARK, each add-on with its price a month. Add shows what is charged today and each month before anything is charged.",
  learn: "To learn how to add, change or remove one:",
  path: ["Account menu (top right)", "Business settings", "Plan & Pricing"],
  open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing#addons" },
  tour: ["settings.settings_addons", "settings.spark_usage"],
  selfGuided: ["settings.settings_addons"],
  asks: [
    "buy an add-on",
    "add an extra user",
    "add a crew-only member",
    "add more storage",
    "add booking pages",
    "buy a custom domain",
    "add a mailbox",
    "add a sender",
    "add texts to spark standard",
    "digital marketing add-on",
    "remove an add-on",
    "cancel an add-on",
    "what am i charged past my plan",
    "extra emails charge",
  ],
  minutes: 4,
  updated: "2026-11-17",
  sections: [
    {
      heading: "Where add-ons are",
      asks: [
        "where are the add-ons",
        "what add ons can i get",
        "list of extras for my products",
        "an add-on says included in standard",
        "an add-on says not on free",
        "coming soon on an add-on",
        "add the custom domain first",
        "is an extra mailbox the same as an extra sender",
        "one custom domain for my website and my email",
      ],
      text: [
        "Open Account menu (top right) → Business settings → Plan & Pricing. Add-ons are under your product cards: one card for OLIVER, one for ARION and one for SPARK, for the products you have.",
        "Each add-on says what it gives you and its price a month. Instead of a button, some say why, with your plan's name in it: Included in Business (your plan has it already; it names your plan, for example Included in Standard), Not on Pro (a higher plan has it; for example Not on Free), On your plan (you added it), Coming soon (not for sale yet), or Add the custom domain first (a mailbox needs your own domain).",
        "The custom domain is one purchase for your website and your SPARK sending domain. An extra mailbox in ARION and an extra sender in SPARK are the same mailbox.",
        "Automatic bank sync for STELLA Free is on the STELLA card at the top of the page.",
      ],
    },
    {
      heading: "Steps: buy an add-on",
      asks: [
        "add an extra user",
        "pay for one more user seat",
        "add texting to my plan",
        "add a text message pack",
        "get more storage space",
        "get another mailbox",
        "turn on digital marketing",
        "choose button for digital marketing",
        "what will i be charged today for an add-on",
        "minus and plus to pick how many",
        "continue to payment on a free plan",
        "add for the amount today button",
        "my card was declined adding an add-on",
        "you keep your price",
        "the price changed while the window was open",
        "which card does an add-on charge",
      ],
      steps: [
        "On the add-on's row, press Add. For Digital Marketing press Choose, then pick Essentials, Growth or Authority.",
        "A window shows the price before anything is charged. Today: what is charged now for the rest of this billing period. Then what it costs each month from your next bill.",
        "For extra users, storage, mailboxes or text packs, use the minus and plus to pick how many. If you already have some at an older price, the window says you keep your price.",
        "With a paid plan, the button says Add for the amount today, and it charges the card on your plan. If the card is declined, nothing changes.",
        "With no plan to add it to (a Free plan), the button says Continue to payment: you enter your card on the next page and pay the first month.",
        "If the price changed, or the window sat open 15 minutes, nothing is charged and the new price shows. Press the button again to agree to it, or Cancel.",
      ],
    },
    {
      heading: "Steps: change or remove an add-on",
      asks: [
        "cancel an add-on i don't need",
        "take off seats i don't use",
        "i have 3 extra users and only need 1",
        "remove some button",
        "fewer mailboxes",
        "reduce my text packs",
        "change my digital marketing level",
        "switch digital marketing from growth to essentials",
        "drop an add-on",
        "does unused time come off my next bill",
        "keep button on an add-on",
        "when does a removed add-on end",
        "stop paying for extra storage",
      ],
      steps: [
        "For an add-on you have more than one of, press Change. Use Remove some instead to take some off: the window shows your new monthly price and the unused time that comes off your next bill.",
        "For Digital Marketing, press Change and pick another level. Switching shows the new level for the rest of this period, the old level you won't use taken off, and the total today.",
        "For any other add-on you have, press Remove. When it is the only thing on its bill, it stays on until the end of the period you paid for, then ends, and nothing more is charged.",
        "Press Keep to leave it as it is.",
      ],
    },
    {
      heading: "When your plan changes",
      asks: [
        "my new plan already includes an add-on i pay for",
        "booking pages add-on and my plan both have it",
        "remove the add-on note above the cards",
        "my plan no longer fits an add-on",
        "is an add-on removed for me when i change plans",
        "i upgraded and still pay for the add-on",
      ],
      text: [
        "If your new plan includes an add-on you pay for (Booking pages on OLIVER Pro, for example), a note above the cards says so with Remove the add-on. If your plan no longer fits an add-on, the note offers Remove it and a way back to the plan that does. Nothing is removed for you.",
      ],
    },
    {
      heading: "Usage past your SPARK plan",
      asks: [
        "what am i charged past my plan",
        "i went over my emails",
        "overage on my spark plan",
        "past your plan on the spark plan page",
        "what does not billed yet mean",
        "blocks of 1,000 emails",
        "i went over my contacts",
        "postcards past my plan",
        "what gets added to my next bill for going over",
      ],
      text: [
        "Account menu (top right) → Business settings → Plan & Pricing, then Manage plan on the SPARK card. Under this month's usage, Past your plan shows what you used past what your plan includes: emails and contacts in blocks of 1,000 (1 to 1,000 over is one block; contacts count the highest number in the month) and postcards one by one.",
        "The total says what it adds to your next bill. While billing for usage past your plan is coming soon, it says Not billed yet and nothing is charged.",
      ],
    },
    {
      heading: "Good to know",
      asks: [
        "why can't i see the add buttons on add-ons",
        "who can buy add-ons",
        "i see add-on prices but no buttons",
        "only an admin can add or remove add-ons",
        "does the add-ons tour buy anything",
      ],
      text: [
        "Only a business admin can add or remove add-ons. A team member sees the prices without buttons.",
        "This Tour and Self Guided open Add to show the price and stop there: the button that buys is your own step.",
      ],
    },
  ],
};
