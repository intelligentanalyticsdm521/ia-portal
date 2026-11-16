import type { HelpTopic } from "./types";
import { BRAND } from "../../config/brand";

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
    "settings.settings_plan_pricing",
  ],
  selfGuided: ["arion.arion_dashboard", "settings.settings_plan_pricing"],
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
    "what does each arion plan include",
    "how much is arion",
    "how many pages can my website have",
    "how many websites do I get",
    "is there a free arion plan",
  ],
  minutes: 6,
  updated: "2026-11-16",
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
        "ARION " + BRAND.platformShortName + " Insights at a glance: your ARION Trend Score. Open Insights goes to your scores and reports; ARGUS opens the Business Pulse across all your products.",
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
        "To make social posts and designs in your brand, open Digital Presence → Creative Studio → Social Hub (posts) or Digital Presence → Creative Studio → Canvas Studio (designs); your logo and icons are made in Digital Presence → Creative Studio → Media Studio.",
        "To see your scores and every report, open Digital Presence → Insights → Overview, then Trends or Intelligence for each area and its reports.",
      ],
    },
    {
      heading: "Your plan: what each one includes",
      text: [
        "ARION has four plans: Free, Standard, Pro and Business. Plan & Pricing shows each plan's monthly price. A business that already pays for ARION keeps the price it pays today.",
        "Free: 1 website on a free IDA address with a small Built with IDA badge, up to 5 pages, forms that send your leads to SPARK, hosting, SSL, basic backups and site health, your Google Business Profile to connect and view, 1 social network with 10 posts a month, Design Studio and 1 GB of storage. AI is pay as you go. The custom domain add-on gives a Free website your own domain, takes the badge off and adds a business mailbox.",
        "Standard adds your own domain and unlimited pages, full backups, the firewall, vulnerability scans and speed, Google Analytics, Search Console and Bing, the full Google Business Profile (locations, posts, services and performance) and your reviews in one place, Facebook and Instagram scheduled up to 30 days ahead, the Media Library and brand voice, and 10 GB of storage.",
        "Pro adds staging, changing your site by asking IDA, audience, content and conversion analytics, Insights Intelligence, Bing Places and Apple listings, X and LinkedIn scheduled up to 90 days ahead, Image Studio and the background remover, the IDA Shop (shop and donations) and 50 GB of storage. The ARION agent is an add-on on Pro, and Pro comes with the Free AI usage plan.",
        "Business adds 3 websites (more can be added), analytics reports, multiple locations, several accounts per social network, unlimited scheduling, approvals and CSV export, 200 GB of storage, the ARION agent and the Lite AI usage plan.",
        "Free has a limit of 5 pages: saving a website with more says Your Free plan includes up to 5 pages. A website that already has more keeps them and can still be changed. Free posts 10 times a month to its one social network; the next post that month says this month's are used.",
        "Coming soon: business mailboxes on every paid plan, the IDA Shop add-on for Free and Standard, TikTok, YouTube, social comments and messages, AI reels, and domains bought and managed through IDA.",
        "The SEO add-on and the new Digital Marketing add-on (Google Ads, Local Services Ads, Facebook and Instagram ads, with your own ad budget on your own ad account) are bought beside any plan.",
        "To see or change your plan: Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Look at your plan, storage and limits",
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing. The ARION card shows your plan, its monthly price and a line saying when it renews.",
        "Click Manage plan on the ARION card. The plan page shows what you use against what your plan includes (storage, social networks and posts, pages) and the four plans side by side.",
        "Storage counts your websites, their pictures and everything in the Media Library (Digital Presence → Creative Studio → Media Studio), pictures and videos together. When it is full, the next upload says how much you have used and what your plan allows. Remove files you no longer need, or move up a plan.",
        "Payment method & invoices on the card opens your card and every invoice we sent you. The Tour and Self Guided point at all of these and stop before changing anything.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "If Google Analytics is not connected yet, the Website Analytics pages stay empty. Connecting it from the Getting started card is the most useful few minutes you can spend in ARION.",
        "Your hosting, domain, security and backups are under Hosting in the Digital Presence menu. You rarely need them, but Backups is worth one look: your website can be put back to an earlier day.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: your website",
      steps: [
        "A change isn't showing on your website: changes go live only when you press Publish now (Digital Presence → Website → Pages). Then reload your website; your browser may be showing an older copy.",
        "Your website is down or your address doesn't open it: open Digital Presence → Hosting → Domain & DNS and check the domain. A domain bought elsewhere must point at your website; the page shows what to set.",
        "Something broke after a change: Digital Presence → Hosting → Backups puts your website back to an earlier day.",
        "Google Business Profile and reviews are under Digital Presence → Business Profile.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
