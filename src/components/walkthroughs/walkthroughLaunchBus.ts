// walkthroughLaunchBus — lets any surface (the Help page, a How To, Ask ARGUS,
// Explain this page, the welcome walk-through) start help without importing
// the runner's state. The runners live in GuidedTourLauncher (the header).
//
// Module singleton beats a DOM CustomEvent here: HMR keeps both sides on the
// same module instance, and there's nothing to mistype.
//
// Three shapes:
//   { journeyStepId, mode }   one journey step onward, "explain" (tour) or "doIt" (Self Guided)
//   { topicId, topicMode }    a Help topic's Tour or Self Guided (help/topics.ts, 31 Oct 2026)
//   { queue }                 Help topics' Tours one after another (the welcome walk-through);
//                             Skip tour ends the whole queue
// The old { flowId } shape went with interactiveFlows.ts (retired 31 Oct 2026: nothing sent it).
import type { RunScope } from "../../journeys/types";
export type { RunScope };
export type HelpMode = "explain" | "doIt";
export type TopicMode = "tour" | "self";

export interface LaunchRequest {
  /** Journey step id, e.g. "spark.spark_contacts". */
  journeyStepId?: string;
  /** Which mode to open the journey step in. Default "explain". */
  mode?: HelpMode;
  /** A Help topic id, e.g. "email-campaign". */
  topicId?: string;
  topicMode?: TopicMode;
  /** With a journey step: run only its section, or only its page, and end there (default: on to the end of the walkthrough). */
  scope?: RunScope;
  /** Help topic ids whose Tours play in turn. */
  queue?: string[];
}

type Listener = (req: LaunchRequest) => void;

// STACK, not a single slot: the header can render more than one launcher
// instance (StrictMode remounts, mobile/desktop variants). Launch targets the
// most recently mounted LIVE subscriber; unmounts remove only themselves.
const listeners: Listener[] = [];

export function onWalkthroughLaunch(l: Listener): () => void {
  listeners.push(l);
  return () => {
    const i = listeners.indexOf(l);
    if (i >= 0) listeners.splice(i, 1);
  };
}

function dispatch(req: LaunchRequest): void {
  const top = listeners[listeners.length - 1];
  if (top) top(req);
}

/** How many launchers are listening (the header's Help menu registers one once it is on screen). */
export function launchListenerCount(): number {
  return listeners.length;
}

/** Launch a journey step in either mode. */
export function launchJourneyStep(journeyStepId: string, mode: HelpMode = "explain", scope?: RunScope): void {
  dispatch(scope ? { journeyStepId, mode, scope } : { journeyStepId, mode });
}

/** Launch a Help topic's Tour or Self Guided. */
export function launchHelpTopic(topicId: string, topicMode: TopicMode): void {
  dispatch({ topicId, topicMode });
}

/** Play Help topics' Tours one after another (the welcome walk-through). */
export function launchHelpQueue(topicIds: string[]): void {
  if (topicIds.length) dispatch({ queue: [...topicIds] });
}

if (import.meta.env.DEV) {
  (window as any).__iadmWalkthroughBus = {
    count: () => listeners.length,
    launchStep: launchJourneyStep,
    launchTopic: launchHelpTopic,
  };
}
