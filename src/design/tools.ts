/**
 * design/tools.ts — the studio TOOLS, each built once and switched on per
 * studio (11 Nov 2026: the port of the older Creative Studio's features into
 * the one Design Studio).
 *
 * A tool is a set of controls in the RIGHT panel (or a widget in the left
 * list) that a widget definition marks with `tool` (design/widgets/types.ts
 * OptionSpec.tool, WidgetDef.tool). The panel shows a control only when its
 * tool is on for the studio that is open; the left list offers a widget only
 * when its tool is on. Nothing is defined a second time for a studio.
 *
 * Where a tool is off, it is off because that studio's output cannot carry it
 * (an email client drops SVG, CSS filters and gradients), never by taste.
 *
 * Pure: no React.
 */
import type { StudioId } from "./studios";

export type ToolId =
  | "shapes-full" | "gradient" | "text-effects" | "curve-text"
  | "image-crop" | "image-flip" | "image-adjust" | "remove-background"
  | "frame" | "photo-grid" | "chart" | "pages"
  | "text-effects-glow" | "logo-tools" | "image-ai-change" | "trace"
  // Canvas parity (16 Nov 2026, the approved Canvas Studio mockup's checklist).
  | "text-shapes" | "image-filters" | "image-style" | "pattern-fill" | "flip-any" | "line" | "graphic" | "table" | "text-combo"
  | "canvas-page" | "drawing" | "template" | "your-designs"
  // Animate (approved Canvas mockup piece 14, 16 Nov 2026).
  | "animate";

export interface ToolDef {
  id: ToolId;
  /** On screen (help, the not-yet list). */
  label: string;
  studios: StudioId[];
}

const WEB: StudioId[] = ["website", "landing"];
const CANVAS: StudioId[] = ["canvas", "media"];

export const TOOLS: Record<ToolId, ToolDef> = {
  "shapes-full": { id: "shapes-full", label: "Shapes: the full set", studios: [...CANVAS, ...WEB, "document"] },
  gradient: { id: "gradient", label: "Gradients (linear and radial)", studios: [...CANVAS, ...WEB, "document"] },
  "text-effects": { id: "text-effects", label: "Text effects", studios: [...CANVAS, ...WEB] },
  // Lift, echo, glitch, neon and background: not on a logo (they do not stay clean shapes; approved Media Studio mockup, 16 Nov 2026).
  "text-effects-glow": { id: "text-effects-glow", label: "Glow and background text effects", studios: ["canvas", ...WEB] },
  "curve-text": { id: "curve-text", label: "Curve text", studios: [...CANVAS, ...WEB] },
  "image-crop": { id: "image-crop", label: "Crop and straighten", studios: [...CANVAS, ...WEB, "document"] },
  "image-flip": { id: "image-flip", label: "Flip", studios: [...CANVAS, ...WEB, "document"] },
  "image-adjust": { id: "image-adjust", label: "Adjust", studios: [...CANVAS, ...WEB, "document"] },
  "remove-background": { id: "remove-background", label: "Remove background", studios: [...CANVAS, ...WEB, "wordpress", "document", "email", "newsletter"] },
  frame: { id: "frame", label: "Frame (a photo inside a shape)", studios: ["canvas", ...WEB] },
  "photo-grid": { id: "photo-grid", label: "Grid (a photo collage)", studios: ["canvas", ...WEB] },
  chart: { id: "chart", label: "Chart", studios: ["canvas", ...WEB, "document"] },
  // More than one page in a design (the bottom page strip). A website's pages are its Pages list, a logo is one piece.
  pages: { id: "pages", label: "More than one page", studios: ["canvas"] },
  // Media Studio's logo tools (approved mockup, 16 Nov 2026): Logo template, layouts, versions, Combine shapes, Outline to shape,
  // Words to shapes, Trace into clean shapes, Change it with AI, small-size preview, guides, the clean vector check.
  "logo-tools": { id: "logo-tools", label: "Logo tools", studios: ["media"] },
  // Image widget > Change it with AI, and Trace into clean shapes (approved Media Studio mockup, 16 Nov 2026). The mockup
  // lists Canvas Studio as able to use both: adding "canvas" here switches them on there, nothing else changes.
  "image-ai-change": { id: "image-ai-change", label: "Change it with AI", studios: ["media"] },
  trace: { id: "trace", label: "Trace into clean shapes", studios: ["media"] },
  // Canvas parity (16 Nov 2026): each drawn by the canvas compiler only, so on in the canvas studios only (the mockup's
  // "Other studios that can use it" column is a later switch, once each studio's compiler draws it).
  "text-shapes": { id: "text-shapes", label: "Vertical words and words on a path", studios: CANVAS },
  "image-filters": { id: "image-filters", label: "Picture filters and two-color looks", studios: CANVAS },
  "image-style": { id: "image-style", label: "Picture corners, border and shadow", studios: CANVAS },
  "pattern-fill": { id: "pattern-fill", label: "Pattern fills", studios: CANVAS },
  "flip-any": { id: "flip-any", label: "Flip words and shapes", studios: CANVAS },
  line: { id: "line", label: "Lines, arrows and connectors", studios: ["canvas"] },
  graphic: { id: "graphic", label: "Graphics and stickers", studios: ["canvas"] },
  table: { id: "table", label: "Tables", studios: ["canvas"] },
  "text-combo": { id: "text-combo", label: "Text combinations", studios: ["canvas"] },
  // The approved Canvas mockup's page settings and arrange tools (Canvas parity 16 Nov 2026): Copy into other sizes, Layouts,
  // Styles, Guides, Page notes, Download settings, Present, Tidy up, Copy the look, layer names, Fix contrast. Canvas Studio's.
  drawing: { id: "drawing", label: "Drawing (pen, marker, highlighter)", studios: ["canvas"] },
  template: { id: "template", label: "Template widget", studios: ["canvas"] },
  "your-designs": { id: "your-designs", label: "Your designs widget", studios: ["canvas"] },
  "canvas-page": { id: "canvas-page", label: "Page settings: sizes, layouts, styles, guides, notes, downloads, present", studios: ["canvas"] },
  // Animate (approved Canvas mockup piece 14, 16 Nov 2026): Advanced > Animation, This design > Page move and Page length,
  // the MP4 and GIF buttons in the top bar, and the moves in Present. Its off switch: take "canvas" out of this list.
  animate: { id: "animate", label: "Animate: moves, page moves, MP4 and GIF", studios: ["canvas"] },
};

/** Is this tool on in this studio? An unknown tool is off. */
export function toolOn(studio: StudioId, tool: string | undefined): boolean {
  if (!tool) return true;
  const t = TOOLS[tool as ToolId];
  return !!t && t.studios.includes(studio);
}

/** The tools a studio has, in registry order. */
export function toolsOf(studio: StudioId): ToolId[] {
  return (Object.keys(TOOLS) as ToolId[]).filter((t) => TOOLS[t].studios.includes(studio));
}
