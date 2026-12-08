// journeys/types.ts — ONE journey per platform, TWO modes (Brandon 2026-07-27).
//
// THE DESIGN
// ----------
// "The goal of the tours [is] a self paced walkthrough… if we were to consult
//  someone and show them how to properly use this software as a consultant.
//  The interactive walkthrough is for people who want to stop, complete the
//  task themselves and move on… Each platform should have 1 tour and 1
//  interactive walkthrough. They should follow roughly the same steps and
//  each step you should be able to get to individually."
//
// So a Journey is the platform's CONSULTING CURRICULUM — ordered the way a
// consultant would actually teach it, not the way the nav happens to be
// sorted. Each step carries both modes:
//
//   explain{}  → TOUR mode. Self-paced. Why this matters, why it comes here.
//   doIt[]     → INTERACTIVE mode. Stop, do the task yourself, then continue.
//   keywords[] → ARGUS matching ("how do I create an email list").
//
// The tour and the walkthrough are GENERATED from the same journey, which is
// what makes "roughly the same steps" true by construction instead of by
// discipline. Every step has a stable id and can be launched individually in
// either mode — from the Tours menu, an engagement alert, or ARGUS chat.
//
// Not every step is a "do a task" step (checking your deliverability status
// isn't something you *do*), so the interactive walkthrough covers the
// doable subset. That's intentional, not a gap.
import type { TourDef, TourStep } from "../components/GuidedTour";
import { tourCardWords } from "../lib/tourWords";
import type {
  InteractiveFlow,
  InteractiveStep,
} from "../components/walkthroughs/InteractiveWalkthroughRunner";

// consulting/argus/forge joined 2026-09-01 — every product with a nav now has
// a journey, so no page is left with nowhere to send someone for help.
// "platform" joined 31 Oct 2026: the Getting started journey (find your way around), no menu of its own.
// "ida" (11 Nov 2026): Ask IDA, its own entry at the top of the left rail (journeys/askIdaJourney.ts).
export type JourneyProduct = "spark" | "oliver" | "arion" | "stella" | "consulting" | "argus" | "forge" | "settings" | "platform" | "ida";

/**
 * What a business must have for a stop to be shown (Help engine rules, 28 Nov 2026: PBP-16, PBP-39, PBP-53).
 * A stop about something the business did not pick, or that its plan does not include, is left out
 * (journeys/businessRules.ts decides; the same answer feeds Help's counts, the Tour and Self Guided).
 */
export interface StopNeeds {
  /** The crew app version picked in Settings > OLIVER > Your apps: "staffing" or "front_desk". */
  crewApp?: string;
  /** A feature catalog key the plan must include (platform-api features). */
  feature?: string;
  /** A row of HESTIA's plan table (pages/forge/hestiaPlanLadder.json), by its key. */
  hestia?: string;
  /**
   * The FORGE software whose menu group the stop sits in (the group's softwareKey: "forge_hestia",
   * "visual_analytics"). PBP-34 (28 Nov 2026): Search and Help list a walkthrough only when the business's
   * menu has that group (SubNav forgeGroupShown). Set by journeys/pageGuide.ts from the menu itself.
   */
  software?: string;
  /** Who the stop is for in Consulting (PBP-38 + PBP6-5): "client" or "agency". */
  audience?: "client" | "agency";
}

export interface JourneyStep {
  /** Stable, addressable id — e.g. "spark.contacts". Survives content edits;
   *  alerts and ARGUS deep-link to these, so never renumber them. */
  id: string;
  /** Short label for the step picker. */
  label: string;
  /** Grouping header in the step picker ("Get your people in"). */
  sectionLabel: string;
  /** Route to land on before the step renders. */
  route?: string;
  /** The whole step (its menu stop, its on-page stops and its practice) is only for a business that has this. */
  needs?: StopNeeds;
  /**
   * No stop of its own in the group's Tour or its section's Tour: a stop before it speaks for it (PBP-41,
   * 28 Nov 2026: ten agent-role stops showed the same paragraph, and a group's Tour left its group for
   * Ask IDA and Settings). The step keeps its id, its How To and its Self Guided, and its own page's
   * Explain this page still shows it; a Tour that is started ON it starts with it.
   */
  foldInTour?: boolean;
  /**
   * Its practice is a whole job on its own: a SECTION's Self Guided stops after it, instead of running on into the
   * next page's practice (Campaigns, then Newsletter Studio: Codex 8 Dec 2026). The full walkthrough still goes on.
   */
  practiceEndsSection?: boolean;
  /** Set by journeys/businessRules.ts on a page this business's plan locks: the plan that has it ("HESTIA Pro"). */
  lockedNeeds?: string;
  /** TOUR mode — the consultant explaining. */
  explain: {
    title: string;
    /** What the Tour's card says: two or three sentences (PBP-5, 28 Nov 2026). */
    body: string;
    /** The rest, for the How To only (Read it): the Tour never shows it. */
    more?: string;
    /** Where this stop lands when it is not the step's route (a page opened from another page's link, 12 Nov 2026). */
    route?: string;
    targetSelector?: string;
    placement?: TourStep["placement"];
    waitMs?: number;
    /** Said plainly while the target is not on the page yet (see TourStep.whenMissing). */
    whenMissing?: string;
    /** Things the card must not sit on, beside its target (a CSS selector list; see placeTooltip). */
    keepClear?: string;
  };
  /**
   * TOUR mode, continued — extra stops ON THE PAGE after landing there.
   *
   * Brandon 2026-07-28: "if we don't show them things like click this button
   * (WP Admin) to log into your website admin, or for SPARK this is your
   * email campaign open rate, then it's not good enough."
   *
   * The `explain` stop above orients you in the NAV; these teach the actual
   * screen — what each number means, which button does what. They inherit
   * the step's route, so they never navigate away mid-explanation.
   */
  onPage?: Array<{
    title: string;
    body: string;
    /** The rest, for the How To only (see explain.more). */
    more?: string;
    /** Where this stop is shown when it is not the step's own route: a tab of the same page (PBP-41, PBP-51). */
    route?: string;
    targetSelector?: string;
    placement?: TourStep["placement"];
    waitMs?: number;
    whenMissing?: string;
    /** Things the card must not sit on, beside its target (a CSS selector list; see placeTooltip). */
    keepClear?: string;
    /** Left out unless the business has this. */
    needs?: StopNeeds;
    /**
     * Words to read, not a Tour stop: listed in the How To, never shown by the Tour (PBP-51, 28 Nov 2026).
     * For a stop that had nothing on the page to light because it describes another screen (the post
     * window, Social Channels); the stop that lights the way there carries it.
     */
    howToOnly?: boolean;
  }>;

  /** INTERACTIVE mode — the click-by-click the user performs themselves.
   *  Omit for steps that are understanding, not doing. */
  doIt?: InteractiveStep[];
  /** Phrases ARGUS matches against ("create a list", "new email list"). */
  keywords?: string[];
}

export interface Journey {
  product: JourneyProduct;
  /** Plain-English product name, matching the icon rail. */
  productLabel: string;
  accent: string;
  /** Tour mode id — used for completion persistence. */
  tourId: string;
  /** Interactive mode id — used for completion persistence. */
  interactiveId: string;
  tourTitle: string;
  interactiveTitle: string;
  oneLiner: string;
  /**
   * Every journey is ONE tour with sections you can jump to (Lead Gen setup,
   * Brandon 1 Nov 2026: "It should just be 1 tour/walkthrough that has the
   * sections that they can jump to"; the same day, for every walkthrough: "you
   * can do full walkthroughs ... or you can do a jump to a section"). Starting
   * at a step opens the WHOLE tour on that step, and the header lists the
   * sections (each sectionLabel), instead of a tour cut short.
   */
  steps: JourneyStep[];
}

/** Steps that actually have a hands-on task attached. */
export function doableSteps(journey: Journey): JourneyStep[] {
  return journey.steps.filter((s) => (s.doIt?.length ?? 0) > 0);
}

/** Index of a step id, or 0 when not found / not supplied. */
function startIndex(steps: JourneyStep[], fromStepId?: string): number {
  if (!fromStepId) return 0;
  const i = steps.findIndex((s) => s.id === fromStepId);
  return i >= 0 ? i : 0;
}

/** The tour stops of some journey steps: each step's menu stop, then its on-page stops. */
export function stepsToTourSteps(steps: JourneyStep[]): TourStep[] {
  return steps.flatMap((s): TourStep[] => [
    {
      title: s.explain.title,
      // A Tour card is a few sentences; the How To keeps the rest (tourCardWords, 29 Nov 2026).
      body: tourCardWords(s.explain.body),
      sectionLabel: s.sectionLabel,
      targetSelector: s.explain.targetSelector,
      placement: s.explain.placement,
      route: s.explain.route ?? s.route,
      waitMs: s.explain.waitMs,
      whenMissing: s.explain.whenMissing,
      keepClear: s.explain.keepClear,
    },
    ...(s.onPage || []).filter((o) => !o.howToOnly).map((o): TourStep => ({
      title: o.title,
      body: tourCardWords(o.body),
      sectionLabel: s.sectionLabel,
      targetSelector: o.targetSelector,
      placement: o.placement,
      route: o.route ?? s.route,
      waitMs: o.waitMs,
      whenMissing: o.whenMissing,
      keepClear: o.keepClear,
    })),
  ]);
}

/**
 * The practice steps of some journey steps, flattened. Each sub-step inherits
 * its parent's route when it doesn't set one (the first sub-step navigates;
 * the rest usually target a modal that just opened).
 */
export function stepsToInteractiveSteps(steps: JourneyStep[]): InteractiveStep[] {
  const out: InteractiveStep[] = [];
  for (const parent of steps) {
    (parent.doIt || []).forEach((sub, i) => {
      out.push({ ...sub, sectionLabel: sub.sectionLabel ?? parent.sectionLabel, route: sub.route ?? (i === 0 ? parent.route : undefined) });
    });
  }
  return out;
}

/** About how long a Self Guided walk takes, in minutes. */
export function interactiveMinutes(steps: InteractiveStep[]): number {
  return Math.max(2, Math.round(steps.length * 0.6));
}

/** How far a walkthrough runs from its start step: the rest of the journey (default), its section, or its page. */
export type RunScope = "section" | "page";

/**
 * A walkthrough started from one SECTION (Help > a section's Tour or Self Guided, Search, a guide's links) or
 * one PAGE (the page's own Explain this page and Self Guided) covers that section or page and stops there
 * (Brandon, 19 Nov 2026: "the move from quickbooks should stop when that section is done. Not keep going to
 * the next sections"). The steps are the ones of the section the start step is in, or the start step alone;
 * the run has its own id (so finishing a section is not recorded as finishing the whole walkthrough) and
 * no "Jump to a section" (there is nothing else to jump to). The runner's own last stop says Finish.
 */
export function scopedSteps(steps: JourneyStep[], fromStepId: string | undefined, scope: RunScope): JourneyStep[] {
  const from = steps.find((s) => s.id === fromStepId);
  if (!from) return steps;
  return scope === "page" ? [from] : steps.filter((s) => s.sectionLabel === from.sectionLabel);
}
function scopedRunId(id: string, steps: JourneyStep[], scope: RunScope): string {
  const part = scope === "page" ? steps[0]?.id : steps[0]?.sectionLabel;
  return `${id}.${scope}.${String(part || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

/** The steps that have stops in a group's (or a section's) Tour: every step but the folded ones; a Tour started on a folded step keeps it. */
export function tourSteps(steps: JourneyStep[], fromStepId?: string): JourneyStep[] {
  return steps.filter((s) => !s.foldInTour || s.id === fromStepId);
}

/**
 * TOUR mode: the whole journey, opened on `fromStepId` (or the beginning), with
 * "Jump to a section" in its header. "Get to a step individually" means jump
 * there and carry on, not show one orphaned step. With a `scope`, only the
 * section (or page) `fromStepId` is in, ending at its last stop (the runner's own Finish).
 */
export function journeyToTour(journey: Journey, fromStepId?: string, scope?: RunScope): TourDef {
  if (scope && journey.steps.some((s) => s.id === fromStepId)) {
    const steps = scopedSteps(journey.steps, fromStepId, scope);
    return {
      id: scopedRunId(journey.tourId, steps, scope),
      // Explain this page names the page (D-PBP-S2-HOME-TOUR, 29 Nov 2026: Home's read "Settings: Tour"); a section keeps the group's.
      title: scope === "page" && steps[0]?.label ? `${steps[0].label}: Tour` : journey.tourTitle,
      accent: journey.accent,
      // A page's own Tour is that page, folded or not; a section's Tour leaves the folded steps out.
      steps: stepsToTourSteps(scope === "page" ? steps : tourSteps(steps, fromStepId)),
      sections: false,
      startAt: 0,
    };
  }
  const shown = tourSteps(journey.steps, fromStepId);
  const from = startIndex(shown, fromStepId);
  // Each journey step contributes its nav-level stop, then any on-page
  // stops, which is what turns a 12-stop skim into a real 5-8 minute
  // walkthrough of the actual screens.
  return {
    id: journey.tourId,
    title: journey.tourTitle,
    accent: journey.accent,
    steps: stepsToTourSteps(shown),
    sections: true,
    startAt: stepsToTourSteps(shown.slice(0, from)).length,
  };
}

/**
 * INTERACTIVE mode (Self Guided): the doIt sub-steps of every doable journey
 * step, opened on `fromStepId` (or the beginning), with "Jump to a section".
 * With a `scope`, only the doable steps of the section (or page) `fromStepId` is in.
 */
export function journeyToInteractive(
  journey: Journey,
  fromStepId?: string,
  scope?: RunScope,
): InteractiveFlow {
  const doable = doableSteps(journey);
  if (scope && doable.some((s) => s.id === fromStepId)) {
    let steps = scopedSteps(doable, fromStepId, scope);
    if (scope === "section") {
      const end = steps.findIndex((s) => s.practiceEndsSection);
      if (end >= 0) steps = steps.slice(0, end + 1);
    }
    const only = stepsToInteractiveSteps(steps);
    return {
      id: scopedRunId(journey.interactiveId, steps, scope),
      product: journey.product,
      title: journey.interactiveTitle,
      oneLiner: journey.oneLiner,
      estimatedMinutes: interactiveMinutes(only),
      steps: only,
      sections: false,
      startAt: 0,
    };
  }
  const from = startIndex(doable, fromStepId);
  const all = stepsToInteractiveSteps(doable);
  return {
    id: journey.interactiveId,
    product: journey.product,
    title: journey.interactiveTitle,
    oneLiner: journey.oneLiner,
    estimatedMinutes: interactiveMinutes(all),
    steps: all,
    sections: true,
    startAt: stepsToInteractiveSteps(doable.slice(0, from)).length,
  };
}

/** Find a journey step anywhere in a set of journeys, by id. */
export function findJourneyStep(
  journeys: Journey[],
  stepId: string,
): { journey: Journey; step: JourneyStep } | null {
  for (const j of journeys) {
    const step = j.steps.find((s) => s.id === stepId);
    if (step) return { journey: j, step };
  }
  return null;
}
