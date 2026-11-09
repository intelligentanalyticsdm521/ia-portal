import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/pages/arion/ArionOverviewPage.tsx (the Dashboard),
// src/components/SubNav.tsx (the Digital Presence menu) and src/arion/components/ArionPageHeader.tsx.
export const TOPIC: HelpTopic = {
  id: "arion-basics",
  group: "arion",
  title: "ARION basics: your Digital Presence",
  short: "ARION basics",
  answer:
    "ARION is your Digital Presence: your website, its hosting, how it shows up in search and on Google, and the designs and posts in your brand. It starts at {path}. That page shows your website's health, visitors, search clicks and scores at a glance, and the menu below it holds the detail.",
  learn: "To learn your way around:",
  path: ["Digital Presence", "Dashboard"],
  open: { label: "Open the Dashboard", route: "/app/services/arion_dashboard" },
  tour: [
    "arion.arion_dashboard",
    "arion.arion_website_pages",
    "arion.arion_analytics_overview",
    "arion.arion_seo_overview",
    "arion.arion_business_overview",
    "arion.my_brand_calendar",
    "arion.arion_ia_insights_health",
  ],
  selfGuided: ["arion.arion_dashboard"],
  asks: [
    "where is my website",
    "what is arion",
    "where do I see my website traffic",
    "what is digital presence",
    "how is my website doing",
    "where do I change my website",
    "website dashboard",
    "how many people visit my website",
    "is my website up",
  ],
  minutes: 4,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What ARION is",
      text: [
        "ARION is the Digital Presence part of the Portal: everything people see of your business online. Your website and its pages, where it is hosted, how many people visit, how you show up on Google, Bing and Apple Maps, and the posts and designs you make in your brand.",
        "Everything starts at Digital Presence → Dashboard. The menu below it is the detail behind each number on that page.",
      ],
    },
    {
      heading: "What the Dashboard shows",
      text: [
        "At the top: the website you are working on, with its address and when it last changed. If you have more than one website, switch here first; every page in Digital Presence then shows that one.",
        "Getting started cards appear while something is not connected yet, like Google Search Console or your Google Business Profile. Each has its own button.",
        "ARION IA Insights at a glance: your ARION Trend Score. Open Insights goes to your scores and reports; ARGUS opens the Business Pulse across all your products.",
        "Then your visitors (Users, Sessions), search (Search Clicks, Impressions, CTR, Avg Position), and the Integrations, Hosting, Console and SEO cards. Last is Workflows for your website: steps that run on their own when a form is sent, a review comes in or a page is published.",
      ],
    },
    {
      heading: "Steps: find your way around",
      steps: [
        "Open Digital Presence → Dashboard. Check that the website name at the top is the one you mean.",
        "To change what your website says, open Digital Presence → Website → Pages. Blog posts are in Digital Presence → Website → Posts.",
        "To see your website traffic, open Digital Presence → Website Analytics → Overview. Traffic says where visitors came from; Content says which pages they read.",
        "To see how you show up in search, open Digital Presence → SEO → Overview.",
        "To check your Google listing, hours and reviews, open Digital Presence → Business Profile → Overview.",
        "To make social posts and designs in your brand, open Digital Presence → Creative Studio → Social Studio (posts) or Digital Presence → Creative Studio → Canvas Studio (designs); your logo and icons are made in Digital Presence → Creative Studio → Media Studio.",
        "To see your scores and every report, open Digital Presence → Insights → Overview, then Trends or Intelligence for each area and its reports.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "If Google Analytics is not connected yet, the Website Analytics pages stay empty. Connecting it from the Getting started card is the most useful few minutes you can spend in ARION.",
        "Your hosting, domain, security and backups are under Hosting in the Digital Presence menu. You rarely need them, but Backups is worth one look: your website can be put back to an earlier day.",
      ],
    },
  ],
};
