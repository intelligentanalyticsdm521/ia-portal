/**
 * design/widgets/design.ts — widgets the canvas modes add (phase 3): QR code,
 * Shape and the logo's Text mark. Each also draws as HTML, so a QR code can
 * sit on a web page or a document too.
 */
import { esc } from "../html";
import { qrEncode, qrPath } from "../qr";
import { cssColor } from "../tokens";
import { asImage } from "../images";
import { gradientOfOptions, svgGradient } from "../gradients";
import { cropD, CROP_SHAPE_CHOICES, outlineD, shapeChoices, shapeD } from "../shapes";
import { CHART_CHOICES, chartMarks, chartRows, type ChartKind } from "../chart";
import { PATTERN_CHOICES } from "../patterns";
import { TEXT_TOOL_OPTIONS } from "./toolOptions";
import { TAGLINE_OPTIONS } from "./logo";
import { list, opt, slot, str, type WidgetDef } from "./types";

export const QR_CODE: WidgetDef = {
  type: "qr-code", label: "QR code", group: "Design", modes: ["designhub", "document", "website", "social"], elementor: [],
  hint: "Made here, never by an outside QR service. Scans from a flyer, a van or a card.",
  slots: { url: { type: "text", label: "Where it goes", default: "https://example.com/" }, caption: { type: "text", label: "Words under it", default: "" } },
  options: { level: { label: "Survives damage", type: "select", default: "M", choices: [{ value: "L", label: "A little (7%)" }, { value: "M", label: "Some (15%)" }, { value: "Q", label: "More (25%)" }, { value: "H", label: "Most (30%)" }] } },
  css: ".ds-qr{display:inline-grid;gap:.4em;justify-items:center;margin:0}.ds-qr svg{width:var(--ds-qr-size,160px);height:auto;display:block}.ds-qr figcaption{font-size:.85rem;color:var(--ds-muted)}",
  render(w, ctx) {
    const url = str(slot(w, QR_CODE, "url"));
    const level = String(opt(w, QR_CODE, "level")) as "L" | "M" | "Q" | "H";
    const m = qrEncode(url || " ", level);
    const total = m.size + 8;
    const cap = str(w.content.caption);
    return `<figure${ctx.root("ds-qr")}><svg viewBox="0 0 ${total} ${total}" role="img" aria-label="QR code for ${esc(url)}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${qrPath(m)}" fill="#000"/></svg>${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
  },
};

/** A shape's fill on a web page: its color, or its gradient (shapes, 11 Nov 2026 port). */
function webShapeFill(w: Parameters<WidgetDef["render"]>[0], id: string): { defs: string; fill: string } {
  const g = gradientOfOptions(w.options);
  if (g) return { defs: `<defs>${svgGradient(id, g, (v) => cssColor(v) || "currentColor", true)}</defs>`, fill: `url(#${id})` };
  return { defs: "", fill: cssColor(String(opt(w, SHAPE, "fill"))) || "currentColor" };
}

export const SHAPE: WidgetDef = {
  type: "shape", label: "Shape", group: "Design", modes: ["designhub", "logo", "social", "website", "document"], elementor: ["divider"],
  hint: "Rectangles, circles, stars, polygons, arrows, banners, speech bubbles, badges, shields, hearts, waves and blobs.",
  slots: {},
  options: {
    // The full set (design/shapes.ts), ported from the older Creative Studio.
    // "Combined shape" is what Combine shapes and Outline to shape make (Media Studio, 16 Nov 2026): its outline rides on the widget.
    kind: { label: "Shape", type: "select", default: "rect", choices: [...shapeChoices(), { value: "custom", label: "Combined shape", tool: "logo-tools" }] },
    // Colors are picked with the color control, never typed (parity spec item 17).
    fill: { label: "Fill", type: "color", default: "@action" },
    // Gradients (11 Nov 2026 port): linear with an angle, or radial, from Fill to the second color.
    fillType: { label: "Fill type", type: "select", default: "color", choices: [{ value: "color", label: "One color" }, { value: "linear", label: "Linear gradient" }, { value: "radial", label: "Radial gradient" }], tool: "gradient" },
    fill2: { label: "Gradient: second color", type: "color", default: "@brand-accent", tool: "gradient", when: { key: "fillType", is: ["linear", "radial"] } },
    fillAngle: { label: "Gradient angle (degrees)", type: "number", default: 135, min: 0, max: 360, tool: "gradient", when: { key: "fillType", is: ["linear"] } },
    // Pattern fills (Canvas parity 16 Nov 2026; the old editor's stripes, dots, grid and checks): drawn over the fill, on a canvas.
    pattern: { label: "Pattern", type: "select", default: "", choices: PATTERN_CHOICES, tool: "pattern-fill", modes: ["designhub", "social", "logo"] },
    patternColor: { label: "Pattern color", type: "color", default: "@white", tool: "pattern-fill", modes: ["designhub", "social", "logo"], when: { key: "pattern", not: [""] } },
    patternSize: { label: "Pattern size (px)", type: "number", default: 16, min: 4, max: 120, tool: "pattern-fill", modes: ["designhub", "social", "logo"], when: { key: "pattern", not: [""] } },
    patternAngle: { label: "Pattern turn (degrees)", type: "number", default: 45, min: 0, max: 180, tool: "pattern-fill", modes: ["designhub", "social", "logo"], when: { key: "pattern", is: ["stripes"] } },
    stroke: { label: "Outline color", type: "color", default: "", section: "Outline" },
    strokeWidth: { label: "Outline width", type: "number", default: 0, min: 0, max: 40, section: "Outline" },
    // Dashes and dots on the outline (approved Media Studio mockup: Shape widget > Content > Outline, 16 Nov 2026). The canvas draws them.
    dash: { label: "Outline style", type: "select", default: "solid", choices: [{ value: "solid", label: "Solid" }, { value: "dashes", label: "Dashes" }, { value: "dots", label: "Dots" }], section: "Outline", modes: ["designhub", "logo", "social"] },
    radius: { label: "Corner radius", type: "number", default: 0, min: 0, max: 400, when: { key: "kind", is: ["rect"] } },
  },
  css: ".ds-shape{display:block;width:100%;height:auto}",
  render(w, ctx) {
    // On a web page a shape is a decorative block; its frame is the canvas's business.
    const kind = String(opt(w, SHAPE, "kind"));
    const { defs, fill } = webShapeFill(w, `sg-${w.id}`);
    // A plain rectangle in one color draws as it always did (older designs keep their bytes).
    if (kind === "rect" && !defs) return `<svg${ctx.root("ds-shape")} viewBox="0 0 100 60" aria-hidden="true"><rect width="100" height="60" rx="${Number(opt(w, SHAPE, "radius")) || 0}" style="fill:${esc(fill)}"/></svg>`;
    const stroke = cssColor(String(opt(w, SHAPE, "stroke")));
    const sw = Number(opt(w, SHAPE, "strokeWidth")) || 0;
    const line = stroke && sw > 0 ? `;stroke:${stroke};stroke-width:${sw}` : "";
    if (kind === "line") return `<svg${ctx.root("ds-shape")} viewBox="0 0 100 10" aria-hidden="true">${defs}<path d="M0 5H100" vector-effect="non-scaling-stroke" style="fill:none;stroke:${esc(stroke || fill)};stroke-width:${Math.max(1, sw || 4)}"/></svg>`;
    if (kind === "rect") return `<svg${ctx.root("ds-shape")} viewBox="0 0 100 60" aria-hidden="true">${defs}<rect width="100" height="60" rx="${Number(opt(w, SHAPE, "radius")) || 0}" vector-effect="non-scaling-stroke" style="fill:${esc(fill)}${esc(line)}"/></svg>`;
    const d = shapeD(kind) ?? outlineD(kind) ?? "M0 0H100V100H0Z";
    return `<svg${ctx.root("ds-shape")} viewBox="0 0 100 100" aria-hidden="true">${defs}<path d="${d}" vector-effect="non-scaling-stroke" style="fill:${esc(fill)}${esc(line)}"/></svg>`;
  },
};

export const TEXT_MARK: WidgetDef = {
  type: "text-mark", label: "Text mark", group: "Logo", modes: ["logo", "designhub", "social"], elementor: [],
  hint: "Your business name as lettering: the word part of a logo.",
  slots: { text: { type: "text", label: "Words", default: "Your Business" }, tagline: { type: "text", label: "Tagline (small, under it)", default: "" } },
  options: {
    weight: { label: "Weight", type: "select", default: "800", choices: [{ value: "400", label: "Regular" }, { value: "600", label: "Semi-bold" }, { value: "800", label: "Heavy" }] },
    spacing: { label: "Letter spacing (em/100)", type: "number", default: 2, min: -10, max: 60 },
    case: { label: "Case", type: "select", default: "none", choices: [{ value: "none", label: "As typed" }, { value: "upper", label: "CAPITALS" }] },
    // Text effects and Curve (11 Nov 2026 port): badge lettering in Media Studio.
    ...TEXT_TOOL_OPTIONS,
    // The tagline's own font, spacing and color, under Style (approved Media Studio mockup, 16 Nov 2026).
    ...TAGLINE_OPTIONS,
  },
  css: ".ds-mark{font-family:var(--ds-font-heading);line-height:1;display:inline-grid;gap:.25em}.ds-mark b{font-size:2.4rem}.ds-mark small{font-size:.9rem;color:var(--ds-muted)}",
  render(w, ctx) {
    const t = str(slot(w, TEXT_MARK, "text"));
    const upper = opt(w, TEXT_MARK, "case") === "upper";
    const tag = str(w.content.tagline);
    return `<span${ctx.root("ds-mark")}><b style="font-weight:${Number(opt(w, TEXT_MARK, "weight"))};letter-spacing:${Number(opt(w, TEXT_MARK, "spacing")) / 100}em">${esc(upper ? t.toUpperCase() : t)}</b>${tag ? `<small>${esc(tag)}</small>` : ""}</span>`;
  },
};

/** A picture inside a shape on a web page: inline SVG with the shape's clip (Frame widget). */
function framedSvg(id: string, href: string, alt: string, shape: string, border: string, bw: number, well: string): string {
  const d = cropD(shape) ?? cropD("circle")!;
  const cid = `fr-${id}`;
  const pic = href ? `<image href="${esc(href)}" width="100" height="100" preserveAspectRatio="xMidYMid slice" clip-path="url(#${esc(cid)})"/>` : `<path d="${d}" style="fill:${esc(well)}"/>`;
  const ring = border && bw > 0 ? `<path d="${d}" vector-effect="non-scaling-stroke" style="fill:none;stroke:${esc(border)};stroke-width:${bw}"/>` : "";
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(alt || "Picture")}"><defs><clipPath id="${esc(cid)}"><path d="${d}"/></clipPath></defs>${pic}${ring}</svg>`;
}

/** Frame (11 Nov 2026 port of the older studio's picture masks): a photo dropped into a shape. */
export const FRAME: WidgetDef = {
  type: "frame", label: "Frame", group: "Design", modes: ["designhub", "social", "website"], elementor: [], tool: "frame",
  hint: "A photo inside a shape: a circle, an arch, a blob, a badge, any shape of the set.",
  slots: { image: { type: "image", label: "Picture" } },
  options: {
    shape: { label: "Shape", type: "select", default: "circle", choices: CROP_SHAPE_CHOICES.filter((c) => c.value) },
    border: { label: "Border color", type: "color", default: "" },
    borderWidth: { label: "Border width", type: "number", default: 0, min: 0, max: 40 },
    well: { label: "Empty frame color", type: "color", default: "@surface" },
  },
  css: ".ds-frame{margin:0}.ds-frame svg{display:block;width:100%;height:auto}",
  render(w, ctx) {
    const img = asImage(w.content.image);
    const shape = String(opt(w, FRAME, "shape"));
    const border = cssColor(String(opt(w, FRAME, "border")));
    const well = cssColor(String(opt(w, FRAME, "well"))) || "#e2e8f0";
    return `<figure${ctx.root("ds-frame")}>${framedSvg(w.id, img?.src ?? "", img?.alt ?? "", shape, border, Number(opt(w, FRAME, "borderWidth")) || 0, well)}</figure>`;
  },
};

export type GridLayout = "2" | "3" | "2x2" | "1+2" | "2+1" | "3x2" | "3x3";

/** The cells of a photo grid in a box `w` x `h` with `gap` between (the canvas and the tests read the same numbers). */
export function gridCells(layout: string, w: number, h: number, gap: number): { x: number; y: number; w: number; h: number }[] {
  const g = Math.max(0, gap);
  const cols = (n: number, y: number, hh: number) => Array.from({ length: n }, (_, i) => {
    const cw = (w - g * (n - 1)) / n;
    return { x: i * (cw + g), y, w: cw, h: hh };
  });
  const rows = (n: number) => (h - g * (n - 1)) / n;
  switch (layout) {
    case "3": return cols(3, 0, h);
    case "2x2": { const rh = rows(2); return [...cols(2, 0, rh), ...cols(2, rh + g, rh)]; }
    case "3x2": { const rh = rows(2); return [...cols(3, 0, rh), ...cols(3, rh + g, rh)]; }
    case "3x3": { const rh = rows(3); return [0, 1, 2].flatMap((i) => cols(3, i * (rh + g), rh)); }
    case "1+2": { const bw = (w - g) * 0.6; const rh = rows(2); return [{ x: 0, y: 0, w: bw, h }, { x: bw + g, y: 0, w: w - bw - g, h: rh }, { x: bw + g, y: rh + g, w: w - bw - g, h: rh }]; }
    case "2+1": { const rh = (h - g) * 0.55; return [...cols(2, 0, rh), { x: 0, y: rh + g, w, h: h - rh - g }]; }
    default: return cols(2, 0, h);
  }
}

export const GRID_LAYOUTS: { value: GridLayout; label: string }[] = [
  { value: "2", label: "Two side by side" }, { value: "3", label: "Three side by side" }, { value: "2x2", label: "Two by two" },
  { value: "1+2", label: "One big, two small" }, { value: "2+1", label: "Two small, one wide" }, { value: "3x2", label: "Three by two" }, { value: "3x3", label: "Three by three" },
];

/** Grid (11 Nov 2026 port): a photo collage with spacing. */
export const PHOTO_GRID: WidgetDef = {
  type: "photo-grid", label: "Grid", group: "Design", modes: ["designhub", "social", "website"], elementor: [], tool: "photo-grid",
  hint: "A photo collage: two, three, four or nine pictures with spacing between.",
  slots: { photos: { type: "list", label: "Pictures", item: { image: { type: "image", label: "Picture" } }, default: [{}, {}, {}, {}] } },
  options: {
    layout: { label: "Layout", type: "select", default: "2x2", choices: GRID_LAYOUTS },
    gap: { label: "Spacing (px)", type: "number", default: 8, min: 0, max: 80 },
    radius: { label: "Corner radius", type: "number", default: 0, min: 0, max: 200 },
    well: { label: "Empty cell color", type: "color", default: "@surface" },
  },
  css: ".ds-pgrid{display:grid;gap:var(--ds-pg-gap,8px);aspect-ratio:var(--ds-pg-ratio,1)}.ds-pgrid>span{display:block;overflow:hidden;border-radius:var(--ds-pg-r,0);background:var(--ds-pg-well,var(--ds-surface));min-height:0}.ds-pgrid img{display:block;width:100%;height:100%;object-fit:cover}"
    + ".ds-pgrid.ds-l2{grid-template-columns:1fr 1fr}.ds-pgrid.ds-l3{grid-template-columns:repeat(3,1fr)}.ds-pgrid.ds-l2x2{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr}.ds-pgrid.ds-l3x2{grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr}.ds-pgrid.ds-l3x3{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}"
    + ".ds-pgrid.ds-l1p2{grid-template-columns:3fr 2fr;grid-template-rows:1fr 1fr}.ds-pgrid.ds-l1p2>span:first-child{grid-row:span 2}.ds-pgrid.ds-l2p1{grid-template-columns:1fr 1fr;grid-template-rows:11fr 9fr}.ds-pgrid.ds-l2p1>span:nth-child(3){grid-column:span 2}",
  render(w, ctx) {
    const layout = String(opt(w, PHOTO_GRID, "layout"));
    const n = gridCells(layout, 100, 100, 0).length;
    const vars = [`--ds-pg-gap:${Number(opt(w, PHOTO_GRID, "gap")) || 0}px`];
    const rad = Number(opt(w, PHOTO_GRID, "radius")) || 0;
    if (rad) vars.push(`--ds-pg-r:${rad}px`);
    const well = cssColor(String(opt(w, PHOTO_GRID, "well")));
    if (well) vars.push(`--ds-pg-well:${well}`);
    if (layout === "2" || layout === "3") vars.push(`--ds-pg-ratio:${layout === "2" ? "2/1" : "3/1"}`);
    if (layout === "3x2") vars.push("--ds-pg-ratio:3/2");
    ctx.rule(vars.join(";"));
    const items = list(slot(w, PHOTO_GRID, "photos"));
    const cells = Array.from({ length: n }, (_, i) => {
      const img = asImage(items[i]?.image ?? undefined);
      return `<span>${img ? `<img src="${esc(img.src)}" alt="${esc(img.alt ?? "")}" loading="lazy" decoding="async"${img.width ? ` width="${Math.round(img.width)}"` : ""}${img.height ? ` height="${Math.round(img.height)}"` : ""}>` : ""}</span>`;
    }).join("");
    return `<div${ctx.root(`ds-pgrid ds-l${layout.replace("+", "p")}`)}>${cells}</div>`;
  },
};

/** Chart (11 Nov 2026 port of the older studio's chart layer): bar, line, pie, ring and progress from a data table. */
export const CHART: WidgetDef = {
  type: "chart", label: "Chart", group: "Design", modes: ["designhub", "social", "website", "document"], elementor: [], tool: "chart",
  hint: "Bars, a line, a pie, a ring or a progress ring, from a small table of numbers.",
  slots: {
    rows: {
      type: "list", label: "Data table", item: { label: { type: "text", label: "Label" }, value: { type: "text", label: "Value (a number)" } },
      default: [{ label: "Spring", value: "40" }, { label: "Summer", value: "65" }, { label: "Fall", value: "50" }, { label: "Winter", value: "30" }],
    },
  },
  options: {
    kind: { label: "Chart type", type: "select", default: "bar", choices: CHART_CHOICES },
    showValues: { label: "Write the numbers on it", type: "bool", default: false },
    prefix: { label: "Before each number (for example $)", type: "text", default: "" },
    suffix: { label: "After each number (for example %)", type: "text", default: "" },
  },
  css: ".ds-chart{margin:0}.ds-chart svg{display:block;width:100%;height:auto}",
  render(w, ctx) {
    const kind = String(opt(w, CHART, "kind")) as ChartKind;
    const W = 600, H = kind === "bar" || kind === "line" ? 360 : 400;
    const marks = chartMarks({
      kind, rows: chartRows(slot(w, CHART, "rows")), w: W, h: H, showValues: opt(w, CHART, "showValues") === true,
      prefix: str(opt(w, CHART, "prefix")), suffix: str(opt(w, CHART, "suffix")),
      paint: (what, c) => `style="${what}:${esc(cssColor(c) || c)}"`, font: "inherit", esc,
    });
    return `<figure${ctx.root("ds-chart")}><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart">${marks}</svg></figure>`;
  },
};

export const DESIGN_WIDGETS: WidgetDef[] = [QR_CODE, SHAPE, TEXT_MARK, FRAME, PHOTO_GRID, CHART];

