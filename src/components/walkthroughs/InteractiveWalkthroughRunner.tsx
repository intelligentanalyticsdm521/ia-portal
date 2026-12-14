// InteractiveWalkthroughRunner — #256 Part 2 (LOCKED 2026-07-03)
//
// Click-wait, chain-across-modals walkthrough runner. Different from the
// existing WalkthroughRunner ("explain + route" per Brandon 2026-06-19):
// this one HIGHLIGHTS a target, waits for the user to ACTUALLY CLICK it,
// then advances to the next step. Steps can target elements inside a
// modal that just opened.
//
// Design principles (Brandon 2026-07-03):
//   - Smaller than guided tours: 5-10 steps per flow, not 25-34
//   - Highlight → tooltip → wait for click (or input, or route change)
//   - Chain across modals — waitForMs lets the runner wait for a
//     modal-open animation before spotlighting the next target
//   - Only for "create your first X" flows, not every page
//   - Retriggerable from Help menu
//
// Reuses the visual language of GuidedTour (spotlight cut-out via
// box-shadow, tooltip beside target) but wires interaction listeners
// instead of Next-button-only.

import { announceTourTarget, clearTourTarget, findTourTarget, isFirstChoice, scrollParentBox, sideScrollParentBox, SETTLE_GAP_MS, SETTLE_MAX_MS, tourScrollOptions, tourSections, tourTargetOffScreen, tourTargetOffSideways, tourTargetSettled, TOUR_TARGET_OPEN_MS, clipToScroller, ringAfterTick } from "../../lib/tourTarget";
import { PLATFORM_BLUE, colorAsText, textOnColor } from "../../config/productTheme";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X, ChevronLeft } from "lucide-react";
import { boxesChanged, keepClearBoxes, placeTooltip, type Box, type Placement } from "./placeTooltip";
import { buttonWords, stepButtonLabel } from "../../lib/tourWords";
import type { StopNeeds } from "../../journeys/types";
import { atRoute } from "../../lib/routeMatch";

/**
 * An "input" step whose target is a dropdown asks to pick, not type (walk 17 Nov 2026:
 * Consulting Self Guided "Group by Person" said "Type your answer" on a select).
 */
export function isPickTarget(selector: string | undefined, root: ParentNode = document): boolean {
  if (!selector) return false;
  const el = findTourTarget(selector, root);
  return !!el && (el.tagName === "SELECT" || (!el.querySelector("input, textarea, [contenteditable]") && !!el.querySelector("select")));
}

export type InteractiveAdvanceMode = "click" | "input" | "route" | "next";

export interface InteractiveStep {
  /** CSS selector for the element to spotlight + wait-for-click on. */
  targetSelector: string;
  /** Optional route to navigate to before rendering the step. */
  route?: string;
  /** Tooltip title. */
  title: string;
  /** Tooltip body. */
  body: string;
  /** Tooltip placement relative to target. */
  placement?: "top" | "bottom" | "left" | "right" | "auto";
  /**
   * What advances the step:
   *   'click'  — wait for click on the target element (default)
   *   'input'  — wait for user to type into the target (change event)
   *   'route'  — wait for URL to change (user clicked through)
   *   'next'   — informational step, user clicks Next button
   */
  advance?: InteractiveAdvanceMode;
  /**
   * Poll for target element up to this many ms. Modal-open animations
   * can be 300-500ms; use 1500 as safe default. Default 4000.
   */
  waitForMs?: number;
  /** The journey section this step belongs to (for "Jump to a section"). */
  sectionLabel?: string;
  /** Said plainly while this step's own target is not on the page yet (only a
   *  fallback, or nothing, is), in place of the generic "can't find" note. */
  whenMissing?: string;
  /**
   * A click step whose click is safe to make for the person: Next performs it (clicks the lit control), then moves on.
   * Next on "Click New campaign" then opens the window, instead of leaving the next step looking for a control that
   * is not there yet, which looked like the walkthrough had closed (Codex 8 Dec 2026).
   */
  nextClicks?: boolean;
  /** Things the card must not sit on, beside its target: a CSS selector list (placeTooltip `avoid`),
   *  for example the list a search box opens under itself, or the button the step's words name. */
  keepClear?: string;
  /** Left out unless the business has this (journeys/businessRules.ts). */
  needs?: StopNeeds;
}

export interface InteractiveFlow {
  id: string;
  // argus/forge added 2026-09-01 alongside their journeys — this union has to
  // admit every JourneyProduct or journeyToInteractive() cannot type-check.
  product: "oliver" | "spark" | "arion" | "stella" | "consulting" | "argus" | "forge" | "settings" | "platform" | "ida";
  title: string;
  oneLiner: string;
  estimatedMinutes: number;
  steps: InteractiveStep[];
  /** Show "Jump to a section" in the header (one entry per sectionLabel). */
  sections?: boolean;
  /** The step the walk opens on (a section picked before it started). */
  startAt?: number;
}

/** The step's own target was on screen and now only a fallback is found: the ring goes, it does not move. PURE. */
export function lostOwnTarget(ownSeen: boolean, ownNow: boolean, found: unknown): boolean {
  return !!found && ownSeen && !ownNow;
}

/** Is `next` the same run as `cur` (the same walkthrough from the same step)? Then its step list is kept. PURE. */
export function sameRun(cur: Pick<InteractiveFlow, "id" | "startAt">, next: Pick<InteractiveFlow, "id" | "startAt">): boolean {
  return cur.id === next.id && (Number(cur.startAt) || 0) === (Number(next.startAt) || 0);
}

function flowStart(flow: InteractiveFlow): number {
  const n = Math.floor(Number(flow.startAt) || 0);
  return n > 0 && n < flow.steps.length ? n : 0;
}

/**
 * D-TOUR-NO-ESCAPE-WHEN-STUCK (17 Nov 2026): how long the page may sit dimmed with no card while the
 * runner waits for the step's route before it says "This step could not be shown".
 */
export const STUCK_CARD_MS = 4000;
/**
 * N-HELP-RING-SETTLE (28 Nov 2026, seen on SPARK Campaigns): how long a step waits for its OWN target when
 * only a fallback is on the page, before it lights the fallback. Without the wait the ring was drawn on the
 * fallback and then jumped (the Tour has had the same grace since 1 Nov, GuidedTour FALLBACK_GRACE_MS).
 */
export const SELF_FALLBACK_GRACE_MS = 1500;
/**
 * D-TOUR768-DEALSSG-STOP17 (29 Nov 2026): a step whose control is not on the page (Property Maps' Attach to, county
 * facts and shapes before any property is found) left the screen dimmed with no card for its whole wait (up to 10 s),
 * so it looked frozen. A step that has its own words for that case (whenMissing) now shows its card with them after
 * this long, and keeps looking: when the control appears, the note goes and the control is lit (the track re-wires).
 */
export const SELF_EARLY_NOTE_MS = 1500;
/** How long a step looks for its control before it shows its card without it (selfNoteAfterMs). */
export function selfNoteAfterMs(step: { waitForMs?: number; whenMissing?: string; route?: string }): number {
  const maxWait = step.waitForMs ?? 4000;
  // Only on the page the walk is already on: a step that opens another page keeps its full wait, so a page still
  // loading never flashes its "not here" words (Map a property's "your plan does not include" while Property Maps loads).
  return step.whenMissing && !step.route ? Math.min(maxWait, SELF_EARLY_NOTE_MS) : maxWait;
}
export const STUCK_WORDS = "This step could not be shown";
export const END_TOUR_LABEL = "End tour";

/** The target's box, cut to what the window body it scrolls in shows (so a tall target's ring stays inside the window). */
function measure(el: Element): DOMRect {
  const r = el.getBoundingClientRect();
  const c = clipToScroller(r, scrollParentBox(el));
  // No DOMRect constructor here: a plain box with the same fields is all the ring and the card read.
  return (c === r ? r : { ...c, x: c.left, y: c.top, toJSON: () => c }) as DOMRect;
}

function completedKey(id: string) { return `walkthrough:interactive:completed:${id}`; }
export function isInteractiveCompleted(id: string): boolean {
  try { return localStorage.getItem(completedKey(id)) === "1"; }
  catch { return false; }
}
export function markInteractiveCompleted(id: string) {
  try { localStorage.setItem(completedKey(id), "1"); } catch { /* ignore */ }
}
export function resetInteractive(id: string) {
  try { localStorage.removeItem(completedKey(id)); } catch { /* ignore */ }
}

interface RunnerProps {
  flow: InteractiveFlow;
  open: boolean;
  onClose: () => void;
  accent?: string;
}

export function InteractiveWalkthroughRunner({ flow: given, open, onClose, accent = PLATFORM_BLUE }: RunnerProps) {
  // D-PREWALK-REST-STEP-S1 (29 Nov 2026): one run walks ONE list of steps. The Consulting Self Guided read
  // "1 of 16" on Home, then "2 of 15" after Next: the list was handed in again while the run was open, so the
  // count (and which step came next) moved under the person. A new run (another id or start) takes the new list.
  const frozen = useRef(given);
  if (frozen.current !== given && !sameRun(frozen.current, given)) frozen.current = given;
  const flow = frozen.current;
  const navigate = useNavigate();
  const location = useLocation();
  const [stepIdx, setStepIdx] = useState(() => flowStart(flow));
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [ready, setReady] = useState(false);
  /** For input steps: they've typed something, so Next is available. */
  const [typedOk, setTypedOk] = useState(false);
  // An ended Self Guided is on no stop.
  useEffect(() => () => clearTourTarget(), []);
  /** Target never appeared. We SHOW this rather than skipping past it. */
  const [notFound, setNotFound] = useState(false);
  /** Only a fallback is on the page, not the step's own target. */
  const [fallbackOnly, setFallbackOnly] = useState(false);
  /** Step index we've already advanced from — see nextOrFinish. */
  const advancedForStep = useRef<number | null>(null);
  /**
   * The step whose highlighted control was clicked. A click that opens another page (a
   * project row) must not be pulled back to the step's own route during the 250 ms before
   * the walkthrough moves on (walk 17 Nov 2026: Consulting Self Guided "Open a project"
   * advanced but the project never opened, so "Open Plan" found nothing).
   */
  const leftByClick = useRef<object | null>(null);
  /** The tooltip's real rendered height, so placement can't cover the target. */
  const tooltipEl = useRef<HTMLDivElement | null>(null);
  const [tooltipH, setTooltipH] = useState(0);
  /** What the card keeps clear of, beside its target (the step's keepClear), as boxes on screen. */
  const [avoid, setAvoid] = useState<Box[]>([]);
  /** Dimmed with no card for a while: the step could not be shown (see STUCK_CARD_MS). */
  const [stuck, setStuck] = useState(false);

  const step = flow.steps[stepIdx];

  // Reset when opening
  useEffect(() => {
    if (!open) return;
    advancedForStep.current = null;
    setStepIdx(flowStart(flow));
  }, [open, flow.id, flow.startAt]);

  // Navigate to step.route if we're not already there
  useEffect(() => {
    if (!open || !step) return;
    if (leftByClick.current === step) return;
    if (step.route && !atRoute(step.route, location.pathname, location.search)) {
      navigate(step.route);
    }
  }, [open, step, location.pathname, location.search, navigate]);

  // Locate the target element, spotlight it, and wire the advance listener.
  useLayoutEffect(() => {
    if (!open || !step) return;
    setReady(false);
    setTargetRect(null);
    setTypedOk(false);
    setNotFound(false);
    setFallbackOnly(false);

    // If we still need to navigate, wait for the URL to match before
    // looking for the target.
    if (step.route && !atRoute(step.route, location.pathname, location.search)) return;

    let cancelled = false;
    // setTimeout, not rAF — rAF is suspended entirely while the tab is
    // hidden, which would freeze the walkthrough mid-step. See GuidedTour.
    let raf = 0;
    let advanceListenerCleanup: (() => void) | null = null;
    const start = performance.now();
    const maxWait = selfNoteAfterMs(step);
    const advance = step.advance ?? "click";

    // N-HELP-RING-SETTLE: the search gave up ("I can't find that control") and the listener was never wired.
    let gaveUp = false;
    // Brings the target on screen, a few times at most in the step's first seconds (the person's own scrolling
    // is never fought after that). D-DEALS-SG-STEP7-TARGET-BELOW-FOLD (29 Nov 2026): the forecast opened by the
    // step before finished loading AFTER "Open a deal" was shown and pushed the first deal card to the bottom
    // edge; the step only scrolled once, when it was shown, so the card stayed under the fold.
    let scrolls = 0;
    const scrollUntil = performance.now() + 6000;
    function bringIntoView(el: Element) {
      if (scrolls >= 3 || performance.now() > scrollUntil) return;
      const rect = el.getBoundingClientRect();
      const offUpDown = tourTargetOffScreen(rect, scrollParentBox(el), window.innerHeight);
      const offSideways = tourTargetOffSideways(rect, sideScrollParentBox(el), window.innerWidth);
      if (offUpDown || offSideways) { scrolls += 1; el.scrollIntoView(tourScrollOptions(offUpDown, offSideways)); }
    }
    function findAndWire() {
      if (cancelled) return;
      const el = findTourTarget(step.targetSelector);
      const elapsed = performance.now() - start;
      if (!el) {
        if (elapsed < maxWait) {
          raf = window.setTimeout(findAndWire, 16);
          return;
        }
        // Target never appeared.
        //
        // Brandon 2026-07-28: "we got to the start a campaign and then nothing
        // popped up afterwards."
        //
        // This used to AUTO-ADVANCE, and that turned one bad selector into a
        // silent detonation of the whole rest of the flow: the campaign step
        // opened the composer on its channel picker, so the next three targets
        // (name, subject, save) were all unrendered, each waited its timeout,
        // each skipped — and ~9s later the walkthrough "completed" and
        // vanished. From the user's seat the thing simply died, with the only
        // evidence in a console nobody has open.
        //
        // Auto-advancing is fail-open: it hides our bug and strands the user.
        // Now we STOP and say so. The step's own teaching text still shows —
        // so the explanation lands even when the button doesn't — and Next is
        // always available, so a missing hook costs one manual click instead
        // of the remainder of the walkthrough.
        console.warn(
          `[InteractiveWalkthrough] Target "${step.targetSelector}" not found within ${maxWait}ms for flow "${flow.id}" step ${stepIdx + 1}/${flow.steps.length}.`,
        );
        gaveUp = true;
        setNotFound(true);
        setReady(true);
        return;
      }

      // Only a fallback answered: give the step's own target a moment before lighting the fallback.
      if (!isFirstChoice(step.targetSelector, el) && elapsed < Math.min(SELF_FALLBACK_GRACE_MS, maxWait)) {
        raf = window.setTimeout(findAndWire, 50);
        return;
      }
      gaveUp = false;
      setNotFound(false);
      setFallbackOnly(!isFirstChoice(step.targetSelector, el));

      // Scroll into view if needed (at once), then show the card only once the target has stopped moving:
      // the New deal window zooms in, and the ring was drawn as an empty white box at the field's
      // half-grown place for seconds (D-TOUR-TABLET-RING-SETTLE-SLOW, Deals Self Guided steps 2 and 10, 29 Nov 2026).
      bringIntoView(el);
      const since = performance.now();
      const settle = (prev: DOMRect) => {
        raf = window.setTimeout(() => {
          if (cancelled) return;
          const now_el = findTourTarget(step.targetSelector);
          if (!now_el) { setReady(true); return; } // gone while settling: the track below lights it if it comes back
          bringIntoView(now_el);
          const now = measure(now_el);
          if (tourTargetSettled(prev, now) || performance.now() - since > SETTLE_MAX_MS) {
            setTargetRect(now);
            setReady(true);
            return;
          }
          settle(now);
        }, SETTLE_GAP_MS);
      };
      settle(measure(el));

      // Wire the advance listener.
      //
      // DELEGATED, not bound to `el`. Binding to the node we happened to find
      // looks right and fails silently: saving a contact refetches the list,
      // React swaps the row nodes, and our listener is stranded on a detached
      // element. The user then clicks the button they can see, the modal
      // opens — and the walkthrough sits on the same step forever, with no
      // Next button to escape (click steps don't render one). Verified: the
      // create→delete exercise stalled dead at "Now open it back up".
      //
      // Listening on the document and matching with closest() means we react
      // to whatever node is live at click time, so re-renders can't break it.
      if (advance === "click") {
        const onClick = (e: MouseEvent) => {
          if (cancelled) return;
          const hit = (e.target as HTMLElement | null)?.closest?.(step.targetSelector);
          if (!hit) return;
          leftByClick.current = step;
          setTimeout(nextOrFinish, 250); // let the button's own handler run first
        };
        document.addEventListener("click", onClick, true); // capture: fires even if a handler stops propagation
        advanceListenerCleanup = () => document.removeEventListener("click", onClick, true);
      } else if (advance === "input") {
        // Typing NEVER advances — it only enables Next. The user signals
        // they're done with Enter, Tab, or the Next button.
        //
        // Brandon 2026-07-28, twice: first "as soon as I hit a space or a
        // character it moves on", then "if I click on something and then click
        // off it just immediately goes to the next step... things are being
        // skipped." Both were auto-advance guesses about intent, and both were
        // wrong.
        //
        // There used to be a `focusout` handler here that advanced on blur.
        // It caused BOTH complaints' second half: clicking away from a filled
        // field jumped forward unbidden, and pressing Tab fired keydown AND
        // focusout — two advances from one keypress, which silently skipped
        // the next step. Blur is not a "done" signal; it's just leaving.
        //
        // Delegated (like click above) so a re-render can't strand the
        // listener on a detached node.
        const field = (e: Event) =>
          (e.target as HTMLElement | null)?.closest?.(step.targetSelector) as
            | HTMLInputElement
            | null;
        const isDone = (f: HTMLInputElement | null) => !!f?.value?.trim().length;
        const onInput = (e: Event) => {
          const f = field(e);
          if (cancelled || !f) return;
          setTypedOk(isDone(f)); // lights up Next; does NOT advance
        };
        const onKey = (e: KeyboardEvent) => {
          const f = field(e);
          if (cancelled || !f) return;
          // Enter in a multi-line box belongs to the page (Ask ARGUS sends the
          // chat on Enter), so only Tab or Next finish a textarea step.
          // Brandon's Agents walk 1 Nov 2026: Enter sent the post request and
          // skipped his own Send step.
          const enterOk = e.key === "Enter" && f.tagName !== "TEXTAREA";
          if ((enterOk || e.key === "Tab") && isDone(f)) {
            e.preventDefault(); // don't let Tab move focus as well as advance
            setTimeout(nextOrFinish, 120);
          }
        };
        document.addEventListener("input", onInput, true);
        document.addEventListener("keydown", onKey as EventListener, true);
        advanceListenerCleanup = () => {
          document.removeEventListener("input", onInput, true);
          document.removeEventListener("keydown", onKey as EventListener, true);
        };
      } else if (advance === "route") {
        // Handled via location.pathname change effect below
        advanceListenerCleanup = null;
      }
      // 'next' mode doesn't wire anything — user clicks Next button
    }

    // Tell the page which step is next: a box that keeps it folded away (the Lead Journey's
    // step rows) opens it, and the step is looked for once that has drawn (2 Nov 2026).
    if (announceTourTarget(step.targetSelector)) raf = window.setTimeout(findAndWire, TOUR_TARGET_OPEN_MS);
    else findAndWire();

    // A list that opens after the step is shown (search results under the box) is read on every tick.
    function readAvoid() {
      const boxes = keepClearBoxes(step.keepClear);
      setAvoid((prev) => (boxesChanged(prev, boxes) ? boxes : prev));
    }
    readAvoid();
    function onResize() {
      if (cancelled) return;
      const el = findTourTarget(step.targetSelector);
      if (el) setTargetRect(measure(el));
      readAvoid();
    }
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);

    // Keep tracking the target while the step is open (Brandon 2026-07-28:
    // the highlight sat in empty space above the New-campaign button). Pages
    // finish loading async content AFTER we measure — a chart or table
    // renders, everything below shifts down, and a one-shot rect leaves the
    // spotlight stranded where the element USED to be. Resize/scroll handlers
    // don't fire for that. Cheap poll; stops with the step.
    // A target that has left the page (the step said "press Cancel" and the window closed) takes its
    // ring with it after two missed ticks, so nothing else is lit in its place (27 Nov 2026).
    let ring: { rect: DOMRect | null; misses: number } = { rect: null, misses: 0 };
    let everSeen = false;
    // D-PREWALK-SPARK-LEADINBOX-SG9 (29 Nov 2026): Lead Inbox step 9 lights the Lead settings window's title
    // (its fallback is the Lead settings button). Its words say "close the window with Close, then press Next";
    // after Close the ring jumped to the fallback button, lighting what the words no longer name. Once the step's
    // own target has been seen, a fallback in its place counts as the target having left (lostOwnTarget).
    let ownSeen = false;
    const track = window.setInterval(() => {
      if (cancelled) return;
      readAvoid();
      const found = findTourTarget(step.targetSelector);
      const own = isFirstChoice(step.targetSelector || "", found);
      if (own) ownSeen = true;
      const el = lostOwnTarget(ownSeen, own, found) ? null : found;
      // N-HELP-RING-SETTLE: the control appeared after the "can't find" card went up (a slow page, or the
      // person opened it). Take the card's note down, light the control and wait for it as the step meant to.
      if (el && gaveUp) { findAndWire(); return; }
      if (!el) {
        if (!everSeen) return;
        ring = ringAfterTick(ring, null);
        if (!ring.rect) setTargetRect(null);
        return;
      }
      everSeen = true;
      bringIntoView(el);
      const r = measure(el);
      ring = ringAfterTick(ring, r);
      setTargetRect((prev) =>
        !prev || Math.abs(prev.top - r.top) > 1 || Math.abs(prev.left - r.left) > 1 ||
        Math.abs(prev.width - r.width) > 1 || Math.abs(prev.height - r.height) > 1 ? r : prev);
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(raf);
      clearInterval(track);
      advanceListenerCleanup?.();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step, location.pathname, location.search]);

  // D-TOUR-NO-ESCAPE-WHEN-STUCK (17 Nov 2026): the step waits for atRoute(step.route, ...) before it looks
  // for its target, so a route that never matches left the page dimmed with no card; Escape did nothing and
  // only a reload got out. While no card shows, Escape ends the tour, and after a short wait a small card
  // says so with End tour. Ending this way is not finishing: the walk is not marked done.
  const routePending = !!(open && step?.route && !atRoute(step.route, location.pathname, location.search));
  useEffect(() => {
    setStuck(false);
    if (!open || !step || ready) return;
    // Waiting on the route: about 4 s. Looking for the target: its own wait ends in the "can't find" card
    // first, so this is only the backstop after it.
    const wait = routePending
      ? STUCK_CARD_MS
      : Math.max(STUCK_CARD_MS, (step.waitForMs ?? 4000) + TOUR_TARGET_OPEN_MS + 1000);
    const t = window.setTimeout(() => setStuck(true), wait);
    return () => clearTimeout(t);
  }, [open, step, ready, routePending]);

  useEffect(() => {
    if (!open || ready) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open, ready, onClose]);

  // For advance === 'route', watch pathname change and advance when it does
  useEffect(() => {
    if (!open || !step || (step.advance ?? "click") !== "route") return;
    // Only advance if we already navigated to step.route (previous step)
    // then the URL changes to something else.
    if (!step.route) return;
    if (!atRoute(step.route, location.pathname, location.search)) {
      nextOrFinish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step, location.pathname, location.search]);

  /**
   * Advance at most ONCE per step.
   *
   * Brandon 2026-07-28: "things are being skipped." Several things can race to
   * advance the same step — a keydown and a blur from one Tab press, a click
   * plus its own re-render, a stale setTimeout that survives a re-wire. Each
   * extra call ate a step silently. Latching on the step index makes every
   * advance idempotent, so a double-fire is harmless instead of invisible.
   *
   * Back/Skip reset the latch (see `back`), and each new step effect clears it.
   */
  // Measure the card once it's on screen, then let the placement maths re-run
  // with the true height. One extra render per step, and it's what stops the
  // card from landing on top of its own target.
  useLayoutEffect(() => {
    if (!ready) return;
    const h = tooltipEl.current?.offsetHeight;
    if (h && Math.abs(h - tooltipH) > 1) setTooltipH(h);
  }, [ready, stepIdx, notFound, step?.title, step?.body, tooltipH]);

  function nextOrFinish() {
    if (advancedForStep.current === stepIdx) return;
    advancedForStep.current = stepIdx;
    if (stepIdx + 1 >= flow.steps.length) {
      finish();
    } else {
      setStepIdx((i) => i + 1);
    }
  }

  /** The Next button: a step that says Next may click for the person (nextClicks) does so, then the click moves the walk on. */
  function pressNext() {
    if (step.nextClicks && !notFound && advancedForStep.current !== stepIdx) {
      const el = findTourTarget(step.targetSelector);
      if (el) {
        leftByClick.current = step;
        el.click();
        window.setTimeout(nextOrFinish, 600); // the document click listener moves on first; the latch makes this a no-op then
        return;
      }
    }
    nextOrFinish();
  }

  function finish() {
    markInteractiveCompleted(flow.id);
    onClose();
  }

  function back() {
    advancedForStep.current = null; // going back re-arms the step we return to
    setStepIdx((i) => Math.max(0, i - 1));
  }

  // Jump to a section: every journey's walk (1 Nov 2026); one section has nowhere to jump.
  const sections = useMemo(() => {
    const all = flow.sections ? tourSections(flow.steps) : [];
    return all.length > 1 ? all : [];
  }, [flow]);

  if (!open || !step) return null;

  const spotlightStyle: React.CSSProperties = targetRect ? {
    position: "fixed",
    top: targetRect.top - 6,
    left: targetRect.left - 6,
    width: targetRect.width + 12,
    height: targetRect.height + 12,
    borderRadius: 8,
    boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.55)",
    pointerEvents: "none",
    transition: "all 200ms ease",
    border: `2px solid ${accent}`,
    zIndex: 9998,
  } : {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.55)",
    zIndex: 9998,
    pointerEvents: "none",
  };

  const tooltipW = 320;
  const pad = 12;
  // MEASURED height, not a guess.
  //
  // Brandon 2026-07-28: "it's very hard to use." The card's height was
  // hardcoded at 200px while the real thing is often taller (longer body
  // copy, the amber not-found note, a wrapped title). With placement:"top"
  // the maths put its TOP 200px above the target — so a 260px card hung
  // down over the very button the step tells you to click, and because the
  // card has pointer-events:auto it swallowed the click. That's the same
  // root cause as the stranded spotlight and "I can't actually click the
  // button": trusting an assumed size instead of measuring the real one.
  const tipH = tooltipH || 200;
  const tooltipStyle: React.CSSProperties =
    placeTooltip({
      targetRect,
      width: tooltipW,
      height: tipH,
      placement: step.placement as Placement | undefined,
      pad,
      avoid,
    })
    // No target yet — centre it.
    ?? { left: `calc(50% - ${tooltipW / 2}px)`, top: `calc(50% - ${tipH / 2}px)`, width: tooltipW };

  // The words fit the button (PBP-20, PBP-42): the last step says Finish, every other step Next.
  const isLast = stepIdx + 1 === flow.steps.length;
  const buttonLabel = stepButtonLabel(isLast);

  const advanceCopy = (() => {
    if (notFound) return null; // nothing to click — see the note instead
    switch (step.advance ?? "click") {
      case "click": return "Click the highlighted element";
      case "input": return isPickTarget(step.targetSelector) ? "Pick one, then press Next" : "Type your answer, then press Next";
      case "route": return "Follow the highlighted link";
      case "next": return null;
    }
  })();

  return (
    // pointer-events NONE on the root (Brandon 2026-07-28: "it says to add a
    // new contact but I can't actually click the button").
    //
    // This overlay is fixed inset-0, so with default pointer-events it sat on
    // top of the entire page and swallowed every click — including the click
    // on the highlighted element that the step is literally waiting for. The
    // walkthrough could never advance by real interaction. It escaped notice
    // because verification dispatched synthetic events, which bypass
    // hit-testing entirely; only a real cursor (or elementFromPoint) reveals it.
    //
    // The spotlight is already pointer-events:none; the tooltip re-enables
    // them so its own Skip/Back/Next stay clickable.
    <div
      data-keeps-ask-ida
      className="fixed inset-0 z-[9997]"
      style={{ pointerEvents: "none" }}
      role="dialog"
      aria-modal="false"
      aria-label={flow.title}
    >
      {/* key: a new stop gets a new ring, and the ring and the plain dim are two different elements. One element
          switched between `inset: 0` (the dim) and top/left/width/height (the ring) lost its top and left when
          the shorthand was cleared, so the ring was drawn at the corner of the screen until something moved it:
          the real cause of N-HELP-RING-SETTLE "the ring is briefly drawn in the wrong place" (28 Nov 2026). */}
      <div key={`${stepIdx}:${targetRect ? "ring" : "dim"}`} style={spotlightStyle} data-walk-ring={targetRect ? "on" : "off"} />
      {!ready && stuck && (
        <div
          className="fixed z-[9999] rounded-xl bg-white shadow-2xl border-2"
          style={{ left: `calc(50% - ${tooltipW / 2}px)`, top: "calc(50% - 60px)", width: tooltipW, borderColor: accent, pointerEvents: "auto" }}
          data-walk-stuck
        >
          <div
            className="flex items-center justify-between rounded-t-lg px-3 py-2"
            style={{ background: accent, color: textOnColor(accent) }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {flow.title} · {stepIdx + 1} of {flow.steps.length}
            </span>
          </div>
          <div className="p-4">
            <div className="text-sm font-bold text-slate-900">{STUCK_WORDS}</div>
          </div>
          <div className="flex items-center justify-end border-t border-slate-100 px-3 py-2">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: accent, color: textOnColor(accent) }}
              data-walk-end-tour
            >
              {END_TOUR_LABEL}
            </button>
          </div>
        </div>
      )}
      {ready && (
        <div
          ref={tooltipEl}
          className="fixed z-[9999] rounded-xl bg-white shadow-2xl border-2"
          style={{ ...tooltipStyle, borderColor: accent, pointerEvents: "auto" }}
        >
          <div
            className="flex items-center justify-between rounded-t-lg px-3 py-2"
            style={{ background: accent, color: textOnColor(accent) }}
          >
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {flow.title} · {stepIdx + 1} of {flow.steps.length}
              </span>
              {sections.length > 0 && (
                // One walkthrough, its sections a jump away (every walkthrough, 1 Nov 2026).
                <select
                  value={step.sectionLabel || ""}
                  onChange={(e) => {
                    const s = sections.find((x) => x.label === e.target.value);
                    if (s) { advancedForStep.current = null; setStepIdx(s.index); }
                  }}
                  aria-label="Jump to a section"
                  title="Jump to a section"
                  data-walk-sections
                  className="max-w-full rounded border border-white/40 bg-white/15 px-1 py-0.5 text-[10px] font-semibold"
                  style={{ color: "inherit" }}
                >
                  {sections.map((s, i) => (
                    <option key={s.label} value={s.label} style={{ color: "#0f172a" }}>{i + 1}. {s.label}</option>
                  ))}
                </select>
              )}
            </div>
            <button onClick={finish} className="rounded p-0.5 hover:bg-black/10" aria-label="Skip walkthrough">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="p-4">
            <div className="text-sm font-bold text-slate-900 mb-1.5">{step.title}</div>
            <div className="text-xs text-slate-600 leading-relaxed mb-3" data-walk-body>{buttonWords(step.body, isLast)}</div>
            {advanceCopy && (
              <div
                className="text-[11px] font-semibold italic"
                style={{ color: colorAsText(accent) }}
              >
                {buttonWords(advanceCopy, isLast)} {isLast ? "to finish" : "to continue"}
              </div>
            )}
            {step.whenMissing && (notFound || fallbackOnly) && (
              <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-700" data-walk-when-missing>
                {buttonWords(step.whenMissing, isLast)} Click <span className="font-semibold">{buttonLabel}</span> {isLast ? "to end the walkthrough" : "to carry on"}.
              </div>
            )}
            {notFound && !step.whenMissing && (
              <div className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
                I can't find that control on this screen: it may not be
                available on your plan, or it may have moved. Click{" "}
                <span className="font-semibold">{buttonLabel}</span> {isLast ? "to end the walkthrough." : "to carry on with the walkthrough."}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2">
            <button onClick={finish} className="text-[11px] text-slate-500 hover:text-slate-700">
              Skip
            </button>
            <div className="flex items-center gap-1.5">
              {stepIdx > 0 && (
                <button
                  onClick={back}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-3 w-3" /> Back
                </button>
              )}
              {/* EVERY step gets a Next button.
                  Brandon 2026-07-28: "it's very hard to use." Click steps used
                  to render no Next at all, so if the click didn't register for
                  any reason the step was a dead end. Doing the real action
                  still advances; this is the always-available way out, so the
                  user is never stuck hunting for the magic gesture. Input
                  steps keep it disabled until something's typed, so Next never
                  skips past a field the next step depends on. */}
              <button
                onClick={pressNext}
                disabled={!notFound && step.advance === "input" && !typedOk}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold disabled:opacity-40"
                style={{ background: accent, color: textOnColor(accent) }}
              >
                {buttonLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default InteractiveWalkthroughRunner;
