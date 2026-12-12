// argusJourney.ts — page-by-page walkthrough, generated from the live ARGUS nav.
//
// Added 2026-09-01. ARGUS previously had no journey at all, so none of its
// pages could offer help. Steps come from pageGuide so coverage tracks the nav
// automatically; teaching copy lives in content/argusPages.ts.
import type { Journey } from "./types";
import { PRODUCT_COLORS } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { ARGUS_PAGES } from "./content/argusPages";
// 26 Nov 2026 (Gate B): an app's own page, QuickBooks two ways, connected apps in a workflow; each only when its switch is on.
import { INTEGRATIONS_LATER_STEPS } from "./content/integrationsLater";
// 11 Nov 2026: "Ask IDA to do it" (argusDoJourney.ts, 6 Nov 2026) moved to Ask IDA's walkthrough
// (askIdaJourney.ts) with the chat, which left this menu (approved Ask IDA mockup).

export const ARGUS_JOURNEY: Journey = {
  product: "argus",
  productLabel: "Automations & Integrations",
  accent: PRODUCT_COLORS.argus,
  tourId: "journey_argus_tour_v1",
  interactiveId: "journey_argus_interactive_v1",
  tourTitle: "Automations: Tour",
  interactiveTitle: "Automations: Self Guided",
  oneLiner: "Your agents, Workflows and Insights",
  steps: [...buildPageSteps("argus", ARGUS_PAGES), ...INTEGRATIONS_LATER_STEPS],
};
