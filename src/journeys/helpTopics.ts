// journeys/helpTopics.ts - a Help topic's Tour and Self Guided, built from the
// journeys' own steps (help/topics.ts names the steps; the words live once, in
// journeys/content/*). Scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31.
//
//   Tour         each named step's menu stop, then its on-page stops
//   Self Guided  each named step's practice steps (doIt), in order
//
// `keep` drops a step the business cannot see (navVisibility stepsShown: a page
// cut from the product has no menu row to point at).
import type { TourDef } from "../components/GuidedTour";
import type { InteractiveFlow } from "../components/walkthroughs/InteractiveWalkthroughRunner";
import type { HelpTopic } from "../help/howto/types";
import { ALL_JOURNEYS } from "./index";
import { findJourneyStep, interactiveMinutes, stepsToInteractiveSteps, stepsToTourSteps, type Journey, type JourneyStep } from "./types";

type Keep = (stepId: string) => boolean;
const keepAll: Keep = () => true;

/** The journey steps a list of ids names, in order (unknown ids are left out; the test makes sure there are none). */
export function resolveSteps(ids: readonly string[], journeys: Journey[] = ALL_JOURNEYS, keep: Keep = keepAll): Array<{ journey: Journey; step: JourneyStep }> {
  const out: Array<{ journey: Journey; step: JourneyStep }> = [];
  for (const id of ids) {
    const hit = findJourneyStep(journeys, id);
    if (hit && keep(id)) out.push(hit);
  }
  return out;
}

/** Every step comes from a journey with sections you can jump to (Set up Lead Gen). */
function jumpable(hits: Array<{ journey: Journey }>): boolean {
  return hits.length > 0 && hits.every((h) => h.journey.sectionJump);
}

/**
 * The topic's Tour, or null when none of its steps can be shown. `fromStepId`
 * opens it on that step (a merged topic's old id lands on its own section).
 */
export function topicTour(topic: HelpTopic, journeys: Journey[] = ALL_JOURNEYS, keep: Keep = keepAll, fromStepId?: string | null): TourDef | null {
  const hits = resolveSteps(topic.tour, journeys, keep);
  if (!hits.length) return null;
  const from = fromStepId ? hits.findIndex((h) => h.step.id === fromStepId) : -1;
  return {
    id: `help_${topic.id}_tour`,
    title: `${topic.short} — Tour`,
    accent: hits[0].journey.accent,
    steps: stepsToTourSteps(hits.map((h) => h.step)),
    ...(jumpable(hits) ? { sections: true } : {}),
    ...(from > 0 ? { startAt: stepsToTourSteps(hits.slice(0, from).map((h) => h.step)).length } : {}),
  };
}

/** The topic's Self Guided walk, or null when none of its steps has practice steps. */
export function topicSelfGuided(topic: HelpTopic, journeys: Journey[] = ALL_JOURNEYS, keep: Keep = keepAll, fromStepId?: string | null): InteractiveFlow | null {
  const hits = resolveSteps(topic.selfGuided, journeys, keep).filter((h) => (h.step.doIt?.length ?? 0) > 0);
  const steps = stepsToInteractiveSteps(hits.map((h) => h.step));
  if (!steps.length) return null;
  const from = fromStepId ? hits.findIndex((h) => h.step.id === fromStepId) : -1;
  return {
    ...(jumpable(hits) ? { sections: true } : {}),
    ...(from > 0 ? { startAt: stepsToInteractiveSteps(hits.slice(0, from).map((h) => h.step)).length } : {}),
    id: `help_${topic.id}_self`,
    product: hits[0].journey.product,
    title: `${topic.short} — Self Guided`,
    oneLiner: topic.title,
    estimatedMinutes: interactiveMinutes(steps),
    steps,
  };
}

/** The accent of the journey a topic's first step belongs to. */
export function topicAccent(topic: HelpTopic, journeys: Journey[] = ALL_JOURNEYS): string {
  return resolveSteps([...topic.tour, ...topic.selfGuided], journeys)[0]?.journey.accent || "#1A3A4A";
}
