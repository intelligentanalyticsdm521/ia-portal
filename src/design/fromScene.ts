/**
 * design/fromScene.ts — a Canvas Studio design or template from the old
 * editor (builder/adapters/mybrand, the layered scene) as a Design Builder
 * canvas design (parity spec, "retire the old editor", 1 Nov 2026).
 *
 * Text, pictures, rectangles, circles, lines and icons come across with their
 * place, size, turn, transparency, lock, group and hidden state; colors stay
 * as they were. What the new canvas does not draw yet (charts, pages after
 * the first, curved text, text effects and outlines, picture masks, filters
 * and frames, gradients and patterns, flips) is left out and listed, so the
 * screen can say so. Pure: no DOM, no random.
 */
import type { CanvasDoc, Layer, ShapeLayer, TextLayer } from "../builder/adapters/mybrand/scene";
import { ICON_PATHS } from "../builder/adapters/mybrand/scene";
import { DEFAULT_THEME, type DesignDoc, type DesignSite, type Frame, type StyleProps, type WidgetNode } from "./schema";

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
  return f;
}

/** Convert an old scene (a template's or a design's canvas) to a Design Builder canvas site. */
export function sceneToSite(scene: CanvasDoc | null | undefined, o: { id: string; title: string; business: string }): SceneConversion {
  const left = new Set<string>();
  const width = Math.max(16, Math.round(n(scene?.width, 1080)));
  const height = Math.max(16, Math.round(n(scene?.height, 1080)));
  const widgets: WidgetNode[] = [];
  let i = 0;
  const id = (p: string) => `${p}-${++i}`;
  for (const l of scene?.layers ?? []) {
    if (l.flipH || l.flipV) left.add("flipped pieces (they come across unflipped)");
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
      if (t.curve && Math.abs(t.curve) >= 1) left.add("curved text (it comes across straight)");
      if (t.effect || t.outline || t.shadow) left.add("text effects, outlines and shadows");
      if (t.italic || t.underline || t.strike) left.add("italic, underlined and struck-through words");
      const words = String(t.content ?? "");
      const big = size >= 34;
      widgets.push(big
        ? { id: id("heading"), type: "heading", content: { text: words.replace(/\s*\n\s*/g, " ") }, options: { level: size >= 60 ? "h1" : "h2" }, style: { base: st }, frame: frameOf(l) }
        : { id: id("text"), type: "text", content: { body: words.split(/\n+/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`).join("") }, style: { base: st }, frame: frameOf(l) });
      continue;
    }
    if (l.kind === "image") {
      const src = typeof l.src === "string" && l.src ? l.src : "";
      if (l.mask) left.add("picture shapes (masks) and frames");
      if (l.filters && Object.keys(l.filters).length) left.add("picture adjustments (brightness, contrast...)");
      const img = src ? { src, alt: "", ...(l.asset_id ? { assetId: String(l.asset_id) } : {}) } : null;
      if (!img) left.add("empty picture frames (add the picture again)");
      const st: StyleProps = {};
      if (n(l.radius)) st.radius = n(l.radius);
      widgets.push({ id: id("image"), type: "image", content: img ? { image: img } : {}, options: { fit: "cover" }, ...(Object.keys(st).length ? { style: { base: st } } : {}), frame: frameOf(l) });
      continue;
    }
    if (l.kind === "shape") {
      const s = l as ShapeLayer;
      if (s.gradient || s.pattern) left.add("gradient and pattern fills (they come across in one color)");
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
      widgets.push({ id: id("shape"), type: "shape", content: {}, options, frame: frameOf(l) });
      continue;
    }
    left.add("charts");
  }
  if ((scene?.pages ?? []).length) left.add("pages after the first (the new canvas has one page)");
  if (scene?.background_gradient) left.add("a gradient background (it comes across in one color)");
  const bg = color(scene?.background_color) ?? "@bg";
  const doc: DesignDoc = {
    schema: "ia-design", version: 1, mode: "designhub", id: "design", title: o.title || "Design",
    size: { name: "custom", width, height, unit: "px" },
    theme: { ...DEFAULT_THEME, preset: "classic" },
    sections: [{ id: "canvas", style: { base: { background: bg } }, columns: [{ id: "canvas-c1", widgets }] }],
  };
  const site: DesignSite = { schema: "ia-design-site", version: 1, id: o.id.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 60) || "design", name: o.business, theme: doc.theme, header: [], footer: [], pages: [doc] };
  return { site, leftOut: [...left] };
}

/**
 * What the old editor did that the new Design Builder canvas does not do yet
 * (shown to Brandon with the retire switch; kept in one place for the test).
 */
export const OLD_EDITOR_ONLY: string[] = [
  "Designs saved to the account: the old editor saved each design on the business's account (any computer); the new canvas keeps work in this browser.",
  "More than one page in a design (business card front and back, slides).",
  "Charts (bar, donut, line) with their numbers.",
  "Curved text, text effects (lift, hollow, echo, splice, neon), outlines and shadows; italic, underline and strike on the canvas.",
  "Picture masks and frames (circle, arch, slants), picture adjustments, Remove background.",
  "Gradient and pattern fills, a gradient page background.",
  "Flip horizontal and vertical.",
  "Smart Resize to another platform size, and Brand Sync and Fix contrast.",
  "Export to the Media Library and the server-made PNG and PDF with the brand fonts embedded.",
];
