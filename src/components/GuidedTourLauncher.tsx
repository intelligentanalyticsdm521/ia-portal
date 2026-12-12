// GuidedTourLauncher - the header's Help button (the ?), the dropdown it opens, and
// the one place the tour runners live.
//
// Brandon, 1 Nov 2026: "IT IS NOT IT'S OWN PAGE. IT'S THE CLICK HELP AND IT OPENS:
// DIGITAL PRESENCE / INVOICING & ADMIN / ETC LIKE IT DID BEFORE." So the ? opens a
// dropdown again (the header's "Learn" menu before 31 Oct 2026), no page change:
// the left rail's groups, each opening to its full walkthrough and its sections,
// each with Tour | Self Guided | Read it (components/HelpMenuPanel.tsx, the Help
// page's list of the same day moved in). The How To guides to read are the Help
// page (/app/help); the switches are Settings > Tutorials.
//
// The runners: anything that starts help (this dropdown, Search, a How To, Ask
// ARGUS, Explain this page, alerts, the Senders "Walk me through Lead Gen setup"
// button, the welcome walk-through) goes through walkthroughLaunchBus, and this
// component, mounted in the header on every page, runs the tour or the Self Guided
// walk over the page.
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import { GuidedTour, hasCompletedTour, resetTour, type TourDef } from "./GuidedTour";
import {
  InteractiveWalkthroughRunner,
  isInteractiveCompleted,
  resetInteractive,
  type InteractiveFlow,
} from "./walkthroughs/InteractiveWalkthroughRunner";
import { launchJourneyStep, onWalkthroughLaunch, type LaunchRequest } from "./walkthroughs/walkthroughLaunchBus";
import { onOpenHelpMenu } from "./walkthroughs/helpMenuBus";
import { journeyToInteractive, journeyToTour, type Journey } from "../journeys";
import { topicAccent, topicSelfGuided, topicTour } from "../journeys/helpTopics";
import { topicById, topicStartStep } from "../help/topics";
import { useEnabledServices } from "../hooks/useEnabledServices";
import { useHelpTree } from "../help/useHelpTree";
import { useBusinessJourneys, useHelpBusiness, wantHelpBusiness } from "../help/useHelpBusiness";
import { stepForBusiness } from "../journeys/businessRules";
import { findStepForPath } from "./PageHelpButton";
import { tourKey, useMarkTour, useTourState } from "../help/tourState";
import type { HelpTreeGroup, HelpWalk } from "../help/helpTree";
import { HelpMenuPanel, type HelpLaunchMode } from "./HelpMenuPanel";
import { WebsiteTourAutoStart } from "../arion/build/WebsiteTourAutoStart";
import { enabledFeatureKeys } from "../lib/entitlements";

/** The dropdown: the button, the panel, and its last-taken dates (read when it first opens). */
function HelpMenu() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const ref = useRef<HTMLDivElement>(null);
  const tree = useHelpTree();
  const mark = useMarkTour();
  // The page the person is on: its own Tour and Self Guided, one click from Help (Codex 8 Dec 2026).
  const { pathname, search } = useLocation();
  const { business } = useHelpBusiness();
  const pageStep = useMemo(() => findStepForPath(pathname, search, (s) => stepForBusiness(s, business)), [pathname, search, business]);
  const thisPage = pageStep ? {
    label: pageStep.label,
    hasSelf: Array.isArray(pageStep.doIt) && pageStep.doIt.length > 0,
    onTour: () => { setOpen(false); launchJourneyStep(pageStep.id, "explain", "page"); },
    onSelf: () => { setOpen(false); launchJourneyStep(pageStep.id, "doIt", "page"); },
  } : null;

  // PBP-37: the phone Menu's Help row opens this same dropdown (a phone's top bar has no ?).
  // On the next tick, so the tap that asked for it is not read as a click outside the panel.
  useEffect(() => onOpenHelpMenu(() => { window.setTimeout(() => setOpen(true), 0); }), []);
  // Opening Help is using Help: ask what is still unknown about the business (help/useHelpBusiness.ts).
  useEffect(() => { if (open) wantHelpBusiness(); }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  /** Start a group's walkthrough (or one of its sections) and stamp the group's date. */
  function start(g: HelpTreeGroup, walk: HelpWalk, mode: HelpLaunchMode) {
    const stepId = mode === "doIt" ? walk.selfStepId : walk.tourStepId;
    if (!stepId) return;
    setOpen(false);
    void mark(tourKey(g.key, mode === "doIt" ? "walkthrough" : "guided"));
    // A section's own Tour or Self Guided ends with that section; a group's runs the whole walkthrough.
    launchJourneyStep(stepId, mode, walk !== g ? "section" : undefined);
  }

  const toggle = (key: string) => setExpanded((cur) => {
    const next = new Set(cur);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        data-tour="header-help"
        className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/5 px-2.5 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors"
        aria-label="Help"
        aria-haspopup="true"
        aria-expanded={open}
        title="Help: every walkthrough, as a Tour or Self Guided"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Help</span>
      </button>
      {open && <HelpMenuDates thisPage={thisPage} tree={tree} expanded={expanded} onToggle={toggle} onStart={start} onRead={() => setOpen(false)} />}
    </div>
  );
}

/** The panel with its dates, read each time it opens, so a page load reads nothing it does not show. */
function HelpMenuDates({ tree, expanded, onToggle, onStart, onRead, thisPage }: {
  thisPage: React.ComponentProps<typeof HelpMenuPanel>["thisPage"];
  tree: HelpTreeGroup[];
  expanded: Set<string>;
  onToggle: (key: string) => void;
  onStart: (g: HelpTreeGroup, walk: HelpWalk, mode: HelpLaunchMode) => void;
  onRead: () => void;
}) {
  const { cell, loading } = useTourState();
  const [query, setQuery] = useState("");
  return (
    <HelpMenuPanel
      tree={tree}
      thisPage={thisPage}
      query={query}
      onQuery={setQuery}
      open={expanded}
      onToggle={onToggle}
      onStart={onStart}
      onRead={onRead}
      dates={cell}
      loadingDates={loading}
      done={(g, kind) => (kind === "tour" ? hasCompletedTour(g.journey.tourId) : isInteractiveCompleted(g.journey.interactiveId))}
    />
  );
}

/**
 * How long a Tour or Self Guided waits for what is still unknown about the business (its crew app
 * version, its HESTIA plan) before it starts with what is known. Both are short reads, asked once.
 */
export const HELP_BUSINESS_WAIT_MS = 2500;

export function GuidedTourLauncher() {
  const [active, setActive] = useState<TourDef | null>(null);
  const [activeFlow, setActiveFlow] = useState<{ flow: InteractiveFlow; accent: string } | null>(null);
  /** The welcome walk-through's Tours still to play, after the one on screen. */
  const queue = useRef<string[]>([]);
  // The walkthroughs as THIS business is shown them (journeys/businessRules.ts, 28 Nov 2026): a page cut
  // from the product has no stop (no tour points at a page with no menu row), a stop about a crew app
  // version the business did not pick is left out, and a page the plan locks keeps its one menu stop.
  // The Help tree reads the same list, so Help's count is the Tour's count.
  const { features } = useEnabledServices();
  const { journeys, settled } = useBusinessJourneys();
  const keep = useMemo(() => {
    const shown = new Set(journeys.flatMap((j) => j.steps.map((s) => s.id)));
    return (id: string) => shown.has(id);
  }, [journeys]);
  // The handler reads the latest journeys without re-subscribing.
  const live = useRef({ journeys, keep, settled });
  live.current = { journeys, keep, settled };
  /** A start that is waiting for the business's answers (see HELP_BUSINESS_WAIT_MS). */
  const pending = useRef<LaunchRequest | null>(null);
  const runRef = useRef<(req: LaunchRequest) => void>(() => {});
  const flush = () => {
    const req = pending.current;
    if (!req) return;
    pending.current = null;
    runRef.current(req);
  };
  useEffect(() => { if (settled) flush(); }, [settled, journeys]);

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
      // Starting help is using Help: ask what is still unknown, and start once it is known (or after a short wait).
      wantHelpBusiness();
      if (!live.current.settled) {
        pending.current = req;
        window.setTimeout(flush, HELP_BUSINESS_WAIT_MS);
        return;
      }
      run(req);
    }
    function run(req: LaunchRequest) {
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
          if (req.mode === "doIt" && (step.doIt?.length ?? 0) > 0) runFlow(journeyToInteractive(journey, step.id, req.scope), journey.accent);
          else runTour(journeyToTour(journey, step.id, req.scope));
          return;
        }
      }
    }
    runRef.current = run;
    return onWalkthroughLaunch(handle);
  }, []);

  // H, the Website Tour, on the first visit after an AI website build (6 Nov 2026).
  const arionOwned = [...enabledFeatureKeys(features)].some((k) => k.startsWith("arion_"));
  return (
    <>
      <HelpMenu />
      <WebsiteTourAutoStart arionOwned={arionOwned} />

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
