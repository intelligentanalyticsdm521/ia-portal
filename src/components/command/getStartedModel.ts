// getStartedModel — what Home's "Get started" list shows, with no React in it.
//
// 13 Nov 2026, Brandon (owner): "I still have all that get started things.
// It's on prod too even when I've dismissed them or completed them they seem
// to always come back".
//
// Why they came back (GetStartedCard.tsx before this file):
//   1. COMPLETION WAS RE-GUESSED ON EVERY LOAD. Each step's tick came from a
//      live probe, and every probe failure "degrade[d] to completed=false". A
//      cold start, a timeout or one 500 from arion-api un-ticked all three
//      ARION steps at once, and the list came back.
//   2. ARION WAS ASKED ABOUT ONE SITE. /arion/overview with no siteId answers
//      for the OLDEST site. A business whose GA4, Search Console or service area
//      lives on any other site (the one the ARION pages had selected) could
//      never tick those steps.
//   3. THERE WAS NO WAY TO SAY "DONE" OR "NOT FOR ME". The list had no hide and
//      no per-step tick; the only exit was data the probes could read.
//
// The fix, all of it per person per business on the server
// (core.user_preference via platform-api, useBusinessPreference):
//   · a step seen done ONCE is remembered as done (`stepsToRemember`), so a
//     later failed probe cannot un-tick it;
//   · a person can tick a step themselves ("Mark done") or hide the whole list;
//   · ARION counts a step done when ANY of the business's sites has it.
//
// The card draws; this file decides. test/get-started-persist.test.mjs drives it.

export type GetStartedProduct = "ARION" | "SPARK" | "OLIVER";

export interface GetStartedStep {
  /** Stable id stored in home.getStarted.doneSteps ("arion.ga4"). Never reword it. */
  key: string;
  product: GetStartedProduct;
  label: string;
  description: string;
  route: string;
  /** What the live probe says right now. */
  completed: boolean;
}

/** A step is done when the probe says so OR it was finished before (ticked, or seen done once). */
export function applyDoneSteps(steps: GetStartedStep[], doneSteps: readonly string[] | null | undefined): GetStartedStep[] {
  const done = new Set(doneSteps || []);
  return steps.map((s) => (s.completed || done.has(s.key) ? { ...s, completed: true } : s));
}

/**
 * The remembered list after this load: everything already remembered plus every
 * step the probes say is done now. `null` when nothing new was seen, so the card
 * writes only when there is something to keep.
 */
export function stepsToRemember(probed: GetStartedStep[], doneSteps: readonly string[] | null | undefined): string[] | null {
  const have = new Set(doneSteps || []);
  const fresh = probed.filter((s) => s.completed && !have.has(s.key)).map((s) => s.key);
  if (fresh.length === 0) return null;
  return [...(doneSteps || []), ...fresh];
}

/** The list after the person ticks one step. */
export function withStepDone(doneSteps: readonly string[] | null | undefined, key: string): string[] {
  const list = [...(doneSteps || [])];
  return list.includes(key) ? list : [...list, key];
}

/**
 * Is the list on screen? Not while we do not yet know this person's answer for
 * this business (it would flash back, which is the complaint), not when they
 * hid it, and not when nothing is left.
 */
export function getStartedVisible(args: { known: boolean; hidden: boolean; steps: GetStartedStep[] }): boolean {
  if (!args.known || args.hidden) return false;
  if (args.steps.length === 0) return false;
  return args.steps.some((s) => !s.completed);
}

/** The slice of /arion/overview the ARION steps read. */
export interface ArionOverviewSignals {
  integrations?: {
    googleAnalytics?: boolean;
    googleSearchConsole?: boolean;
    googleBusinessProfile?: boolean;
  } | null;
  serviceArea?: { city?: string | null; state?: string | null } | null;
}

/** ARION's steps, done when ANY of the business's sites has it (not only the oldest). */
export function arionDoneAcrossSites(overviews: Array<ArionOverviewSignals | null | undefined>) {
  const ovs = overviews.filter(Boolean) as ArionOverviewSignals[];
  return {
    ga4: ovs.some((o) => !!o.integrations?.googleAnalytics),
    gsc: ovs.some((o) => !!o.integrations?.googleSearchConsole),
    gbp: ovs.some((o) => !!o.integrations?.googleBusinessProfile),
    serviceArea: ovs.some((o) => !!o.serviceArea?.city || !!o.serviceArea?.state),
  };
}
