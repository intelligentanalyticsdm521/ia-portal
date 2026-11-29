// consultingJourney.ts — page-by-page walkthrough, generated from the live CONSULTING nav.
//
// Added 2026-09-01. CONSULTING previously had no journey at all, so none of its
// pages could offer help. Steps come from pageGuide so coverage tracks the nav
// automatically; teaching copy lives in content/consultingPages.ts.
//
// PBP-38 + PBP6-5 (design decisions 28 Nov 2026, Wave 7): one short walkthrough per audience. A client's
// (Home, Requests, Projects, Files, Access; the old three stops while the client redesign is switched off,
// content/consultingClientPages.ts), then IA and agency people's (the agency menu, then Your agency).
// journeys/businessRules.ts shows each person only their own (needs.audience).
import type { Journey, JourneyStep } from "./types";
import { IA_CORE_BLUE } from "../config/productTheme";
import { CONSULTING_CLIENT_V2 } from "../config/featureFlags";
import { buildPageSteps } from "./pageGuide";
import { CONSULTING_PAGES } from "./content/consultingPages";
import { CONSULTING_CLIENT_V1_STEPS, CONSULTING_CLIENT_V2_STEPS } from "./content/consultingClientPages";
// The agency platform (16 Nov 2026, MOCKUP_AGENCY_PLATFORM_2026-11-10): Create your agency to your clients' screens.
import { AGENCY_PLATFORM_STEPS } from "./content/agencyPlatform";

/** An agency stop: shown to IA and agency people only. */
const forAgency = (s: JourneyStep): JourneyStep => ({ ...s, needs: { ...(s.needs || {}), audience: "agency" } });

/** The client's stops, in their menu's order. */
export const CONSULTING_CLIENT_STEPS: JourneyStep[] = CONSULTING_CLIENT_V2 ? CONSULTING_CLIENT_V2_STEPS : CONSULTING_CLIENT_V1_STEPS;

export const CONSULTING_JOURNEY: Journey = {
  product: "consulting",
  productLabel: "Consulting",
  accent: IA_CORE_BLUE,
  tourId: "journey_consulting_tour_v1",
  interactiveId: "journey_consulting_interactive_v1",
  tourTitle: "Consulting: Tour",
  interactiveTitle: "Consulting: Self Guided",
  oneLiner: "Your work with your agency; for agencies, your clients' work",
  steps: [...CONSULTING_CLIENT_STEPS, ...buildPageSteps("consulting", CONSULTING_PAGES), ...AGENCY_PLATFORM_STEPS.map(forAgency)],
};
