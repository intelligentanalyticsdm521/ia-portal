import type { HelpTopic } from "./types";

// Words checked against src/components/spark/SendingDomainCard.tsx (the
// "Sending domain for Cold Emails" card), src/lib/sendingDomain.ts (its status
// words and the warm-up line) and src/pages/spark/SparkSenderDomainsPage.tsx
// (Sender setup, where the card sits), 31 Oct 2026.
export const TOPIC: HelpTopic = {
  id: "cold-email-setup",
  group: "spark",
  title: "Set up cold email: the sending domain and mailboxes",
  short: "Cold email setup",
  answer:
    "Cold emails to new leads go out from a separate sending domain and its own mailboxes, never from your everyday address, and replies come to your inbox. You set it up on the Sending domain for Cold Emails card in {path}. That card shows the domain, your sending mailboxes and how far each one is through its warm-up.",
  learn: "To learn how to set it up:",
  path: ["Settings (the gear)", "SPARK", "Senders"],
  open: { label: "Open Senders", route: "/app/services/spark_senders" },
  tour: ["settings.spark_senders"],
  selfGuided: ["settings.spark_senders"],
  asks: [
    "how do I set up cold email",
    "how do I set up a sending domain for cold emails",
    "how do I add a mailbox for cold email",
    "how do I set up mailboxes",
    "what is the warm up",
    "why can I only send a few cold emails a day",
    "where is my cold email domain",
    "how many cold emails can I send a day",
  ],
  minutes: 4,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What it is",
      text: [
        "Sending lots of first emails to people who don't know you yet is cold email. If it went out from your everyday address, a few spam complaints could hurt the email you send your customers. So cold emails go out from a separate domain (a name close to your business's) with its own sending mailboxes. Replies come to your inbox.",
        "The card appears once your business has a Leads package. It says how many sending mailboxes your plan comes with.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Open Settings (the gear) → SPARK → Senders. The page is called Sender setup.",
        "Find the card Sending domain for Cold Emails, above Your sending addresses.",
        "If it isn't set up yet, the card finds a domain for you and shows it under We'll set up.",
        "Under Your sending mailboxes (change any of them), check the names before the @. They are suggested from your name; click one and type to change it.",
        "Rather choose the name yourself? Click Pick your own sending domain, type a name and click Search. It shows .com and .net names that are free.",
        "When you are ready, click OK, set up (it shows the domain's name). We set up the domain and its mailboxes for your business; it is included in your Leads plan. In a Pick your own search, each result's Use this one button shows its monthly price, which is added to your plan if you choose that name instead. That is a real monthly charge, so press Use this one only when you mean to.",
        "Wait while it is set up. The status reads, in turn, Bought. Setting up its email records, then Email records set. Making the mailboxes, then Ready to send.",
      ],
    },
    {
      heading: "The warm-up",
      text: [
        "A brand-new mailbox can't send a lot on day one without looking like spam, so each one warms up: it sends 20 cold emails on its first day, then 5 more each day, up to 50 a day.",
        "Each mailbox's line shows its day, for example Day 2 of warming up: 3 of 25 sent today. Once warmed up it reads like 8 of 50 sent today. Sends left today across your mailboxes is the total you can still send today.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Your everyday senders (Add sender, Your sending addresses) are separate. Those are for your campaigns and newsletter to people who know you.",
        "Next, set up the Lead Journey under CRM & Marketing → Journeys & Automations → Journeys: it is the workflow that sends your cold emails.",
        "If the status reads Something went wrong; we've been told, there is nothing for you to do: we finish it.",
      ],
    },
  ],
};
