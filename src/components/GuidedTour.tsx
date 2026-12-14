// GuidedTour — F-119.
//
// Self-contained, dependency-free product tour. Each tour is a sequence of
// steps `{ targetSelector, title, body, placement, route? }`. The component
// renders a semi-transparent backdrop, a "spotlight" cut-out around the
// current step's target element, and a floating tooltip beside it.
//
// Why in-house rather than react-joyride / Shepherd?
//   - Zero new runtime dependencies — fits the existing pattern (IadmModal,
//     SetupHints are also in-house).
//   - Matches our visual language (slate colors, accent-coded per product).
//   - We need step-driven routing (jumping between pages mid-tour), which
//     react-joyride doesn't do cleanly without custom callbacks anyway.
//
// Persistence: localStorage["tour:completed:${tourId}"] = "1" when a tour is
// finished or skipped; the Help page shows it as Done.
//
// 31 Oct 2026 (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31, fix 1): this file
// holds the runner only. The three hand-written tours that lived here (OLIVER,
// SPARK, ARION "Full Tour", pointing at menu rows that no longer exist) and the
// nav-dump tours of derivedTours.ts are gone: every tour is a journey's steps
// (src/journeys), reached from Help, Ask ARGUS, Explain this page and the
// welcome walk-through.
import { announceTourTarget, clearTourTarget, clipToScroller, findTourTarget, isClosedTab, isFirstChoice, scrollForRoom, scrollParentBox, sideScrollParentBox, SETTLE_GAP_MS, SETTLE_MAX_MS, tallerThanRoom, tourScrollOptions, tourSections, tourTargetOffScreen, tourTargetOffSideways, tourTargetSettled, TOUR_TARGET_OPEN_MS, targetSearchMs, isMenuRowSelector, type RingBox } from "../lib/tourTarget";

/** How long a stop waits for its own target before lighting a fallback. */
export const FALLBACK_GRACE_MS = 1500;
/** A stop that opened another page waits longer: that page still has to load its data. */
export const FALLBACK_GRACE_AFTER_ROUTE_MS = 4000;
/** How long a stop may bring its target back into view by itself after it opens (the ring follows the target for as long as the stop is open). */
export const TARGET_FOLLOW_MS = 6000;
/** A stop that has shown no card for this long could not be shown (its page was never reached). The
 *  longest honest wait is the 4 s target search plus the 4 s grace after a page change. */
export const TOUR_STUCK_MS = 9000;
export const TOUR_STUCK_WORDS = "This stop could not be shown";
export const TOUR_END_LABEL = "End tour";
/** PBP-38 (28 Nov 2026 decisions, Wave 7): the could-not-be-shown card also goes on to the next stop. */
export const TOUR_STUCK_NEXT_LABEL = "Next";
/** The card's width (px). */
export const TOUR_CARD_W = 320;
/** Said on a card drawn with no ring when the stop has no words of its own for why (tourNoRingNote). */
export const NOT_ON_SCREEN_WORDS = "This one isn't visible on your screen right now: the description above still applies.";
/** Said on a phone for a stop that lights a menu row: the menu sits behind Menu in the bar at the bottom. */
export const PHONE_MENU_WORDS = "On a phone this page's menu row is under Menu, at the bottom right: the description above still applies.";

/**
 * What a card says about its ring (D-TOUR768-CRM-STOP8 ... STOP191, D-TOUR768-CONSULTING-STOP17/19, 29 Nov 2026:
 * thirteen CRM & Marketing stops and three Consulting stops showed a centred card with no ring and no word of why).
 * Root cause: the "isn't visible" line was only for a stop whose target was not found, a stop with NO target
 * (placement "center", or no selector) said nothing, and a stop's own whenMissing words were hidden on a centred
 * stop. Now:
 *   - a stop lit on a fallback (not its own target), or drawn with no ring, says its whenMissing words;
 *   - a stop with a target that is drawn with no ring and has no words of its own says the "isn't visible" line;
 *   - only a stop with neither a target nor whenMissing (a page's own welcome) says nothing extra, and
 *     test/tour768-fixes-1129.test.mjs keeps the CRM & Marketing and Consulting Tours free of those.
 */
export function tourNoRingNote(step: Pick<TourStep, "targetSelector" | "whenMissing" | "placement">, ringed: boolean, ownTarget: boolean, phoneMenu = false): { words: string; kind: "own" | "generic" } | null {
  if (step.whenMissing && (!ringed || !ownTarget)) return { words: step.whenMissing, kind: "own" };
  // D-CODEX-PHONE-TOUR-MENU-ROW-OFFSCREEN (7 Dec 2026): on a phone the menu is folded into Menu, so a page Tour's
  // first stop (its menu row) said "isn't visible on your screen" with no word of where the row is.
  if (!ringed && phoneMenu && isMenuRowSelector(step.targetSelector)) return { words: PHONE_MENU_WORDS, kind: "generic" };
  if (!ringed && step.targetSelector && step.placement !== "center") return { words: NOT_ON_SCREEN_WORDS, kind: "generic" };
  return null;
}
import { PLATFORM_BLUE, textOnColor } from "../config/productTheme";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { atRoute } from "../lib/routeMatch";
import { X, ChevronRight, ChevronLeft, Play } from "lucide-react";
import { useSparkApi } from "../hooks/useSparkApi";
import { boxesChanged, keepClearBoxes, overlapArea, placeTooltip, type Box, type Placement } from "./walkthroughs/placeTooltip";
import { buttonWords, stepButtonLabel } from "../lib/tourWords";

export interface TourStep {
  targetSelector?: string;             // CSS selector; omit for centered hero step
  /** Curriculum section this step belongs to — shown in the tooltip header
   *  so the user always knows WHERE they are, not just how far along. */
  sectionLabel?: string;
  title: string;
  body: string;
  placement?: "top" | "bottom" | "left" | "right" | "center";
  route?: string;                       // navigate here before showing step
  // Optional pre-step delay (ms) — useful when route navigation triggers
  // a lazy chunk to load before the target appears.
  waitMs?: number;
  /** Said plainly while this step's own target is not on the page yet (only a
   *  fallback, or nothing, is): "This opens once your sending domain is ready."
   *  Replaces the generic "isn't visible" line. */
  whenMissing?: string;
  /** Things the card must not sit on, beside its target: a CSS selector list (placeTooltip `avoid`). */
  keepClear?: string;
}

export interface TourDef {
  id: string;
  title: string;
  accent?: string;
  steps: TourStep[];
  /** Show "Jump to a section" in the header (one list entry per sectionLabel). */
  sections?: boolean;
  /** The stop the tour opens on (a section picked before it started). */
  startAt?: number;
}


function tourCompleted(id: string): boolean {
  try { return localStorage.getItem(`tour:completed:${id}`) === "1"; }
  catch { return false; }
}

function markTourCompleted(id: string) {
  try { localStorage.setItem(`tour:completed:${id}`, "1"); } catch { /* ignore */ }
}

export function resetTour(id: string) {
  try { localStorage.removeItem(`tour:completed:${id}`); } catch { /* ignore */ }
}

interface GuidedTourProps {
  tour: TourDef;
  open: boolean;
  /** "finish": the last stop's Finish; "skip": Skip tour or the x. */
  onClose: (how?: "finish" | "skip") => void;
  // When true, completing/skipping marks the tour completed so it doesn't
  // auto-replay. Default true; pass false for "preview" re-runs.
  persistOnFinish?: boolean;
}

export function GuidedTour({ tour, open, onClose, persistOnFinish = true }: GuidedTourProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const sparkApi = useSparkApi();
  const [stepIdx, setStepIdx] = useState(() => clampStart(tour));
  /** True until the first stop of this opening has been measured (a Jump or a section launch lands mid-tour). */
  const firstShownRef = useRef(true);
  const [targetRect, setTargetRect] = useState<RingBox | null>(null);
  const [ready, setReady] = useState(false);
  /** The step's own target is on the page (not only a fallback). */
  const [ownTarget, setOwnTarget] = useState(true);
  /** Measured card height — see tooltipStyle; an assumed one was the bug. */
  const cardEl = useRef<HTMLDivElement | null>(null);
  const [cardH, setCardH] = useState(0);
  const cardHRef = useRef(0);
  cardHRef.current = cardH;
  /** What the card keeps clear of, beside its target (the step's keepClear), as boxes on screen. */
  const [avoid, setAvoid] = useState<Box[]>([]);
  /** The top of the target's scrolling area: the card is never placed above it (over the app's top bar). */
  const [minTop, setMinTop] = useState(8);
  const accent = tour.accent || PLATFORM_BLUE;

  const step = tour.steps[stepIdx];

  // D-TOUR-DIMMED-NO-CARD (page-by-page pre-walk, fourth pass, 27 Nov 2026): a stop whose page is never
  // reached (its address sends the person on to another page, so the tour goes back, and so on) left the
  // screen dimmed with no card; Escape did nothing and only a reload got out (Help > Consulting > Tour on
  // the client Consulting pages). Same answer as Self Guided (D-TOUR-NO-ESCAPE-WHEN-STUCK, 17 Nov): while
  // no card shows, Escape ends the tour, and after a wait a small card says so with End tour. Ending this
  // way is not finishing: the tour is not marked done. Once stuck, the tour stops sending the page back.
  const [stuck, setStuck] = useState(false);
  const readyRef = useRef(false);
  readyRef.current = ready;
  useEffect(() => {
    setStuck(false);
    if (!open) return;
    const t = window.setTimeout(() => { if (!readyRef.current) setStuck(true); }, TOUR_STUCK_MS);
    return () => clearTimeout(t);
  }, [open, stepIdx, tour.id]);
  const endStuck = () => { clearTourTarget(); onClose("skip"); };
  // PBP-38: go on to the next stop (the stuck card resets with the new stop; on the last stop only End tour shows).
  const nextFromStuck = () => { clearTourTarget(); setStepIdx((i) => Math.min(i + 1, tour.steps.length - 1)); };
  useEffect(() => {
    if (!open || ready) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      clearTourTarget();
      onClose("skip");
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open, ready, onClose]);

  // Infer a navigation target from `a[href='...']` selectors so steps that
  // highlight a nav item also navigate to that route — which makes the SubNav
  // auto-expand the right section, exposing the link to the spotlight.
  const inferredRoute = (() => {
    if (step?.route) return step.route;
    const m = step?.targetSelector?.match(/a\[href=['"]([^'"]+)['"]\]/);
    return m ? m[1] : undefined;
  })();

  // When a step has a route, navigate first; the layout effect picks up the
  // target element once the new page mounts.
  useEffect(() => {
    if (!open || !step || stuck) return;
    if (inferredRoute && !atRoute(inferredRoute, location.pathname, location.search)) {
      navigate(inferredRoute);
    }
  }, [open, step, inferredRoute, location.pathname, location.search, navigate, stuck]);

  // Find target element + measure. Re-measures on resize/scroll/route
  // change. Also re-measures after smooth-scroll so the spotlight tracks
  // the final on-screen position (was a major bug — initial rect was
  // captured before the scroll completed, leaving the spotlight stuck
  // where the element WAS before scrolling).
  useLayoutEffect(() => {
    if (!open || !step) return;
    setReady(false);

    // If the step has an inferred route and we're not yet there, wait
    // for the navigation to land before even starting to look for the
    // target element. Avoids capturing a stale rect from the previous page.
    if (inferredRoute && !atRoute(inferredRoute, location.pathname, location.search)) return;

    let cancelled = false;
    // Poll with setTimeout, not requestAnimationFrame: rAF does not fire at
    // all while the tab is hidden, so a tour opened and then backgrounded
    // would freeze mid-measure and never render its tooltip. setTimeout is
    // throttled when hidden but still fires, so the tour survives a tab switch.
    let raf = 0;
    const start = performance.now();
    const minWait = step.waitMs ?? (step.route ? 400 : 0);
    // Did this stop bring the tour to a new page (or is it the first stop shown)?
    const prevStep = stepIdx > 0 ? tour.steps[stepIdx - 1] : null;
    const stepRouteChanged = !prevStep || (prevStep.route ?? null) !== (step.route ?? null);
    const arrivedOnPage = stepRouteChanged || firstShownRef.current;
    firstShownRef.current = false;

    // The ring is cut to the part of the target its scrolling area shows (a page-tall list, D-TOUR768-CRM-STOP119).
    function ringOf(el: HTMLElement): RingBox {
      return clipToScroller(el.getBoundingClientRect(), scrollParentBox(el));
    }
    function captureRect() {
      if (!step.targetSelector) return null;
      const el = findTourTarget(step.targetSelector);
      return el ? ringOf(el) : null;
    }

    function measure() {
      if (cancelled) return;
      if (!step.targetSelector || step.placement === "center") {
        setTargetRect(null);
        setOwnTarget(true);
        setReady(true);
        return;
      }
      const el = findTourTarget(step.targetSelector);
      setOwnTarget(isFirstChoice(step.targetSelector, el));
      const elapsed = performance.now() - start;
      if (!el) {
        // Lazy-loaded chunks can take a moment; keep trying up to 4s.
        if (elapsed < targetSearchMs(step.targetSelector, window.innerWidth, window.innerHeight)) {
          raf = window.setTimeout(measure, 16);
          return;
        }
        // #256 2026-07-04 FIX: When target selector fails to appear, render
        // the tooltip CENTERED with the step's title + body so the user always
        // sees content. Previous auto-skip made steps appear to "flip through
        // with no popups" (Brandon report). Now every step renders content
        // even when the target isn't on-screen.
        console.warn(
          `[GuidedTour] target "${step.targetSelector}" not found after 4s in tour "${tour.id}" step ${stepIdx + 1}/${tour.steps.length}. Rendering centered fallback.`,
        );
        setTargetRect(null);
        setReady(true);
        return;
      }
      if (elapsed < minWait) {
        raf = window.setTimeout(measure, 16);
        return;
      }
      // Only a fallback answered (the stop's own box has not rendered yet):
      // give the real target a moment before settling for the fallback.
      // Brandon's Lead Gen tour 1 Nov 2026: Step 3 and Step 4 lit the Cold
      // Emails card because the Lead Journey box loads a moment later.
      // Only a stop that just ARRIVED on its page waits (its boxes may still be
      // loading). A stop on the page the tour is already on lights its fallback
      // at once: waiting there froze the tour for seconds on every Next and Back
      // (Brandon's Lead Gen walk 2 Nov 2026, steps 8-9: stuck, Back not working).
      if (!isFirstChoice(step.targetSelector, el) && arrivedOnPage && elapsed < (stepRouteChanged ? FALLBACK_GRACE_AFTER_ROUTE_MS : FALLBACK_GRACE_MS)) {
        raf = window.setTimeout(measure, 50);
        return;
      }
      // A stop on a tab that is not open presses it, so the pane its words describe is on screen
      // (isClosedTab; D-TOUR-DP-STOP21-104-TAB-NOT-SWITCHED, D-TOUR-LEDGER-TABLET-TAB-STOPS, 29 Nov 2026).
      if (!tabPressed && isClosedTab(el)) {
        tabPressed = true;
        el.click();
        raf = window.setTimeout(measure, TOUR_TARGET_OPEN_MS);
        return;
      }
      bringIntoView(el);
      settle(el.getBoundingClientRect(), performance.now());
    }
    // Scroll target into view if it's not visible enough, at once (tourScrollOptions).
    // "Visible" counts the scrolling parent too: a target under the app's top bar is not on screen.
    // Left and right count too (D-TOUR-NO-RING-SIDEWAYS): a target at the far end of a wide table.
    // A target taller than the room is brought in at its top (tallerThanRoom; D-TOUR768-CRM-STOP119).
    let scrolls = 0;
    function bringIntoView(el: HTMLElement) {
      const r = el.getBoundingClientRect();
      const sc = scrollParentBox(el);
      const offUpDown = tourTargetOffScreen(r, sc, window.innerHeight);
      const offSideways = tourTargetOffSideways(r, sideScrollParentBox(el), window.innerWidth);
      if ((offUpDown || offSideways) && scrolls < 3) { scrolls += 1; el.scrollIntoView(tourScrollOptions(offUpDown, offSideways, tallerThanRoom(r, sc, window.innerHeight))); }
    }
    // Room for the card (D-TOUR768-CRM-STOP72/75/76/77/110/114/118/173): when the card could only sit ON its
    // target, the target is scrolled up to the top of its scrolling area once, so the card fits below it (or
    // covers only its lower part, never its heading). The card stays under the app's top bar (minTop).
    let roomMade = false;
    function makeRoom(el: HTMLElement): boolean {
      if (roomMade || step.placement === "center") return false;
      roomMade = true;
      const sc = scrollParentBox(el);
      const ring = ringOf(el);
      const h = cardHRef.current || 220;
      const spot = placeTooltip({ targetRect: ring, width: TOUR_CARD_W, height: h, placement: step.placement as Placement | undefined, avoid: keepClearBoxes(step.keepClear), minTop: sc?.top });
      if (!spot || overlapArea(spot, TOUR_CARD_W, h, ring) === 0) return false;
      // Only a target inside a scrolling area (a page that scrolls under the top bar) can be moved; the top bar and the rail never are.
      if (!sc || !scrollForRoom(el.getBoundingClientRect(), sc)) return false;
      el.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start", inline: "nearest" });
      roomScrolled = true;
      return true;
    }
    // A page that finishes loading above the target AFTER the room was made (Lead sources' preview, 29 Nov 2026
    // re-click) pushes it back down under the card: in the stop's first seconds it is scrolled up again.
    let roomScrolled = false;
    let roomRescrolls = 0;
    // The card and ring are drawn once the target has stopped moving (a window still opening, a page still
    // laying out): until then the page stays dimmed with no card, so Next is never pressed on a card that is
    // about to jump (tourTargetSettled; D-TOUR-DP-STOP15-RING-LATE, D-TOUR-TABLET-RING-SETTLE-SLOW).
    function settle(prev: DOMRect, since: number) {
      raf = window.setTimeout(() => {
        if (cancelled) return;
        const el = step.targetSelector ? findTourTarget(step.targetSelector) : null;
        if (!el) { measure(); return; }
        bringIntoView(el);
        const now = el.getBoundingClientRect();
        if (tourTargetSettled(prev, now) || performance.now() - since > SETTLE_MAX_MS) {
          if (makeRoom(el)) { settle(el.getBoundingClientRect(), performance.now()); return; }
          const sc = scrollParentBox(el);
          setMinTop(sc ? sc.top : 8);
          setTargetRect(ringOf(el));
          setReady(true);
          return;
        }
        settle(now, since);
      }, SETTLE_GAP_MS);
    }
    let tabPressed = false;
    // Tell the page which stop is next: a box that keeps it folded away (the Lead Journey's
    // step rows) opens it, and the stop is measured once that has drawn (Brandon's Lead Gen
    // walk 2 Nov 2026, steps 8-9: the stop lit the box but never opened the step).
    // A stop with nothing to light is said too (as no target), so a menu opened for the stop before folds away.
    const opened = step.placement === "center" ? announceTourTarget(null) : announceTourTarget(step.targetSelector);
    if (opened) raf = window.setTimeout(measure, TOUR_TARGET_OPEN_MS);
    else measure();

    function readAvoid() {
      const boxes = keepClearBoxes(step.keepClear);
      setAvoid((prev) => (boxesChanged(prev, boxes) ? boxes : prev));
    }
    function onResize() {
      if (cancelled) return;
      const r = captureRect();
      if (r) setTargetRect(r);
      readAvoid();
    }
    readAvoid();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    // The page keeps laying out after the stop is lit (a card above fills in
    // with its data and pushes the target down), so follow the target as the
    // page changes size, and keep checking for the first few seconds.
    // Brandon's Lead Gen tour 1 Nov 2026: Step 4 lit a strip of the Cold
    // Emails card where the Lead Journey box had been a moment earlier.
    const layoutObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    layoutObserver?.observe(document.body);
    // While following, a target that the page pushed off screen (a row above it
    // opened) is brought back into view, a few times at most; a person's own
    // scrolling is never fought (this runs on the timer, not on scroll).
    // 28 Nov 2026 (N-HELP-RING-SETTLE): the ring follows its target for as long as the stop is open, as Self
    // Guided's does. It used to stop after TARGET_FOLLOW_MS, so a page that finished moving later (a slow
    // load, a long smooth scroll, a tab in the background) left an empty ring where the target had been.
    // Only the scrolling into view is still limited to the first seconds and to three tries.
    let followScrolls = 0;
    let mayScroll = true;
    function followTick() {
      if (cancelled) return;
      readAvoid();
      if (!step.targetSelector) return;
      const el = findTourTarget(step.targetSelector);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const sc = scrollParentBox(el);
      setTargetRect(clipToScroller(r, sc));
      setMinTop(sc ? sc.top : 8);
      const off = tourTargetOffScreen(r, sc, window.innerHeight);
      const offSide = tourTargetOffSideways(r, sideScrollParentBox(el), window.innerWidth);
      if (mayScroll && (off || offSide) && followScrolls < 3) { followScrolls += 1; el.scrollIntoView(tourScrollOptions(off, offSide, tallerThanRoom(r, sc, window.innerHeight))); }
      // Its own count: a page still loading can use up the three off-screen scrolls before the room is lost (Lead sources'
      // Live preview reached from Deals at 768, 29 Nov 2026 re-click).
      else if (mayScroll && roomScrolled && sc && roomRescrolls < 3 && scrollForRoom(r, sc)) { roomRescrolls += 1; el.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start", inline: "nearest" }); }
    }
    const followTimer = window.setInterval(followTick, 250);
    const followStop = window.setTimeout(() => { mayScroll = false; }, TARGET_FOLLOW_MS);
    return () => {
      cancelled = true;
      clearTimeout(raf);
      clearInterval(followTimer);
      clearTimeout(followStop);
      layoutObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, step, location.pathname, location.search, inferredRoute]);

  // A closed or unmounted tour is on no stop.
  useEffect(() => { if (!open) clearTourTarget(); return () => clearTourTarget(); }, [open]);

  // Reset to first step whenever the tour opens.
  useEffect(() => {
    if (open) { firstShownRef.current = true; setStepIdx(clampStart(tour)); }
  }, [open, tour.id, tour.startAt]);

  const finish = (how: "finish" | "skip" = "finish") => {
    clearTourTarget();
    if (persistOnFinish) {
      markTourCompleted(tour.id);
      // Walkthrough hook (Onboarding V3 Phase 3, Batch 14+) — close the
      // tenant-wide "Take the product tour" walkthrough task. Fire-and-
      // forget: a LUMEN-API failure must NEVER block the tour close. The
      // by-kind endpoint is idempotent so finishing the tour multiple times
      // (replay path) is harmless.
      if (sparkApi.ready) {
        sparkApi
          .post<unknown>("/api/v1/walkthrough/tasks/by-kind/platform_tour/complete")
          .catch(() => { /* best-effort */ });
      }
    }
    onClose(how);
  };
  const skip = () => finish("skip");

  const next = () => {
    if (stepIdx + 1 >= tour.steps.length) finish("finish");
    else setStepIdx((i) => i + 1);
  };
  const prev = () => setStepIdx((i) => Math.max(0, i - 1));

  // Jump to a section: every journey's tour (1 Nov 2026); one section has nowhere to jump.
  const sections = useMemo(() => {
    const all = tour.sections ? tourSections(tour.steps) : [];
    return all.length > 1 ? all : [];
  }, [tour]);

  if (!open || !step) return null;

  // Measure the rendered card, then let the placement maths re-run with the
  // real height. Without this the card can sit on top of what it explains.
  useLayoutEffect(() => {
    if (!ready) return;
    const h = cardEl.current?.offsetHeight;
    if (h && Math.abs(h - cardH) > 1) setCardH(h);
  }, [ready, stepIdx, cardH, step?.title, step?.body]);

  // The words fit the button (PBP-20, PBP-42): the last stop says Finish, every other stop Next.
  const isLast = stepIdx + 1 === tour.steps.length;
  // Why there is no ring, or why a fallback is lit (tourNoRingNote).
  const note = tourNoRingNote(step, !!targetRect, ownTarget, window.innerWidth < 768);

  // Tooltip position.
  //
  // The height used to be `180; // approx`, and the approximation was the bug:
  // real tour cards run 220-300px with a title, two to four sentences of
  // teaching copy and a footer, so placement:"top" put the card's top 180px
  // above the target and the surplus hung down over it — hiding the exact
  // control the step was explaining. Now we measure the card (see cardH) and
  // let placeTooltip pick a side that stays clear of the target.
  const w = TOUR_CARD_W;
  const tooltipStyle: React.CSSProperties =
    placeTooltip({
      targetRect,
      width: w,
      height: cardH || 200,
      placement: step.placement as Placement | undefined,
      avoid,
      minTop,
    })
    ?? { left: `calc(50% - ${w / 2}px)`, top: `calc(50% - ${(cardH || 200) / 2}px)`, width: w };

  // Spotlight cut-out via box-shadow (covers entire viewport with a hole).
  // While a stop is still looking for its target the page is dimmed with no ring: the last stop's ring is
  // not left lit in the old place (N-HELP-RING-SETTLE, 28 Nov 2026).
  const spotlightStyle: React.CSSProperties = ready && targetRect ? {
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
  };

  return (
    <div className="fixed inset-0 z-[9997]" data-keeps-ask-ida role="dialog" aria-modal="true" aria-label={tour.title}>
      {/* key: a new stop gets a new ring, and the ring and the plain dim are two different elements. One element
          switched between `inset: 0` (the dim) and top/left/width/height (the ring) lost its top and left when
          the shorthand was cleared, so the ring was drawn at the corner of the screen until something moved it:
          the real cause of N-HELP-RING-SETTLE "the ring is briefly drawn in the wrong place" (28 Nov 2026). */}
      <div key={`${stepIdx}:${ready && targetRect ? "ring" : "dim"}`} style={spotlightStyle} data-tour-ring={ready && targetRect ? "on" : "off"} />
      {!ready && stuck && (
        <div
          className="fixed z-[9999] rounded-xl bg-white shadow-2xl border-2"
          style={{ left: `calc(50% - ${w / 2}px)`, top: "calc(50% - 60px)", width: w, borderColor: accent, pointerEvents: "auto" }}
          data-tour-stuck
        >
          <div
            className="flex items-center justify-between rounded-t-lg px-3 py-2"
            style={{ background: accent, color: textOnColor(accent) }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {tour.title} · {stepIdx + 1} of {tour.steps.length}
            </span>
          </div>
          <div className="p-4">
            <div className="text-sm font-bold text-slate-900">{TOUR_STUCK_WORDS}</div>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-3 py-2">
            {stepIdx + 1 < tour.steps.length && (
              <button
                onClick={nextFromStuck}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                data-tour-stuck-next
              >
                {TOUR_STUCK_NEXT_LABEL}
              </button>
            )}
            <button
              onClick={endStuck}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: accent, color: textOnColor(accent) }}
              data-tour-end
            >
              {TOUR_END_LABEL}
            </button>
          </div>
        </div>
      )}
      {ready && (
        <div
          className="fixed z-[9999] rounded-xl bg-white shadow-2xl border-2"
          ref={cardEl}
          style={{ ...tooltipStyle, borderColor: accent }}
        >
          {/* Header — Brandon 2026-07-27: "a small box is fine as long as we
              have a header section stating what it is." Product name on its
              own line, the section you're in beneath it, and a progress bar
              so the length of the tour is visible rather than implied. */}
          <div
            className="rounded-t-lg px-3 pt-2 pb-2"
            style={{ background: accent, color: textOnColor(accent) }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Play className="h-3 w-3 flex-shrink-0" />
                  <span className="text-[11px] font-bold tracking-wide truncate">{tour.title}</span>
                </div>
                {step.sectionLabel && !sections.length && (
                  <div className="text-[10px] opacity-80 mt-0.5 truncate">{step.sectionLabel}</div>
                )}
                {sections.length > 0 && (
                  // One tour, its sections a jump away (every walkthrough, 1 Nov 2026).
                  <select
                    value={step.sectionLabel || ""}
                    onChange={(e) => {
                      const s = sections.find((x) => x.label === e.target.value);
                      if (s) setStepIdx(s.index);
                    }}
                    aria-label="Jump to a section"
                    title="Jump to a section"
                    data-tour-sections
                    className="mt-1 max-w-full rounded border border-white/40 bg-white/15 px-1 py-0.5 text-[10px] font-semibold"
                    style={{ color: "inherit" }}
                  >
                    {sections.map((s, i) => (
                      <option key={s.label} value={s.label} style={{ color: "#0f172a" }}>{i + 1}. {s.label}</option>
                    ))}
                  </select>
                )}
              </div>
              <button onClick={skip} className="rounded p-0.5 hover:bg-black/10 flex-shrink-0" aria-label="Skip tour">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1 flex-1 rounded-full bg-black/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white/90 transition-all duration-300"
                  style={{ width: `${((stepIdx + 1) / tour.steps.length) * 100}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold tabular-nums flex-shrink-0">
                {stepIdx + 1}/{tour.steps.length}
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-sm font-bold text-slate-900 mb-1.5">{step.title}</div>
            <div className="text-xs text-slate-600 leading-relaxed" data-tour-body>{buttonWords(step.body, isLast)}</div>
            {note?.kind === "own" && (
              <div className="mt-2 rounded bg-slate-50 border border-slate-200 px-2 py-1 text-[11px] text-slate-700" data-tour-when-missing>
                {buttonWords(note.words, isLast)}
              </div>
            )}
            {note?.kind === "generic" && (
              // Honest fallback: the thing this step describes isn't on screen.
              // Better to say so than to leave the user hunting for a
              // highlight that never appears.
              <div className="mt-2 rounded bg-amber-50 border border-amber-200 px-2 py-1 text-[10px] text-amber-800" data-tour-not-visible>
                {note.words}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2">
            <button onClick={skip} className="text-[11px] text-slate-500 hover:text-slate-700">
              Skip tour
            </button>
            <div className="flex items-center gap-1.5">
              {stepIdx > 0 && (
                <button
                  onClick={prev}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-3 w-3" /> Back
                </button>
              )}
              <button
                onClick={next}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold text-white"
                style={{ background: accent, color: textOnColor(accent) }}
              >
                {isLast ? stepButtonLabel(true) : <>{stepButtonLabel(false)} <ChevronRight className="h-3 w-3" /></>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function clampStart(tour: TourDef): number {
  const n = Math.floor(Number(tour.startAt) || 0);
  return n > 0 && n < tour.steps.length ? n : 0;
}

export function hasCompletedTour(id: string): boolean {
  return tourCompleted(id);
}
