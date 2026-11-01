/**
 * design/widgets/design.ts — widgets the canvas modes add (phase 3): QR code,
 * Shape and the logo's Text mark. Each also draws as HTML, so a QR code can
 * sit on a web page or a document too.
 */
import { esc } from "../html";
import { qrEncode, qrPath } from "../qr";
import { cssColor } from "../tokens";
import { opt, slot, str, type WidgetDef } from "./types";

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

export const SHAPE: WidgetDef = {
  type: "shape", label: "Shape", group: "Design", modes: ["designhub", "logo", "social"], elementor: ["divider"],
  slots: {},
  options: {
    kind: { label: "Shape", type: "select", default: "rect", choices: [{ value: "rect", label: "Rectangle" }, { value: "ellipse", label: "Circle / oval" }, { value: "triangle", label: "Triangle" }, { value: "star", label: "Star" }, { value: "line", label: "Line" }] },
    // Colors are picked with the color control, never typed (parity spec item 17).
    fill: { label: "Fill", type: "color", default: "@action" },
    stroke: { label: "Outline color", type: "color", default: "" },
    strokeWidth: { label: "Outline width", type: "number", default: 0, min: 0, max: 40 },
    radius: { label: "Corner radius", type: "number", default: 0, min: 0, max: 400 },
  },
  css: ".ds-shape{display:block;width:100%;height:auto}",
  render(w, ctx) {
    // On a web page a shape is a decorative block; its frame is the canvas's business.
    const fill = cssColor(String(opt(w, SHAPE, "fill"))) || "currentColor";
    return `<svg${ctx.root("ds-shape")} viewBox="0 0 100 60" aria-hidden="true"><rect width="100" height="60" rx="${Number(opt(w, SHAPE, "radius")) || 0}" style="fill:${esc(fill)}"/></svg>`;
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
  },
  css: ".ds-mark{font-family:var(--ds-font-heading);line-height:1;display:inline-grid;gap:.25em}.ds-mark b{font-size:2.4rem}.ds-mark small{font-size:.9rem;color:var(--ds-muted)}",
  render(w, ctx) {
    const t = str(slot(w, TEXT_MARK, "text"));
    const upper = opt(w, TEXT_MARK, "case") === "upper";
    const tag = str(w.content.tagline);
    return `<span${ctx.root("ds-mark")}><b style="font-weight:${Number(opt(w, TEXT_MARK, "weight"))};letter-spacing:${Number(opt(w, TEXT_MARK, "spacing")) / 100}em">${esc(upper ? t.toUpperCase() : t)}</b>${tag ? `<small>${esc(tag)}</small>` : ""}</span>`;
  },
};

export const DESIGN_WIDGETS: WidgetDef[] = [QR_CODE, SHAPE, TEXT_MARK];
