/**
 * design/fromScene.ts — a Canvas Studio design or template from the old
 * editor (builder/adapters/mybrand, the layered scene) as a Design Builder
 * canvas design (parity spec, "retire the old editor", 1 Nov 2026).
 *
 * Text, pictures, rectangles, circles, lines and icons come across with their
 * place, size, turn, transparency, lock, group and hidden state; colors stay
 * as they were. Since the port of 11 Nov 2026 the old editor's curved text,
 * text effects and outlines, picture masks, adjustments and flips, gradient
 * fills, a gradient page background, charts and every page come across too, and since the
 * Canvas parity build of 16 Nov 2026 pattern fills, italic, underline and strike, and flipped
 * words and shapes as well. What the new canvas does not draw yet is left out and listed, so
 * the screen can say so. Pure: no DOM, no random.
 */
import type { CanvasDoc, Layer, ShapeLayer, TextLayer } from "../builder/adapters/mybrand/scene";
import { ICON_PATHS } from "../builder/adapters/mybrand/scene";
import { DEFAULT_THEME, type DesignDoc, type DesignSite, type Frame, type StyleProps, type WidgetNode } from "./schema";
import { shapeD } from "./shapes";
import { patternOptionsFromScene } from "./patterns";

/** The old gradient directions as CSS angles (h: left to right, v: top to bottom, d1/d2 the diagonals). */
const GRAD_ANGLE: Record<string, number> = { h: 90, v: 180, d1: 135, d2: 45 };

export interface SceneConversion {
  site: DesignSite;
  /** What did not come across, in plain words, once each. */
  leftOut: string[];
}

const COLOR = /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\))$/;
const color = (v: unknown): string | undefined => (typeof v === "string" && COLOR.test(v.trim()) ? v.trim() : undefined);
const n = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

function weightOf(w: unknown): number | undefined {
  const s = String(w ?? "").toLowerCase();
  if (/^\d{3}$/.test(s)) return Number(s);
  return s === "bold" ? 700 : s === "normal" ? 400 : undefined;
}

function frameOf(l: Layer): Frame {
  const f: Frame = { x: Math.round(n(l.x)), y: Math.round(n(l.y)), w: Math.max(4, Math.round(n(l.w, 100))), h: Math.max(4, Math.round(n(l.h, 40))) };
  if (n(l.rotation)) f.rotate = Math.round(n(l.rotation));
  if (typeof l.opacity === "number" && l.opacity < 1) f.opacity = Math.max(0, l.opacity);
  if (l.locked) f.lock = true;
  if (l.groupId) f.group = String(l.groupId).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) || undefined;
  if (l.visible === false) f.hidden = true;
  // Flipped words and shapes (Canvas parity 16 Nov 2026); a picture's flip is its own Flip (options below).
  if (l.kind !== "image" && l.flipH) f.flipH = true;
  if (l.kind !== "image" && l.flipV) f.flipV = true;
  return f;
}

/** Convert an old scene (a template's or a design's canvas) to a Design Builder canvas site. */
export function sceneToSite(scene: CanvasDoc | null | undefined, o: { id: string; title: string; business: string }): SceneConversion {
  const left = new Set<string>();
  const width = Math.max(16, Math.round(n(scene?.width, 1080)));
  const height = Math.max(16, Math.round(n(scene?.height, 1080)));
  let i = 0;
  const id = (p: string) => `${p}-${++i}`;
  // Every page (ported 11 Nov 2026): page one is the scene itself, pages two onward are scene.pages.
  const sources: { layers: Layer[]; background_color?: string | null; background_gradient?: CanvasDoc["background_gradient"] }[] = [
    { layers: scene?.layers ?? [], background_color: scene?.background_color, background_gradient: scene?.background_gradient },
    ...(scene?.pages ?? []).slice(0, 19),
  ];
  const docs: DesignDoc[] = sources.map((src, pi) => {
    const widgets: WidgetNode[] = [];
    for (const l of src.layers ?? []) {
      if (l.kind === "text") {
        const t = l as TextLayer;
        const st: StyleProps = {};
        const size = n(t.size, 32);
        st.fontSize = Math.round(size);
        const c = color(t.color);
        if (c) st.color = c;
        const w = weightOf(t.weight);
        if (w) st.fontWeight = w;
        if (t.align) st.align = t.align;
        if (n(t.lineHeight)) st.lineHeight = n(t.lineHeight);
        if (n(t.letterSpacing)) st.letterSpacing = n(t.letterSpacing);
        if (t.textCase === "upper") st.textTransform = "uppercase";
        if (t.textCase === "lower") st.textTransform = "lowercase";
        if (t.textCase === "title") st.textTransform = "capitalize";
        if (t.font && /^[A-Za-z0-9 ,'"-]{1,80}$/.test(t.font)) st.fontFamily = t.font;
        // Italic, underline and strike (Canvas parity 16 Nov 2026): Style > Typography.
        if (t.italic) st.fontStyle = "italic";
        if (t.underline) st.textDecoration = "underline";
        else if (t.strike) st.textDecoration = "line-through";
        if (t.underline && t.strike) left.add("words both underlined and struck through (the underline comes across)");
        // Curve, effects, outline and shadow (ported 11 Nov 2026): the old bulge is an arc up or down, by how far it bowed.
        const tools: Record<string, string | number | boolean> = {};
        if (t.curve && Math.abs(t.curve) >= 1) { tools.curve = t.curve > 0 ? "up" : "down"; tools.curveAmount = Math.max(5, Math.min(100, Math.round((Math.abs(t.curve) / Math.max(1, n(t.w, 100) / 2)) * 100))); }
        const effect = t.effect ?? (color(t.outline) ? "outline" : t.shadow ? "shadow" : "");
        if (effect) tools.effect = effect;
        const second = color(t.effectColor) ?? (effect === "outline" ? color(t.outline) : undefined);
        if (second) tools.effectColor = second;
        const words = String(t.content ?? "");
        const big = size >= 34;
        widgets.push(big
          ? { id: id("heading"), type: "heading", content: { text: words.replace(/\s*\n\s*/g, " ") }, options: { level: size >= 60 ? "h1" : "h2", ...tools }, style: { base: st }, frame: frameOf(l) }
          : { id: id("text"), type: "text", content: { body: words.split(/\n+/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`).join("") }, ...(Object.keys(tools).length ? { options: tools } : {}), style: { base: st }, frame: frameOf(l) });
        continue;
      }
      if (l.kind === "image") {
        const src = typeof l.src === "string" && l.src ? l.src : "";
        const img = src ? { src, alt: "", ...(l.asset_id ? { assetId: String(l.asset_id) } : {}) } : null;
        if (!img) left.add("empty picture frames (add the picture again)");
        const st: StyleProps = {};
        if (n(l.radius)) st.radius = n(l.radius);
        // Masks, adjustments and flips (ported 11 Nov 2026): Crop to a shape, Adjust, Flip.
        const options: Record<string, string | number | boolean> = { fit: "cover" };
        if (l.mask && l.mask !== "none") {
          if (l.mask === "circle" || l.mask === "rounded" || shapeD(l.mask)) options.cropShape = l.mask;
          else left.add("a picture shape the new set does not have (it comes across as a rectangle)");
        }
        const f = l.filters ?? {};
        if (typeof f.brightness === "number" && f.brightness !== 1) options.brightness = Math.max(-100, Math.min(100, Math.round((f.brightness - 1) * 200)));
        if (f.grayscale) options.saturation = -100;
        else if (typeof f.saturation === "number" && f.saturation !== 1) options.saturation = Math.max(-100, Math.min(100, Math.round((f.saturation - 1) * 100)));
        const tint = color(f.tint);
        if (tint) { options.tint = tint; options.tintAmount = 100; }
        if (l.flipH) options.flipH = true;
        if (l.flipV) options.flipV = true;
        widgets.push({ id: id("image"), type: "image", content: img ? { image: img } : {}, options, ...(Object.keys(st).length ? { style: { base: st } } : {}), frame: frameOf(l) });
        continue;
      }
      if (l.kind === "shape") {
        const s = l as ShapeLayer;
        // Pattern fills (Canvas parity 16 Nov 2026): the Shape's Pattern, over its fill.
        const patternOpts = patternOptionsFromScene(s.pattern);
        if (s.shape === "icon") {
          const path = s.icon ? ICON_PATHS[s.icon] : undefined;
          if (!path) { left.add("an icon the new library does not have"); continue; }
          const st: StyleProps = {};
          const c = color(s.fill);
          if (c) st.color = c;
          widgets.push({ id: id("icon"), type: "icon", content: { icon: { name: s.icon!, svg: `<path d="${path.replace(/"/g, "")}"/>`, viewBox: "0 0 100 100", paint: s.iconWeight === "outline" ? "stroke" : "fill" } }, ...(Object.keys(st).length ? { style: { base: st } } : {}), frame: frameOf(l) });
          continue;
        }
        const kind = s.shape === "ellipse" ? "ellipse" : s.shape === "line" ? "line" : "rect";
        const options: Record<string, string | number | boolean> = { kind, fill: color(s.fill) ?? (kind === "line" ? "@text" : "@action") };
        const stroke = color(s.stroke);
        if (stroke) { options.stroke = stroke; options.strokeWidth = n(s.strokeWidth, 1); }
        if (kind === "line" && n(s.strokeWidth)) options.strokeWidth = n(s.strokeWidth);
        if (kind === "rect" && n(s.radius)) options.radius = n(s.radius);
        // Gradient fills (ported 11 Nov 2026): linear, in the old direction.
        const ga = color(s.gradient?.from), gb = color(s.gradient?.to);
        if (kind !== "line" && ga && gb) { options.fillType = "linear"; options.fill = ga; options.fill2 = gb; options.fillAngle = GRAD_ANGLE[s.gradient!.dir] ?? 90; }
        if (patternOpts) {
          Object.assign(options, patternOpts);
          // The old pattern's paper is the shape's fill under the ink; "none" leaves the old fill (or the gradient).
          const paper = color(s.pattern?.background);
          if (paper && options.fillType !== "linear") options.fill = paper;
        }
        widgets.push({ id: id("shape"), type: "shape", content: {}, options, frame: frameOf(l) });
        continue;
      }
      if (l.kind === "chart") {
        // Charts (ported 11 Nov 2026): bar and line as they were, the donut as a ring, the numbers in the data table.
        const ch = l as Extract<Layer, { kind: "chart" }>;
        const rows = (ch.values ?? []).map((v) => ({ label: String(v.label ?? ""), value: String(Number(v.value) || 0) }));
        const options: Record<string, string | number | boolean> = { kind: ch.chart === "donut" ? "ring" : ch.chart === "line" ? "line" : "bar" };
        if (ch.showValues) options.showValues = true;
        if (ch.valuePrefix) options.prefix = String(ch.valuePrefix);
        if (ch.valueSuffix) options.suffix = String(ch.valueSuffix);
        widgets.push({ id: id("chart"), type: "chart", content: { rows }, options, frame: frameOf(l) });
        continue;
      }
      left.add("pieces the new canvas does not know");
    }
    // A gradient page background (ported 11 Nov 2026): This design > Background.
    const pg = src.background_gradient;
    const pageGradient = pg && color(pg.from) && color(pg.to) ? { from: color(pg.from)!, to: color(pg.to)!, angle: GRAD_ANGLE[String(pg.dir)] ?? 180 } : undefined;
    const bg = color(src.background_color) ?? "@bg";
    const pid = pi === 0 ? "design" : `page-${pi + 1}`;
    return {
      schema: "ia-design", version: 1, mode: "designhub", id: pid, title: pi === 0 ? o.title || "Design" : `Page ${pi + 1}`,
      size: { name: "custom", width, height, unit: "px" },
      theme: { ...DEFAULT_THEME, preset: "classic" },
      sections: [{ id: pi === 0 ? "canvas" : `${pid}-canvas`, style: { base: { background: bg, ...(pageGradient ? { gradient: pageGradient } : {}) } }, columns: [{ id: pi === 0 ? "canvas-c1" : `${pid}-canvas-c1`, widgets }] }],
    } as DesignDoc;
  });
  const site: DesignSite = { schema: "ia-design-site", version: 1, id: o.id.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 60) || "design", name: o.business, theme: docs[0].theme, header: [], footer: [], pages: docs };
  return { site, leftOut: [...left] };
}

/**
 * What the old editor did that the new Design Builder canvas does not do yet
 * (2 Nov 2026, after the account save: designs and templates are kept on the
 * account and Save to Media Library works from the new canvas, so neither is
 * here any more). Shown where the old editor used to open (Canvas Studio),
 * and kept in one place for the test.
 *
 * 11 Nov 2026: the port of the older Creative Studio's tools took off charts,
 * curved text, text effects, outlines and shadows, picture masks and frames,
 * picture adjustments, Remove background, gradient fills and a gradient page
 * background, flipping a picture, and more than one page in a design. What is
 * still missing stays here.
 */
export const OLD_EDITOR_ONLY: string[] = [
  // 16 Nov 2026 (Canvas parity): italic, underline and strike, pattern fills and flipping words and shapes are built, and
  // Smart Resize (This design > Copy into other sizes), Brand Sync (Styles > Your brand) and Fix contrast (Brand checks).
];
