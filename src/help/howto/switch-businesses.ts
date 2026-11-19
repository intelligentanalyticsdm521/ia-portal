import type { HelpTopic } from "./types";

// Your businesses (Brandon 17 Nov 2026, "yes to both, picker approved"; mockup
// walks/MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17.html). Gate B and B+. Words read 17 Nov 2026 from:
//   src/components/OwnBusinessPicker.tsx  the top bar for agency and platform staff: Business: <name>,
//                                         Your businesses, <kind> · <address>, Open now
//   src/components/BusinessPicker.tsx     the top bar for a business owner: the same picker with each
//                                         business's plans, and "Opens at <address>"
//   src/lib/businessAddress.ts            each business opens at its own address, in the same tab
//   platform-api lib/ownBusinesses.js     what the list holds (your own businesses, never a client's)
// The Tour and Self Guided are the Settings walkthrough's Your businesses steps
// (journeys/content/accountPages.ts SWITCH_BUSINESSES_STEP). The practice only opens the menu:
// pressing a business is the person's own choice (it reloads the page in that business).
export const TOPIC: HelpTopic = {
  id: "switch-businesses",
  group: "start",
  title: "Switch between your businesses",
  short: "Switch businesses",
  answer:
    "When you belong to two or more businesses, the business picker at the top of every page (beside your name, from {path} on) lists them under Your businesses. Press one to open it. Each business opens at its own web address in the same tab, so it wears its own name, colors and logo (an IDA business opens at app.getida.ai), and you stay signed in.",
  learn: "To learn how to switch, and what to do when a business is missing:",
  path: ["Home"],
  open: { label: "Open Home", route: "/app/overview" },
  tour: ["settings.settings_switch_businesses"],
  selfGuided: ["settings.settings_switch_businesses"],
  asks: [
    "how do I switch businesses",
    "switch between my businesses",
    "open my other business",
    "go to my other business",
    "change business",
    "where is my other business",
    "I can't see my other business",
    "my other business is missing",
    "business picker",
    "why did the colors change when I switched",
  ],
  minutes: 2,
  updated: "2026-11-17",
  sections: [
    {
      heading: "Switch between your businesses",
      asks: [
        "how do I switch businesses",
        "how do I switch business",
        "how do I open my other business",
        "go to my other business",
        "switch businesses",
        "change which company i'm in",
        "the business name at the top of the page",
        "get into my second company",
        "what does open now mean in the list",
        "your businesses list",
        "do i type my password again when i switch",
        "a new tab opened in my first business",
        "swap to my other llc",
      ],
      steps: [
        "Press the business name at the top of the page (Business: and the name, beside your name).",
        "Your businesses lists every business you belong to. The one you are in says Open now.",
        "Press the business you want. The page reloads in that business: its products, customers, money and websites.",
        "When that business opens on another brand's site (the line under its name says where, for example app.getida.ai), the same tab goes there. You stay signed in: there is no password to type.",
        "A new browser tab opens in your first business. Use the picker again to switch in that tab.",
      ],
    },
    {
      heading: "Each business opens at its own address",
      asks: [
        "why did the web address change when i switched",
        "why did the colors and logo change when i switched",
        "app.getida.ai address",
        "which address does my business open at",
        "the line under each business name",
        "is my data the same on either address",
      ],
      text: [
        "The web address decides the name, colors and logo you see. A business opens at the address of the brand it signed up with: an IDA business at app.getida.ai, a business that signed up with an agency at that agency's own address. So when you switch to a business from another brand, the address in your browser changes and the page wears that business's look. The line under each name in Your businesses says which address it opens at. Your sign-in and your data are the same on either address.",
      ],
    },
    {
      heading: "If you work for an agency",
      asks: [
        "i work at an agency where are my clients in the picker",
        "why aren't my clients in the business list",
        "access client portal button",
        "how does agency staff open a client",
        "the picker only shows my agency",
      ],
      text: [
        "An agency's team sees only its own businesses here: the agency itself and, for the platform's own team, IDA. The clients an agency looks after are never in this list. Open a client from Consulting instead (Consulting, then the client, then Access client portal).",
      ],
    },
    {
      heading: "Troubleshooting: seeing your other business",
      asks: ["my other business is not in the list", "i was added to a business but can't see it", "it asked me to sign in again after i switched"],
      steps: [
        "Check that you were added to the other business. The picker lists only businesses you belong to: ask that business's owner to invite you from Business settings, then Team Members, with the email address you sign in with.",
        "Sign out from the account menu (top right) and sign in again, so the list is read again.",
        "If the other business opened but asked you to sign in, sign in with the same email address. You land in the business you picked.",
        "If you are on an agency's team and the business is a client, it is not listed here on purpose: open it from Consulting.",
        "Still missing? Ask IDA and press Open a support ticket. It is filled in with your question and your business.",
      ],
    },
    {
      heading: "Who sees the picker",
      asks: [
        "why don't i have a business picker",
        "it just says welcome and my business name",
        "who gets the business picker",
        "is there a picker with only one business",
        "what an owner's picker shows",
      ],
      text: [
        "Anyone who belongs to two or more businesses. With one business, the top of the page shows Welcome and your business's name instead. A business owner's picker also shows each business's plans, All businesses and Add a business to your group (see Run several businesses from one sign-in).",
      ],
    },
  ],
};
