/**
 * design/ui/CanvasParts.tsx — the canvas modes' stage, frame fields, exports
 * and the logo's versions panel. The stage shows the engine's SVG (the same
 * bytes the exports use) and lets the author drag a widget to move it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { BrandKit } from "../../lib/brandKit";
import { canvasPrintHtml, compileCanvas, type CompiledCanvas } from "../canvas";
import { logoVersions, type LogoSet } from "../logo";
import type { DesignDoc, Frame, WidgetNode } from "../schema";
import { alignToPage, HANDLES, resizeFrame, rotateTo, snapFrame, type Arrange, type Guides, type Handle, type PageAlign } from "../canvasTools";
import { printHtml, rasterize, saveBlob, svgBase64 } from "./exporters";
import { field, label, smallBtn } from "./SlotEditors";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

export function CanvasStage({ doc, kit, selected, onSelect, onMove, box, onKey, onContext, onText, onFrame }: {
  doc: DesignDoc;
  kit: BrandKit;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onMove: (id: string, dx: number, dy: number) => void;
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
  const [draft, setDraft] = useState<{ id: string; f: Frame; guides: Guides } | null>(null);
  const [editing, setEditing] = useState<{ id: string; value: string; f: Frame } | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const compiled = useMemo(() => compileCanvas(doc, { kit, annotate: true }), [doc, kit]);
  const scale = Math.min(1, (box.w - 40) / compiled.width, (box.h - 40) / compiled.height);
  const html = useMemo(() => `<!doctype html><html><head><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}[data-ds-id]{cursor:move}</style></head><body>${compiled.svg}</body></html>`, [compiled]);
  const drag = useRef<{ id: string; x: number; y: number; el: SVGGElement; base: string } | null>(null);

  const paint = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.querySelectorAll("[data-ds-sel]").forEach((el) => { el.removeAttribute("data-ds-sel"); (el as SVGElement).setAttribute("stroke", "none"); });
    if (!selected) return;
    const hit = d.querySelector(`[data-ds-id="${CSS.escape(selected)}"] > rect`);
    if (hit) { hit.setAttribute("data-ds-sel", "1"); hit.setAttribute("stroke", "#38BDF8"); hit.setAttribute("stroke-width", String(3 / scale)); hit.setAttribute("stroke-dasharray", `${8 / scale} ${5 / scale}`); }
  };
  useEffect(paint);

  const onLoad = () => {
    const d = frame.current?.contentDocument;
    if (!d) return;
    d.addEventListener("keydown", (e) => onKey?.(e));
    // Double-click words: an input over them (parity spec item 14, K15).
    d.addEventListener("dblclick", (e) => {
      const g = (e.target as Element).closest?.("[data-ds-id]");
      const id = g?.getAttribute("data-ds-id");
      const w = id ? canvasWords(doc, id) : null;
      if (id && w && onText) setEditing({ id, value: w.words, f: w.frame });
    });
    d.addEventListener("contextmenu", (e) => {
      if (!onContext) return;
      e.preventDefault();
      const g = (e.target as Element).closest?.("[data-ds-id]");
      const id = g?.getAttribute("data-ds-id") ?? null;
      if (id) onSelect(id);
      const r = frame.current?.getBoundingClientRect();
      const sc = Number(frame.current?.getAttribute("data-scale") ?? 1) || 1;
      onContext(id, (r?.left ?? 0) + e.clientX * sc, (r?.top ?? 0) + e.clientY * sc);
    });
    d.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      const g = (e.target as Element).closest?.("[data-ds-id]") as SVGGElement | null;
      if (!g) { onSelect(null); return; }
      const id = g.getAttribute("data-ds-id")!;
      onSelect(id);
      drag.current = { id, x: e.clientX, y: e.clientY, el: g, base: g.getAttribute("transform") || "" };
      e.preventDefault();
    });
    d.addEventListener("mousemove", (e) => {
      const g = drag.current;
      if (!g) return;
      // Moving snaps to the page's edges and middle and to the other elements (a guide line shows it).
      const f0 = frameOf(doc, g.id);
      if (!f0) return;
      const raw = { ...f0, x: f0.x + (e.clientX - g.x), y: f0.y + (e.clientY - g.y) };
      const s = e.altKey ? { frame: raw, guides: { x: [], y: [] } } : snapFrame(raw, compiled.box, othersOf(doc, g.id), 6 / Math.max(0.2, scale));
      g.el.setAttribute("transform", `translate(${s.frame.x - f0.x} ${s.frame.y - f0.y}) ${g.base}`);
      setDraft({ id: g.id, f: s.frame, guides: s.guides });
    });
    d.addEventListener("mouseup", (e) => {
      const g = drag.current;
      drag.current = null;
      setDraft(null);
      if (!g) return;
      const f0 = frameOf(doc, g.id);
      const raw = f0 ? { ...f0, x: f0.x + (e.clientX - g.x), y: f0.y + (e.clientY - g.y) } : null;
      const s = raw && !e.altKey ? snapFrame(raw, compiled.box, othersOf(doc, g.id), 6 / Math.max(0.2, scale)).frame : raw;
      if (f0 && s && Math.abs(s.x - f0.x) + Math.abs(s.y - f0.y) >= 1) onMove(g.id, s.x - f0.x, s.y - f0.y);
    });
    paint();
  };

  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "repeating-conic-gradient(#e2e8f0 0 25%, #f1f5f9 0 50%) 0 0/24px 24px" }}>
      <div style={{ width: compiled.width * scale, height: compiled.height * scale, boxShadow: "0 6px 30px rgba(0,0,0,.18)" }}>
        <iframe ref={frame} title="Design" sandbox="allow-same-origin" srcDoc={html} onLoad={onLoad} data-scale={scale.toFixed(3)}
          style={{ border: 0, width: compiled.width, height: compiled.height, transform: `scale(${scale})`, transformOrigin: "0 0", display: "block" }} />
      </div>
      {selected && !editing && onFrame && (() => {
        const f = draft?.id === selected ? draft.f : frameOf(doc, selected);
        if (!f) return null;
        const off = (compiled.width - compiled.box.width) / 2;
        const offY = (compiled.height - compiled.box.height) / 2;
        const left0 = `calc(50% - ${(compiled.width * scale) / 2}px)`;
        const top0 = `calc(50% - ${(compiled.height * scale) / 2}px)`;
        const L = (f.x + off) * scale, T = (f.y + offY) * scale, Wd = f.w * scale, Ht = f.h * scale;
        const lock = !!f.ratioLock;
        /** A handle drag, in screen pixels turned into canvas pixels. */
        const start = (mode: Handle | "rotate") => (e: React.PointerEvent) => {
          e.preventDefault(); e.stopPropagation();
          const f0 = frameOf(doc, selected);
          if (!f0) return;
          const sx = e.clientX, sy = e.clientY;
          const box = (e.currentTarget as HTMLElement).closest("[data-testid=ds-canvas-handles]")!.getBoundingClientRect();
          const toCanvas = (cx: number, cy: number) => ({ x: (cx - box.left) / scale - off, y: (cy - box.top) / scale - offY });
          let last: Frame = f0;
          const move = (ev: PointerEvent) => {
            if (mode === "rotate") { const p = toCanvas(ev.clientX, ev.clientY); last = { ...f0, rotate: rotateTo(f0, p.x, p.y, ev.shiftKey) }; setDraft({ id: selected, f: last, guides: { x: [], y: [] } }); return; }
            const r = resizeFrame(f0, mode, (ev.clientX - sx) / scale, (ev.clientY - sy) / scale, lock || ev.shiftKey);
            last = r;
            setDraft({ id: selected, f: r, guides: { x: [], y: [] } });
          };
          const up = () => {
            window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
            setDraft(null);
            if (mode === "rotate") { if (last.rotate !== f0.rotate) onFrame(selected, { rotate: last.rotate }); }
            else if (last.w !== f0.w || last.h !== f0.h || last.x !== f0.x || last.y !== f0.y) onFrame(selected, { x: last.x, y: last.y, w: last.w, h: last.h });
          };
          window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
        };
        const pos: Record<Handle, [number, number]> = { nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5] };
        const cursor: Record<Handle, string> = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize" };
        return (
          <div aria-hidden="true" data-testid="ds-canvas-handles" style={{ position: "absolute", left: left0, top: top0, width: compiled.width * scale, height: compiled.height * scale, pointerEvents: "none", zIndex: 4 }}>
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
          style={{ position: "absolute", left: `calc(50% - ${(compiled.width * scale) / 2}px + ${(editing.f.x + (compiled.width - compiled.box.width) / 2) * scale}px)`, top: `calc(50% - ${(compiled.height * scale) / 2}px + ${(editing.f.y + (compiled.height - compiled.box.height) / 2) * scale}px)`, width: Math.max(120, editing.f.w * scale), minHeight: Math.max(36, editing.f.h * scale), font: "16px Inter, system-ui, sans-serif", padding: 6, border: "2px solid #38BDF8", borderRadius: 4, background: "rgba(255,255,255,.96)", zIndex: 5, resize: "both" }} />
      )}
      {compiled.box.bleed > 0 && <span style={{ position: "absolute", bottom: 8, left: 12, fontSize: 11, color: "#475569" }}>Includes {compiled.box.bleed}px bleed on each side; keep words inside the trim.</span>}
    </div>
  );
}

/** A widget's frame on the canvas, by id. */
function frameOf(doc: DesignDoc, id: string): Frame | null {
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) if (w.id === id && w.frame) return w.frame;
  return null;
}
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
export function FrameFields({ w, onFrame, page, onArrange }: { w: WidgetNode; onFrame: (patch: Partial<Frame>) => void; page?: { width: number; height: number }; onArrange?: (how: Arrange) => void }) {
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

export function useCanvasExports(doc: DesignDoc | null, kit: BrandKit, setMessage: (m: string) => void) {
  return useMemo(() => {
    if (!doc) return null;
    const name = (doc.title || "design").replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "design";
    const print = doc.size && doc.size.unit !== "px";
    const go = async (kind: "png" | "jpg") => {
      try {
        const c = compileCanvas(doc, { kit, withBleed: false });
        const scale = print ? 300 / 96 : 2;
        const { blob, missing } = await rasterize(c, scale, kind === "png" ? "image/png" : "image/jpeg");
        saveBlob(`${name}.${kind}`, blob);
        setMessage(`${kind.toUpperCase()} made at ${Math.round(c.width * scale)} × ${Math.round(c.height * scale)} px${missing.length ? `; ${missing.length} picture(s) could not be read and are left out` : ""}.`);
      } catch (e) {
        setMessage((e as Error).message);
      }
    };
    return {
      png: () => go("png"),
      jpg: () => go("jpg"),
      pdf: () => { const c = compileCanvas(doc, { kit }); printHtml(canvasPrintHtml(c, doc)); },
      svg: () => { const c = compileCanvas(doc, { kit, withBleed: false }); saveBlob(`${name}.svg`, new Blob([c.svg], { type: "image/svg+xml" })); },
    };
  }, [doc, kit, setMessage]);
}

export function LogoVersionsPanel({ doc, kit, onSetBusinessLogo, onSaveIcon }: {
  doc: DesignDoc;
  kit: BrandKit;
  onSetBusinessLogo?: (svg: string, version: LogoSet["version"]) => Promise<void>;
  onSaveIcon?: (svg: string) => Promise<void>;
}) {
  const sets = useMemo(() => logoVersions(doc, kit), [doc, kit]);
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const LABEL: Record<string, string> = { primary: "Primary", horizontal: "Horizontal", icon: "Icon", light: "On light", dark: "On dark" };
  const thumb = (c: CompiledCanvas) => `data:image/svg+xml;base64,${svgBase64(c.svg)}`;
  return (
    <div data-testid="logo-versions" style={{ display: "grid", gap: 10 }}>
      <div style={{ fontSize: 12, color: "#475569" }}>Every version is drawn from your one design, as vector (SVG).</div>
      {sets.map((s) => (
        <div key={s.version} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 8, display: "grid", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 12 }}>{LABEL[s.version]}</strong>
            <span style={{ fontSize: 11, color: "#64748B" }}>{s.compiled.width} × {s.compiled.height}</span>
          </div>
          <img alt={`${LABEL[s.version]} logo`} src={thumb(s.compiled)} style={{ width: "100%", maxHeight: 110, objectFit: "contain", background: s.version === "dark" ? "#111" : "repeating-conic-gradient(#f1f5f9 0 25%, #fff 0 50%) 0 0/16px 16px", borderRadius: 6 }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" style={smallBtn} onClick={() => saveBlob(`logo-${s.version}.svg`, new Blob([s.compiled.svg], { type: "image/svg+xml" }))}>SVG</button>
            <button type="button" style={smallBtn} onClick={async () => { const { blob } = await rasterize(s.compiled, 2, "image/png"); saveBlob(`logo-${s.version}.png`, blob); }}>PNG</button>
            {onSetBusinessLogo && (s.version === "primary" || s.version === "horizontal") && (
              <button type="button" style={{ ...smallBtn, background: "#FEC82C", border: "none", fontWeight: 700 }} disabled={!!busy}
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
      {said && <p role="status" style={{ fontSize: 12, margin: 0 }}>{said}</p>}
    </div>
  );
}
