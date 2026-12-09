// journeys/content/headersFooters.ts — Gate B for "Headers and footers"
// (Brandon's approved mockup, 15 Nov 2026,
// knowledge-base/projects/MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15.html).
//
//   Tour         one stop on Digital Presence > Website > Brand & Layout >
//                Headers & footers, in the mockup's words.
//   Self Guided  "Build your header and footer": the mockup's seven steps, each
//                a real click on the business's own website (+ New header and
//                a start, logo and menu, a mega menu, the phone view, + New
//                footer and a start, where it shows, Publish headers and footers).
//
// Words read from src/arion/sites/HeadersFooters.tsx, src/design/ui/DesignBuilder.tsx,
// src/builder/TemplateLibrary.tsx, src/arion/sites/SitePublishBar.tsx and the starts in
// src/design/samples/siteStarts.ts. Step 3 (Menu > a link > Opens) is the mega menu
// control built on feat/studio-mega-menu-1115: the step is live once that branch merges.
import type { JourneyStep } from "../types";

const BRAND = "/app/services/arion_website_design";
const PAGES = "/app/services/arion_website_pages";
const SECTION = "Build your header and footer";

export const HEADERS_FOOTERS_FIRST_STEP = "arion.parts_build";

export const HEADERS_FOOTERS_STEPS: JourneyStep[] = [
  {
    id: HEADERS_FOOTERS_FIRST_STEP, label: "Headers & footers", sectionLabel: SECTION, route: BRAND,
    keywords: ["build my header", "build my footer", "new header", "new footer", "header and footer", "mega menu", "footer with a form", "change my footer"],
    explain: {
      title: "Your header and footer",
      body: "Your header and footer show on every page. Make one, pick where it shows, change it in Website Studio.",
      targetSelector: '[data-tour="tab-header-footer"]', placement: "bottom",
      whenMissing: "Headers & footers is a tab on Digital Presence, Website, Brand & Layout.",
    },
    doIt: [
      // 1. + New header, pick a start.
      { targetSelector: '[data-tour="tab-header-footer"]', route: BRAND, advance: "click", waitForMs: 8000, title: "Open Headers & footers", body: "Press Headers & footers. Every header and footer your website has is listed here.", placement: "bottom" },
      { targetSelector: '[data-tour="parts-new"]', advance: "click", waitForMs: 8000, title: "1. + New header", body: "Press + New.", placement: "left" },
      { targetSelector: '[data-tour="part-kind-header"]', advance: "click", waitForMs: 6000, title: "Create header", body: "Press Create header.", placement: "bottom" },
      { targetSelector: '[data-tour="part-kind-next"]', advance: "click", waitForMs: 4000, title: "Next", body: "Press Next.", placement: "top" },
      { targetSelector: '[data-tour="part-name"]', advance: "input", waitForMs: 6000, title: "Name it", body: "Type a name, for example Main header. Only you see it. Then press Next on this box.", placement: "bottom" },
      { targetSelector: '[data-tour="part-setup-next"]', advance: "click", waitForMs: 4000, title: "Next: choose a template", body: "Where it shows starts as Show on, Entire site; step 6 comes back to it. Press Next: choose a template.", placement: "top" },
      { targetSelector: '[data-tour="template-library-load"]', advance: "click", waitForMs: 8000, title: "Pick a start", body: "Click a start (Classic with a button, Logo and menu, Top bar and menu or Centered logo), then press Load and its name at the bottom. Website Studio opens on your new header.", placement: "top", whenMissing: "Click a start first: the Load button shows once one is picked." },
      // 2. Swap in your logo; set your menu's links.
      { targetSelector: '[data-tour="ds-settings"]', advance: "next", waitForMs: 20000, title: "2. Your logo and your menu", body: "Click the logo on the page: on the right, Logo (empty = Brand kit logo) takes your own picture. Then click the menu: Links lists each link's Words and Goes to, and you add, remove or drag them into order. Your changes save by themselves. Press Next.", placement: "left", whenMissing: "Website Studio opens once the header is made." },
      // 3. Make Services a mega menu (two panels or columns).
      { targetSelector: '[data-tour="ds-settings"]', advance: "next", waitForMs: 8000, title: "3. Make Services a mega menu", body: "With the menu selected, open a link (Services) under Links and set Opens to a mega menu: two panels (groups on the left, the chosen group's services on the right) or columns (sections side by side, each with a picture or icon, a heading and links). Press Next.", placement: "left" },
      // 4. Phone view: check the menu folds.
      { targetSelector: '[data-tour="ds-device-phone"]', advance: "click", waitForMs: 6000, title: "4. Phone view", body: "Press Phone. The page shows at a phone's width, and your menu folds into its Menu button. The Menu's On a phone (in a header) picks how it opens. Press Desktop to go back.", placement: "bottom" },
      { targetSelector: '[data-tour="ds-back"]', advance: "click", waitForMs: 6000, title: "Back to the list", body: "Press Back. Your header is on the list.", placement: "bottom" },
      // 5. + New footer, pick a start; fill in contact and links.
      { targetSelector: '[data-tour="parts-new"]', route: BRAND, advance: "click", waitForMs: 8000, title: "5. + New footer", body: "Press + New.", placement: "left" },
      { targetSelector: '[data-tour="part-kind-footer"]', advance: "click", waitForMs: 6000, title: "Create footer", body: "Press Create footer.", placement: "bottom" },
      { targetSelector: '[data-tour="part-kind-next"]', advance: "click", waitForMs: 4000, title: "Next", body: "Press Next.", placement: "top" },
      { targetSelector: '[data-tour="part-name"]', advance: "input", waitForMs: 6000, title: "Name it", body: "Type a name, for example Main footer. Then press Next on this box.", placement: "bottom" },
      { targetSelector: '[data-tour="part-setup-next"]', advance: "click", waitForMs: 4000, title: "Next: choose a template", body: "Press Next: choose a template.", placement: "top" },
      { targetSelector: '[data-tour="template-library-load"]', advance: "click", waitForMs: 8000, title: "Pick a footer start", body: "Click a start: Simple footer, Contact and links, Social and small print, Call to action with a form, Link columns, Columns with service areas, or Logo, address and phone. Then press Load and its name.", placement: "top", whenMissing: "Click a start first: the Load button shows once one is picked." },
      { targetSelector: '[data-tour="ds-settings"]', advance: "next", waitForMs: 20000, title: "Fill in contact and links", body: "Click each thing that is there for you to replace (Your address, the hours, Add your phone number, the link lists, the social icons) and put in your own on the right. Press Next.", placement: "left", whenMissing: "Website Studio opens once the footer is made." },
      { targetSelector: '[data-tour="ds-back"]', advance: "click", waitForMs: 6000, title: "Back to the list", body: "Press Back.", placement: "bottom" },
      // 6. Where it shows: Entire site (or chosen pages).
      { targetSelector: '[data-tour="parts-where"]', route: BRAND, advance: "click", waitForMs: 8000, title: "6. Where it shows", body: "Press Where it shows on the header or footer you made.", placement: "left" },
      { targetSelector: '[data-tour="part-rules-save"]', advance: "click", waitForMs: 6000, title: "Entire site, or chosen pages", body: "Show on, Entire site puts it on every page; Chosen pages lets you tick the pages. The line under the rules names the pages it lands on. Press Save.", placement: "top" },
      // 7. Publish headers and footers (9 Dec 2026: they publish from their own screen; the Pages bar is gone).
      { targetSelector: '[data-tour="parts-publish"]', route: BRAND, advance: "next", waitForMs: 8000, title: "7. Publish headers and footers", body: "Nothing goes to your live website until you publish. Press Publish headers and footers when you are ready: every live page gets the header and footer that fit it, and your pages stay as they are live. Then press Next.", placement: "bottom", whenMissing: "Publish headers and footers shows here on a live website (not in Staging)." },
    ],
  },
];
