// journeys/content/megaMenu.ts: Gate B for mega menus in Website Studio's
// Menu widget (approved mockup MOCKUP_STUDIO_MEGA_MENU_2026-11-15, 15 Nov 2026).
// The Tour explains each place; the Self Guided opens the header in Website
// Studio, points at a link's Opens and takes any change back out with Undo.
//
// Words read from src/arion/sites/HeadersFooters.tsx (Headers & footers, Edit),
// src/design/ui/DesignBuilder.tsx and src/design/ui/SlotEditors.tsx (the
// Content panel, the Links list, Opens as cards) and src/design/widgets/megaMenu.ts
// (every field's words, the phone fold).
import type { JourneyStep } from "../types";

const DESIGN = "/app/services/arion_website_design";
const SECTION = "Build a mega menu";

export const MEGA_MENU_FIRST_STEP = "arion.megamenu_header";

export const MEGA_MENU_STEPS: JourneyStep[] = [
  {
    id: MEGA_MENU_FIRST_STEP, label: "Your header's Menu", sectionLabel: SECTION, route: DESIGN,
    keywords: ["mega menu", "build a mega menu", "big dropdown menu", "menu with columns", "menu with groups", "dropdown with pictures"],
    explain: {
      title: "A mega menu lives in your header's Menu",
      body: "A mega menu is a big panel that opens under one link of your header's Menu: groups on the left with their links on the right, or sections side by side. There is no separate widget: you open your header in Website Studio, click the link that needs it, and say it opens a mega menu. Headers are on Digital Presence, Website, Brand & Layout, in Headers & footers.",
      targetSelector: '[data-tour="tab-header-footer"]', placement: "bottom",
      whenMissing: "Headers & footers is a tab on Digital Presence, Website, Brand & Layout.",
    },
    doIt: [
      { targetSelector: '[data-tour="tab-header-footer"]', route: DESIGN, advance: "click", waitForMs: 8000, title: "Open Headers & footers", body: "Click Headers & footers. Your headers and footers are listed there.", placement: "bottom" },
      { targetSelector: '[data-tour="parts-edit"]', advance: "click", waitForMs: 8000, title: "Edit your header", body: "Press Edit on your Main header. It opens in Website Studio.", placement: "left" },
    ],
  },
  {
    id: "arion.megamenu_opens", label: "Opens: a list of links or a mega menu", sectionLabel: SECTION, route: DESIGN,
    keywords: ["make a link a mega menu", "two panels menu", "columns menu", "opens a mega menu"],
    explain: {
      title: "Opens",
      body: "Click the Menu on the page. On the right, Content, Links lists its links; open one. Opens has three choices: A list of links (the plain dropdown), Mega menu: two panels (groups on the left; point at one and its links list on the right) and Mega menu: columns (sections side by side: a picture or icon, a heading, then links). While a link is open in the panel, the page shows its mega menu open, so you can double-click its words and type them in place.",
      targetSelector: '[data-tour="ds-menu-opens"]', placement: "left",
      whenMissing: "Opens shows once the header's Menu is selected and one of its links is open under Content, Links.",
    },
    doIt: [
      { targetSelector: '[data-tour="ds-menu-opens"]', advance: "next", waitForMs: 12000, title: "Pick what the link opens", body: "Click the Menu on the page, then open a link under Content, Links. Under Opens, pick Mega menu: two panels: Left side: groups shows, with + Add a group. Press Next.", placement: "left" },
      { targetSelector: '[data-tour="ds-undo"]', advance: "click", waitForMs: 6000, title: "Take it back out", body: "Press Undo until the link is back to A list of links. Your header is as it was, and that is saved too.", placement: "bottom" },
      { targetSelector: '[data-tour="ds-back"]', advance: "click", waitForMs: 6000, title: "Back", body: "Press Back. Nothing went to your website: it only changes when you press Publish now.", placement: "bottom" },
    ],
  },
  {
    id: "arion.megamenu_phone", label: "On a phone", sectionLabel: SECTION, route: DESIGN,
    keywords: ["mega menu on a phone", "mega menu on mobile"],
    explain: {
      title: "On a phone",
      body: "On a phone a mega menu folds into the phone menu by itself: each group (or section) becomes a small heading with its links under it. Nothing to set up. On a computer it opens when the pointer is over its link, or from its arrow button with Enter or Space; Escape closes it.",
      placement: "center",
    },
  },
];
