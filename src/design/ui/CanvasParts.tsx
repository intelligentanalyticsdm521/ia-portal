/**
 * design/ui/CanvasParts.tsx — the canvas modes' stage, frame fields, exports
 * and the logo's versions panel. The stage shows the engine's SVG (the same
 * bytes the exports use) and lets the author drag a widget to move it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { BrandKit } from "../../lib/brandKit";
import { productColor, textOnColor } from "../../config/productTheme";
import { canvasPainter, canvasPrintHtml, compileCanvas, type CompiledCanvas } from "../canvas";
import { logoVersions, type LogoSet } from "../logo";
import type { DesignDoc, Frame, StyleProps, WidgetNode } from "../schema";
import { alignToPage, HANDLES, snapFrame, type Arrange, type Handle, type PageAlign } from "../canvasTools";
import { frameIn, handleDrags, overlayFrame, type Draft } from "../canvasDrag";
import { boundsOf, boxFrom, boxHits, groupOf, moveFrames, type Box, type GroupAlign } from "../multiSelect";
import { WIDGETS } from "../widgets";
import { browserMeasure, useFontsLoaded } from "./textMeasure";
import { downloadIconPack, downloadVersionsZip, VERSION_LABEL, versionSvg } from "./logoFiles";
import { inlineImages, printHtml, rasterize, saveBlob, svgBase64 } from "./exporters";
// Animate (16 Nov 2026): Present plays each page's moves and its Page move.
import { anythingMoves, timeline as motionTimeline } from "../animate";
import { frameSvg } from "../animateFrames";
import { cropMarksSvg, downloadSettingsOf, marginOf, pagesPicked, readyGuideLines, STORY_SAFE, type PageGuides, type TidyHow } from "../canvasPage";
import { imagePdfFromPngDataUrl } from "../../builder/adapters/mybrand/pdf";

function blobDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("The file could not be read."));
    fr.readAsDataURL(b);
  });
}

function bytesBase64(u: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
import { field, label, smallBtn } from "./SlotEditors";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

/** Zoom steps (K12): Fit, or these shares of the real size. */
export const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];
/** The next zoom step in or out from `now`. */
export function zoomStep(now: number, dir: 1 | -1): number {
  if (dir > 0) return ZOOM_STEPS.find((z) => z > now + 0.001) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  return [...ZOOM_STEPS].reverse().find((z) => z < now - 0.001) ?? ZOOM_STEPS[0];
}

/** The stage's one page; the design is drawn into its body (canvasPainter). */
const STAGE_HTML = `<!doctype html><html><head><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}[data-ds-id]{cursor:move}</style></head><body></body></html>`;

/**
 * A picture loaded and decoded (the browser keeps it, so the stage's drawing shows it at once); a slow one
 * stops holding the last drawing after 8 seconds.
 */
function stageImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    const done = () => { clearTimeout(t); resolve(); };
    const t = setTimeout(done, 8000);
    img.onload = () => { void img.decode().catch(() => undefined).then(done); };
    img.onerror = done;
    img.src = src;
  });
}

export function CanvasStage({ doc, kit, selected, others = [], onSelect, onSelectMore, onSelectMany, onMove, onMoveMany, box, onKey, onContext, onText, onFrame, guides, draw }: {
  doc: DesignDoc;
  kit: BrandKit;
  /** A Drawing selected with Draw on (Canvas parity 16 Nov 2026): the pointer draws in its box instead of moving it. */
  draw?: { id: string; pen: { tool: string; width: number; see: number; color: string }; onStroke: (points: [number, number][]) => void; onErase: (points: [number, number][]) => void } | null;
  /** This design > Guides (Canvas parity 16 Nov 2026): rulers, margins, the bleed and cut line, ready guides. Drawn in the editor only. */
  guides?: PageGuides;
  selected: string | null;
  /** Also selected (Shift-click, a drag box or a group), after `selected`. */
  others?: string[];
  onSelect: (id: string | null) => void;
  /** Shift-click: add it to the selection, or take it away. */
  onSelectMore?: (id: string) => void;
  /** A drag box or a group: select exactly these. */
  onSelectMany?: (ids: string[]) => void;
  onMove: (id: string, dx: number, dy: number) => void;
  /** More than one moved together: each one's new place. */
  onMoveMany?: (patches: Record<string, Partial<Frame>>) => void;
  box: { w: number; h: number };
  /** Keys pressed while the design has the focus (Delete, Ctrl+D, arrows...). */
  onKey?: (e: KeyboardEvent) => void;
  /** Right-click: the element under the pointer, at the pointer in screen coordinates. */
  onContext?: (id: string | null, x: number, y: number) => void;
  /** Double-click words on the design: the new words for that widget (heading, text, button, text mark). */
  onText?: (id: string, words: string) => void;
  /** A handle was dragged: the new frame (resize, turn), already snapped. */
  onFrame?: (id: string, patch: Partial<Frame>) => void;
}) {
  // The selection's handles, drawn over the design in screen pixels (canvas basics K1, K2, K10).
  // A drag's frame before it is kept; it remembers the frame it started from, so a draft made before a move is never drawn (D-CANVAS-HANDLE-AFTER-MOVE).
  const [draft, setDraft] = useState<Draft | null>(null);
  // At most one handle drag at a time; while one runs the iframe takes no pointer events, so the drag keeps the pointer.
  const drags = useRef(handleDrags()).current;
  const [handleDragging, setHandleDragging] = useState(false);
  useEffect(() => () => drags.endAll(), [drags]);
  const [editing, setEditing] = useState<{ id: string; value: string; f: Frame } | null>(null);
  // A drag box on an empty part of the design (K6), in canvas px.
  const [band, setBand] = useState<Box | null>(null);
  // Zoom (K12): "fit" follows the window; a number is a share of the real size.
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const frame = useRef<HTMLIFrameElement | null>(null);
  // Words break where the real font does (item 22); re-wrapped when the page's fonts finish loading.
  const fontsLoaded = useFontsLoaded();
  const compiled = useMemo(() => compileCanvas(doc, { kit, annotate: true, measure: browserMeasure(), now: Date.now() }), [doc, kit, fontsLoaded]);
  const fit = Math.min(1, (box.w - 40) / compiled.width, (box.h - 40) / compiled.height);
  const scale = zoom === "fit" ? fit : zoom;
  // One page for the stage, loaded once: each change is drawn into it (canvasPainter), never a new page, so the
  // last drawing stays on screen until a new picture has loaded (DEFECT 11 Nov 2026: the canvas blanked).
  const painter = useRef<ReturnType<typeof canvasPainter> | null>(null);
  const drag = useRef<{ ids: string[]; x: number; y: number; els: { id: string; el: SVGGElement; base: string }[] } | null>(null);
  const bandStart = useRef<{ x: number; y: number } | null>(null);
  const selection = selected ? [selected, ...others.filter((x) => x !== selected)] : others;
  const off = (compiled.width - compiled.box.width) / 2;
  const offY = (compiled.height - compiled.box.height) / 2;
  // The latest values and callbacks for the listeners the iframe got once, at load: the stage's page loads
  // once (canvasPainter), so a listener must never hold the first render's callbacks.
  const live = useRef({ doc, selection, scale, off, offY, onMove, onMoveMany, box: compiled.box, onSelect, onSelectMore, onSelectMany, onKey, onContext, onText });
  live.current = { doc, selection, scale, off, offY, onMove, onMoveMany, box: compiled.box, onSelect, onSelectMore, onSelectMany, onKey, onContext, onText };

  const paint = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.querySelectorAll("[data-ds-sel]").forEach((el) => { el.removeAttribute("data-ds-sel"); (el as SVGElement).setAttribute("stroke", "none"); });
    for (const id of selection) {
      const hit = d.querySelector(`[data-ds-id="${CSS.escape(id)}"] > rect`);
      if (hit) { hit.setAttribute("data-ds-sel", "1"); hit.setAttribute("stroke", "#38BDF8"); hit.setAttribute("stroke-width", String(3 / scale)); hit.setAttribute("stroke-dasharray", `${8 / scale} ${5 / scale}`); }
    }
  };
  useEffect(paint);
  const paintNow = useRef(paint);
  paintNow.current = paint;
  const latest = useRef(compiled);
  latest.current = compiled;
  useEffect(() => { void painter.current?.(compiled); }, [compiled.svg]); // eslint-disable-line react-hooks/exhaustive-deps

  const onLoad = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    // The drawing goes into this page's body; a picture not loaded yet keeps the last drawing up (canvasPainter).
    painter.current = canvasPainter({
      draw: (svg) => { d.body.innerHTML = svg; paintNow.current(); },
      load: stageImage,
    });
    void painter.current(latest.current);
    d.addEventListener("keydown", (e) => live.current.onKey?.(e));
    // Ctrl and the wheel zoom in and out (K12).
    d.addEventListener("wheel", (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => zoomStep(z === "fit" ? live.current.scale : z, e.deltaY < 0 ? 1 : -1));
    }, { passive: false });
    // Double-click words: an input over them (parity spec item 14, K15).
    d.addEventListener("dblclick", (e) => {
      const { onText } = live.current;
      const g = (e.target as Element).closest?.("[data-ds-id]");
      const id = g?.getAttribute("data-ds-id");
      const w = id ? canvasWords(live.current.doc, id) : null;
      if (id && w && onText && !w.frame.lock) setEditing({ id, value: w.words, f: w.frame });
    });
    d.addEventListener("contextmenu", (e) => {
      const { onContext, onSelect } = live.current;
      if (!onContext) return;
      e.preventDefault();
      const g = (e.target as Element).closest?.("[data-ds-id]");
      const id = g?.getAttribute("data-ds-id") ?? null;
      if (id && !live.current.selection.includes(id)) onSelect(id);
      const r = frame.current?.getBoundingClientRect();
      const sc = Number(frame.current?.getAttribute("data-scale") ?? 1) || 1;
      onContext(id, (r?.left ?? 0) + e.clientX * sc, (r?.top ?? 0) + e.clientY * sc);
    });
    d.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      const L = live.current;
      const { onSelect, onSelectMore, onSelectMany } = L;
      const g = (e.target as Element).closest?.("[data-ds-id]") as SVGGElement | null;
      if (!g) {
        // An empty part of the design: drag a box to select what it touches.
        bandStart.current = { x: e.clientX - L.off, y: e.clientY - L.offY };
        e.preventDefault();
        return;
      }
      const id = g.getAttribute("data-ds-id")!;
      // A move starts: any handle drag still open ends, without keeping its frame.
      drags.endAll();
      if (e.shiftKey && onSelectMore) { onSelectMore(id); e.preventDefault(); return; }
      const items = framesOf(L.doc);
      // A member of the selection drags the selection; a member of a group selects and drags the group.
      let ids = L.selection.length > 1 && L.selection.includes(id) ? L.selection : groupOf(items, id);
      if (ids.length > 1 && onSelectMany) { if (!(L.selection.length === ids.length && ids.every((x) => L.selection.includes(x)))) onSelectMany(ids); }
      else { ids = [id]; onSelect(id); }
      const movable = ids.filter((x) => !items.find((i) => i.id === x)?.frame.lock);
      if (!movable.length) { e.preventDefault(); return; }
      const els = movable.map((x) => ({ id: x, el: d.querySelector(`[data-ds-id="${CSS.escape(x)}"]`) as SVGGElement, base: "" })).filter((x) => x.el);
      for (const x of els) x.base = x.el.getAttribute("transform") || "";
      drag.current = { ids: movable, x: e.clientX, y: e.clientY, els };
      e.preventDefault();
    });
    d.addEventListener("mousemove", (e) => {
      const L = live.current;
      if (bandStart.current) {
        const b = bandStart.current;
        setBand(boxFrom(b.x, b.y, e.clientX - L.off, e.clientY - L.offY));
        return;
      }
      const g = drag.current;
      if (!g) return;
      // The button was let go outside the design: the move ends where it is.
      if ((e.buttons & 1) === 0) { finishMove(e); return; }
      if (g.ids.length > 1) {
        for (const x of g.els) x.el.setAttribute("transform", `translate(${e.clientX - g.x} ${e.clientY - g.y}) ${x.base}`);
        return;
      }
      // Moving one snaps to the page's edges and middle and to the other elements (a guide line shows it).
      const f0 = frameOf(L.doc, g.ids[0]);
      if (!f0) return;
      const raw = { ...f0, x: f0.x + (e.clientX - g.x), y: f0.y + (e.clientY - g.y) };
      const s = e.altKey ? { frame: raw, guides: { x: [], y: [] } } : snapFrame(raw, L.box, othersOf(L.doc, g.ids[0]), 6 / Math.max(0.2, L.scale));
      g.els[0]?.el.setAttribute("transform", `translate(${s.frame.x - f0.x} ${s.frame.y - f0.y}) ${g.els[0].base}`);
      setDraft({ id: g.ids[0], f: s.frame, from: f0, guides: s.guides });
    });
    d.addEventListener("mouseup", (e) => {
      const L = live.current;
      const { onSelect, onSelectMany } = L;
      if (bandStart.current) {
        const b = boxFrom(bandStart.current.x, bandStart.current.y, e.clientX - L.off, e.clientY - L.offY);
        bandStart.current = null;
        setBand(null);
        if (b.w < 4 && b.h < 4) { onSelect(null); return; }
        const hits = boxHits(framesOf(L.doc), b);
        if (onSelectMany) onSelectMany(hits); else onSelect(hits[0] ?? null);
        return;
      }
      finishMove(e);
    });
    paint();
  };

  /** A move let go: keep where it went (one or several), from the latest design. */
  function finishMove(e: MouseEvent) {
      const L = live.current;
      const g = drag.current;
      drag.current = null;
      setDraft(null);
      if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (g.ids.length > 1) {
        if (Math.abs(dx) + Math.abs(dy) >= 1 && L.onMoveMany) L.onMoveMany(moveFrames(framesOf(L.doc).filter((i) => g.ids.includes(i.id)), Math.round(dx), Math.round(dy)));
        return;
      }
      const f0 = frameOf(L.doc, g.ids[0]);
      const raw = f0 ? { ...f0, x: f0.x + dx, y: f0.y + dy } : null;
      const s = raw && !e.altKey ? snapFrame(raw, L.box, othersOf(L.doc, g.ids[0]), 6 / Math.max(0.2, L.scale)).frame : raw;
      if (f0 && s && Math.abs(s.x - f0.x) + Math.abs(s.y - f0.y) >= 1) L.onMove(g.ids[0], s.x - f0.x, s.y - f0.y);
  }

  const one = selection.length === 1 ? selection[0] : null;
  const zoomBtn = (t: string, on: () => void, testId: string, aria: string) => (
    <button type="button" style={{ ...smallBtn, padding: "3px 8px", minWidth: 30 }} data-testid={testId} aria-label={aria} title={aria} onClick={on}>{t}</button>
  );
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", overflow: zoom === "fit" ? "hidden" : "auto", background: "repeating-conic-gradient(#e2e8f0 0 25%, #f1f5f9 0 50%) 0 0/24px 24px" }}>
      <div style={{ position: "relative", margin: "auto", flex: "none", width: compiled.width * scale, height: compiled.height * scale, boxShadow: "0 6px 30px rgba(0,0,0,.18)" }}>
        <iframe ref={frame} title="Design" sandbox="allow-same-origin" srcDoc={STAGE_HTML} onLoad={onLoad} data-scale={scale.toFixed(3)}
          style={{ border: 0, width: compiled.width, height: compiled.height, transform: `scale(${scale})`, transformOrigin: "0 0", display: "block", pointerEvents: handleDragging ? "none" : undefined }} />
        {guides && <GuidesOverlay doc={doc} guides={guides} scale={scale} off={off} offY={offY} box={compiled.box} />}
        {(band || selection.length > 1) && (
          <div aria-hidden="true" data-testid="ds-canvas-band" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 4 }}>
            {band && <div style={{ position: "absolute", left: (band.x + off) * scale, top: (band.y + offY) * scale, width: band.w * scale, height: band.h * scale, border: "1px solid #38BDF8", background: "rgba(56,189,248,.12)" }} />}
            {!band && (() => {
              const b = boundsOf(framesOf(doc).filter((i) => selection.includes(i.id)).map((i) => i.frame));
              return <div style={{ position: "absolute", left: (b.x + off) * scale - 4, top: (b.y + offY) * scale - 4, width: b.w * scale + 8, height: b.h * scale + 8, border: "1.5px dashed #38BDF8", borderRadius: 3 }} />;
            })()}
          </div>
        )}
        {draw && one === draw.id && !editing && (() => {
          const f = overlayFrame(doc, one, null);
          return f ? <DrawLayer f={f} scale={scale} off={off} offY={offY} pen={draw.pen} onStroke={draw.onStroke} onErase={draw.onErase} /> : null;
        })()}
        {one && !editing && onFrame && !(draw && one === draw.id) && (() => {
          // The outline sits on the widget's current place (a draft made before a move is never drawn).
          const f = overlayFrame(doc, one, draft);
          if (!f) return null;
          const L = (f.x + off) * scale, T = (f.y + offY) * scale, Wd = f.w * scale, Ht = f.h * scale;
          // Locked (K5): a lock mark instead of handles; it cannot be moved, resized or turned.
          if (f.lock) {
            return (
              <div aria-hidden="true" data-testid="ds-canvas-locked" style={{ position: "absolute", left: L, top: T, width: Wd, height: Ht, border: "1.5px solid #94A3B8", pointerEvents: "none", zIndex: 4, transform: f.rotate ? `rotate(${f.rotate}deg)` : undefined }}>
                <span style={{ position: "absolute", top: -22, left: 0, background: "#334155", color: "#fff", fontSize: 11, padding: "2px 6px", borderRadius: 4 }}>Locked</span>
              </div>
            );
          }
          const lock = !!f.ratioLock;
          /** A handle drag, in screen pixels turned into canvas pixels (canvasDrag.ts: one at a time, from the widget's frame NOW). */
          const start = (mode: Handle | "rotate") => (e: React.PointerEvent) => {
            e.preventDefault(); e.stopPropagation();
            const f0 = frameIn(live.current.doc, one);
            if (!f0) return;
            const el = e.currentTarget as HTMLElement;
            try { el.setPointerCapture(e.pointerId); } catch { /* the window still hears it: the iframe is set aside while a handle is dragged */ }
            const box = el.closest("[data-testid=ds-canvas-handles]")!.getBoundingClientRect();
            setHandleDragging(true);
            drags.begin({
              source: window, id: one, frame: f0, handle: mode, x: e.clientX, y: e.clientY, scale, lock,
              toCanvas: (cx, cy) => ({ x: (cx - box.left) / scale - off, y: (cy - box.top) / scale - offY }),
              onDraft: (d) => { setDraft(d); if (!d) setHandleDragging(false); },
              onDone: (patch) => onFrame(one, patch),
            });
          };
          const pos: Record<Handle, [number, number]> = { nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5] };
          const cursor: Record<Handle, string> = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize" };
          return (
            <div aria-hidden="true" data-testid="ds-canvas-handles" style={{ position: "absolute", left: 0, top: 0, width: compiled.width * scale, height: compiled.height * scale, pointerEvents: "none", zIndex: 4 }}>
              {(draft?.guides.x ?? []).map((gx) => <div key={`gx${gx}`} style={{ position: "absolute", left: (gx + off) * scale, top: 0, bottom: 0, width: 1, background: "#E64A28" }} />)}
              {(draft?.guides.y ?? []).map((gy) => <div key={`gy${gy}`} style={{ position: "absolute", top: (gy + offY) * scale, left: 0, right: 0, height: 1, background: "#E64A28" }} />)}
              <div style={{ position: "absolute", left: L, top: T, width: Wd, height: Ht, border: "1.5px solid #38BDF8", transform: f.rotate ? `rotate(${f.rotate}deg)` : undefined, transformOrigin: "50% 50%" }}>
                {HANDLES.map((hd) => (
                  <span key={hd} title={lock ? "Resize (keeps the shape)" : "Resize (Shift keeps the shape)"} onPointerDown={start(hd)} data-ds-handle={hd}
                    style={{ position: "absolute", left: `calc(${pos[hd][0] * 100}% - 5px)`, top: `calc(${pos[hd][1] * 100}% - 5px)`, width: 10, height: 10, background: "#fff", border: "1.5px solid #38BDF8", borderRadius: 2, cursor: cursor[hd], pointerEvents: "auto" }} />
                ))}
                <span title="Turn (Shift: 15 degree steps)" onPointerDown={start("rotate")} data-ds-handle="rotate"
                  style={{ position: "absolute", left: "calc(50% - 7px)", top: -30, width: 14, height: 14, borderRadius: "50%", background: "#fff", border: "1.5px solid #38BDF8", cursor: "grab", pointerEvents: "auto" }} />
              </div>
            </div>
          );
        })()}
        {editing && (
          <textarea autoFocus aria-label="Type the words" data-testid="ds-canvas-text"
            value={editing.value} onChange={(e) => setEditing({ ...editing, value: e.target.value })}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") setEditing(null); if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onText?.(editing.id, editing.value); setEditing(null); } }}
            onBlur={() => { onText?.(editing.id, editing.value); setEditing(null); }}
            style={{ position: "absolute", left: (editing.f.x + off) * scale, top: (editing.f.y + offY) * scale, width: Math.max(120, editing.f.w * scale), minHeight: Math.max(36, editing.f.h * scale), font: "16px Inter, system-ui, sans-serif", padding: 6, border: "2px solid #38BDF8", borderRadius: 4, background: "rgba(255,255,255,.96)", zIndex: 5, resize: "both" }} />
        )}
      </div>
      <div role="group" aria-label="Zoom" data-testid="ds-canvas-zoom" style={{ position: "absolute", right: 12, bottom: 10, display: "flex", gap: 4, alignItems: "center", background: "#fff", border: "1px solid #CBD5E1", borderRadius: 8, padding: 4, zIndex: 6 }}>
        {zoomBtn("−", () => setZoom(zoomStep(scale, -1)), "ds-zoom-out", "Zoom out (Ctrl and the wheel)")}
        <span style={{ fontSize: 12, minWidth: 42, textAlign: "center" }} data-testid="ds-zoom-level">{Math.round(scale * 100)}%</span>
        {zoomBtn("+", () => setZoom(zoomStep(scale, 1)), "ds-zoom-in", "Zoom in (Ctrl and the wheel)")}
        {zoomBtn("Fit", () => setZoom("fit"), "ds-zoom-fit", "Fit the design in the window")}
        {zoomBtn("100%", () => setZoom(1), "ds-zoom-100", "Real size")}
      </div>
      {compiled.box.bleed > 0 && <span style={{ position: "absolute", bottom: 8, left: 12, fontSize: 11, color: "#475569" }}>Includes {compiled.box.bleed}px bleed on each side; keep words inside the trim.</span>}
    </div>
  );
}

/**
 * Drawing on the page (the Drawing widget, Canvas parity 16 Nov 2026): while a
 * Drawing is selected and Draw is on, the pointer draws inside its box. Points
 * are kept as shares (0 to 1000) of the box, turned back if the box is turned;
 * Shift draws a straight line; the eraser takes away the lines it touches.
 */
function DrawLayer({ f, scale, off, offY, pen, onStroke, onErase }: {
  f: Frame;
  scale: number;
  off: number;
  offY: number;
  pen: { tool: string; width: number; see: number; color: string };
  onStroke: (points: [number, number][]) => void;
  onErase: (points: [number, number][]) => void;
}) {
  const [pts, setPts] = useState<[number, number][] | null>(null);
  const L = (f.x + off) * scale, T = (f.y + offY) * scale, Wd = f.w * scale, Ht = f.h * scale;
  const toBox = (e: React.PointerEvent, el: HTMLElement): [number, number] => {
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const a = (-(f.rotate ?? 0) * Math.PI) / 180;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
    return [Math.max(0, Math.min(1000, ((rx + Wd / 2) / Math.max(1, Wd)) * 1000)), Math.max(0, Math.min(1000, ((ry + Ht / 2) / Math.max(1, Ht)) * 1000))];
  };
  const done = () => {
    if (pts && pts.length) (pen.tool === "eraser" ? onErase : onStroke)(pts);
    setPts(null);
  };
  return (
    <div data-testid="ds-draw-layer" title={pen.tool === "eraser" ? "Drag over a line to erase it" : "Draw here (Shift: a straight line)"}
      style={{ position: "absolute", left: L, top: T, width: Wd, height: Ht, zIndex: 5, cursor: "crosshair", outline: "1.5px dashed #8B3DFF", transform: f.rotate ? `rotate(${f.rotate}deg)` : undefined, transformOrigin: "50% 50%", touchAction: "none" }}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* still drawing */ } setPts([toBox(e, e.currentTarget)]); }}
      onPointerMove={(e) => { if (!pts) return; const p = toBox(e, e.currentTarget); setPts(e.shiftKey ? [pts[0], p] : [...pts, p]); }}
      onPointerUp={done} onPointerCancel={done}>
      {pts && (
        <svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <polyline points={pts.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke={pen.tool === "eraser" ? "#94A3B8" : pen.color.startsWith("#") ? pen.color : "#8B3DFF"} strokeWidth={Math.max(1, pen.width * scale)} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={pen.tool === "eraser" ? "6 4" : undefined} />
        </svg>
      )}
    </div>
  );
}

/**
 * This design > Guides on the stage (approved Canvas mockup, Canvas parity 16
 * Nov 2026): rulers along the top and left (a mark every 50 px, a number every
 * 100), the margins as a dashed line, the bleed's cut line in red, and the
 * ready guides (3 columns, 12 columns, 3 by 3). Never in a download.
 */
function GuidesOverlay({ doc, guides, scale, off, offY, box }: { doc: DesignDoc; guides: PageGuides; scale: number; off: number; offY: number; box: { width: number; height: number; bleed: number } }) {
  const m = marginOf(doc);
  const lines = readyGuideLines(guides.ready, box.width, box.height);
  const L = (v: number) => (v + off) * scale, T = (v: number) => (v + offY) * scale;
  const ticks = (len: number) => Array.from({ length: Math.floor(len / 50) + 1 }, (_, i) => i * 50);
  return (
    <div aria-hidden="true" data-testid="ds-canvas-guides" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 3 }}>
      {guides.margins && <div data-testid="ds-guide-margins" style={{ position: "absolute", left: L(m), top: T(m), width: (box.width - 2 * m) * scale, height: (box.height - 2 * m) * scale, border: "1px dashed #0EA5E9" }} />}
      {guides.safeZone && (
        <>
          <div data-testid="ds-guide-safe-top" style={{ position: "absolute", left: L(0), top: T(0), width: box.width * scale, height: box.height * STORY_SAFE.top * scale, background: "rgba(239,68,68,.16)", borderBottom: "1px dashed #EF4444" }} />
          <div data-testid="ds-guide-safe-bottom" style={{ position: "absolute", left: L(0), top: T(box.height * (1 - STORY_SAFE.bottom)), width: box.width * scale, height: box.height * STORY_SAFE.bottom * scale, background: "rgba(239,68,68,.16)", borderTop: "1px dashed #EF4444" }} />
        </>
      )}
      {guides.bleed && box.bleed > 0 && <div data-testid="ds-guide-bleed" style={{ position: "absolute", left: L(0), top: T(0), width: box.width * scale, height: box.height * scale, border: "1px solid #EF4444" }} />}
      {lines.x.map((x) => <div key={`x${x}`} data-testid="ds-guide-line" style={{ position: "absolute", left: L(x), top: T(0), width: 1, height: box.height * scale, background: "#EC4899", opacity: 0.8 }} />)}
      {lines.y.map((y) => <div key={`y${y}`} data-testid="ds-guide-line" style={{ position: "absolute", top: T(y), left: L(0), height: 1, width: box.width * scale, background: "#EC4899", opacity: 0.8 }} />)}
      {guides.rulers && (
        <>
          <div data-testid="ds-guide-rulers" style={{ position: "absolute", left: L(0), top: 0, width: box.width * scale, height: 14, background: "rgba(255,255,255,.92)", borderBottom: "1px solid #94A3B8", fontSize: 8, color: "#475569" }}>
            {ticks(box.width).map((t) => <span key={t} style={{ position: "absolute", left: t * scale, bottom: 0, width: 1, height: t % 100 === 0 ? 8 : 4, background: "#94A3B8" }}>{t % 100 === 0 && t > 0 && <span style={{ position: "absolute", left: 2, top: -9 }}>{t}</span>}</span>)}
          </div>
          <div style={{ position: "absolute", top: T(0), left: 0, height: box.height * scale, width: 14, background: "rgba(255,255,255,.92)", borderRight: "1px solid #94A3B8", fontSize: 8, color: "#475569" }}>
            {ticks(box.height).map((t) => <span key={t} style={{ position: "absolute", top: t * scale, right: 0, height: 1, width: t % 100 === 0 ? 8 : 4, background: "#94A3B8" }} />)}
          </div>
        </>
      )}
    </div>
  );
}

/** Present's pages: each widget's arrival plays, its leave does not (a slide waits for the next click). */
export function presentPages(pages: DesignDoc[]): DesignDoc[] {
  return pages.map((d) => ({
    ...d,
    sections: d.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((w) => {
      if (!w.frame?.anim?.out) return w;
      const { out: _o, ...anim } = w.frame.anim;
      void _o;
      return { ...w, frame: { ...w.frame, anim } };
    }) })) })),
  }));
}

/**
 * Present full screen (This design > Share and present; Canvas parity 16 Nov
 * 2026): every page in turn, as big as the screen allows. The arrows, the
 * space bar or a click go on; Esc leaves. With Animate on (16 Nov 2026), each
 * page plays its widgets' arrivals and comes in with its Page move, then holds.
 */
export function CanvasPresent({ pages, kit, start = 0, onClose, animate = false }: { pages: DesignDoc[]; kit: BrandKit; start?: number; onClose: () => void; animate?: boolean }) {
  const [i, setI] = useState(Math.max(0, Math.min(start, pages.length - 1)));
  const svgs = useMemo(() => pages.map((d) => compileCanvas(d, { kit, withBleed: false, measure: browserMeasure(), now: Date.now() }).svg), [pages, kit]);
  const ref = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const moving = useMemo(() => animate && anythingMoves(pages), [animate, pages]);
  const shown = useMemo(() => presentPages(pages), [pages]);
  const tl = useMemo(() => motionTimeline(shown), [shown]);
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const t0 = performance.now();
    const end = Math.max(0, tl.lengths[i] - 0.001);
    const measure = browserMeasure();
    const tick = () => {
      const local = Math.min((performance.now() - t0) / 1000, end);
      const f = frameSvg(shown, tl.starts[i] + local, { kit, measure, now: Date.now(), tl });
      if (stage.current) stage.current.innerHTML = f.svg.replace("<svg ", `<svg style="width:100vw;height:100vh" `);
      if (local < end) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving, i, shown, tl, kit]);
  useEffect(() => {
    const el = ref.current;
    try { void el?.requestFullscreen?.(); } catch { /* the overlay still covers the window */ }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") setI((x) => Math.min(svgs.length - 1, x + 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setI((x) => Math.max(0, x - 1));
    };
    const left = () => { if (!document.fullscreenElement) onClose(); };
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", left);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", left);
      try { if (document.fullscreenElement) void document.exitFullscreen(); } catch { /* already out */ }
    };
  }, [svgs.length, onClose]);
  const navBtn: React.CSSProperties = { ...smallBtn, background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.4)" };
  return (
    <div ref={ref} role="dialog" aria-label="Present" data-testid="ds-present" onClick={() => setI((x) => Math.min(svgs.length - 1, x + 1))}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#000", display: "grid", placeItems: "center" }}>
      {moving
        ? <div ref={stage} data-testid="ds-present-moving" style={{ width: "100vw", height: "100vh", display: "grid", placeItems: "center" }} />
        : <div style={{ width: "100vw", height: "100vh", display: "grid", placeItems: "center" }} dangerouslySetInnerHTML={{ __html: (svgs[i] ?? "").replace("<svg ", `<svg style="width:100vw;height:100vh" `) }} />}
      <div style={{ position: "fixed", bottom: 14, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8, alignItems: "center", background: "rgba(15,31,42,.8)", color: "#fff", padding: "6px 12px", borderRadius: 8, fontSize: 13 }} onClick={(e) => e.stopPropagation()}>
        <button type="button" style={navBtn} aria-label="Back a page" disabled={i === 0} onClick={() => setI(i - 1)}>←</button>
        <span data-testid="ds-present-page">Page {i + 1} of {svgs.length}</span>
        <button type="button" style={navBtn} aria-label="Next page" disabled={i >= svgs.length - 1} onClick={() => setI(i + 1)}>→</button>
        <button type="button" style={navBtn} data-testid="ds-present-close" onClick={onClose}>Close (Esc)</button>
      </div>
    </div>
  );
}

/** All pages in a grid (the page strip's Grid; Canvas parity 16 Nov 2026): click one to open it. */
export function CanvasPageGrid({ pages, kit, current, onOpen, onClose }: { pages: DesignDoc[]; kit: BrandKit; current: number; onOpen: (i: number) => void; onClose: () => void }) {
  const svgs = useMemo(() => pages.map((d) => compileCanvas(d, { kit, withBleed: false, measure: browserMeasure(), now: Date.now() }).svg), [pages, kit]);
  return (
    <div role="dialog" aria-label="All pages" data-testid="ds-page-grid" style={{ position: "absolute", inset: 0, zIndex: 8, background: "#F1F5F9", overflowY: "auto", padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <strong style={{ flex: 1 }}>All pages ({pages.length})</strong>
        <button type="button" style={smallBtn} data-testid="ds-page-grid-close" onClick={onClose}>Close</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 12 }}>
        {svgs.map((svg, i) => (
          <button key={i} type="button" data-testid={`ds-page-grid-${i + 1}`} aria-pressed={i === current} onClick={() => onOpen(i)}
            style={{ border: i === current ? "2px solid #2563EB" : "1px solid #CBD5E1", borderRadius: 8, background: "#fff", padding: 8, cursor: "pointer", display: "grid", gap: 6 }}>
            <span style={{ display: "block", aspectRatio: "1", overflow: "hidden" }} dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", `<svg style="width:100%;height:100%" preserveAspectRatio="xMidYMid meet" `) }} />
            <span style={{ fontSize: 12 }}>{i + 1}. {pages[i].title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Every framed widget on the canvas, in paint order. */
export function framesOf(doc: DesignDoc): { id: string; frame: Frame }[] {
  const out: { id: string; frame: Frame }[] = [];
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) if (w.frame) out.push({ id: w.id, frame: w.frame });
  return out;
}

/** A widget's frame on the canvas, by id. */
const frameOf = frameIn;
function othersOf(doc: DesignDoc, id: string): Frame[] {
  const out: Frame[] = [];
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) if (w.id !== id && w.frame) out.push(w.frame);
  return out;
}

/** The words a canvas widget shows and where, for typing over them. */
export function canvasWords(doc: DesignDoc, id: string): { words: string; frame: Frame } | null {
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) {
    if (w.id !== id || !w.frame) continue;
    const slot = w.type === "heading" || w.type === "text-mark" ? "text" : w.type === "button" ? "label" : w.type === "text" ? "body" : "";
    if (!slot) return null;
    const v = String(w.content?.[slot] ?? "");
    return { words: w.type === "text" ? v.replace(/<\/p>\s*<p>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">") : v, frame: w.frame };
  }
  return null;
}

/** The slot value for words typed on a canvas (a Text widget keeps paragraphs). */
export function canvasSlotValue(type: string, words: string): { slot: string; value: string } {
  if (type === "text") return { slot: "body", value: words.split(/\n+/).map((l) => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`).join("") };
  return { slot: type === "button" ? "label" : "text", value: words.replace(/\s+/g, " ").trim() };
}

/**
 * Position and size (canvas basics K1-K4): Left, Top, Width, Height with Lock
 * ratio, Turn, Transparency, Align to page and Arrange.
 */
export function FrameFields({ w, onFrame, page, onArrange, flip }: { w: WidgetNode; onFrame: (patch: Partial<Frame>) => void; page?: { width: number; height: number }; onArrange?: (how: Arrange) => void; flip?: boolean }) {
  const f = w.frame ?? { x: 0, y: 0, w: 200, h: 100 };
  const num = (k: keyof Frame, l: string, step = 1) => (
    <label style={label}>{l}<input type="number" step={step} style={field} value={Number(f[k] ?? (k === "opacity" ? 1 : 0))}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (f.ratioLock && (k === "w" || k === "h") && f.w > 0 && f.h > 0) onFrame(k === "w" ? { w: v, h: Math.round((v * f.h) / f.w) } : { h: v, w: Math.round((v * f.w) / f.h) });
        else onFrame({ [k]: v } as Partial<Frame>);
      }} /></label>
  );
  const btn = (t: string, on: () => void, testId?: string) => <button type="button" style={{ ...smallBtn, padding: "4px 6px" }} data-testid={testId} onClick={on}>{t}</button>;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {num("x", "Left")}{num("y", "Top")}{num("w", "Width")}{num("h", "Height")}
      </div>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}>
        <input type="checkbox" data-testid="ds-ratio-lock" checked={!!f.ratioLock} onChange={(e) => onFrame({ ratioLock: e.target.checked || undefined })} />Lock ratio (width and height change together)
      </label>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}>
        <input type="checkbox" data-testid="ds-frame-lock" checked={!!f.lock} onChange={(e) => onFrame({ lock: e.target.checked || undefined })} />Lock (it cannot be moved, resized or turned)
      </label>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}>
        <input type="checkbox" data-testid="ds-frame-hidden" checked={!!f.hidden} onChange={(e) => onFrame({ hidden: e.target.checked || undefined })} />Hide (kept in the design, left out of the downloads)
      </label>
      {/* Flip words and shapes (Canvas parity 16 Nov 2026); a picture has its own Flip under Image. */}
      {flip && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }} data-testid="ds-frame-flip">
          <label style={{ ...label, display: "flex", gap: 6, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="ds-frame-flip-h" checked={!!f.flipH} onChange={(e) => onFrame({ flipH: e.target.checked || undefined })} />Flip left to right</label>
          <label style={{ ...label, display: "flex", gap: 6, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="ds-frame-flip-v" checked={!!f.flipV} onChange={(e) => onFrame({ flipV: e.target.checked || undefined })} />Flip top to bottom</label>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {num("rotate", "Turn (degrees)")}
        <label style={label}>Transparency: {Math.round((1 - (f.opacity ?? 1)) * 100)}%
          <input type="range" min={0} max={100} value={Math.round((f.opacity ?? 1) * 100)} onChange={(e) => onFrame({ opacity: Number(e.target.value) >= 100 ? undefined : Number(e.target.value) / 100 })} />
        </label>
      </div>
      {page && (
        <div style={label} data-testid="ds-align-page">
          <span>Align to page</span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4 }}>
            {([["left", "Left"], ["center", "Center"], ["right", "Right"], ["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]] as [PageAlign, string][]).map(([k, t]) => (
              <span key={k}>{btn(t, () => { const n = alignToPage(f, page, k); onFrame({ x: n.x, y: n.y }); })}</span>
            ))}
          </div>
        </div>
      )}
      {onArrange && (
        <div style={label} data-testid="ds-arrange">
          <span>Arrange</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
            {btn("Bring to front", () => onArrange("front"))}{btn("Bring forward", () => onArrange("forward"))}
            {btn("Send backward", () => onArrange("backward"))}{btn("Send to back", () => onArrange("back"))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * More than one selected (multi-select): what the group can do together.
 * On a canvas: Align to each other, Spread out, Group, Lock, Duplicate and
 * Delete. On a page: Align (each one's Align self), Duplicate and Delete.
 */
export function MultiPanel({ count, canvas, grouped, onDelete, onDuplicate, onClose, onAlign, onSpread, onGroup, onLock, onAlignPage, onTidy, extra }: {
  count: number;
  canvas: boolean;
  grouped: boolean;
  onDelete: () => void;
  onDuplicate: () => void;
  onClose: () => void;
  onAlign: (how: GroupAlign) => void;
  onSpread: (axis: "across" | "down") => void;
  onGroup: (on: boolean) => void;
  onLock: (on: boolean) => void;
  onAlignPage: (v: StyleProps["alignSelf"]) => void;
  /** Tidy up (Canvas parity 16 Nov 2026): Equal gaps, Match widths, Match heights. */
  onTidy?: (how: TidyHow) => void;
  /** A studio's own controls for the selection, after the shared ones (Media Studio: Combine shapes, 16 Nov 2026). */
  extra?: React.ReactNode;
}) {
  const btn = (t: string, on: () => void, testId?: string) => <button type="button" style={{ ...smallBtn, padding: "4px 6px" }} data-testid={testId} onClick={on}>{t}</button>;
  return (
    <div data-testid="ds-multi-panel" style={{ display: "grid", gap: 10, marginTop: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <strong style={{ flex: 1 }} data-testid="ds-multi-count">{count} selected</strong>
        <button type="button" style={smallBtn} title="Duplicate (Ctrl+D)" data-testid="ds-multi-duplicate" onClick={onDuplicate}>Duplicate</button>
        <button type="button" style={{ ...smallBtn, color: "#B91C1C" }} title="Delete (Del)" data-testid="ds-multi-delete" onClick={onDelete}>Delete</button>
        <button type="button" style={smallBtn} title="Let go (Esc)" aria-label="Let go of the selection" onClick={onClose}>✕</button>
      </div>
      <span style={{ fontSize: 12, color: "#475569" }}>Shift-click adds or takes away one{canvas ? "; drag any of them to move them all, or use the arrow keys" : ""}.</span>
      {canvas ? (
        <>
          <div style={label} data-testid="ds-multi-align">
            <span>Align to each other</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4 }}>
              {([["left", "Left"], ["center", "Center"], ["right", "Right"], ["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]] as [GroupAlign, string][]).map(([k, t]) => <span key={k}>{btn(t, () => onAlign(k))}</span>)}
            </div>
          </div>
          <div style={label} data-testid="ds-multi-spread">
            <span>Spread out evenly (three or more)</span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              {btn("Across", () => onSpread("across"))}{btn("Down", () => onSpread("down"))}
            </div>
          </div>
          {onTidy && (
            <div style={label} data-testid="ds-multi-tidy">
              <span>Tidy up</span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4 }}>
                {btn("Equal gaps", () => onTidy("gaps"), "ds-tidy-gaps")}{btn("Match widths", () => onTidy("widths"), "ds-tidy-widths")}{btn("Match heights", () => onTidy("heights"), "ds-tidy-heights")}
              </div>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
            {grouped ? btn("Ungroup", () => onGroup(false), "ds-multi-ungroup") : btn("Group", () => onGroup(true), "ds-multi-group")}
            {btn("Lock all", () => onLock(true), "ds-multi-lock")}
            {btn("Unlock all", () => onLock(false), "ds-multi-unlock")}
          </div>
          {extra}
        </>
      ) : (
        <div style={label} data-testid="ds-multi-align">
          <span>Align (where each sits in its column)</span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4 }}>
            {btn("Left", () => onAlignPage("start"))}{btn("Center", () => onAlignPage("center"))}{btn("Right", () => onAlignPage("end"))}{btn("Full", () => onAlignPage("stretch"))}
          </div>
        </div>
      )}
    </div>
  );
}

/** A canvas's layers, front first (K5): click selects (Shift-click adds), the eye hides, the lock locks, the arrows move one up or down. */
export function CanvasLayers({ doc, onSelect, onFrame, onArrange, onRename }: {
  doc: DesignDoc;
  onSelect: (id: string, more: boolean) => void;
  onFrame: (id: string, patch: Partial<Frame>) => void;
  onArrange: (id: string, how: Arrange) => void;
  /** Rename (double-click the name; Canvas parity 16 Nov 2026): only you see the name. */
  onRename?: (id: string, name: string) => void;
}) {
  const rows = canvasLayerRows(doc);
  const [naming, setNaming] = useState<{ id: string; value: string } | null>(null);
  if (!rows.length) return <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>Nothing on the design yet.</p>;
  const ib: React.CSSProperties = { ...smallBtn, padding: "2px 6px", fontSize: 11 };
  return (
    <ul data-testid="ds-canvas-layers" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 2 }}>
      {rows.map((r) => (
        <li key={r.id} style={{ display: "flex", alignItems: "center", gap: 4, opacity: r.hidden ? 0.55 : 1 }}>
          {naming?.id === r.id ? (
            <input autoFocus aria-label={`Name for ${r.label}`} data-testid="ds-layer-name" style={{ ...field, flex: 1, padding: "3px 6px", fontSize: 12 }} value={naming.value}
              onChange={(e) => setNaming({ id: r.id, value: e.target.value })}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { onRename?.(r.id, naming.value.trim()); setNaming(null); } if (e.key === "Escape") setNaming(null); }}
              onBlur={() => { onRename?.(r.id, naming.value.trim()); setNaming(null); }} />
          ) : (
            <button type="button" style={{ flex: 1, textAlign: "left", background: "none", border: 0, padding: "4px 2px", cursor: "pointer", fontSize: 12, color: "#0F1F2A" }} title={onRename ? "Click to select; double-click to rename" : undefined} data-testid="ds-layer-row" onClick={(e) => onSelect(r.id, e.shiftKey)} onDoubleClick={() => onRename && setNaming({ id: r.id, value: r.named ?? "" })}>{r.label}{r.group ? " (grouped)" : ""}</button>
          )}
          <button type="button" style={ib} aria-label={r.hidden ? `Show ${r.label}` : `Hide ${r.label}`} title={r.hidden ? "Show" : "Hide"} onClick={() => onFrame(r.id, { hidden: r.hidden ? undefined : true })}>{r.hidden ? "Show" : "Hide"}</button>
          <button type="button" style={ib} aria-label={r.lock ? `Unlock ${r.label}` : `Lock ${r.label}`} title={r.lock ? "Unlock" : "Lock"} onClick={() => onFrame(r.id, { lock: r.lock ? undefined : true })}>{r.lock ? "Unlock" : "Lock"}</button>
          <button type="button" style={ib} aria-label={`Bring ${r.label} forward`} title="Bring forward" onClick={() => onArrange(r.id, "forward")}>↑</button>
          <button type="button" style={ib} aria-label={`Send ${r.label} backward`} title="Send backward" onClick={() => onArrange(r.id, "backward")}>↓</button>
        </li>
      ))}
    </ul>
  );
}

/** The layers as rows, front (painted last) first. */
export function canvasLayerRows(doc: DesignDoc): { id: string; label: string; hidden: boolean; lock: boolean; group?: string; named?: string }[] {
  const out: { id: string; label: string; hidden: boolean; lock: boolean; group?: string; named?: string }[] = [];
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) {
    if (!w.frame) continue;
    const words = String(w.content?.text ?? w.content?.label ?? "").replace(/<[^>]+>/g, "").trim();
    const name = w.label || (WIDGETS[w.type]?.label ?? w.type) + (words ? `: ${words.slice(0, 24)}` : "");
    out.push({ id: w.id, label: name, hidden: !!w.frame.hidden, lock: !!w.frame.lock, group: w.frame.group, ...(w.label ? { named: w.label } : {}) });
  }
  return out.reverse();
}

/**
 * Media Studio's Download settings (approved mockup, 16 Nov 2026: Page
 * settings > Download settings): the PNG see-through and at 1x, 2x, 4x or a
 * width; the SVG and the sign shop's PDF with the words as shapes. Absent (the
 * other canvas studios): the downloads are as they always were.
 */
export interface CanvasDownloadSettings {
  clear: boolean;
  scale: number;
  width?: number;
  /** SVG and PDF: words as their letters' outlines where the logo font is read. */
  outline: boolean;
}

export function useCanvasExports(doc: DesignDoc | null, kit: BrandKit, setMessage: (m: string) => void, allPages?: DesignDoc[], settings?: CanvasDownloadSettings | null, page = 0) {
  return useMemo(() => {
    if (!doc) return null;
    const name = (doc.title || "design").replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "design";
    const print = doc.size && doc.size.unit !== "px";
    // Download settings (This design, Canvas parity 16 Nov 2026), kept with the design's first page.
    const dl = downloadSettingsOf((allPages?.[0] ?? doc));
    const go = async (kind: "png" | "jpg") => {
      try {
        // Media Studio's settings when given (see-through, 1x/2x/4x or a width); else This design's Download settings (Canvas).
        const c = compileCanvas(doc, { kit, withBleed: false, measure: browserMeasure(), transparent: kind === "png" && (settings ? !!settings.clear : !!dl.transparent), now: Date.now() });
        const scale = print ? 300 / 96 : settings ? (settings.width ? settings.width / Math.max(1, c.width) : settings.scale) : dl.scale ?? 2;
        const { blob, missing } = await rasterize(c, scale, kind === "png" ? "image/png" : "image/jpeg", (dl.quality ?? 92) / 100);
        saveBlob(`${name}.${kind}`, blob);
        setMessage(`${kind.toUpperCase()} made at ${Math.round(c.width * scale)} × ${Math.round(c.height * scale)} px${missing.length ? `; ${missing.length} picture(s) could not be read and are left out` : ""}.`);
      } catch (e) {
        setMessage((e as Error).message);
      }
    };
    /**
     * The same files as bytes, for Save to Media Library (2 Nov 2026): PNG and
     * JPG at the download's scale; SVG with its pictures inlined, so the copy
     * in the library never points at a link that expires; PDF as one page of
     * the design's real size holding the print-scale PNG (pdf.ts, our code).
     */
    const file = async (kind: "png" | "jpg" | "pdf" | "svg"): Promise<{ dataUrl: string; filename: string; width: number; height: number; missing: number }> => {
      const c = compileCanvas(doc, { kit, withBleed: false, measure: browserMeasure(), outlineText: kind === "svg" && !!settings?.outline, transparent: kind === "png" && !!settings?.clear, now: Date.now() });
      if (kind === "svg") {
        const { svg, missing } = await inlineImages(c);
        return { dataUrl: `data:image/svg+xml;base64,${svgBase64(svg)}`, filename: name, width: c.width, height: c.height, missing: missing.length };
      }
      const scale = print ? 300 / 96 : 2;
      const { blob, missing } = await rasterize(c, scale, kind === "jpg" ? "image/jpeg" : "image/png");
      const dataUrl = await blobDataUrl(blob);
      if (kind !== "pdf") return { dataUrl, filename: name, width: Math.round(c.width * scale), height: Math.round(c.height * scale), missing: missing.length };
      // CSS pixels are 1/96 in and a PDF point is 1/72 in.
      const pdf = await imagePdfFromPngDataUrl(dataUrl, { widthPt: (c.width * 72) / 96, heightPt: (c.height * 72) / 96, dpi: print ? 300 : 192, label: "" }, doc.title);
      return { dataUrl: `data:application/pdf;base64,${bytesBase64(pdf)}`, filename: name, width: c.width, height: c.height, missing: missing.length };
    };
    return {
      png: () => go("png"),
      jpg: () => go("jpg"),
      // PDF: every page of the design, one sheet each (pages, 11 Nov 2026 port); PNG, JPG and SVG are the page that is open.
      // Pages (Download settings): all, this one, or the ones typed; Print PDF: bleed and crop marks.
      pdf: () => {
        const every = allPages && allPages.length > 1 ? allPages : [doc];
        const list = pagesPicked(dl.pages, every.length, Math.min(page, every.length - 1)).map((i) => every[i]);
        const withBleed = dl.bleed !== false;
        printHtml(canvasPrintHtml(list.map((d) => {
          const c = compileCanvas(d, { kit, measure: browserMeasure(), withBleed, outlineText: !!settings?.outline, now: Date.now() });
          return withBleed && dl.cropMarks && c.box.bleed > 0 ? { ...c, svg: c.svg.replace(/<\/svg>$/, `${cropMarksSvg(c.box.width, c.box.height, c.box.bleed)}</svg>`) } : c;
        }), doc, { bleed: withBleed }));
      },
      svg: () => { const c = compileCanvas(doc, { kit, withBleed: false, measure: browserMeasure(), outlineText: !!settings?.outline, now: Date.now() }); saveBlob(`${name}.svg`, new Blob([c.svg], { type: "image/svg+xml" })); },
      file,
    };
  }, [doc, kit, setMessage, allPages, settings, page]);
}

/**
 * The bottom page strip of a canvas design (pages, 11 Nov 2026 port from the
 * older Creative Studio): each page to open, then Add page, Duplicate, Move
 * left, Move right and Delete for the page that is open. Below the stage, never
 * over it. The rules are design/canvasPages.ts.
 */
export function CanvasPageStrip({ titles, current, max, onOpen, onAdd, onDuplicate, onMove, onDelete, onGrid }: {
  titles: string[];
  current: number;
  max: number;
  onOpen: (i: number) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onMove: (delta: -1 | 1) => void;
  onDelete: () => void;
  /** All pages in a grid (Canvas parity 16 Nov 2026). */
  onGrid?: () => void;
}) {
  const full = titles.length >= max;
  return (
    <div role="group" aria-label="Pages" data-testid="ds-canvas-pages" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 48, display: "flex", alignItems: "center", gap: 6, padding: "0 12px", background: "#fff", borderTop: "1px solid #CBD5E1", overflowX: "auto" }}>
      {titles.map((t, i) => (
        <button key={i} type="button" aria-pressed={i === current} title={t} data-testid={`ds-canvas-page-${i + 1}`} onClick={() => onOpen(i)}
          style={{ ...smallBtn, flex: "none", background: i === current ? "#E0F2FE" : "#fff" }}>{i + 1}</button>
      ))}
      <button type="button" style={{ ...smallBtn, flex: "none" }} disabled={full} title={full ? `A design holds up to ${max} pages.` : "A new, empty page after this one"} data-testid="ds-canvas-page-add" onClick={onAdd}>+ Add page</button>
      <span style={{ flex: 1 }} />
      <span style={{ fontSize: 12, color: "#64748B", flex: "none" }}>Page {current + 1} of {titles.length}</span>
      <button type="button" style={{ ...smallBtn, flex: "none" }} disabled={full} data-testid="ds-canvas-page-duplicate" onClick={onDuplicate}>Duplicate</button>
      <button type="button" style={{ ...smallBtn, flex: "none" }} disabled={current <= 0} data-testid="ds-canvas-page-left" onClick={() => onMove(-1)}>Move left</button>
      <button type="button" style={{ ...smallBtn, flex: "none" }} disabled={current >= titles.length - 1} data-testid="ds-canvas-page-right" onClick={() => onMove(1)}>Move right</button>
      <button type="button" style={{ ...smallBtn, flex: "none", color: "#B91C1C" }} disabled={titles.length <= 1} data-testid="ds-canvas-page-delete" onClick={onDelete}>Delete page</button>
      {onGrid && <button type="button" style={{ ...smallBtn, flex: "none" }} title="Every page at once" data-testid="ds-canvas-page-grid" onClick={onGrid}>Grid</button>}
    </div>
  );
}

export function LogoVersionsPanel({ doc, kit, onSetBusinessLogo, onSaveIcon, onSaveAll, accent = productColor("arion") }: {
  /** The studio's product color for "Set as business logo" (walk 11 Nov 2026 step 1.6). */
  accent?: string;
  doc: DesignDoc;
  kit: BrandKit;
  onSetBusinessLogo?: (svg: string, version: LogoSet["version"]) => Promise<void>;
  onSaveIcon?: (svg: string) => Promise<void>;
  /** Save all to Brand kit (approved Media Studio mockup, 16 Nov 2026): every version, the colors and the fonts in one step. */
  onSaveAll?: (sets: LogoSet[]) => void;
}) {
  const fontsLoaded = useFontsLoaded();
  const sets = useMemo(() => logoVersions(doc, kit, browserMeasure()), [doc, kit, fontsLoaded]);
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const LABEL = VERSION_LABEL;
  const thumb = (c: CompiledCanvas) => `data:image/svg+xml;base64,${svgBase64(c.svg)}`;
  // A one-color version is shown on a ground it can be seen on: the white one on gray, the black one on the checks.
  const ground = (v: LogoSet["version"]) => (v === "dark" ? "#111" : v === "white" ? "#3a3f4a" : "repeating-conic-gradient(#f1f5f9 0 25%, #fff 0 50%) 0 0/16px 16px");
  return (
    <div data-testid="logo-versions" style={{ display: "grid", gap: 10 }}>
      <div style={{ fontSize: 12, color: "#475569" }}>Every version is drawn from your one design, as vector (SVG).</div>
      {sets.map((s) => (
        <div key={s.version} data-testid={`logo-version-${s.version}`} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 8, display: "grid", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 12 }}>{LABEL[s.version]}</strong>
            <span style={{ fontSize: 11, color: "#64748B" }}>{s.compiled.width} × {s.compiled.height}</span>
          </div>
          <img alt={`${LABEL[s.version]} logo`} src={thumb(s.compiled)} style={{ width: "100%", maxHeight: 110, objectFit: "contain", background: ground(s.version), borderRadius: 6 }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" style={smallBtn} onClick={() => saveBlob(`logo-${s.version}.svg`, new Blob([versionSvg(s, kit).svg], { type: "image/svg+xml" }))}>SVG</button>
            <button type="button" style={smallBtn} onClick={async () => { const { blob } = await rasterize(s.compiled, 2, "image/png"); saveBlob(`logo-${s.version}.png`, blob); }}>PNG</button>
            {onSetBusinessLogo && (s.version === "primary" || s.version === "horizontal") && (
              <button type="button" style={{ ...smallBtn, background: accent, color: textOnColor(accent), border: "none", fontWeight: 700 }} disabled={!!busy}
                onClick={async () => { setBusy(s.version); setSaid(null); try { await onSetBusinessLogo(s.compiled.svg, s.version); setSaid(`The ${LABEL[s.version].toLowerCase()} logo is now your business logo: the website header, invoices, proposals and emails use it.`); } catch (e) { setSaid(apiErrorMessage(e)); } finally { setBusy(null); } }}>
                {busy === s.version ? "Saving…" : "Set as business logo"}
              </button>
            )}
            {onSaveIcon && s.version === "icon" && (
              <button type="button" style={smallBtn} onClick={async () => { setSaid(null); try { await onSaveIcon(s.compiled.svg); setSaid("The icon is in your library."); } catch (e) { setSaid(apiErrorMessage(e)); } }}>Save icon to my library</button>
            )}
          </div>
        </div>
      ))}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} data-testid="logo-packs">
        <button type="button" style={smallBtn} data-testid="logo-zip" onClick={() => { void downloadVersionsZip(doc, kit, sets).catch((e) => setSaid(apiErrorMessage(e))); }}>Download every version (zip)</button>
        <button type="button" style={smallBtn} data-testid="logo-icon-pack" onClick={() => { void downloadIconPack(doc, kit, sets).catch((e) => setSaid(apiErrorMessage(e))); }}>Download the website icon pack (zip)</button>
      </div>
      <span style={{ fontSize: 11, color: "#64748B" }}>The icon pack has favicon.ico, the sizes phones and browsers ask for, and a read-me that says where they go. The versions zip also has a one-page brand sheet: the logo, its colors and its fonts.</span>
      {onSaveAll && (
        <>
          <button type="button" data-testid="logo-save-all" style={{ ...smallBtn, justifySelf: "start", background: accent, color: textOnColor(accent), border: "none", fontWeight: 700 }} onClick={() => onSaveAll(sets)}>Save all to Brand kit</button>
          <span style={{ fontSize: 11, color: "#64748B" }}>Saves every version, the colors and the fonts in one step; changing brand colors or fonts asks you first.</span>
        </>
      )}
      {said && <p role="status" style={{ fontSize: 12, margin: 0 }}>{said}</p>}
    </div>
  );
}
