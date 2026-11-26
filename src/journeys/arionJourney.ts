// arionJourney.ts — ARION (Digital Presence) page-by-page walkthrough.
//
// Brandon 2026-07-28: "Each navigation page does something specific... The
// walkthrough should go page by page... and then go in whatever order makes
// sense but probably top to bottom."
//
// The step list is GENERATED from the live ARION nav (pageGuide.ts) so every
// page a user can click is covered, in nav order, and the tour can never
// silently drift out of sync when nav changes. The teaching copy for each
// page is hand-written in content/arionPages.ts.
import type { Journey } from "./types";
import { PRODUCT_COLORS } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { ARION_PAGES } from "./content/arionPages";
// AI website in minutes (6 Nov 2026): steps A to G, then H, the Website Tour. Last, so the Website Tour started from its first step plays only its own stops.
import { WEBSITE_BUILD_STEPS, WEBSITE_TOUR_STEPS } from "./content/websiteBuild";
import { SITE_MIGRATION_STEPS } from "./content/siteMigration";
// Headers and footers (15 Nov 2026, MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15): its Tour stop and the Self Guided "Build your header and footer".
import { HEADERS_FOOTERS_STEPS } from "./content/headersFooters";
// Mega menus in the Menu widget (15 Nov 2026).
import { MEGA_MENU_STEPS } from "./content/megaMenu";
// ARION Free (16 Nov 2026, MOCKUP_FREE_SITES_2026-11-10): the free website from Start free to resting.
import { FREE_WEBSITE_STEPS } from "./content/freeWebsite";
import { SOCIAL_PLAN_STEPS } from "./content/socialPlan";
import { HANDOFF_STEPS } from "./content/handoffBatches";
// The studios' new widgets (26 Nov 2026, Gate B): shown only when the build offers them (VITE_STUDIO_OFFERED_WIDGETS).
import { STUDIO_WIDGET_STEPS } from "./content/studioWidgets";

export const ARION_JOURNEY: Journey = {
  product: "arion",
  productLabel: "Digital Presence",
  accent: PRODUCT_COLORS.arion,
  tourId: "journey_arion_tour_v2",
  interactiveId: "journey_arion_interactive_v2",
  tourTitle: "Digital Presence: Tour",
  interactiveTitle: "Digital Presence: Self Guided",
  oneLiner: "Every page of your digital presence, top to bottom",
  steps: [...buildPageSteps("arion", ARION_PAGES), ...SITE_MIGRATION_STEPS, ...HEADERS_FOOTERS_STEPS, ...MEGA_MENU_STEPS, ...FREE_WEBSITE_STEPS, ...SOCIAL_PLAN_STEPS, ...HANDOFF_STEPS, ...STUDIO_WIDGET_STEPS, ...WEBSITE_BUILD_STEPS, ...WEBSITE_TOUR_STEPS],
};
