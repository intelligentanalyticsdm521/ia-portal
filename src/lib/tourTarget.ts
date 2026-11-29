import { navModeFor } from "./breakpoints";
// tourTarget.ts — the element a tour or Self Guided step points at.
//
// A step's targetSelector may list fallbacks: '[data-tour="a"], [data-tour="b"]'
// means "a, or b when a is not on the page". document.querySelector() answers
// with whichever matches FIRST IN THE PAGE, not first in the list, so a
// fallback that is the ancestor (the Cold Emails card holding its OK button)
// always won and every specific stop lit the whole card (1 Nov 2026 click pass,
// Settings > SPARK > Senders). Each selector is tried in the order written.

/** Splits a selector list on its top-level commas (not inside [..], (..) or quotes). */
export function splitSelectorList(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let cur = "";
  for (const ch of list) {
    if (quote) { if (ch === quote) quote = null; cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === "[" || ch === "(") depth++;
    if (ch === "]" || ch === ")") depth--;
    if (ch === "," && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The first selector in the list, in the order written, that is on the page. */
export function findTourTarget(list: string, root: ParentNode = document): HTMLElement | null {
  for (const sel of splitSelectorList(list)) {
    try {
      const el = root.querySelector(sel) as HTMLElement | null;
      if (el) return el;
    } catch {
      // A selector the browser cannot parse is skipped, never thrown into the tour.
    }
  }
  return null;
}

/**
 * Is the element the list's FIRST choice (not a fallback)? A step with a
 * `whenMissing` note shows it while only a fallback is on the page, for
 * example "This opens once your sending domain is ready" while the Lead
 * Journey's steps are not there yet and the whole section is lit instead.
 */
export function isFirstChoice(list: string, el: Element | null): boolean {
  if (!el) return false;
  const first = splitSelectorList(list)[0];
  if (!first) return false;
  try { return el.matches(first); } catch { return false; }
}

/** A tour's sections, in order, each with the index of its first stop ("Jump to a section"). */
export function tourSections(steps: Array<{ sectionLabel?: string }>): Array<{ label: string; index: number }> {
  const out: Array<{ label: string; index: number }> = [];
  steps.forEach((s, i) => {
    if (s.sectionLabel && !out.some((o) => o.label === s.sectionLabel)) out.push({ label: s.sectionLabel, index: i });
  });
  return out;
}

/**
 * Said on window before a tour or Self Guided stop looks for its target (2 Nov 2026):
 * a box that keeps the target folded away (the Lead Journey's step rows) opens it.
 * A listener that opened something calls preventDefault(), and the tour measures
 * after the page has drawn it.
 */
export const TOUR_TARGET_EVENT = "ia:tour-target";
export interface TourTargetDetail { selector: string }
/** How long a tour gives the page to draw what it opened before measuring. */
export const TOUR_TARGET_OPEN_MS = 60;

/**
 * The stop a running tour is on, for a box that mounts AFTER the stop was said
 * (a stop that opens another page says it before that page has loaded; Brandon's
 * Lead Gen walk 2 Nov 2026: Your Call list and Your first leads run lit closed rows).
 */
let currentSelector: string | null = null;
export function currentTourTarget(): string | null { return currentSelector; }
export function clearTourTarget(): void { currentSelector = null; }

/** Tells the page which stop is next; true when something on the page opened for it. */
export function announceTourTarget(selector: string | undefined | null): boolean {
  currentSelector = selector || null;
  if (!selector || typeof window === "undefined" || typeof CustomEvent === "undefined") return false;
  const ev = new CustomEvent<TourTargetDetail>(TOUR_TARGET_EVENT, { detail: { selector }, cancelable: true });
  try { return !window.dispatchEvent(ev); } catch { return false; }
}

// ── Is the target really on screen? ─────────────────────────────────────────
// The Portal's pages scroll inside <main>, whose top edge sits under the app's top bar. A target can
// be inside the window yet hidden above <main>'s top edge (the Year / Quarter row at 33-75 px under a
// 72 px bar): the tour lit the top bar instead (Insights Tour stop 18, page-by-page pre-walk 27 Nov
// 2026). So "on screen" means inside the window AND inside the nearest scrolling parent's box.
export interface EdgeBox { top: number; bottom: number }

/** True when the target is cut off by the window or by its scrolling parent, so the tour must scroll to it. */
export function tourTargetOffScreen(target: EdgeBox, scroller: EdgeBox | null, windowHeight: number): boolean {
  const top = Math.max(0, scroller ? scroller.top : 0);
  const bottom = Math.min(windowHeight - 20, scroller ? scroller.bottom : windowHeight - 20);
  return target.top < top || target.bottom > bottom;
}

// D-TOUR-NO-RING-SIDEWAYS (page-by-page pre-walk, fifth pass, 27 Nov 2026): a target at the far end of a
// table that scrolls sideways (the Lead Inbox row's ... button at x 1806 on a 1366 screen) was "on screen"
// by the rule above, which reads top and bottom only, so the tour never scrolled to it and drew its ring
// off the right edge: a stop with no ring (CRM & Marketing Tour, "Check fit reads a little more of their
// website" and "A row's menu"). Left and right count too. A target wider than the room there is (a whole
// table) is never "off sideways": scrolling could not bring it all in, and would only jiggle the page.
export interface SideBox { left: number; right: number }

/** True when the target is cut off on the left or right by the window or by its sideways-scrolling parent. */
export function tourTargetOffSideways(target: SideBox, scroller: SideBox | null, windowWidth: number): boolean {
  const left = Math.max(0, scroller ? scroller.left : 0);
  const right = Math.min(windowWidth, scroller ? scroller.right : windowWidth);
  if (target.right - target.left > right - left) return false;
  return target.left < left || target.right > right;
}

/** How the tour scrolls to a target: only along the side it is cut off on. */
export function tourScrollOptions(offUpDown: boolean, offSideways: boolean): ScrollIntoViewOptions {
  return { behavior: "smooth", block: offUpDown ? "center" : "nearest", inline: offSideways ? "center" : "nearest" };
}

/** The box of the nearest parent that scrolls left and right (null when none does). */
export function sideScrollParentBox(el: Element): SideBox | null {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const ox = getComputedStyle(p).overflowX;
    if ((ox === "auto" || ox === "scroll") && p.scrollWidth > p.clientWidth + 1) return p.getBoundingClientRect();
  }
  return null;
}

/** The box of the nearest parent that scrolls up and down (null when the window itself scrolls). */
export function scrollParentBox(el: Element): EdgeBox | null {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight + 1) return p.getBoundingClientRect();
  }
  return null;
}

// ── The lit ring follows its target (page-by-page pre-walk, 27 Nov 2026) ─────
// Self Guided steps that end with "press Cancel" close the window their target is in. The follow timer
// skipped a missing target, so the ring stayed where the target USED to be and lit a random strip of
// the page. One missed tick can be a re-render (React swapping the node), so the ring is dropped only
// after RING_GONE_TICKS misses in a row.
export const RING_GONE_TICKS = 2;
export interface RingState<R> { rect: R | null; misses: number }
/** The ring after one follow tick: `seen` is the target's box now, or null when it is not on the page. */
export function ringAfterTick<R>(prev: RingState<R>, seen: R | null): RingState<R> {
  if (seen) return { rect: seen, misses: 0 };
  const misses = prev.misses + 1;
  return misses >= RING_GONE_TICKS ? { rect: null, misses } : { rect: prev.rect, misses };
}

export interface RingBox { top: number; left: number; width: number; height: number; bottom: number; right: number }
/**
 * A target taller than the window body it scrolls in drew its ring over the window's title bar and its
 * Save / Cancel row (Pay estimate > Adjust). The ring is cut to the part the scrolling parent shows.
 * A target that fits, or one wholly scrolled out (the scroll-to rule's job), is returned as it is.
 */
export function clipToScroller<R extends RingBox>(target: R, scroller: EdgeBox | null): R | RingBox {
  if (!scroller) return target;
  const top = Math.max(target.top, scroller.top);
  const bottom = Math.min(target.bottom, scroller.bottom);
  if (bottom - top < 8) return target;
  if (top === target.top && bottom === target.bottom) return target;
  return { top, bottom, left: target.left, right: target.right, width: target.width, height: bottom - top };
}

/**
 * How long a Tour stop looks for its target before it shows its card with the "isn't visible" line.
 * 4 s on a computer (a lazy page may still be loading). On a phone (up to 767 wide, config/breakpoints.json)
 * a stop that lights a MENU ROW can never find it: the rail and the menus are behind Menu. It used to dim
 * the screen for the full 4 s on every page's first stop; it now shows its card almost at once, with the
 * engine's own "isn't visible" line (28 Nov 2026). What a phone Tour should light instead is a design item.
 */
export const TARGET_SEARCH_MS = 4000;
export const PHONE_MENU_ROW_SEARCH_MS = 500;
export function isMenuRowSelector(selector: string | undefined): boolean {
  return !!selector && /^\s*a\[href=|data-tour="(left-rail|sub-nav|settings-gear)"|data-subnav-group=/.test(selector);
}
/** 29 Nov 2026: the menu is folded away on a phone (sheet) AND on a portrait tablet (icons): a menu-row stop there shows its card
 *  at once (the click pass saw 3+ s of dim at 768x1024). Only the full menu waits the normal time. */
export function targetSearchMs(selector: string | undefined, viewportWidth: number, viewportHeight = 800): number {
  if (!isMenuRowSelector(selector)) return TARGET_SEARCH_MS;
  const mode = navModeFor(viewportWidth, viewportHeight);
  if (mode === "sheet") return PHONE_MENU_ROW_SEARCH_MS;
  // A portrait tablet keeps its left rail; only the menu beside it is folded.
  if (mode === "icons" && !/left-rail/.test(selector || "")) return PHONE_MENU_ROW_SEARCH_MS;
  return TARGET_SEARCH_MS;
}
