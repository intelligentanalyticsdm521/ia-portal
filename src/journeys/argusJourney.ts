// argusJourney.ts — page-by-page walkthrough, generated from the live ARGUS nav.
//
// Added 2026-09-01. ARGUS previously had no journey at all, so none of its
// pages could offer help. Steps come from pageGuide so coverage tracks the nav
// automatically; teaching copy lives in content/argusPages.ts.
import type { Journey } from "./types";
import { PRODUCT_COLORS } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { ARGUS_PAGES } from "./content/argusPages";
// 6 Nov 2026: Ask ARGUS to do it, its own section after the menu's pages (SCOPE_ARGUS_DOES_IT_2026-11-06).
import { ARGUS_DO_STEPS } from "./argusDoJourney";

export const ARGUS_JOURNEY: Journey = {
  product: "argus",
  productLabel: "Agents & Automations",
  accent: PRODUCT_COLORS.argus,
  tourId: "journey_argus_tour_v1",
  interactiveId: "journey_argus_interactive_v1",
  tourTitle: "Agents & Automations: Tour",
  interactiveTitle: "Agents & Automations: Self Guided",
  oneLiner: "AI Projects and Chat, your agents, Workflows and Insights",
  steps: [...buildPageSteps("argus", ARGUS_PAGES), ...ARGUS_DO_STEPS],
};
