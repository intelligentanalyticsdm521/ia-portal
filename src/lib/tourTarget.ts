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
