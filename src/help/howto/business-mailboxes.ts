import type { HelpTopic } from "./types";

// Business mailboxes on your own domain (PLAN_IDA_WORK item 7.7; mockup
// knowledge-base/walks/MOCKUP_BUSINESS_MAILBOXES_2026-11-10.html, built 16 Nov 2026 on its Recommended
// answers; Gate B). Words read 16 Nov 2026 from:
//   src/arion/pages/hosting/HostingMailboxes.tsx   the list, Add mailbox, the password, Email records
//   src/lib/mailboxesApi.ts                          status words, refusal links, the mail app line
//   arion-api lib/mailboxes/allowance.js, limits.js  the refusal sentences and the limits sentence
// The Tour and Self Guided are the Digital Presence walkthrough's Mailboxes step (journeys/content/
// arionPages.ts arion_mailboxes). The practice stops before Make mailbox, which makes a real mailbox.
// Prices are not written here: the refusal says the price from the catalog, and Plan & Pricing > Add-ons
// shows it before anything is charged. IDA staff's Mailboxes waiting page is one of the platform team's
// own pages, which Help leaves out (scripts/gen-help-index.mjs).
// 17 Nov 2026: that staff page also lists cold sending domains waiting on a person (state M of
// knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html). It is still a platform team page, so
// there is nothing to add here; the owner side is in help/howto/set-up-lead-gen.ts.
export const TOPIC: HelpTopic = {
  id: "business-mailboxes",
  group: "arion",
  title: "Make a business mailbox on your own domain",
  short: "Business mailboxes",
  answer:
    "Business mailboxes are email addresses on your own domain, like info@ or sales@. They live in {path}. The page lists your mailboxes and how many your plan has (Standard 1, Pro 3, Business 10; on Free your own domain brings one), makes a new one with its password shown once, sets a new password, and lists the email records your domain needs. More mailboxes, and your own domain, are added on Plan & Pricing > Add-ons.",
  learn: "To learn how to make a business mailbox:",
  path: ["Digital Presence", "Hosting", "Mailboxes"],
  open: { label: "Open Mailboxes", route: "/app/services/arion_mailboxes" },
  tour: ["arion.arion_mailboxes"],
  selfGuided: ["arion.arion_mailboxes"],
  asks: [
    "make an email address on my domain",
    "set up info@ my business",
    "business email",
    "add a mailbox",
    "add another mailbox",
    "how many mailboxes do i get",
    "reset my email password",
    "i forgot my mailbox password",
    "move my email from google",
    "what email records does my domain need",
    "read my business email on my phone",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What you get",
      text: [
        "A mailbox is an email address on your own domain, like info@ or sales@ followed by your domain. Your plan includes some: Standard 1, Pro 3, Business 10. On Free, your own domain (an add-on) brings one.",
        "Each mailbox shows how much it holds and how many emails it sends a day, under the list.",
        "A mailbox needs your own domain. If your website is not on your own domain yet, the page says so and points you to Domain & DNS.",
      ],
    },
    {
      heading: "Make a mailbox",
      steps: [
        "Open Digital Presence → Hosting → Mailboxes. The top line says how many of your plan's mailboxes are used, for example 2 of 3 used (ARION Pro).",
        "Press Add mailbox.",
        "Type the Mailbox name: the part before the @, for example info or sales. Letters, numbers, dots, dashes and underscores; it starts and ends with a letter or number.",
        "Type the Name people see if you like, for example Acme Plumbing Office. It is optional.",
        "Press Make mailbox. When it says the mailbox is ready, write the password down: it is shown once, and IDA does not keep it. Copy puts it on your clipboard.",
        "If it says IDA is setting this up, a step on our side is not done yet. You do not need to do anything: it turns Ready by itself.",
      ],
    },
    {
      heading: "When your plan's mailboxes are all in use",
      text: [
        "Add mailbox says Your plan has 3 mailboxes and all are in use, with the price of another and a link, Add a mailbox. The link opens Plan & Pricing > Add-ons, where Add on the extra mailbox shows the price before anything is charged. Come back to Mailboxes and press Add mailbox again.",
        "With no domain of your own, it says A business mailbox needs your own domain, with Add your own domain: the same Add-ons list, where your own domain comes with your first mailbox.",
      ],
    },
    {
      heading: "New password and Remove",
      steps: [
        "Press New password beside a Ready mailbox. The new password shows once: write it down, then use it in your mail app.",
        "Press Remove beside a Ready mailbox, then OK to remove it and the mail in it. The place it used in your plan is free again.",
      ],
    },
    {
      heading: "Read your mail",
      text: [
        "Read your mail at webmail or in any mail app on your phone or computer. The settings are under the list: the incoming server (port 993) and the outgoing server (port 465), your full mailbox address and its password.",
      ],
    },
    {
      heading: "Your domain's email records",
      text: [
        "Email records for your domain are listed below your mailboxes: MX (where mail goes), SPF and DKIM (that your mail is really from you) and DMARC (what to do with mail that is not). Each says In place, To add, To update, or Yours, kept for a DMARC policy you already have.",
        "Where IDA looks after your domain, IDA adds these for you. Otherwise each says Add where your domain is managed: add them there.",
        "If mail for your domain goes somewhere else today (another email service), it says so, and nothing is changed until you press Switch my mail here. Switching moves all of that mail to these mailboxes, so make your mailboxes first.",
      ],
    },
  ],
};
