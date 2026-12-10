// clearOfAskIda.ts - a row of buttons never sits under the floating Ask IDA bubble.
//
// D-ASK-IDA-FAB-OVER-CONTINUE (click test 10 Dec 2026, Settings > IDA > Voice at 1366 wide): the bubble (fixed,
// bottom right, components/argus/ArgusChatbot.tsx) covered the calibration's "Save & Continue" whenever that row sat
// at the foot of the window. Brandon's rule: nothing ever overlaps (memory feedback_ui_inline_or_column_no_overlap).
// The bubble is fixed and pages scroll up and down only, so a row that ends LEFT of the bubble's column is clear at
// every scroll position: the row keeps that much room on its right. No bubble (a phone's tab bar, a modal open, the
// chat open) = no room kept.
//
// roomForBubble is PURE (test/voice-style.test.mjs); useClearOfAskIda measures on mount, on resize and when the row
// changes size.

import { useEffect, useState, type RefObject } from "react";

/** The bubble's element (ArgusChatbot's button). */
export const ASK_IDA_BUBBLE_SELECTOR = "[data-ask-argus-bubble]";
/** Space kept between a row's last button and the bubble. */
export const BUBBLE_GAP = 12;

/** The room (px) a row must keep on its right so nothing in it is in the bubble's column; 0 with no bubble. PURE. */
export function roomForBubble(row: { right: number } | null, bubble: { left: number; width: number } | null, gap = BUBBLE_GAP): number {
  if (!row || !bubble || bubble.width <= 0) return 0;
  return Math.max(0, Math.ceil(row.right - (bubble.left - gap)));
}

/**
 * The right padding (px) that keeps this row clear of the Ask IDA bubble. `shown` = anything that changes whether the
 * row is on the page (it is measured again when it appears).
 */
export function useClearOfAskIda(ref: RefObject<HTMLElement | null>, shown: unknown = true): number {
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el || typeof document === "undefined") return;
      const b = document.querySelector(ASK_IDA_BUBBLE_SELECTOR);
      const r = b ? b.getBoundingClientRect() : null;
      setRoom(roomForBubble(el.getBoundingClientRect(), r ? { left: r.left, width: r.width } : null));
    };
    measure();
    // The bubble mounts and lazy parts load a moment after the page: measure again shortly after.
    const t = window.setTimeout(measure, 400);
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => { window.clearTimeout(t); window.removeEventListener("resize", measure); ro?.disconnect(); };
  }, [ref, shown]);
  return room;
}
