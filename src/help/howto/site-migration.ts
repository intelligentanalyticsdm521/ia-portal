import type { HelpTopic } from "./types";

// Words read 12 Nov 2026 from src/arion/pages/website/WebsitePages.tsx, src/arion/sites/SiteMigration.tsx,
// src/arion/sites/siteMigrationView.ts and src/arion/build/WebsiteBuildWizard.tsx (Brandon, 12 Nov 2026:
// "Get it built and yes our site will be the first to migrate"; scope
// SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, move the existing sites keeping every URL).
export const TOPIC: HelpTopic = {
  id: "site-migration",
  group: "arion",
  title: "Bring your current website over to Website Studio",
  short: "Bring your site over",
  answer:
    "Bring your current site over reads your current WordPress or HTML website and turns every page into Website Studio pages, with its header, footer, menus, pictures and forms. It is on {path}, at the top. Everything goes into Staging first, so you check it before anything goes live, and your current website is not changed.",
  learn: "To learn how to bring your website over:",
  path: ["Digital Presence", "Website", "Pages"],
  open: { label: "Open Pages", route: "/app/services/arion_website_pages?move=site" },
  tour: ["arion.sitemove_open", "arion.sitemove_address", "arion.sitemove_report", "arion.sitemove_studio"],
  selfGuided: ["arion.sitemove_open", "arion.sitemove_address", "arion.sitemove_studio"],
  asks: [
    "move my website to website studio",
    "bring my wordpress site over",
    "migrate my website",
    "import my old website",
    "move off wordpress",
    "copy my html website",
    "what does kept as html mean",
    "why was a page not imported",
    "will my old links still work",
    "run the import again",
  ],
  minutes: 5,
  updated: "2026-11-12",
  sections: [
    {
      heading: "What it is",
      text: [
        "Bring your current site over reads your current website, page by page, and makes each page a Website Studio page: headings, words, pictures, buttons, lists, videos, maps, forms and menus become Website Studio widgets you can change. Your header and footer come over too, and so do your menus.",
        "A WordPress website with our plugin connected is read exactly as it was built. Any other WordPress website is read from its published pages, and an HTML website from its sitemap and its own links (up to 150 pages at a time).",
        "Everything goes into Staging, never straight to your live website, and your current website is not changed. Bringing a site over needs the plan that has Staging.",
      ],
    },
    {
      heading: "Steps: bring it over",
      steps: [
        "Open Digital Presence → Website → Pages and press Bring your current site over at the top. (Building a new website with AI? The line Moving an existing website? on its address step has the same Bring your current site over.)",
        "Website address is filled in with your website's own address. A website can be brought over from its own address only.",
        "Press Bring it over. A bar shows what it is doing: finding your pages, reading each page, copying your pictures into your Media Library, then putting the pages into Staging. You can leave the page; the report is there when it is done.",
      ],
    },
    {
      heading: "Steps: read the report",
      steps: [
        "The top line counts your pages: imported, imported with parts kept as HTML, kept as you have them, and not imported.",
        "Every page shows its address and its result. Imported means every part became a Website Studio widget.",
        "Imported, with parts kept as HTML names each part that is kept as HTML and why: your own custom code from the old site, or something Website Studio has no widget like yet. Those parts look as they did, with their old look kept, and you can rebuild them with widgets when you are ready.",
        "Not imported says why, for example the page did not answer. Left out names anything that was not on the published page.",
        "Above the list: how many pictures are in your Media Library, the header and footer, your menus, your forms (they now send to your contacts with their fields kept), addresses that changed (each one now redirects, in SEO, Redirects), pop-ups (their words are kept in the report; Website Studio has no pop-ups yet) and how many posts were found. Posts come over from Digital Presence → Website → Posts, with Bring posts over from WordPress.",
      ],
    },
    {
      heading: "Steps: check it in Website Studio",
      steps: [
        "Press Open in Website Studio, or Open on a page's row. Website Studio opens in Staging (the banner says Building in Staging) on that page.",
        "Click anything to change it. The header and footer are in Digital Presence → Website → Brand & Layout, Headers & footers, named Header (from your old site) and Footer (from your old site).",
        "When every page looks right, push Staging live from Digital Presence → Website → Staging.",
      ],
    },
    {
      heading: "Running it again",
      text: [
        "Press Bring it over again any time. A page that is still as it was imported is replaced with a fresh copy. A page you changed or removed since is kept as you have it, and the report says Kept as you have it. Tick Replace with the import next time on that row, then press Bring it over again, to replace your version.",
        "A page you built yourself in Website Studio at the same address is never replaced without that tick either. Pictures already in your Media Library are not copied twice.",
      ],
    },
  ],
};
