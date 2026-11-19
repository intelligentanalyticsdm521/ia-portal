import type { HelpTopic } from "./types";

// PLAN_IDA_WORK 7.6 (16 Nov 2026): change your website by asking IDA. Words read 16 Nov 2026 from
// src/components/argus/do/WebsiteChangeCard.tsx, src/lib/idaWebsiteChanges.ts (WEBSITE_CARD_WORDS) and
// src/lib/idaSettings.ts (the Publish website changes line), built from the mockup
// walks/MOCKUP_WEBSITE_CHANGES_BY_ARGUS_2026-11-10.html (refreshed 16 Nov: "Ask IDA").
// Its Tour and Self Guided are the Change your website by asking IDA stop of the Ask IDA to do it section
// (journeys/argusDoJourney.ts argusdo.website). The Self Guided never presses Approve.
// Behind IDA_WEBSITE_CHANGES (LUMEN and arion-api); until it is on, the line on What IDA may do says Coming.
export const TOPIC: HelpTopic = {
  id: "ida-website-changes",
  group: "ida",
  title: "Change your website by asking IDA",
  short: "Change your website by asking IDA",
  answer:
    "Tell IDA what to change on your website, like new opening hours or a new page for a service, in {path}. IDA only proposes: you see the change and can preview the page, then Approve puts it on your site through Website Studio, and Undo takes it back. It works on websites built in Website Studio, on Pro plans and up (IDA Advanced), never on a free website, and it never writes reviews or facts your business did not give.",
  learn: "To learn how to change your website by asking IDA:",
  path: ["Ask IDA"],
  open: { label: "Open Ask IDA", route: "/app/services/argus_chat?view=new" },
  tour: ["argusdo.website"],
  selfGuided: ["argusdo.website"],
  asks: [
    "change my website by asking ida",
    "ask ida to change my website",
    "change my hours on my website",
    "add a page to my website with ida",
    "ida add a page",
    "approve a website change",
    "undo a website change ida made",
    "preview a website change",
    "keep a new page as a draft",
    "why can't ida change my website",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      asks: [
        "what kinds of things can ida edit",
        "can ida change my pictures or forms",
        "will ida write reviews on my site",
        "why did ida refuse to add a price",
        "which plan lets ida edit my website",
        "can ida basic change my website",
        "does ida change a free website",
        "does anything go live before i approve",
        "ida told me it needs a fact first",
      ],
      text: [
        "Ask IDA can change the words on your website and add a new page, when you ask in your own words. IDA only proposes: nothing is on your website until you press Approve.",
        "It works on a website built in Website Studio. Changing words this way covers headings, text, buttons and your opening hours and phone number; pictures, forms, links and code stay as they are, and you change those in Website Studio.",
        "IDA never writes reviews, ratings or testimonials, and never adds a fact your business did not give, like a price, a guarantee or a number of years. When the new words would need one, IDA tells you instead of showing the change; say the fact in your request and ask again.",
        "It comes with IDA Advanced, on Pro plans and up. IDA Basic answers questions and does not write. It is not available on a free website.",
      ],
    },
    {
      heading: "Steps: change the words on a page",
      asks: [
        "can ida change my website for me",
        "ask ida to update my hours on the contact page",
        "have ida fix a typo on my site",
        "tell ida to reword a heading",
        "preview the page button",
        "approve button on a website change",
        "change it button on idas change",
        "throw away the change ida proposed",
        "what do the struck out words mean",
        "does a website change use my ai usage",
        "ida saved the change but did not publish",
        "update my phone number on my site by asking",
        "when is idas change live",
      ],
      steps: [
        "Press Ask IDA at the bottom right of any page, or Ask IDA at the top of the left rail.",
        "Type what to change and on which page, for example: Change our hours on the Contact page to 7 to 5, Monday to Saturday. Press the arrow.",
        "IDA shows Here is the change for the Contact page: the words now, struck out, and the new words under them. It uses a little of your AI usage this month.",
        "Press Preview the page to see the whole page with the change in it. Nothing is saved.",
        "Press Approve to put it on your website. Press Change it to tell IDA what to do differently, or No to throw the change away.",
        "After Approve, IDA saves the change in Website Studio and publishes your website, and says when it is live. If you have other changes in Website Studio that are not published yet, IDA saves this one and asks you to press Publish in Website Studio when they are all ready.",
      ],
    },
    {
      heading: "Steps: add a page",
      asks: [
        "have ida write a service page",
        "ask ida for a gutter cleaning page",
        "approve and publish button",
        "keep as a draft button",
        "publish a page ida kept as a draft",
        "what does ida put on a new page",
        "where does idas new page go in my menu",
        "does ida use my prices on the new page",
        "get ida to build a page for a new service",
      ],
      steps: [
        "Type what the page is for, for example: Add a page for gutter cleaning. Press the arrow.",
        "IDA shows A new page, Gutter Cleaning, is ready to look at, with what it holds: an intro, what we do, your prices from your OLIVER services (only prices you have set), and a quote form. The page goes at the end of your main menu.",
        "Press Preview the page to see it, then Approve and publish to put it on your website, or Keep as a draft to keep it for later. To publish a kept page later, ask IDA to publish it.",
      ],
    },
    {
      heading: "Steps: take a change back",
      asks: [
        "undo button on the done card",
        "reverse what ida did to my site",
        "ida changed the wrong words put them back",
        "remove the page ida added",
        "undo says it left the words",
        "where are idas saves in versions",
        "saved by ida for you",
        "take back idas edit to my site",
      ],
      steps: [
        "On the Done card after Approve, press Undo. IDA puts the earlier words back (or takes the new page and its menu item off) and publishes your website again.",
        "Every change IDA saves is also in Website Studio's Versions list, saved by IDA for you, so you can restore any earlier save there.",
        "If the same words were changed again in Website Studio after IDA's change, Undo leaves them and says so; restore the save from before IDA's change in Website Studio, Versions.",
      ],
    },
    {
      heading: "Good to know",
      asks: [
        "stop ida from publishing website changes",
        "set publish website changes to never",
        "can ida publish to my site without my approve",
        "which website does ida change when i have two",
        "can ida change a wordpress website from the chat",
        "where is publish website changes on what ida may do",
        "why is always not a choice for website changes",
      ],
      text: [
        "Whether IDA may publish website changes is on What IDA may do, under ARION, Website: Publish website changes. It is Ask first by default, and you can set it to Never. It is never Always: each change waits for your Approve.",
        "IDA changes only your own business's website. If your business has more than one website, IDA asks which one.",
        "A website on WordPress keeps the way it works today: IDA proposes the change and you review it in Website Pages; IDA does not publish it from the chat.",
      ],
    },
  ],
};
