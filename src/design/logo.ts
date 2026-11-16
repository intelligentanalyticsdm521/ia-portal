/**
 * design/logo.ts — Logo and icon mode (phase 3): one logo design, five
 * versions, all vector.
 *
 *   primary     the design as drawn, on transparent
 *   horizontal  the mark beside the words, 3:1
 *   icon        the mark alone, square (app icon, favicon, social avatar)
 *   light       primary on white
 *   dark        primary on near-black, words in white
 *
 * The words are the Text mark / Heading / Text widgets; everything else is
 * the mark. A raster logo brought in is ONE image widget (never vectorized):
 * it is the mark, and the versions still lay it out.
 */
import type { BrandKit } from "../lib/brandKit";
import { compileCanvas, type CompiledCanvas, type TextMeasure } from "./canvas";
import type { DesignDoc, Frame, WidgetNode } from "./schema";
import { logoSettings, oneColorDoc } from "./logoKit";

/**
 * "black" and "white" are the one-color versions (approved Media Studio
 * mockup, 16 Nov 2026: Page settings > Versions, Make an all black / all
 * white version), drawn only when switched on.
 */
export type LogoVersion = "primary" | "horizontal" | "icon" | "light" | "dark" | "black" | "white";
export const LOGO_VERSIONS: LogoVersion[] = ["primary", "horizontal", "icon", "light", "dark"];

const WORD_TYPES = new Set(["text-mark", "heading", "text", "curved-text"]);

/** The logo's drawn parts: every widget with a frame, not hidden, and not the Logo template's frame. */
function all(doc: DesignDoc): WidgetNode[] {
  return doc.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).filter((w) => w.frame && !w.frame.hidden && w.type !== "logo-template");
}

function bbox(ws: WidgetNode[]): Frame | null {
  if (!ws.length) return null;
  const x = Math.min(...ws.map((w) => w.frame!.x));
  const y = Math.min(...ws.map((w) => w.frame!.y));
  const x2 = Math.max(...ws.map((w) => w.frame!.x + w.frame!.w));
  const y2 = Math.max(...ws.map((w) => w.frame!.y + w.frame!.h));
  return { x, y, w: x2 - x, h: y2 - y };
}

/** Move and scale a group of widgets from its box into a target box, keeping proportions. */
function fitInto(ws: WidgetNode[], from: Frame, to: Frame, align: "center" | "left" = "center"): WidgetNode[] {
  const k = Math.min(to.w / Math.max(1, from.w), to.h / Math.max(1, from.h));
  const dx = to.x + (align === "center" ? (to.w - from.w * k) / 2 : 0);
  const dy = to.y + (to.h - from.h * k) / 2;
  return ws.map((w) => {
    const f = w.frame!;
    const style = w.style?.base?.fontSize ? { ...w.style, base: { ...w.style.base, fontSize: w.style.base.fontSize * k } } : w.style;
    return { ...w, ...(style ? { style } : {}), frame: { ...f, x: dx + (f.x - from.x) * k, y: dy + (f.y - from.y) * k, w: f.w * k, h: f.h * k } };
  });
}

function withWidgets(doc: DesignDoc, ws: WidgetNode[], size: { width: number; height: number }, id: string): DesignDoc {
  return {
    ...doc, id: `${doc.id}-${id}`, size: { name: id, width: size.width, height: size.height, unit: "px" },
    sections: [{ id: "canvas", columns: [{ id: "canvas-c1", widgets: ws }] }],
  };
}

export interface LogoSet {
  version: LogoVersion;
  doc: DesignDoc;
  compiled: CompiledCanvas;
}

export function logoVersions(doc: DesignDoc, kit: BrandKit, measure?: TextMeasure): LogoSet[] {
  const ws = all(doc);
  const words = ws.filter((w) => WORD_TYPES.has(w.type));
  let marks = ws.filter((w) => !WORD_TYPES.has(w.type));
  const wordBox = bbox(words);
  if (!marks.length && words.length) {
    // No mark drawn: the icon is the name's first letter on the brand color.
    const letter = String(words[0].content.text ?? "?").trim().charAt(0).toUpperCase() || "?";
    marks = [
      { id: "auto-bg", type: "shape", content: {}, options: { kind: "rect", fill: "@action", radius: 96 }, frame: { x: 0, y: 0, w: 400, h: 400 } },
      { id: "auto-letter", type: "heading", content: { text: letter }, options: { level: "h1" }, style: { base: { fontSize: 260, color: "@on-action", align: "center" } }, frame: { x: 0, y: 40, w: 400, h: 320 } },
    ];
  }
  const markBox = bbox(marks);
  const out: LogoSet[] = [];
  const make = (version: LogoVersion, d: DesignDoc, transparent: boolean, bg?: string) => {
    const dd = bg ? { ...d, sections: d.sections.map((s) => ({ ...s, style: { base: { background: bg } } })) } : d;
    out.push({ version, doc: dd, compiled: compileCanvas(dd, { kit, transparent, withBleed: false, measure }) });
  };
  make("primary", doc, true);
  // Horizontal: mark on the left at 80% of the height, words beside it.
  if (markBox) {
    const H = 400, W = 1200, pad = 40;
    const m = fitInto(marks, markBox, { x: pad, y: pad, w: H - 2 * pad, h: H - 2 * pad }, "left");
    const mw = bbox(m)!;
    const w = wordBox ? fitInto(words, wordBox, { x: mw.x + mw.w + pad, y: pad * 2, w: W - (mw.x + mw.w + pad) - pad, h: H - 4 * pad }, "left") : [];
    make("horizontal", withWidgets(doc, [...m, ...w], { width: W, height: H }, "horizontal"), true);
    make("icon", withWidgets(doc, fitInto(marks, markBox, { x: 48, y: 48, w: 416, h: 416 }), { width: 512, height: 512 }, "icon"), true);
  }
  make("light", doc, false, "#ffffff");
  const dark: DesignDoc = {
    ...doc,
    sections: doc.sections.map((s) => ({
      ...s, style: { base: { background: "#111111" } },
      columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((w) => (WORD_TYPES.has(w.type) ? { ...w, style: { ...w.style, base: { ...w.style?.base, color: "#ffffff" } } } : w)) })),
    })),
  };
  make("dark", dark, false);
  // The one-color versions, when switched on: every part in the one ink, a part on a filled shape in the other.
  const s = logoSettings(doc);
  if (s.black) make("black", oneColorDoc(doc, "#000000"), true);
  if (s.white) make("white", oneColorDoc(doc, "#ffffff"), true);
  return out;
}
