import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/arion/pages/seo/SeoOverview.tsx, src/arion/pages/ArionMergedPages.tsx
// (the Research keywords / Add keyword / Competitors pop-ups), src/arion/arionNavMap.ts (the tabs)
// and src/arion/pages/seo/SeoAuditFixPanel.tsx (Fix it / Approve / How to / Undo).
export const TOPIC: HelpTopic = {
  id: "seo-basics",
  group: "arion",
  title: "SEO basics: keywords, rankings and Site Audit",
  short: "SEO basics",
  answer:
    "SEO is how your website shows up when people search for what you do. It lives in {path}. That page starts with what to do next, then your search health, with cards for your keyword rankings, Site Audit, competitors and AI search; the SEO menu below it holds the detail.",
  learn: "To learn how to track keywords and fix what holds you back:",
  path: ["Digital Presence", "SEO", "Overview"],
  open: { label: "Open SEO", route: "/app/services/arion_seo_overview" },
  tour: [
    "arion.arion_seo_overview",
    "arion.arion_seo_rankings",
    "arion.arion_search_performance",
    "arion.arion_seo_site_audit",
    "arion.arion_seo_redirects",
    "arion.arion_seo_ai_search",
  ],
  selfGuided: ["arion.arion_seo_site_audit", "arion.arion_seo_rankings"],
  asks: [
    "how do I track keywords",
    "what is site audit",
    "how do I improve my seo",
    "where do I rank on google",
    "add a keyword",
    "why am I not on google",
    "fix my seo problems",
    "who outranks me",
    "broken links on my website",
    "seo overview",
    "how do I add a competitor",
    "how do I track my competitors",
    "how do I add an ai search prompt",
    "what is duplicate content",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What SEO is here",
      text: [
        "SEO (search engine optimization) is everything that decides whether your website comes up when someone searches for what you do, and how high. ARION tracks the searches you care about, checks your website for problems, and says what to do next.",
        "Most of the SEO pages need the SEO add-on. Without it, the Overview says the add-on is not active.",
      ],
    },
    {
      heading: "Steps: start on the Overview",
      steps: [
        "Open Digital Presence → SEO → Overview.",
        "Read What to do next first: three to five actions chosen from your own data, each with the button that does it.",
        "Below are your search health and the cards: Keyword Rankings, Site Audit, Competitors, AI Search Results, Links & competitor moves, and Content.",
        "Check it once a month. Search moves slowly, so day-to-day changes are mostly noise.",
      ],
    },
    {
      heading: "Steps: track your keywords",
      steps: [
        "Open Digital Presence → SEO → Keywords & Rankings.",
        "Press Add keyword at the top.",
        "Type the searches a customer would type, one per line, with your town: \"plumber springfield\" tells you more than \"plumber\".",
        "Press Add. Searches you already track are left out.",
        "To find new searches worth tracking, press Research keywords. To see who you are up against, press Competitors.",
        "The Rankings tab shows where you are for each search, month over month. Map grid shows where you show up on the map across your area; Competitor moves shows big changes by your competitors.",
      ],
    },
    {
      heading: "Steps: fix problems with Site Audit",
      steps: [
        "Open Digital Presence → SEO → Site Audit.",
        "The Issues tab lists what is holding your website back, like broken links, missing titles and redirect chains. Work the errors first.",
        "On a finding, Fix it changes what is safe to change for you, and Undo puts it back. Approve shows new words for you to accept. How to says what to do yourself.",
        "The Indexing tab says which pages Google has kept and which Bing could not read. A page that is not indexed cannot be found in search.",
        "Competitor content gap lists services you sell that competitors have a page for and you do not. Each one is a page worth writing.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Digital Presence → SEO → Search Performance: the actual searches that showed your website on Google and Bing, and how often people clicked.",
        "Digital Presence → SEO → Redirects & 404s: keeps old addresses working when a page moves.",
        "For a local business, your Google listing matters as much as your website: see Digital Presence → Business Profile → Overview.",
      ],
    },
    {
      heading: "Steps: track competitors and AI search prompts",
      asks: ["how do I compare myself to other businesses", "how do I see if ai assistants mention me", "how do I watch my competitors"],
      steps: [
        "Open Digital Presence → SEO → Keywords & Rankings. Competitor Tracking says how many competitor slots you have used (it depends on your tier).",
        "Click + Add Competitor, type the competitor's website and add it. When all slots are used the button is grey: remove one first or move to a higher tier.",
        "Click Choose competitors to pick which sites you compare yourself with. You and your competitors then shows your share of page one on each keyword.",
        "For AI search, open Digital Presence → SEO → AI Search, click Add a prompt and type a question a customer might ask an AI assistant into the New prompt box. The page lists each prompt with its latest check. Without the SEO add-on it says Add-on not active.",
        "Duplicate Content and Change Magnitude Distribution appear on the Site Audit and monitor charts. Read them as warnings: they are about copied text and how much of a page changed between checks.",
      ],
    },
  ],
};
