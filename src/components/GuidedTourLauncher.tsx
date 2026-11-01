// GuidedTourLauncher — the header's Help button (the ?) and the one place the
// tour runners live.
//
// 31 Oct 2026 (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31): the ? opens the
// Help page, where every topic has a Tour, a Self Guided walk and a How To. The
// dropdown that listed each product's journey here went with it: Help lists
// the same journeys (each product's "Tour every page") beside the topics, so
// there is one home for help, not two lists.
//
// What stays here is the runner host: anything that starts help (the Help page,
// a How To, Ask ARGUS, Explain this page, the welcome walk-through) goes through
// walkthroughLaunchBus, and this component, mounted in the header on every page,
// runs the tour or the Self Guided walk over the page.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import { GuidedTour, hasCompletedTour, resetTour, type TourDef } from "./GuidedTour";
import {
  InteractiveWalkthroughRunner,
  isInteractiveCompleted,
  resetInteractive,
  type InteractiveFlow,
} from "./walkthroughs/InteractiveWalkthroughRunner";
import { onWalkthroughLaunch, type LaunchRequest } from "./walkthroughs/walkthroughLaunchBus";
import { ALL_JOURNEYS, journeyToInteractive, journeyToTour, type Journey } from "../journeys";
import { topicAccent, topicSelfGuided, topicTour } from "../journeys/helpTopics";
import { topicById, topicStartStep } from "../help/topics";
import { stepsShown } from "./navVisibility";
import { useEnabledServices } from "../hooks/useEnabledServices";

export function GuidedTourLauncher() {
  const [active, setActive] = useState<TourDef | null>(null);
  const [activeFlow, setActiveFlow] = useState<{ flow: InteractiveFlow; accent: string } | null>(null);
  /** The welcome walk-through's Tours still to play, after the one on screen. */
  const queue = useRef<string[]>([]);
  // The feature catalog cuts some pages from the product (availability
  // "hidden"); no tour points at a page with no menu row.
  const { features } = useEnabledServices();
  const journeys = useMemo(
    () => ALL_JOURNEYS.map((j) => ({ ...j, steps: stepsShown(j.steps, { features }) })),
    [features],
  );
  const keep = useMemo(() => {
    const shown = new Set(journeys.flatMap((j) => j.steps.map((s) => s.id)));
    return (id: string) => shown.has(id);
  }, [journeys]);
  // The handler reads the latest journeys without re-subscribing.
  const live = useRef({ journeys, keep });
  live.current = { journeys, keep };

  function runTour(tour: TourDef | null) {
    if (!tour) return false;
    if (hasCompletedTour(tour.id)) resetTour(tour.id);
    setActiveFlow(null);
    setActive(tour);
    return true;
  }

  function runFlow(flow: InteractiveFlow | null, accent: string) {
    if (!flow || !flow.steps.length) return false;
    if (isInteractiveCompleted(flow.id)) resetInteractive(flow.id);
    setActive(null);
    setActiveFlow({ flow, accent });
    return true;
  }

  function nextInQueue() {
    while (queue.current.length) {
      const t = topicById(queue.current.shift());
      if (t && runTour(topicTour(t, live.current.journeys, live.current.keep))) return;
    }
  }

  useEffect(() => {
    function handle(req: LaunchRequest) {
      const { journeys: js, keep: k } = live.current;
      if (req.queue) {
        queue.current = [...req.queue];
        nextInQueue();
        return;
      }
      if (req.topicId) {
        queue.current = [];
        const t = topicById(req.topicId);
        if (!t) return;
        // A merged topic's old id opens the new one on its own section.
        const from = topicStartStep(req.topicId);
        if (req.topicMode === "self") runFlow(topicSelfGuided(t, js, k, from), topicAccent(t, js));
        else runTour(topicTour(t, js, k, from));
        return;
      }
      if (req.journeyStepId) {
        queue.current = [];
        for (const journey of js as Journey[]) {
          const step = journey.steps.find((s) => s.id === req.journeyStepId);
          if (!step) continue;
          if (req.mode === "doIt" && (step.doIt?.length ?? 0) > 0) runFlow(journeyToInteractive(journey, step.id), journey.accent);
          else runTour(journeyToTour(journey, step.id));
          return;
        }
      }
    }
    return onWalkthroughLaunch(handle);
  }, []);

  return (
    <>
      <Link
        to="/app/help"
        data-tour="header-help"
        className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/5 px-2.5 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        aria-label="Help"
        title="Help: every walkthrough with a Tour and Self Guided, and Documentation to read"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Help</span>
      </Link>

      {active && (
        <GuidedTour
          tour={active}
          open
          onClose={(how) => {
            setActive(null);
            if (how === "finish") window.setTimeout(nextInQueue, 0);
            else queue.current = [];
          }}
        />
      )}
      {activeFlow && (
        <InteractiveWalkthroughRunner
          flow={activeFlow.flow}
          open
          onClose={() => setActiveFlow(null)}
          accent={activeFlow.accent}
        />
      )}
    </>
  );
}

export default GuidedTourLauncher;
