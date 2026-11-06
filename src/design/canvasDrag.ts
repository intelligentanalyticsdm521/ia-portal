/**
 * design/canvasDrag.ts — a resize or turn handle's drag on the canvas, and
 * where the selection outline sits (D-CANVAS-HANDLE-AFTER-MOVE, Brandon's
 * walk step 16, 2 Nov 2026: "I moved it and then I tried to stretch it and it
 * did nothing, then I moved it back by dragging it and now when I try and
 * select it it highlights over it's previous location so it's buggy").
 *
 * What went wrong: a handle's drag listened on the Portal's window, but the
 * design is drawn in an iframe under the handles, so once the pointer left the
 * small handle the moves and the release went to the iframe. The stretch did
 * nothing, and the drag never ended: its listeners stayed, holding the frame
 * from BEFORE the next move, and every later pointer move over the Portal put
 * the outline back on that old place (and a later release could put the
 * widget back there too).
 *
 * Now: one drag at a time (a new handle drag, a move or the stage closing
 * ends the one before, without committing it); the handle captures the
 * pointer and the iframe takes no pointer events while a handle is dragged;
 * the drag ends on release, cancel or a lost capture; and the outline only
 * follows a draft made from the widget's CURRENT frame, so a draft made from
 * an older frame is never drawn.
 *
 * Pure: numbers and an event target in, frames out (tests drive it with a
 * plain EventTarget, the way the stage drives it with the window).
 */
import type { DesignDoc, Frame } from "./schema";
import { resizeFrame, rotateTo, type Guides, type Handle } from "./canvasTools";

/** A widget's frame on the canvas, by id. */
export function frameIn(doc: DesignDoc, id: string): Frame | null {
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) if (w.id === id && w.frame) return w.frame;
  return null;
}

export function sameFrame(a: Frame | null | undefined, b: Frame | null | undefined): boolean {
  if (!a || !b) return false;
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h && (a.rotate ?? 0) === (b.rotate ?? 0);
}

/** What a drag shows before it is committed: the new frame, the frame it started from, and guide lines. */
export interface Draft { id: string; f: Frame; from: Frame; guides: Guides }

/**
 * Where the selection outline and handles sit: the draft while it was made
 * from the widget's current frame, otherwise the widget's frame itself.
 */
export function overlayFrame(doc: DesignDoc, id: string, draft: Draft | null): Frame | null {
  const now = frameIn(doc, id);
  if (!now) return null;
  return draft && draft.id === id && sameFrame(draft.from, now) ? draft.f : now;
}

/** The pointer events a drag listens to (the window in the stage; an EventTarget in the tests). */
export interface PointerSource {
  addEventListener: (type: string, fn: (e: { clientX: number; clientY: number; shiftKey?: boolean }) => void) => void;
  removeEventListener: (type: string, fn: (e: { clientX: number; clientY: number; shiftKey?: boolean }) => void) => void;
}

export interface HandleDragStart {
  source: PointerSource;
  id: string;
  /** The widget's frame NOW (read from the latest design, never a copy from an earlier render). */
  frame: Frame;
  handle: Handle | "rotate";
  /** Where the pointer went down, in screen pixels. */
  x: number;
  y: number;
  /** Screen pixels per canvas pixel. */
  scale: number;
  /** Keep the shape (Lock ratio). */
  lock?: boolean;
  /** Turning: screen pixels to canvas pixels. */
  toCanvas?: (cx: number, cy: number) => { x: number; y: number };
  onDraft: (d: Draft | null) => void;
  /** The drag was released with a change: the frame to keep (resize: place and size; turn: the turn). */
  onDone: (patch: Partial<Frame>) => void;
}

const EVENTS = ["pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;

/**
 * The canvas's handle drags: at most one at a time. `begin` ends the one
 * before (never committing it); `endAll` ends it (a widget move starts, the
 * stage closes).
 */
export function handleDrags() {
  let current: { end: (commit: boolean) => void } | null = null;
  const endAll = () => { const c = current; current = null; c?.end(false); };
  const begin = (o: HandleDragStart) => {
    endAll();
    const f0 = o.frame;
    let last: Frame = f0;
    let done = false;
    const move = (ev: { clientX: number; clientY: number; shiftKey?: boolean }) => {
      if (o.handle === "rotate") {
        const p = o.toCanvas ? o.toCanvas(ev.clientX, ev.clientY) : { x: ev.clientX, y: ev.clientY };
        last = { ...f0, rotate: rotateTo(f0, p.x, p.y, !!ev.shiftKey) };
      } else {
        last = resizeFrame(f0, o.handle, (ev.clientX - o.x) / o.scale, (ev.clientY - o.y) / o.scale, !!o.lock || !!ev.shiftKey);
      }
      o.onDraft({ id: o.id, f: last, from: f0, guides: { x: [], y: [] } });
    };
    const end = (commit: boolean) => {
      if (done) return;
      done = true;
      for (const t of EVENTS) o.source.removeEventListener(t, t === "pointermove" ? move : t === "pointerup" ? up : cancel);
      if (current?.end === end) current = null;
      o.onDraft(null);
      if (!commit) return;
      if (o.handle === "rotate") { if ((last.rotate ?? 0) !== (f0.rotate ?? 0)) o.onDone({ rotate: last.rotate }); }
      else if (last.w !== f0.w || last.h !== f0.h || last.x !== f0.x || last.y !== f0.y) o.onDone({ x: last.x, y: last.y, w: last.w, h: last.h });
    };
    const up = (ev: { clientX: number; clientY: number; shiftKey?: boolean }) => { move(ev); end(true); };
    const cancel = () => end(false);
    o.source.addEventListener("pointermove", move);
    o.source.addEventListener("pointerup", up);
    o.source.addEventListener("pointercancel", cancel);
    o.source.addEventListener("lostpointercapture", cancel);
    current = { end };
    return { end };
  };
  return { begin, endAll, active: () => current !== null };
}
