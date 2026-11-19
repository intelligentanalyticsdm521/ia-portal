/**
 * design/ui/canvasWrite.ts — the canvas page changes IN PLACE, never by
 * reloading the frame (D-DOC-STUDIO-SCROLL-JUMPS, 18 Nov 2026).
 *
 * Brandon: "whenever I am working inside a widget and I do anything the screen
 * goes to top of the document studio and then sometimes scrolls itself down
 * and sometimes forces me to scroll down."
 *
 * The cause: every edit handed the canvas iframe a NEW `srcdoc`, which is a
 * navigation. The new page painted at the top, and only on its `load` (after
 * every picture) did the builder scroll it back; a page whose pictures had not
 * laid out yet was shorter than where he was, so the scroll was clamped and he
 * had to scroll down himself, and the clamped place was then remembered.
 *
 * Now the first page is loaded by `srcdoc` once, and every later version is
 * written into the SAME document (open, write, close) and scrolled back in the
 * same task, before the browser paints: no top, no jump. A picture that lays
 * out a moment later puts the place back again, unless the person has scrolled
 * since (then their place is theirs).
 *
 * Pure DOM, no React, so test/design-canvas-keeps-scroll.test.mjs drives it.
 */

/** What the writer needs of an iframe (a real one in the builder, a stand-in in the test). */
export interface FrameLike {
  readonly contentDocument: Document | null;
  readonly contentWindow: Window | null;
}

/** The attribute the builder sets once it has wired a canvas page (selection layer, scroll listener). */
export const CANVAS_READY_ATTR = "data-ds-ready";

/**
 * Write `html` into the frame's current page and keep the scroll where it is.
 * Returns false when there is no finished page to write into yet (the caller
 * loads it by `srcdoc` instead).
 */
export function rewriteCanvas(frame: FrameLike | null, html: string, keepY?: number): boolean {
  const d = frame?.contentDocument;
  const w = frame?.contentWindow;
  if (!d || !w || d.readyState !== "complete" || !d.body) return false;
  const y = typeof keepY === "number" ? keepY : w.scrollY;
  const x = w.scrollX;
  d.open();
  d.write(html);
  d.close();
  w.scrollTo(x, y);
  holdScroll(d, w, y);
  return true;
}

/**
 * Keep the page at `y` while its pictures and fonts finish laying out, until
 * the person scrolls, clicks or presses a key themselves.
 */
export function holdScroll(d: Document, w: Window, y: number): void {
  if (!(y > 0)) return;
  let theirs = false;
  const mine = () => { theirs = true; };
  for (const ev of ["wheel", "mousedown", "keydown", "touchstart"]) d.addEventListener(ev, mine, { capture: true, once: true, passive: true } as AddEventListenerOptions);
  const back = () => { if (!theirs && Math.abs(w.scrollY - y) > 1) w.scrollTo(w.scrollX, y); };
  // A picture's own `load` does not bubble: caught on the way down.
  d.addEventListener("load", back, true);
  w.addEventListener("load", back);
  if (typeof w.setTimeout === "function") { w.setTimeout(back, 120); w.setTimeout(back, 600); }
}
