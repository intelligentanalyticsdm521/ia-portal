/**
 * design/widgets/logo.ts — Media Studio's own widgets (approved mockup
 * knowledge-base/walks/MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11.html, the Logo
 * group: Logo template, Text mark, Curved text, Monogram; built 16 Nov 2026).
 *
 *   Logo template  drop it, then pick a template in its right panel (kind,
 *                  trade, Shuffle 8 new options, Start from your name, Yours,
 *                  Styles). It is a dashed frame around the logo on the stage
 *                  only; picking a template sets the Shape, Icon and Text mark
 *                  widgets, and each stays its own widget. Delete removes the
 *                  frame and keeps the parts.
 *   Curved text    a line of lettering of its own on an arc or a circle
 *                  (FAMILY OWNED over the icon): a Text mark that starts bent,
 *                  with the same curve controls.
 *   Monogram       your initials in a shape.
 *
 * The canvas draws them (design/canvas.ts); on a web page a Curved text and a
 * Monogram draw as plain lettering so a logo part placed there still reads.
 */
import { esc } from "../html";
import { CURVE_CHOICES } from "../textEffects";
import { FONT_CHOICES } from "../fonts";
import { TEXT_TOOL_OPTIONS } from "./toolOptions";
import { opt, slot, str, type OptionSpec, type WidgetDef } from "./types";

/** The shapes a monogram sits in (the logo's most used ones). */
export const MONOGRAM_SHAPES = [
  { value: "ellipse", label: "Circle" },
  { value: "rounded", label: "Rounded square" },
  { value: "shield", label: "Shield" },
  { value: "hexagon", label: "Hexagon" },
  { value: "none", label: "No shape" },
];

/**
 * The logo fonts a download can carry: their files travel inside the SVG and
 * their outlines turn into shapes (design/ui/logoFonts.ts reads the same six).
 */
export const LOGO_FONT_FAMILIES = ["Montserrat", "Playfair Display", "Bebas Neue", "Oswald", "Lora", "Poppins"] as const;

/** A font choice for a tagline: the brand's two, the fonts on every computer, then the logo fonts. */
export const TAGLINE_FONT_CHOICES: { value: string; label: string }[] = [
  { value: "body", label: "Brand body font" },
  { value: "heading", label: "Brand heading font" },
  ...FONT_CHOICES.filter((f) => f.kind === "system").map((f) => ({ value: f.value, label: f.label })),
  ...FONT_CHOICES.filter((f) => f.kind === "web" && (LOGO_FONT_FAMILIES as readonly string[]).includes(f.label)).map((f) => ({ value: f.value, label: `${f.label} (logo font)` })),
];

const CANVAS_MODES = ["logo", "designhub", "social"] as const;

/** The Text mark's tagline, under Style (approved mockup: Text mark widget > Style > Tagline, Colors). */
export const TAGLINE_OPTIONS: Record<string, OptionSpec> = {
  taglineFont: { label: "Tagline font", type: "select", default: "body", choices: TAGLINE_FONT_CHOICES, section: "Tagline", tab: "style", modes: [...CANVAS_MODES] },
  taglineSpacing: { label: "Tagline letter spacing (em/100)", type: "number", default: 0, min: -10, max: 60, section: "Tagline", tab: "style", modes: [...CANVAS_MODES] },
  taglineColor: { label: "Tagline color", type: "color", default: "", section: "Tagline", tab: "style", modes: [...CANVAS_MODES] },
};

export const LOGO_TEMPLATE: WidgetDef = {
  type: "logo-template", label: "Logo template", group: "Logo", modes: ["logo"], elementor: [],
  hint: "Drop it, then pick a template in the right panel: by kind, by trade, or start from your name.",
  slots: {},
  css: "",
  // Never on a web page: it is a frame around the logo while you design it.
  render: () => "",
};

export const CURVED_TEXT: WidgetDef = {
  type: "curved-text", label: "Curved text", group: "Logo", modes: ["logo", "designhub", "social"], elementor: [],
  hint: "A line of lettering on an arc or a circle: FAMILY OWNED over the icon.",
  slots: { text: { type: "text", label: "Words", default: "FAMILY OWNED" } },
  options: {
    weight: { label: "Weight", type: "select", default: "700", choices: [{ value: "400", label: "Regular" }, { value: "600", label: "Semi-bold" }, { value: "700", label: "Bold" }, { value: "800", label: "Heavy" }] },
    spacing: { label: "Letter spacing (em/100)", type: "number", default: 18, min: -10, max: 60 },
    case: { label: "Case", type: "select", default: "upper", choices: [{ value: "none", label: "As typed" }, { value: "upper", label: "CAPITALS" }] },
    ...TEXT_TOOL_OPTIONS,
    // It starts bent and stays bent: the same Curve control, without Straight (approved mockup).
    curve: { ...TEXT_TOOL_OPTIONS.curve, default: "up", choices: CURVE_CHOICES.filter((c) => c.value !== "none") },
  },
  css: ".ds-curved{display:block;text-align:center;font-family:var(--ds-font-heading);letter-spacing:.18em;text-transform:uppercase}",
  render(w, ctx) {
    const t = str(slot(w, CURVED_TEXT, "text"));
    const upper = opt(w, CURVED_TEXT, "case") === "upper";
    return `<span${ctx.root("ds-curved")} style="font-weight:${Number(opt(w, CURVED_TEXT, "weight")) || 700}">${esc(upper ? t.toUpperCase() : t)}</span>`;
  },
};

export const MONOGRAM: WidgetDef = {
  type: "monogram", label: "Monogram", group: "Logo", modes: ["logo", "designhub", "social"], elementor: [],
  hint: "Your initials in a shape.",
  slots: { text: { type: "text", label: "Letters (your initials)", default: "AB" } },
  options: {
    kind: { label: "Shape behind", type: "select", default: "ellipse", choices: MONOGRAM_SHAPES },
    fill: { label: "Shape color", type: "color", default: "@action" },
    letters: { label: "Letters color", type: "color", default: "@on-action" },
    weight: { label: "Weight", type: "select", default: "800", choices: [{ value: "400", label: "Regular" }, { value: "600", label: "Semi-bold" }, { value: "800", label: "Heavy" }] },
  },
  css: ".ds-mono{display:inline-grid;place-items:center;width:3em;height:3em;border-radius:50%;background:var(--ds-action);color:var(--ds-on-action);font-family:var(--ds-font-heading);font-weight:800}",
  render(w, ctx) {
    return `<span${ctx.root("ds-mono")}>${esc(str(slot(w, MONOGRAM, "text")).slice(0, 3))}</span>`;
  },
};

export const LOGO_WIDGETS: WidgetDef[] = [LOGO_TEMPLATE, CURVED_TEXT, MONOGRAM];
