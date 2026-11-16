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
    {
      heading: "Steps: connect or create your Google Business Profile",
      asks: ["how do I get my business on google maps", "how do I claim my google listing", "how do I list the services I offer on google"],
      steps: [
        "Open Digital Presence → Business Profile → Overview. If it is not connected yet, the page asks Which Google Business Profile account?",
        "Already have a listing: choose I already have a Google Business Profile, sign in with your own Google account and pick the listing. If you manage several, Choose your business listing shows them, and Show all listings on my Google account lists every one.",
        "No listing yet: choose I need one created (the page asks Don't have a listing yet?). Click Create my Business Profile and fill in the Business name, Business category, Business phone and address, with a website if you have one. The listing is owned by your Google account, and you approve everything with your own Google sign-in.",
        "To see each place on its own, open Digital Presence → Business Profile → Locations and click Connect Google Business Profile. Re-sync from Google refreshes what you see. Your Primary location is the one marked Primary.",
        "To list what you do, open Digital Presence → Business Profile → Services. Suggested services for your category are offered. To add your own, type a name under Add a custom service (for example Emergency call-outs), add a short description if you like, and add it.",
      ],
    },
    {
      heading: "Steps: connect Google Search Console and finish the setup hints",
      asks: ["how do I see my google search results", "how do I connect google analytics", "what are the setup tips on my digital presence dashboard"],
      steps: [
        "Open Digital Presence → Dashboard. It lists what is still to set up, with a button for each.",
        "Connect Google Search Console: click Connect GSC (or Connect Google Search Console). It powers your rankings, impressions and AI Search results and takes about 2 minutes if you have a Google account on the site.",
        "Add the SEO package: click Choose SEO tier. Without SEO you still get analytics, but rankings, audits and AI Search visibility sit behind the SEO add-on.",
        "Install the IA plugin: click Open plugin provisioning, where the one-click installer is. The plugin sends site data (security scans, plugin status, content health) to your dashboard.",
        "Website Analytics pages that say Connect Google need your Google Analytics connected: click Connect Google on that page and sign in.",
      ],
    },
    {
      heading: "Steps: post to your Google listing",
      asks: ["how do I write a post on my google profile", "how do I put an offer on google"],
      steps: [
        "To post to your Google listing, open Digital Presence → Creative Studio → Social Hub and click + New post (the Google posts card is called Create a new post). Pick your Google listing as the place to post, type your words (up to 1500 characters), pick a button (Learn more, Book, Order, Shop, Sign up or Call) with its link, add a picture if you like, and publish.",
      ],
    },
    {
      heading: "Steps: see what changed on your website and update it",
      asks: ["how do I see my website updates", "how do I update my wordpress", "how do I ask my agency for a change"],
      steps: [
        "To see what changed on your website, open Digital Presence → Hosting → Security and open its Plugins tab. Update history lists each update, and Update your website's core software? asks before it changes anything.",
        "Banners that offer to change something on your website, such as a plan upgrade, have a Send Request button. Describe what you need and click Send Request: your agency or IDA gets it and replies.",
      ],
    },
    {
      heading: "Steps: go back to an earlier version of your website",
      asks: ["I broke my website, how do I undo it", "how do I restore my site to yesterday", "where is my publish history"],
      steps: [
        "To go back to an earlier version of the site, open Digital Presence → Website → Staging. Publish history keeps every publish, and Restore puts an earlier one back on the website.",
        "Nothing is lost by going back: the version you leave stays in the history too, so you can restore it again.",
      ],
    },
    {
      heading: "Steps: move pages and posts to the trash",
      asks: ["how do I remove a page from my site", "how do I delete a blog post", "how do I bring a page back from the trash"],
      steps: [
        "To remove pages, open Digital Presence → Website → Pages, tick them, choose Move to Trash under Bulk actions and apply. In Trash, choose Restore to bring them back. Posts work the same way.",
      ],
    },
    {
      heading: "Troubleshooting: your Google listing and search results",
      steps: [
        "Reviews, rankings or Google numbers are empty: open Digital Presence → Dashboard and check Connect Google Search Console and Connect Google Business Profile are done. Click the Connect button again if the connection shows as expired.",
        "The wrong business shows: open Digital Presence → Business Profile → Overview and click Choose your business listing to pick the right one on your Google account. The link Change your Google listing on Overview, shown on other pages, takes you there.",
        "Rankings or audits are locked: the SEO add-on is not on. Click Choose SEO tier on the Dashboard to add it.",
        "A competitor will not add: on Digital Presence → SEO → Keywords & Rankings the + Add Competitor button is grey when all your competitor slots are used. Remove one first, or move to a higher tier.",
        "Website analytics show nothing: click Connect Google on the Website Analytics page and sign in with the Google account that owns your analytics.",
        "Still wrong? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Where to find: website analytics, site speed and listing performance in Digital Presence",
      asks: ["where do I see who visits my website", "where do I see how fast my site is", "where do I see how my google listing is doing", "where do I install the plugin"],
      steps: [
        "Where visitors come from: open Digital Presence → Website Analytics → Traffic. It shows sources, channels, referrals and how it is trending.",
        "Who your visitors are: open Digital Presence → Website Analytics → Audience. New and returning visitors, the browsers they use, and the hours and days they come.",
        "What they read: open Digital Presence → Website Analytics → Content. Your top pages by views and engagement, and which landing pages work.",
        "What they do: open Digital Presence → Website Analytics → Conversions. Form submissions, engagement and conversion tracking.",
        "How fast the site feels: open Digital Presence → Website Analytics → Site speed. It reads the speed a real visitor sees (Core Web Vitals), and holds the cache with its purge controls.",
        "How your Google listing is doing: open Digital Presence → Business Profile → Performance. Searches, views, requests for directions and phone calls from your listing.",
        "Pages that say Connect Google need your Google account connected first: see Connect Google Search Console above.",
        "To install the IA plugin on a WordPress site: open Settings (the gear) → ARION → Plugin Provisioning. It makes a code for the install: zero touch with WP-CLI, a magic link, or a manual paste.",
      ],
    },
  ],
};
