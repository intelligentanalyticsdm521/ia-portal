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
import { printHtml, rasterize, saveBlob, svgBase64 } from "./exporters";
import { field, label, smallBtn } from "./SlotEditors";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

export function CanvasStage({ doc, kit, selected, onSelect, onMove, box, onKey, onContext, onText }: {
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
}) {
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
      const dx = (e.clientX - g.x) / 1, dy = (e.clientY - g.y) / 1;
      g.el.setAttribute("transform", `translate(${dx} ${dy}) ${g.base}`);
    });
    d.addEventListener("mouseup", (e) => {
      const g = drag.current;
      drag.current = null;
      if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (Math.abs(dx) + Math.abs(dy) >= 2) onMove(g.id, dx, dy);
    });
    paint();
  };

  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "repeating-conic-gradient(#e2e8f0 0 25%, #f1f5f9 0 50%) 0 0/24px 24px" }}>
      <div style={{ width: compiled.width * scale, height: compiled.height * scale, boxShadow: "0 6px 30px rgba(0,0,0,.18)" }}>
        <iframe ref={frame} title="Design" sandbox="allow-same-origin" srcDoc={html} onLoad={onLoad} data-scale={scale.toFixed(3)}
          style={{ border: 0, width: compiled.width, height: compiled.height, transform: `scale(${scale})`, transformOrigin: "0 0", display: "block" }} />
      </div>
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

export function FrameFields({ w, onFrame }: { w: WidgetNode; onFrame: (patch: Partial<Frame>) => void }) {
  const f = w.frame ?? { x: 0, y: 0, w: 200, h: 100 };
  const num = (k: keyof Frame, l: string, step = 1) => (
    <label style={label}>{l}<input type="number" step={step} style={field} value={Number(f[k] ?? (k === "opacity" ? 1 : 0))} onChange={(e) => onFrame({ [k]: Number(e.target.value) } as Partial<Frame>)} /></label>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {num("x", "Left")}{num("y", "Top")}{num("w", "Width")}{num("h", "Height")}{num("rotate", "Turn (°)")}{num("opacity", "Opacity (0–1)", 0.05)}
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
