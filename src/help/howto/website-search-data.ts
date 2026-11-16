import type { HelpTopic } from "./types";

// 16 Nov 2026: Website Studio search builds B1 to B6 (MOCKUP_IA_SEO_PAGE_2026-11-15 and
// PLAN_IA_SITE_SEO_AI_SEARCH_2026-11-15, approved by Brandon 15 Nov 2026). Words read from
// src/design/ui/SiteSettingsPanel.tsx (Business details for search, About this business, for AI tools),
// src/design/ui/PageSearchFields.tsx (Structured data, Show when this page was last updated),
// src/arion/sites/SitePublishBar.tsx and arion-api lib/sitePublish/searchNotice.js (the line under Publish now).
export const TOPIC: HelpTopic = {
  id: "website-search-data",
  group: "arion",
  title: "Get your website found on Google and AI search",
  short: "Found on Google and AI search",
  answer:
    "Website Studio tells search engines and AI tools what your website is: your business details on the home page, what each page is, a sitemap with dates, and an llms.txt summary for AI tools. Your pages are in {path}. Publish now sends it all, then sends your sitemap to Google and Bing and your changed pages to IndexNow, and says what was sent.",
  learn: "To learn how to set it up:",
  path: ["Digital Presence", "Website", "Pages"],
  open: { label: "Open Pages", route: "/app/services/arion_website_pages" },
  tour: ["arion.arion_website_pages"],
  selfGuided: ["arion.arion_website_pages"],
  asks: [
    "how do I get found on Google and AI search",
    "add structured data or schema to a page",
    "what is llms.txt",
    "submit my sitemap to Google",
    "show my phone and hours to Google",
    "keep my email out of search results",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "Search engines and AI tools",
      text: [
        "Website Studio tells search engines and AI tools what your website is, beyond its words. All of it goes out when you press Publish now.",
        "Every published website has a sitemap (sitemap.xml) with the date each page last changed, a robots.txt, and an llms.txt: a plain summary of your website for AI tools. It starts with your website's name and your About this business, for AI tools words, then lists every page that is in search engines, grouped like your menu, then your newest posts under Articles.",
        "Business details for search (Site settings) is what your home page tells search engines about your business: Phone, City and State (your street address is never sent), Area served, Opening hours, Social profiles (only your own profiles; Add the links from your Social icons fills them in from your website), and Show our email to search engines. Your phone and your email are sent only when a page of your website shows them. With the box unticked, your email is never sent.",
        "Structured data (This page, under Show this page in search engines) says what a page is: Service, Software product, About, Contact, Articles or Nothing extra. A Service has its Service name (the page name when empty), Area served and Who it's for; a Software product its Product name and Kind of software. The page also tells search engines where it sits in your website (Home, then the pages above it, or your Breadcrumbs widget's steps). The home page and posts do this by themselves.",
        "Questions in an Accordion with Mark these as questions and answers for search engines (FAQ) ticked are marked as questions and answers; two or more of them on one page are sent as one list.",
        "Show when this page was last updated (This page) adds a small line at the end of the page, for example Page updated November 2026. The month is the month the page's words last changed, set when you publish; changing your menu or footer does not change it.",
        "After Publish now, one line under the result says what happened: your sitemap sent to Google (when Google Search Console is connected) and to Bing (when Bing is connected), and how many changed pages were sent to IndexNow, which passes them to Bing and other search engines. Anything that was not sent says so, in amber, and why. Publishing to staging never tells anyone.",
      ],
      steps: [
        "In Website Studio, click an empty part of the page. The right side shows This page.",
        "Press Site settings, then open Business details for search. Type your Phone, City, State and Area served. Press + Add hours for each set of opening hours: pick the days, then when you open and close.",
        "Under Social profiles, put one link per line, or press Add the links from your Social icons. Tick Show our email to search engines only if a page of your website shows your email.",
        "Open About this business, for AI tools and write two to four sentences: who you are, what you do and where.",
        "Press Back to this page. Under Structured data, pick What this page is. For a Service, type the Service name, Area served and Who it's for when they differ from the page.",
        "Tick Show when this page was last updated if the page should show its date.",
        "Press Publish now. Read the line under the result: Sent to Google, Sent to Bing, and how many changed pages went to IndexNow, or what was not sent and why. Not connected means connecting it under Search first.",
      ],
    },
  ],
};
