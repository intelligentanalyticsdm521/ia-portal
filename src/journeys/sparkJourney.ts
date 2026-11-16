// sparkJourney.ts — CRM & Marketing page-by-page walkthrough.
//
// Steps are GENERATED from the live SPARK nav (pageGuide.ts) so every page a
// user can click is covered, in nav order, and can never drift out of sync.
// Teaching copy per page lives in content/sparkPages.ts.
//
// 1 Nov 2026 (Brandon: "This Lead walkthrough or agent walkthroughs should just be
// that"): the five Set up Lead Gen sections (leadgenSetupJourney.ts) are sections of
// this walkthrough, right after Sales (Leads and Sales sit just above), so Help
// and Search list them under CRM & Marketing and Jump to opens them here.
//
// 2 Nov 2026 (Brandon: "Do we have a tutorial for the Sales Add-on?"): the Sales
// section (salesAddonJourney.ts; SPARK Pro and Business since the add-on was retired,
// 3 Nov 2026) follows the Lead Gen sections: leads come in,
// then you work them as deals. No menu of its own, the same as Lead Gen.
import type { Journey, JourneyStep } from "./types";
import { PRODUCT_COLORS } from "../config/productTheme";
import { buildPageSteps } from "./pageGuide";
import { SPARK_PAGES } from "./content/sparkPages";
import { LEADGEN_STEPS } from "./leadgenSetupJourney";
import { SALES_ADDON_STEPS } from "./salesAddonJourney";
// Email sending limits (16 Nov 2026, MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10): the card on
// Deliverability, the paused line and a send bigger than what is left. A section of its own,
// after the menu's pages (Deliverability has no menu row of its own).
import { SENDING_LIMITS_STEPS } from "./content/emailSendingLimits";

/** The menu's steps with the Lead Gen sections placed after the last Sales step. */
export function withLeadGen(pages: JourneyStep[], leadgen: JourneyStep[] = LEADGEN_STEPS): JourneyStep[] {
  let at = -1;
  pages.forEach((s, i) => { if (s.sectionLabel === "Sales") at = i; });
  if (at < 0) return [...pages, ...leadgen];
  return [...pages.slice(0, at + 1), ...leadgen, ...pages.slice(at + 1)];
}

export const SPARK_JOURNEY: Journey = {
  product: "spark",
  productLabel: "CRM & Marketing",
  accent: PRODUCT_COLORS.spark,
  tourId: "journey_spark_tour_v2",
  interactiveId: "journey_spark_interactive_v2",
  tourTitle: "CRM & Marketing: Tour",
  interactiveTitle: "CRM & Marketing: Self Guided",
  oneLiner: "Every page of your CRM and marketing, top to bottom",
  steps: [...withLeadGen(buildPageSteps("spark", SPARK_PAGES), [...LEADGEN_STEPS, ...SALES_ADDON_STEPS]), ...SENDING_LIMITS_STEPS],
};
