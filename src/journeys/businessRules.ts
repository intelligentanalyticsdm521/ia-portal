// journeys/businessRules.ts - which stops of a walkthrough THIS business is shown.
//
// Help engine rules, 28 Nov 2026 (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, Wave 4):
//
//   PBP-16  A stop about something the business did not pick (the Front Desk or the Staffing crew app)
//           is left out of the Tour and of Self Guided. Same rule as the menu (PBP-3): a row is shown by
//           what the business has.
//   PBP-39  On a page the plan locks, the Tour keeps the one menu-row stop (it says the row has a lock
//   PBP-53  and which plan has the page) and leaves the page's other stops out. Self Guided is not
//           offered there: there is nothing to practise on a page that shows "Not in your plan".
//   PBP-13  Help shows the Tour's own stop count. Help, Search, the Tour and Self Guided all read the
//   PBP-36  journeys this file returns, so the number on the Help card is the number the Tour counts.
//
// ONE ANSWER: journeysForBusiness() is the only place that decides. The launcher (GuidedTourLauncher),
// the Help tree (help/useHelpTree) and the page's own buttons (PageHelpButton) read it.
//
// PURE: no React, no fetch. The caller passes what is known about the business:
//   features   platform-api's feature answer (lib/entitlements); null = no answer, nothing is cut or locked
//   crewApp    the crew app version picked in Settings > OLIVER > Your apps ("on_site", "staffing",
//              "front_desk"); null = not known. A stop that needs a version is shown only when that
//              version is known to be the picked one ("left out unless the business picked them").
//   hestiaPlan the organization's HESTIA plan; null = not known, and nothing is locked on a guess
//              (pages/forge/forgePlan.ts, the same rule as the menu's lock).
import type { FeatureMap } from "../lib/entitlements";
import { featureLock, lockNeeds, navRowLock, type HestiaPlan } from "../pages/forge/forgePlan";
import type { Journey, JourneyStep, StopNeeds } from "./types";

export interface HelpBusiness {
  features: FeatureMap | null | undefined;
  crewApp?: string | null;
  hestiaPlan?: HestiaPlan | null;
  /**
   * PBP-34 (28 Nov 2026): the FORGE software groups the business's menu shows (forge_hestia when it owns
   * HESTIA; visual_analytics when it has it or is on its pages). undefined = not known: every stop stays.
   */
  menuSoftware?: ReadonlySet<string>;
  /**
   * PBP-38 + PBP6-5 (28 Nov 2026): who the Consulting walkthrough is for. "client" (a business an agency
   * serves: Home, Requests, Projects, Files, Access) or "agency" (IA and agency people: Overview, Work,
   * Projects, Deliverables, Document Library, Clients, Your agency). undefined = not known: both stay.
   */
  consultingAudience?: "client" | "agency";
}

/** Nothing known: every stop is shown (the tests' default, and the first draw before any answer). */
export const NO_BUSINESS: HelpBusiness = { features: null, crewApp: undefined, hestiaPlan: null };

/** The feature key a step stands for: its id after the product ("spark.spark_contacts" -> "spark_contacts"). */
export function stepFeatureKey(stepId: string): string {
  return stepId.slice(stepId.indexOf(".") + 1);
}

/** Is a page cut from the product (catalog availability "hidden")? As navVisibility.stepsShown. */
function cut(step: JourneyStep, b: HelpBusiness): boolean {
  return b.features?.[stepFeatureKey(step.id)]?.availability === "hidden";
}

/**
 * Does the business have what a stop needs? No needs: yes.
 * `crewApp` undefined means the caller never asked (tests, the first draw): app stops stay.
 * `crewApp` null or another version means it is not the picked one: app stops are left out.
 */
export function hasNeeds(needs: StopNeeds | undefined, b: HelpBusiness): boolean {
  if (!needs) return true;
  if (needs.crewApp && b.crewApp !== undefined && b.crewApp !== needs.crewApp) return false;
  if (needs.feature && b.features?.[needs.feature]?.allowed === false) return false;
  if (needs.hestia && featureLock(needs.hestia, b.hestiaPlan ?? null)) return false;
  if (needs.software && b.menuSoftware !== undefined && !b.menuSoftware.has(needs.software)) return false;
  if (needs.audience && b.consultingAudience !== undefined && b.consultingAudience !== needs.audience) return false;
  return true;
}

/**
 * The plan that has a page this business's plan locks ("HESTIA Pro", "SPARK Business"), or null when
 * the page is open (or nothing is known). The same two answers the menu's lock reads.
 */
export function pageLockNeeds(step: JourneyStep, b: HelpBusiness): string | null {
  const key = stepFeatureKey(step.id);
  const entry = b.features?.[key];
  if (entry && entry.allowed === false && entry.availability !== "hidden") {
    return entry.needs && String(entry.needs).trim() ? String(entry.needs) : "a higher plan";
  }
  const lock = navRowLock(key, b.hestiaPlan ?? null);
  return lock ? lockNeeds(lock) : null;
}

/** The words a locked page's one stop ends with, unless its own words already say it. */
export function lockSentence(needs: string): string {
  return `This page is not in your plan: it comes with ${needs}.`;
}

/** Why Self Guided is off for a part the plan locks: the Tour's lock words, said of the part. */
export function selfLockedReason(needs: string): string {
  return `This part is not in your plan: it comes with ${needs}.`;
}

/** One step as this business is shown it, or null when the whole step is left out. */
export function stepForBusiness(step: JourneyStep, b: HelpBusiness): JourneyStep | null {
  if (cut(step, b) || !hasNeeds(step.needs, b)) return null;
  const locked = pageLockNeeds(step, b);
  if (locked) {
    // The menu-row stop alone. HESTIA's copy already says which plan has the page and what the lock looks like.
    const says = /not in your plan/i.test(step.explain.body);
    const { onPage: _onPage, doIt: _doIt, ...rest } = step;
    return { ...rest, lockedNeeds: locked, explain: { ...step.explain, body: says ? step.explain.body : `${step.explain.body} ${lockSentence(locked)}` } };
  }
  const onPage = step.onPage?.filter((o) => hasNeeds(o.needs, b));
  const doIt = step.doIt?.filter((d) => hasNeeds(d.needs, b));
  if (onPage?.length === step.onPage?.length && doIt?.length === step.doIt?.length) return step;
  return { ...step, onPage, doIt: doIt?.length ? doIt : undefined };
}

/** A walkthrough's steps as this business is shown them. */
export function stepsForBusiness(steps: JourneyStep[], b: HelpBusiness): JourneyStep[] {
  const out: JourneyStep[] = [];
  for (const s of steps) {
    const kept = stepForBusiness(s, b);
    if (kept) out.push(kept);
  }
  return out;
}

/** Every walkthrough as this business is shown it. */
export function journeysForBusiness(journeys: Journey[], b: HelpBusiness): Journey[] {
  return journeys.map((j) => ({ ...j, steps: stepsForBusiness(j.steps, b) }));
}
