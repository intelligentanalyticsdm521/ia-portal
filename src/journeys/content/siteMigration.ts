// journeys/content/siteMigration.ts — Gate B for "Bring your current site over"
// (12 Nov 2026; arion-api routes/arion/siteMigration.js, Portal
// src/arion/sites/SiteMigration.tsx). The Tour explains each place; the Self
// Guided points at the same places and never starts an import (it changes
// nothing: Bring it over and Open in Website Studio are explained, not pressed).
//
// Words read from src/arion/pages/website/WebsitePages.tsx, src/arion/sites/SiteMigration.tsx
// and src/arion/sites/siteMigrationView.ts.
import type { JourneyStep } from "../types";

const PAGES = "/app/services/arion_website_pages";
const MOVE = "/app/services/arion_website_pages?move=site";
const SECTION = "Bring your current site over";

export const SITE_MIGRATION_FIRST_STEP = "arion.sitemove_open";

export const SITE_MIGRATION_STEPS: JourneyStep[] = [
  {
    id: SITE_MIGRATION_FIRST_STEP, label: "Bring your current site over", sectionLabel: SECTION, route: PAGES,
    keywords: ["move my website", "bring my website over", "migrate my website", "import my wordpress site", "move from wordpress", "copy my old website"],
    explain: {
      title: "Bring your current site over",
      body: "Moving from WordPress or a hand-made HTML website? Bring your current site over, at the top of Pages, reads your current website page by page and turns it into Website Studio pages, with its header, footer, menus, pictures and forms. Everything goes into Staging; your live website is not changed.",
      targetSelector: '[data-tour="pages-move-site"]', placement: "bottom",
      whenMissing: "Bring your current site over is at the top of Digital Presence, Website, Pages.",
    },
    doIt: [
      { targetSelector: '[data-tour="pages-move-site"]', route: PAGES, advance: "click", waitForMs: 8000, title: "Open Bring your current site over", body: "Click Bring your current site over. Nothing starts until you press Bring it over on the next screen.", placement: "bottom" },
    ],
  },
  {
    id: "arion.sitemove_address", label: "Your website's address", sectionLabel: SECTION, route: MOVE,
    keywords: ["which website address", "import from my domain"],
    explain: {
      title: "Your website's address",
      body: "Website address is filled in with your website's own address. Bring it over reads it: a WordPress website with our plugin connected exactly as it was built, any other WordPress website from its published pages, and an HTML website from its sitemap and links. A bar shows how far it has got; you can leave the page while it works.",
      targetSelector: '[data-tour="migration-address"]', placement: "bottom",
      whenMissing: "Website address is at the top of Bring your current site over.",
    },
    doIt: [
      { targetSelector: '[data-tour="migration-address"]', route: MOVE, advance: "next", waitForMs: 8000, title: "Check the address", body: "This is your current website's address. Press Next; in your own run you press Bring it over.", placement: "bottom" },
      { targetSelector: '[data-tour="migration-start"]', advance: "next", waitForMs: 8000, title: "Bring it over", body: "Bring it over starts the import into Staging. Press Next; nothing is started from this guide.", placement: "bottom" },
    ],
  },
  {
    id: "arion.sitemove_report", label: "The report", sectionLabel: SECTION, route: MOVE,
    keywords: ["what came over", "pages kept as html", "import report", "not imported"],
    explain: {
      title: "What came over",
      // PBP-51 (28 Nov 2026): the report is only there after an import; the stop says so and lights it when it is.
      targetSelector: '[data-tour="migration-summary"]',
      whenMissing: "The report shows here once an import has finished.",
      body: "The report lists every page: Imported, Imported with parts kept as HTML (each part named, and why), Kept as you have it, or Not imported (and why: the page did not answer, or nothing on it could be read, so it was not put into Staging). Above it: your pictures in the Media Library, the header and footer, menus, forms (now sending to your contacts), addresses that changed (they redirect), pop-ups and posts. Bring it over again replaces only pages still as they were imported; tick a page to replace your own changes.",
      placement: "top",
    },
  },
  {
    id: "arion.sitemove_studio", label: "Open in Website Studio", sectionLabel: SECTION, route: MOVE,
    keywords: ["see my imported website", "check my moved website", "open staging"],
    explain: {
      title: "Open in Website Studio",
      body: "Open in Website Studio opens the imported pages in Staging (the banner says Building in Staging). Check every page, rebuild the parts kept as HTML when you are ready, then push Staging live from Website, Staging.",
      targetSelector: '[data-tour="migration-open-studio"]', placement: "bottom",
      whenMissing: "Open in Website Studio is on the report, after an import.",
    },
    doIt: [
      { targetSelector: '[data-tour="migration-open-studio"]', route: MOVE, advance: "next", waitForMs: 8000, title: "Open in Website Studio", body: "This opens the imported pages in Staging. Press Next; nothing changes.", placement: "bottom" },
    ],
  },
];
