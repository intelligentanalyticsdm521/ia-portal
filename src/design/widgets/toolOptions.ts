/**
 * design/widgets/toolOptions.ts — the right-panel controls of the ported
 * tools (11 Nov 2026), defined ONCE and spread into the widgets that use them:
 * Text (effects, curve) on Heading, Text and Text mark; Crop, Flip and Adjust
 * on Image (and the Frame widget). Each carries its `tool` (design/tools.ts),
 * so a studio shows it only where that tool is on, and its `modes`, so it is
 * shown only where the compiler draws it.
 */
import type { ModeId } from "../schema";
import { CROP_SHAPE_CHOICES } from "../shapes";
import { CURVE_CHOICES, TEXT_EFFECT_CHOICES } from "../textEffects";
import { TEXT_SHAPE_CHOICES } from "../canvasText";
import { FILTER_CHOICES } from "../imageTools";
import type { OptionSpec } from "./types";

/** Where the text effects and the curve are drawn: a web page and the canvas modes. */
const TEXT_MODES: ModeId[] = ["website", "designhub", "social", "logo"];
/** Where only the canvas draws a tool (the canvas modes). */
const CANVAS_MODES: ModeId[] = ["designhub", "social", "logo"];
/** Where the picture tools are drawn: a web page, a document and the canvas modes (an email client drops them). */
const IMAGE_MODES: ModeId[] = ["website", "document", "designhub", "social", "logo"];

/**
 * On a logo only the effects that stay clean shapes are listed (approved Media
 * Studio mockup, 16 Nov 2026): shadow, hollow, splice and outline. Lift, echo,
 * glitch, neon and background need the "text-effects-glow" tool, which Media
 * Studio does not have.
 */
const CLEAN_SHAPE_EFFECTS = new Set(["none", "shadow", "hollow", "splice", "outline"]);
const EFFECT_CHOICES = TEXT_EFFECT_CHOICES.map((c) => (CLEAN_SHAPE_EFFECTS.has(c.value) ? c : { ...c, tool: "text-effects-glow" }));

export const TEXT_TOOL_OPTIONS: Record<string, OptionSpec> = {
  effect: { label: "Effect", type: "select", default: "none", choices: EFFECT_CHOICES, section: "Text", tool: "text-effects", modes: TEXT_MODES },
  effectColor: { label: "Effect color", type: "color", default: "", section: "Text", tool: "text-effects", modes: TEXT_MODES, when: { key: "effect", is: ["splice", "outline", "echo", "glitch", "neon", "background"] } },
  curve: { label: "Curve", type: "select", default: "none", choices: CURVE_CHOICES, section: "Text", tool: "curve-text", modes: TEXT_MODES },
  curveAmount: { label: "How much it bends (%)", type: "number", default: 50, min: 5, max: 100, section: "Text", tool: "curve-text", modes: TEXT_MODES, when: { key: "curve", is: ["up", "down"] } },
  // More shapes (Canvas parity 16 Nov 2026, approved mockup: Content > Text > More shapes): drawn on a canvas only, while Curve is Straight.
  textShape: { label: "More shapes: vertical, on a path", type: "select", default: "none", choices: TEXT_SHAPE_CHOICES, section: "Text", tool: "text-shapes", modes: CANVAS_MODES, when: { key: "curve", is: ["none"] } },
  pathAmount: { label: "How high the wave goes (%)", type: "number", default: 50, min: 5, max: 100, section: "Text", tool: "text-shapes", modes: CANVAS_MODES, when: { key: "textShape", is: ["wave"] } },
};

export const IMAGE_TOOL_OPTIONS: Record<string, OptionSpec> = {
  cropShape: { label: "Crop to a shape", type: "select", default: "", choices: CROP_SHAPE_CHOICES, section: "Crop", tool: "image-crop", modes: IMAGE_MODES },
  zoom: { label: "Zoom (%)", type: "number", default: 100, min: 100, max: 400, section: "Crop", tool: "image-crop", modes: IMAGE_MODES },
  panX: { label: "Move across (-100 to 100)", type: "number", default: 0, min: -100, max: 100, section: "Crop", tool: "image-crop", modes: IMAGE_MODES },
  panY: { label: "Move up or down (-100 to 100)", type: "number", default: 0, min: -100, max: 100, section: "Crop", tool: "image-crop", modes: IMAGE_MODES },
  straighten: { label: "Straighten (degrees)", type: "number", default: 0, min: -45, max: 45, section: "Crop", tool: "image-crop", modes: IMAGE_MODES },
  flipH: { label: "Flip left to right", type: "bool", default: false, section: "Flip", tool: "image-flip", modes: IMAGE_MODES },
  flipV: { label: "Flip top to bottom", type: "bool", default: false, section: "Flip", tool: "image-flip", modes: IMAGE_MODES },
  brightness: { label: "Brightness (-100 to 100)", type: "number", default: 0, min: -100, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  contrast: { label: "Contrast (-100 to 100)", type: "number", default: 0, min: -100, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  saturation: { label: "Saturation (-100 to 100)", type: "number", default: 0, min: -100, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  warmth: { label: "Warmth (-100 to 100)", type: "number", default: 0, min: -100, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  tint: { label: "Tint color", type: "color", default: "", section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  tintAmount: { label: "Tint strength (0 to 100)", type: "number", default: 0, min: 0, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  blur: { label: "Blur (px)", type: "number", default: 0, min: 0, max: 40, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  clarity: { label: "Clarity (0 to 100)", type: "number", default: 0, min: 0, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  vignette: { label: "Vignette (0 to 100)", type: "number", default: 0, min: 0, max: 100, section: "Adjust", tool: "image-adjust", modes: IMAGE_MODES },
  // Filters (Canvas parity 16 Nov 2026, the approved mockup's Image > Content > Filters): ready looks and two colors.
  filterLook: { label: "Filter", type: "select", default: "", choices: FILTER_CHOICES, section: "Filters", tool: "image-filters", modes: CANVAS_MODES },
  duoDark: { label: "Dark parts color", type: "color", default: "@primary", section: "Filters", tool: "image-filters", modes: CANVAS_MODES, when: { key: "filterLook", is: ["duo"] } },
  duoLight: { label: "Light parts color", type: "color", default: "#ffffff", section: "Filters", tool: "image-filters", modes: CANVAS_MODES, when: { key: "filterLook", is: ["duo"] } },
};
