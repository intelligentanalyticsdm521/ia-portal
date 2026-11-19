import type { HelpTopic } from "./types";

// One Creative Studio (11 Nov 2026): a SPARK landing page is built in Landing
// Page Studio, the one Design Studio in its Landing config. Words checked
// against src/pages/spark/SparkLandingPagesPage.tsx (the list, New landing
// page, LandingStudio), src/design/ui/StudioTemplatePicker.tsx (the start
// screen every studio shares), src/design/ui/DesignBuilder.tsx (the bar and the
// panels) and src/design/studios.ts (its widgets and its final action), 11 Nov 2026.
export const TOPIC: HelpTopic = {
  id: "landing-page-studio",
  group: "spark",
  title: "Build and publish a landing page",
  short: "Landing Page Studio",
  answer:
    "A landing page is one page with one job: get the visitor to ask, book or buy. It lives in {path}. You build it in Landing Page Studio (the same Design Studio as Website, Email and Document Studio, with the widgets a page on its own needs); every form sent on it becomes a contact.",
  learn: "To learn how to build and publish one:",
  path: ["CRM & Marketing", "Capture", "Landing Pages"],
  open: { label: "Open Landing Pages", route: "/app/services/spark_landing_pages" },
  tour: ["spark.spark_landing_pages"],
  selfGuided: ["spark.spark_landing_pages"],
  asks: [
    "how do I make a landing page",
    "how do I publish a landing page",
    "where is landing page studio",
    "how do I edit my landing page",
    "how do I put a landing page on another website",
    "where do landing page form answers go",
  ],
  minutes: 5,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What it is",
      asks: [
        "what is a landing page",
        "a page with no menu",
        "where do landing page form answers go",
        "does a landing page form add someone to my crm",
        "a page for a postcard or a campaign",
        "who hosts my landing page",
        "does it record where the lead came from",
      ],
      text: [
        "A page on its own, at an address we host, with no menu to wander off into. Pair one with a campaign or a postcard when you want one action, not a browse.",
        "Every form sent on it becomes a contact in your CRM, with where they came from (the campaign, the postcard).",
      ],
    },
    {
      heading: "Make one",
      asks: [
        "make a landing page",
        "build a page for an ad or an offer",
        "lead capture page",
        "new page button on landing pages",
        "what is a slug",
        "internal name of a landing page",
        "page title the browser tab shows",
        "create it and start building",
        "landing page templates",
        "seasonal offer template",
        "start from an empty landing page",
        "save draft on a landing page",
        "is a saved draft on the internet yet",
        "see my landing page at phone width",
      ],
      steps: [
        "Open CRM & Marketing → Capture → Landing Pages and click + New page.",
        "Type the page's address (Slug), an Internal name only you see and the Page title the browser tab shows. Click Create it and start building.",
        "Landing Page Studio opens on the start screen every studio has: click a template under Start your landing page (Contact and hours, Seasonal offer, Services overview and more) and press Load, or press Start from an empty page.",
        "Build the page in the Design Studio: widgets on the left (click one to add it, or drag it onto the page), the page in the middle, and the selected part's Content, Style and Advanced on the right. Desktop, Tablet and Phone show it at each width.",
        "Click Save draft to keep it. It is not live until you publish it.",
      ],
    },
    {
      heading: "Publish it",
      asks: [
        "publish a landing page",
        "put my landing page on the internet",
        "make my landing page live",
        "yes publish it",
        "copy embed code",
        "show my landing page inside another website",
        "embed a landing page on a site you do not run",
        "what is my landing pages live address",
        "this landing page panel",
        "does save draft change a live landing page",
      ],
      steps: [
        "Click Publish (top right). It asks first, because the page goes on the internet at once; click Yes, publish it.",
        "The list shows it as Published with a View link. A page already live shows Publish changes instead, and Save draft on a live page updates what visitors see.",
        "With nothing selected, the right panel shows This landing page: its live address and Copy embed code, to show the page inside a website we do not run.",
      ],
    },
    {
      heading: "Pages made before",
      asks: [
        "my old landing page opened converted",
        "a page from the older landing builder",
        "do visitors still see my old landing page",
        "why does my landing page say converted",
        "landing page i made before the new studio",
      ],
      steps: [
        "A page made in the older landing builder opens converted in Landing Page Studio and says so. Visitors keep seeing it as it was until you save or publish it from the studio.",
      ],
    },
    // 17 Nov 2026 (question bank from the screens): SparkLandingPagesPage.tsx (View, Edit, Delete, the counts and filters).
    {
      heading: "Steps: view, change or delete a landing page",
      asks: [
        "how do I delete a landing page",
        "how do I edit a landing page I already made",
        "how many people filled in my landing page",
        "landing page views and conversion",
        "how well is my landing page doing",
        "total pages published total views",
        "filter landing pages by published or drafts",
        "see my landing page as a visitor",
        "publish changes on a live landing page",
        "yes delete it",
        "what happens to submissions when i delete a landing page",
        "landing page or website page which one",
      ],
      steps: [
        "Open CRM & Marketing → Capture → Landing Pages. The top counts Total pages, Published, Total views and Conversion; All, Published and Drafts filter the list.",
        "On a page's row, View opens the page a visitor sees, and Edit opens it in Landing Page Studio.",
        "After changing a live page, click Publish changes, then Yes, publish the changes. Anybody with the link sees the new version straight away.",
        "Delete asks first (Delete, then Yes, delete it). The page and every submission on it are gone for good, and anybody holding the link gets a page not found.",
        "A landing page is one page on its own address with no menu. A page of your website is built in Digital Presence → Website → Pages, a plain sign-up form is in CRM & Marketing → Capture → Forms, and a blog post is in Digital Presence → Website → Posts.",
      ],
    },
  ],
};
