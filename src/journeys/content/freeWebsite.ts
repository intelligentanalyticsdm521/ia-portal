// journeys/content/freeWebsite.ts: Gate B for ARION Free (approved mockup
// knowledge-base/walks/MOCKUP_FREE_SITES_2026-11-10.html, Brandon 16 Nov 2026).
// The Tour explains the free website from start to finish; the Self Guided points
// at where a free website is looked after once it is made.
//
// Words read 16 Nov 2026 from src/pages/signup/FreeWebsiteSignup.tsx (screen 1),
// src/pages/public/ReportSitePage.tsx (screen 3), arion-api lib/freeSites/overlay.js
// (the badge and the hold pages, screens 2 and 5) and lib/freeSites/ownerEmails.js +
// LUMEN migration 318 (the two owner emails). The sign-up and Report this site are
// public pages (no sign-in), so the Tour explains them from Website Overview, where a
// free website is looked after once it is made.
import type { JourneyStep } from "../types";

const OVERVIEW = "/app/services/arion_website_overview";
const SECTION = "Your free website";
// D-TOUR-DP-FREE-SITE-STOPS-NOT-THIS-SITE (click pass 29 Nov 2026): on a PAID website these four centred stops read as if
// they were about it. Each now says first that it is about free websites only (Help knows no ARION plan to leave them out by).

export const FREE_WEBSITE_FIRST_STEP = "arion.free_start";

export const FREE_WEBSITE_STEPS: JourneyStep[] = [
  {
    id: FREE_WEBSITE_FIRST_STEP, label: "Start a free website", sectionLabel: SECTION, route: OVERVIEW,
    keywords: ["free website", "start a free website", "arion free", "free plan website", "idasites.com", "free address"],
    explain: {
      title: "A free website on its own free address",
      body: "This part is about free websites (ARION Free); a paid website has none of it. ARION Free starts on the pricing page: ARION, then Free, then Start free (getida.ai's ARION Free button opens the same screen). Start your free website asks three things: your email (you sign in with it, and a code goes to it before your website goes live), your business name, and your free address, yourname.idasites.com, which says it is yours when nobody else has it. A check that you are a person runs in the background: there is nothing to click. One free website per email.",
      placement: "center",
    },
    doIt: [
      { targetSelector: '[data-tour="website-ai-update"]', route: OVERVIEW, advance: "next", waitForMs: 8000, title: "Where your free website lives", body: "Once your email is confirmed, your free website is built with AI and looked after here, on Digital Presence, Website, Overview. Update my whole site with AI makes a new version of every page (up to 5 pages on Free). Press Next.", placement: "bottom", whenMissing: "Website Overview shows once your website is made." },
    ],
  },
  {
    id: "arion.free_badge", label: "The badge and Report this site", sectionLabel: SECTION, route: OVERVIEW,
    keywords: ["built with ida badge", "remove the badge", "report this site", "report a website", "report a free website"],
    explain: {
      title: "The badge on a free website",
      body: "Free websites only: every page of a free website ends with a small gray line under its own footer: Built with IDA, and Report this site. Built with IDA opens the ARION pricing page. Report this site opens Report a website with the address filled in: pick what is wrong, add more if you like, and your email only if you want to hear what was done, then Send report. Every report is read by a person; nothing is taken down by itself. The custom domain add-on (your own domain) or any paid plan takes the badge off.",
      placement: "center",
    },
  },
  {
    id: "arion.free_resting", label: "Resting after 90 quiet days", sectionLabel: SECTION, route: OVERVIEW,
    keywords: ["website is resting", "my free website is resting", "wake my website", "free website stopped", "90 days"],
    explain: {
      title: "A quiet free website rests",
      body: "Free websites only: a free website with no visitors and no sign-in for 90 days rests: every address shows This website is resting, and nothing is deleted. Its owner gets an email 7 days before, with a Sign in to IDA button: signing in keeps it up. A resting website wakes up within the hour of a sign-in.",
      placement: "center",
    },
  },
  {
    id: "arion.free_taken_down", label: "Taken down for breaking the rules", sectionLabel: SECTION, route: OVERVIEW,
    keywords: ["website taken down", "my free website is not available", "website taken offline", "free website rules"],
    explain: {
      title: "When a free website breaks the rules",
      body: "Free websites only: if a person at IDA finds a free website breaking the rules for free websites (asking for passwords or bank details, a scam, harmful downloads and the like), they take it offline: it shows This website is not available, its files are kept, and its owner is emailed. If you think it is a mistake, write to IDA support.",
      placement: "center",
    },
  },
];
