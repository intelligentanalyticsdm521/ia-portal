// consultingJourney.ts — page-by-page walkthrough, generated from the live CONSULTING nav.
//
// Added 2026-09-01. CONSULTING previously had no journey at all, so none of its
// pages could offer help. Steps come from pageGuide so coverage tracks the nav
// automatically; teaching copy lives in content/consultingPages.ts.
import type { Journey } from "./types";
import { IA_CORE_BLUE } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { CONSULTING_PAGES } from "./content/consultingPages";
// The agency platform (16 Nov 2026, MOCKUP_AGENCY_PLATFORM_2026-11-10): Create your agency to your clients' screens.
import { AGENCY_PLATFORM_STEPS } from "./content/agencyPlatform";

export const CONSULTING_JOURNEY: Journey = {
  product: "consulting",
  productLabel: "Consulting",
  accent: IA_CORE_BLUE,
  tourId: "journey_consulting_tour_v1",
  interactiveId: "journey_consulting_interactive_v1",
  tourTitle: "Consulting: Tour",
  interactiveTitle: "Consulting: Self Guided",
  oneLiner: "Everything we're building with you, page by page",
  steps: [...buildPageSteps("consulting", CONSULTING_PAGES), ...AGENCY_PLATFORM_STEPS],
};
