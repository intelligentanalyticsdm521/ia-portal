// argusJourney.ts — page-by-page walkthrough, generated from the live ARGUS nav.
//
// Added 2026-09-01. ARGUS previously had no journey at all, so none of its
// pages could offer help. Steps come from pageGuide so coverage tracks the nav
// automatically; teaching copy lives in content/argusPages.ts.
import type { Journey } from "./types";
import { PRODUCT_COLORS } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { ARGUS_PAGES } from "./content/argusPages";

export const ARGUS_JOURNEY: Journey = {
  product: "argus",
  productLabel: "Agents & Automations",
  accent: PRODUCT_COLORS.argus,
  tourId: "journey_argus_tour_v1",
  interactiveId: "journey_argus_interactive_v1",
  tourTitle: "Agents & Automations — guided by your consultant",
  interactiveTitle: "Agents & Automations — do it with me",
  oneLiner: "AI Projects and Chat, your agents, Workflows and Insights",
  steps: buildPageSteps("argus", ARGUS_PAGES),
};
