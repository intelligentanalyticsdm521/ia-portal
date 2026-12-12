// PageHelpButton — "Explain this page", on every page, automatically.
//
// Brandon 2026-09-01: "I want every step of every process to be easy… every
// technical thing should have a little info tag for instructions or a need-help
// that opens instructions, or if it's already covered in the tours it should
// open to that part of the tour."
//
// The teaching content already exists: journeys/pageGuide.ts generates one
// journey step per nav page from SUB_NAV_CONFIGS, and walkthroughLaunchBus can
// already start help anywhere. What was missing was a way to ASK for it from
// the page you are stuck on — help lived only behind the header's Learn menu,
// which means you had to already know the tour covered your problem.
//
// This resolves the CURRENT route against the journeys and offers that exact
// step. Deliberately route-matched rather than hand-wired per page, for the
// same reason pageGuide generates from the nav: a hand-kept list silently
// drifts, and the pages that drift first are the new ones nobody has explained
// yet.
//
// When a page has no authored content it renders NOTHING rather than a button
// that opens a generic tour — offering help that does not answer the question
// is worse than offering none, and it hides the gap from missingPageContent().
/**
 * The button's classes, exported for MEASUREMENT rather than reuse:
 * scripts/dev/measure-tap-targets.mjs reads this constant out of this file so
 * the thing it measures is the thing that ships, and Tailwind emits the class
 * because it appears in a scanned source file.
 *
 * October pull-forward P4.1, 2026-09-07 — `max-md:min-h-[40px]` and the wider
 * padding are the phone tap target. Small pack 2 raised twelve surfaces and
 * left this one at 28px, which is the smallest control on most pages and the
 * one somebody reaches for precisely when they are stuck. Desktop is
 * unchanged and the measuring script asserts it is still 28px at 1440x900.
 */
export const HELP_BUTTON_CLASS =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 " +
  "text-[12px] font-medium text-slate-600 transition-colors " +
  "max-md:min-h-[40px] max-md:px-3 " +
  "hover:border-slate-400 hover:text-slate-900 " +
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500";

import { useMemo } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { HelpCircle, MousePointerClick } from "lucide-react";
import { ALL_JOURNEYS } from "../journeys";
import type { JourneyStep } from "../journeys/types";
import { launchJourneyStep } from "./walkthroughs/walkthroughLaunchBus";
import { stepForBusiness } from "../journeys/businessRules";
import { useHelpBusiness } from "../help/useHelpBusiness";
import { useHelpTree } from "../help/useHelpTree";
import { findDoc } from "../help/helpDocs";

/** A step generated from a menu row (journeys/pageGuide.ts): its first stop lights that row. */
function isMenuStep(step: JourneyStep): boolean {
  return !!step.route && step.explain.targetSelector === `a[href='${step.route}']`;
}

/**
 * Does a step's route match where the person is? A route with a query
 * (Settings > IDA "?view=ida&tab=about", an agent role "?role=arion.social",
 * Account "?tab=notifications") matches only its own path with every one of
 * its query values present; a plain route matches its path and the pages under it.
 * Returns the match's strength (longer, and query-specific, beats shorter), or -1.
 *
 * 14 Nov 2026: the path alone was matched, so those 25 steps never matched and
 * Explain this page on How IDA works for you opened the ARGUS settings stop
 * ("This one isn't visible on your screen right now").
 */
export function routeMatch(route: string, pathname: string, search = ""): number {
  const q = route.indexOf("?");
  if (q < 0) return pathname === route || pathname.startsWith(route + "/") ? route.length : -1;
  if (pathname !== route.slice(0, q)) return -1;
  const want = new URLSearchParams(route.slice(q + 1));
  const have = new URLSearchParams(search);
  for (const [k, v] of want) if (have.get(k) !== v) return -1;
  return 10000 + route.length;
}

/**
 * The journey step whose route matches this page (path and query), if one is authored.
 *
 * `shown` (D-PBP-S6-TEAM-PHONE, 29 Nov 2026) is the step as THIS business is shown it (stepForBusiness), or null
 * when the business is not shown it. Only shown steps compete: Team Members has two steps on its address, the
 * agency's "Who can open which client" (Consulting) and Team Members (Settings), and the agency's won the tie and
 * was then left out for a client, so a client's Team Members had no Explain this page and no Self Guided at all.
 */
export function findStepForPath(pathname: string, search = "", shown: (step: JourneyStep) => JourneyStep | null = (s) => s): JourneyStep | null {
  let best: JourneyStep | null = null;
  let bestScore = -1;
  for (const journey of ALL_JOURNEYS) {
    for (const raw of journey.steps) {
      if (!raw.route) continue;
      // Longest matching route wins, so /a/b/c prefers its own step over /a/b,
      // and a route that names this page's query beats the bare path.
      const score = routeMatch(raw.route, pathname, search);
      if (score < 0) continue;
      const step = shown(raw);
      if (!step) continue;
      if (!best || score > bestScore) { best = step; bestScore = score; continue; }
      // A tie goes to the page's own menu step (its stop lights the menu row), so the
      // Lead Gen sections that also open on Senders (CRM & Marketing walkthrough, 1 Nov
      // 2026) never take over the Senders page's Explain this page.
      if (score === bestScore && !isMenuStep(best) && isMenuStep(step)) best = step;
    }
  }
  return best;
}

export function PageHelpButton({ compact = false }: { compact?: boolean }) {
  const { pathname, search } = useLocation();
  // The step as THIS business is shown it (journeys/businessRules.ts, 28 Nov 2026): on a page the plan
  // locks, Self Guided is not offered (PBP-39), and a page whose stops are all for a crew app version the
  // business did not pick has no button at all. Only steps the business is shown compete for the page.
  const { business } = useHelpBusiness();
  const step = useMemo(() => findStepForPath(pathname, search, (s) => stepForBusiness(s, business)), [pathname, search, business]);
  // A How To guide (/app/help/docs/<group>[/<section>]) explains ITS walkthrough: the same Tour its "Take the Tour"
  // link opens. It used to match the one-step "Help" page and open a tour of the Help list instead (Codex 7 Dec).
  const tree = useHelpTree();
  const docMatch = matchPath("/app/help/docs/:group/:section?", pathname);
  const doc = docMatch ? findDoc(tree, docMatch.params.group, docMatch.params.section) : null;
  const docWalk = doc ? (doc.section || doc.group) : null;
  if (docWalk) {
    return (
      <div data-app-chrome className="flex items-center gap-1.5 max-md:flex-wrap">
        <button type="button" onClick={() => launchJourneyStep(docWalk.tourStepId, "explain", doc!.section ? "section" : undefined)}
          title={`Explain this page: ${docWalk.label}`} className={HELP_BUTTON_CLASS} data-doc-explain>
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Explain this page
        </button>
      </div>
    );
  }
  if (!step) return null;

  const hasDoIt = Array.isArray(step.doIt) && step.doIt.length > 0;

  return (
    // data-app-chrome: the app around the page, not the page. STELLA's print
    // rules hide everything carrying it so a printed financial statement is the
    // statement and nothing else (walk row S2). Inert everywhere else.
    <div data-app-chrome className="flex items-center gap-1.5 max-md:flex-wrap">
      <button
        type="button"
        onClick={() => launchJourneyStep(step.id, "explain", "page")}
        title={`Explain this page: ${step.label}`}
        className={HELP_BUTTON_CLASS}
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Explain this page
      </button>
      {hasDoIt && !compact && (
        <button
          type="button"
          onClick={() => launchJourneyStep(step.id, "doIt", "page")}
          title={`Self Guided: ${step.label}`}
          className={HELP_BUTTON_CLASS}
        >
          <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
          Self Guided
        </button>
      )}
    </div>
  );
}

export default PageHelpButton;
