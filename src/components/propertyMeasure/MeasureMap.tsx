/**
 * components/propertyMeasure/MeasureMap.tsx — the property from above, with the
 * shapes on it (Measure the property, SPARK Sales Authority; 22 Oct 2026).
 *
 * Tiles (Mapbox satellite with a public token, else OpenStreetMap's map) and an
 * SVG on top. No map library: drag to pan, the wheel or the +/− buttons to
 * zoom, click a shape to pick it, drag its corners to adjust it, drag a small
 * middle dot to add a corner, double-click a corner to take it out. In a draw
 * mode each click adds a point; double-click (or Finish) ends the shape.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from "react";
import { Minus, Plus } from "lucide-react";
import type { Geometry, LngLat, MeasuredShape } from "../../lib/propertyMeasure/geometry";
import { measureGeometry, measureWords, ringCentroid } from "../../lib/propertyMeasure/geometry";
import { TILE, maxZoom, project, tileUrl, tilesFor, unproject, type TileSource } from "../../lib/propertyMeasure/mercator";

export const KIND_COLOURS: Record<string, string> = {
  parking: "#F59E0B", sidewalk: "#22D3EE", lawn: "#22C55E", roof: "#A855F7", driveway: "#F97316",
  parcel: "#FFFFFF", other: "#E11D48",
};
export const colourOf = (kind: string) => KIND_COLOURS[kind] || KIND_COLOURS.other;

export type DrawMode = "none" | "polygon" | "line";

interface Props {
  tiles: TileSource;
  center: LngLat;
  zoom: number;
  shapes: MeasuredShape[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChangeGeometry: (id: string, g: Geometry) => void;
  drawMode: DrawMode;
  onDrawn: (g: Geometry) => void;
  onCancelDraw: () => void;
  /** The view, reported up so the exhibit is drawn at the same place. */
  onView?: (v: { center: LngLat; zoom: number; width: number; height: number }) => void;
  /** A tile finished loading ("z/x/y"): Property Maps counts what the map servers send (lib/propertyMeasure/tileCounter.ts). */
  onTileLoad?: (key: string) => void;
  height?: number;
}

type Drag =
  | { kind: "pan"; sx: number; sy: number; cx: number; cy: number; moved: boolean }
  | { kind: "vertex"; id: string; index: number }
  | null;

/** The editable corners of a geometry (a ring without its closing point). */
function cornersOf(g: Geometry): LngLat[] {
  if (g.type === "LineString") return g.coordinates;
  const r = g.coordinates[0] || [];
  return r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r;
}
/** Corners back into a geometry of the same type (holes are kept as they were). */
function withCorners(g: Geometry, pts: LngLat[]): Geometry {
  if (g.type === "LineString") return { type: "LineString", coordinates: pts };
  return { type: "Polygon", coordinates: [[...pts, pts[0]], ...g.coordinates.slice(1)] };
}

export function MeasureMap(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: p.height || 460 });
  const [zoom, setZoom] = useState(p.zoom);
  const [center, setCenter] = useState<[number, number]>(() => project(p.center, p.zoom));
  // The handlers read the drag from a ref, never from a render's copy of the state, so a
  // pointerdown and pointerup that land before React re-renders still see each other.
  const [drag, setDragState] = useState<Drag>(null);
  const dragRef = useRef<Drag>(null);
  const setDrag = (d: Drag) => { dragRef.current = d; setDragState(d); };
  const [draft, setDraft] = useState<LngLat[]>([]);
  const [hover, setHover] = useState<LngLat | null>(null);

  // A new place (or a "fit" from the dialog) moves the view.
  useEffect(() => { setZoom(p.zoom); setCenter(project(p.center, p.zoom)); }, [p.center[0], p.center[1], p.zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (p.drawMode === "none") setDraft([]); }, [p.drawMode]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 800, h: el.clientHeight || p.height || 460 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.height]);

  const left = center[0] - size.w / 2;
  const top = center[1] - size.h / 2;
  useEffect(() => {
    p.onView?.({ center: unproject(center, zoom), zoom, width: size.w, height: size.h });
  }, [center[0], center[1], zoom, size.w, size.h]); // eslint-disable-line react-hooks/exhaustive-deps

  const toScreen = useCallback((pt: LngLat): [number, number] => {
    const [x, y] = project(pt, zoom);
    return [x - left, y - top];
  }, [zoom, left, top]);
  const toLngLat = useCallback((sx: number, sy: number): LngLat => unproject([sx + left, sy + top], zoom), [left, top, zoom]);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as [number, number];
  };

  const zoomTo = (z: number, at?: [number, number]) => {
    const nz = Math.max(3, Math.min(maxZoom(p.tiles), z));
    if (nz === zoom) return;
    const anchor = at ?? [size.w / 2, size.h / 2];
    const ll = toLngLat(anchor[0], anchor[1]);
    const [ax, ay] = project(ll, nz);
    setCenter([ax - anchor[0] + size.w / 2, ay - anchor[1] + size.h / 2]);
    setZoom(nz);
  };

  const finishDraft = useCallback(() => {
    if (p.drawMode === "polygon" && draft.length >= 3) p.onDrawn({ type: "Polygon", coordinates: [[...draft, draft[0]]] });
    else if (p.drawMode === "line" && draft.length >= 2) p.onDrawn({ type: "LineString", coordinates: draft });
    setDraft([]);
  }, [draft, p]);

  // Esc stops the drawing and ONLY the drawing: heard first (capture) and kept
  // from the box around the map, whose own Esc closed the whole box and threw
  // the review away (D-PROPERTY-MAPS-ESC-CLOSES-BOX, found clicking 19 Nov 2026).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (p.drawMode === "none") return;
      if (e.key === "Escape") { e.stopPropagation(); setDraft([]); p.onCancelDraw(); }
      if (e.key === "Enter") finishDraft();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [p, finishDraft]);

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    setDrag({ kind: "pan", sx: e.clientX, sy: e.clientY, cx: center[0], cy: center[1], moved: false });
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const [sx, sy] = local(e);
    if (p.drawMode !== "none") setHover(toLngLat(sx, sy));
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === "pan") {
      const dx = e.clientX - drag.sx; const dy = e.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      setDrag({ ...drag, moved: true });
      setCenter([drag.cx - dx, drag.cy - dy]);
    } else if (drag.kind === "vertex") {
      const shape = p.shapes.find((s) => s.id === drag.id);
      if (!shape) return;
      const pts = [...cornersOf(shape.geometry)];
      pts[drag.index] = toLngLat(sx, sy);
      p.onChangeGeometry(shape.id, withCorners(shape.geometry, pts));
    }
  };
  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    setDrag(null);
    if (d?.kind === "pan" && !d.moved) {
      // A click, not a drag: add a point when drawing, else clear the pick.
      const [sx, sy] = local(e);
      // The two clicks of a double-click land on one spot: a point within 3 px of the last is the same point.
      if (p.drawMode !== "none") setDraft((prev) => {
        const last = prev[prev.length - 1];
        if (last) { const [lx, ly] = toScreen(last); if (Math.abs(lx - sx) + Math.abs(ly - sy) < 3) return prev; }
        return [...prev, toLngLat(sx, sy)];
      });
      else p.onSelect(null);
    }
  };
  const onWheel = (e: RWheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    zoomTo(zoom + (e.deltaY < 0 ? 1 : -1), local(e));
  };

  const tiles = useMemo(() => tilesFor(left, top, size.w, size.h, zoom), [left, top, size.w, size.h, zoom]);
  const selected = p.shapes.find((s) => s.id === p.selectedId) || null;
  const pathOf = (g: Geometry) => {
    if (g.type === "LineString") return g.coordinates.map((pt, i) => `${i ? "L" : "M"}${toScreen(pt).join(",")}`).join(" ");
    return g.coordinates.map((ring) => ring.map((pt, i) => `${i ? "L" : "M"}${toScreen(pt).join(",")}`).join(" ") + " Z").join(" ");
  };

  return (
    <div ref={box} data-measure-map data-zoom={zoom}
      style={{ position: "relative", width: "100%", height: p.height || 460, overflow: "hidden", background: "#1f2937", borderRadius: 8, cursor: p.drawMode !== "none" ? "crosshair" : drag?.kind === "pan" && drag.moved ? "grabbing" : "grab", touchAction: "none", userSelect: "none" }}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onWheel={onWheel}
      onDoubleClick={(e) => { if (p.drawMode !== "none") { e.preventDefault(); finishDraft(); } }}>
      {/* The site sends no Referer (staticwebapp.config.json Referrer-Policy:
          no-referrer), and OpenStreetMap's tile servers answer a browser tile
          request with no Referer with a "403 Access blocked" picture (2 Nov
          2026, Measure the property on production). The tiles alone send our
          origin, as OSM's tile policy asks; every other request keeps no-referrer. */}
      {tiles.map((t) => (
        <img key={`${zoom}/${t.x}/${t.y}`} src={tileUrl(p.tiles, zoom, t.x, t.y)} alt="" draggable={false} referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => p.onTileLoad?.(`${zoom}/${t.x}/${t.y}`)}
          style={{ position: "absolute", left: t.px, top: t.py, width: TILE, height: TILE, pointerEvents: "none" }} />
      ))}
      <svg width={size.w} height={size.h} style={{ position: "absolute", left: 0, top: 0 }}>
        {p.shapes.filter((s) => s.kept !== false || s.id === p.selectedId).map((s) => {
          const c = colourOf(s.kind);
          const isSel = s.id === p.selectedId;
          const isLine = s.geometry.type === "LineString";
          return (
            <path key={s.id} d={pathOf(s.geometry)} data-shape-path={s.id} data-kept={s.kept !== false ? "1" : "0"}
              fill={isLine ? "none" : c} fillOpacity={s.kind === "parcel" ? 0 : isSel ? 0.45 : 0.28} fillRule="evenodd"
              stroke={c} strokeWidth={isSel ? 3.5 : isLine ? 4 : 2} strokeDasharray={s.kind === "parcel" ? "8 5" : s.kept === false ? "4 4" : undefined}
              // While drawing, a click on a shape is a point of the new one, not a pick: the lot line
              // covers the lot, and every first click there was swallowed (found clicking it, 22 Oct 2026).
              style={{ cursor: "pointer", pointerEvents: p.drawMode !== "none" ? "none" : undefined }}
              onPointerDown={(e) => { e.stopPropagation(); }}
              onPointerUp={(e) => { e.stopPropagation(); if (p.drawMode === "none") p.onSelect(s.id); }} />
          );
        })}
        {/* Labels on the kept shapes: the name and the measure. */}
        {p.shapes.filter((s) => s.kept !== false && s.kind !== "parcel").map((s) => {
          const mid = s.geometry.type === "Polygon" ? ringCentroid(s.geometry.coordinates[0]) : s.geometry.coordinates[Math.floor(s.geometry.coordinates.length / 2)];
          if (!mid) return null;
          const [x, y] = toScreen(mid);
          if (x < -50 || y < -20 || x > size.w + 50 || y > size.h + 20) return null;
          const m = measureGeometry(s.geometry);
          const words = m.kind === "area" ? `${m.sq_ft.toLocaleString("en-US")} sq ft` : m.kind === "length" ? `${m.linear_ft.toLocaleString("en-US")} ft` : "";
          return (
            <g key={`l-${s.id}`} pointerEvents="none">
              <text x={x} y={y} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={3} paintOrder="stroke">{s.name}</text>
              <text x={x} y={y + 13} textAnchor="middle" fontSize={10} fill="#fff" stroke="#000" strokeWidth={3} paintOrder="stroke">{words}</text>
            </g>
          );
        })}
        {/* The picked shape's corners and the dots between them. */}
        {selected && p.drawMode === "none" && (() => {
          const pts = cornersOf(selected.geometry);
          const closed = selected.geometry.type === "Polygon";
          const mids: Array<{ i: number; at: LngLat }> = [];
          for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
            const a = pts[i]; const b = pts[(i + 1) % pts.length];
            mids.push({ i: i + 1, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
          }
          return (
            <g>
              {mids.map((m) => {
                const [x, y] = toScreen(m.at);
                return (
                  <circle key={`m${m.i}`} cx={x} cy={y} r={4} fill="#fff" fillOpacity={0.7} stroke="#111" strokeWidth={1} data-mid-handle={m.i} style={{ cursor: "copy" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (box.current as HTMLDivElement).setPointerCapture(e.pointerId);
                      const next = [...pts]; next.splice(m.i, 0, m.at);
                      p.onChangeGeometry(selected.id, withCorners(selected.geometry, next));
                      setDrag({ kind: "vertex", id: selected.id, index: m.i });
                    }} />
                );
              })}
              {pts.map((pt, i) => {
                const [x, y] = toScreen(pt);
                return (
                  <circle key={`v${i}`} cx={x} cy={y} r={6} fill={colourOf(selected.kind)} stroke="#fff" strokeWidth={2} data-vertex={i} style={{ cursor: "move" }}
                    onPointerDown={(e) => { e.stopPropagation(); (box.current as HTMLDivElement).setPointerCapture(e.pointerId); setDrag({ kind: "vertex", id: selected.id, index: i }); }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (pts.length <= (closed ? 3 : 2)) return;
                      const next = pts.filter((_, j) => j !== i);
                      p.onChangeGeometry(selected.id, withCorners(selected.geometry, next));
                    }} />
                );
              })}
            </g>
          );
        })()}
        {/* The shape being drawn. */}
        {p.drawMode !== "none" && draft.length > 0 && (() => {
          const pts = hover ? [...draft, hover] : draft;
          const d = pts.map((pt, i) => `${i ? "L" : "M"}${toScreen(pt).join(",")}`).join(" ") + (p.drawMode === "polygon" && pts.length > 2 ? " Z" : "");
          return (
            <g pointerEvents="none">
              <path d={d} fill={p.drawMode === "polygon" ? "#E11D48" : "none"} fillOpacity={0.2} stroke="#E11D48" strokeWidth={3} strokeDasharray="6 4" />
              {draft.map((pt, i) => { const [x, y] = toScreen(pt); return <circle key={i} cx={x} cy={y} r={4} fill="#E11D48" stroke="#fff" />; })}
            </g>
          );
        })()}
      </svg>

      <div style={{ position: "absolute", right: 10, top: 10, display: "flex", flexDirection: "column", gap: 4 }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Zoom in" title="Zoom in" data-zoom-in onClick={() => zoomTo(zoom + 1)} style={zoomBtn}><Plus size={16} /></button>
        <button type="button" aria-label="Zoom out" title="Zoom out" data-zoom-out onClick={() => zoomTo(zoom - 1)} style={zoomBtn}><Minus size={16} /></button>
      </div>
      {p.drawMode !== "none" && (
        <div style={{ position: "absolute", left: 10, top: 10, background: "rgba(17,24,39,0.85)", color: "#fff", fontSize: 12, padding: "6px 10px", borderRadius: 6 }}
          onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} data-draw-hint>
          {p.drawMode === "polygon" ? "Click each corner of the area." : "Click along the line."} Double-click or press Finish to end; Esc to stop.
          {draft.length > 0 && (() => {
            const g: Geometry | null = p.drawMode === "polygon" && draft.length >= 3 ? { type: "Polygon", coordinates: [[...draft, draft[0]]] }
              : p.drawMode === "line" && draft.length >= 2 ? { type: "LineString", coordinates: draft } : null;
            return g ? <span style={{ marginLeft: 8, fontWeight: 700 }}>{measureWords(measureGeometry(g))}</span> : null;
          })()}
          <button type="button" data-finish-draw onClick={finishDraft} style={{ marginLeft: 10, background: "#E11D48", color: "#fff", border: 0, borderRadius: 4, padding: "2px 8px", cursor: "pointer" }}>Finish</button>
        </div>
      )}
      <div style={{ position: "absolute", right: 6, bottom: 4, fontSize: 10, color: "#fff", textShadow: "0 0 3px #000", pointerEvents: "none" }}>{p.tiles.attribution}</div>
    </div>
  );
}

const zoomBtn = { width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" } as const;

export default MeasureMap;
