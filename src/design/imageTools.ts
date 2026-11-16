/**
 * design/imageTools.ts — the picture tools under Image in the right panel
 * (port from the older Creative Studio, 11 Nov 2026): Crop (free: zoom and
 * move; to a ratio; to a shape), Straighten, Flip (left-right, top-bottom),
 * Adjust (brightness, contrast, saturation, warmth, tint, blur, clarity,
 * vignette). Remove background is a new picture from the library
 * (design/ui/ImageTools.tsx), so it is not here.
 *
 * The older studio had the shape crop (its "mask"), the flips and brightness,
 * saturation and tint; the rest are the parity checklist's, built the same way.
 *
 * One reading of the options (`imageLook`), two drawings:
 *   · the canvas (design/canvas.ts `imageLookSvg`): an SVG clip, filter and
 *     transform, so the PNG, JPG, PDF and SVG carry them;
 *   · a web page or a document (design/widgets/basic.ts IMAGE): the same SVG
 *     filter and clip, referenced from CSS.
 *
 * Pure: no React.
 */
import { cropD } from "./shapes";

export interface ImageAdjust {
  /** -100..100, 0 = as it is. */
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  /** A color laid over the picture, with its strength 0..100. */
  tint: string;
  tintAmount: number;
  /** px. */
  blur: number;
  /** 0..100. */
  clarity: number;
  vignette: number;
  /**
   * A ready look (Image > Filters, Canvas parity 16 Nov 2026): "" none, warm, cool, faded,
   * dramatic, bw (black and white), sepia, duo (two colors: the dark parts in `duo[0]`, the light in `duo[1]`).
   */
  preset?: string;
  duo?: [string, string];
}

/** Image > Filters (the approved Canvas mockup): the ready looks, in its order. */
export const FILTER_CHOICES: { value: string; label: string }[] = [
  { value: "", label: "None" },
  { value: "warm", label: "Warm" },
  { value: "cool", label: "Cool" },
  { value: "faded", label: "Faded" },
  { value: "dramatic", label: "Dramatic" },
  { value: "bw", label: "Black and white" },
  { value: "sepia", label: "Sepia" },
  { value: "duo", label: "Two colors (your brand)" },
];

export interface ImageLook {
  /** Crop to a shape (shapes.ts CROP_SHAPE_CHOICES), "" = none. */
  shape: string;
  /** Free crop: 100 = as it is, up to 400. */
  zoom: number;
  /** -100..100: where the crop sits across and up and down. */
  panX: number;
  panY: number;
  /** Degrees, -45..45. */
  straighten: number;
  flipH: boolean;
  flipV: boolean;
  adjust: ImageAdjust;
}

const n = (v: unknown, min: number, max: number, d: number) => {
  const x = Number(v);
  return v === "" || v === null || v === undefined || !Number.isFinite(x) ? d : Math.max(min, Math.min(max, x));
};

/** The look from a widget's options (absent options = the picture as it is). */
export function imageLook(o: Record<string, unknown> | undefined): ImageLook {
  const g = o ?? {};
  return {
    shape: String(g.cropShape ?? ""),
    zoom: n(g.zoom, 100, 400, 100),
    panX: n(g.panX, -100, 100, 0),
    panY: n(g.panY, -100, 100, 0),
    straighten: n(g.straighten, -45, 45, 0),
    flipH: g.flipH === true,
    flipV: g.flipV === true,
    adjust: {
      brightness: n(g.brightness, -100, 100, 0),
      contrast: n(g.contrast, -100, 100, 0),
      saturation: n(g.saturation, -100, 100, 0),
      warmth: n(g.warmth, -100, 100, 0),
      tint: String(g.tint ?? ""),
      tintAmount: n(g.tintAmount, 0, 100, 0),
      blur: n(g.blur, 0, 40, 0),
      clarity: n(g.clarity, 0, 100, 0),
      vignette: n(g.vignette, 0, 100, 0),
      ...(FILTER_CHOICES.some((c) => c.value && c.value === g.filterLook) ? { preset: String(g.filterLook) } : {}),
      ...(g.filterLook === "duo" ? { duo: [String(g.duoDark || "@primary"), String(g.duoLight || "#ffffff")] as [string, string] } : {}),
    },
  };
}

export function hasFilter(a: ImageAdjust): boolean {
  return !!(a.brightness || a.contrast || a.saturation || a.warmth || a.blur || a.clarity || a.preset);
}

/** "#rrggbb" (or "#rgb") as 0..1 channels; black when it is not a hex color. */
export function rgb01(hex: string): [number, number, number] {
  let h = String(hex || "").trim().replace("#", "");
  if (/^[0-9a-fA-F]{3}$/.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}/.test(h)) return [0, 0, 0];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

/** The SVG filter steps of a ready look (Filters), after the Adjust steps. */
export function presetFilterParts(preset: string | undefined, duo: [string, string] | undefined, color: (v: string) => string = (v) => v): string[] {
  switch (preset) {
    case "warm": return [`<feColorMatrix type="matrix" values="1.12 0 0 0 0.02 0 1.02 0 0 0.01 0 0 0.86 0 0 0 0 0 1 0"/>`, `<feColorMatrix type="saturate" values="1.1"/>`];
    case "cool": return [`<feColorMatrix type="matrix" values="0.9 0 0 0 0 0 1 0 0 0.01 0 0 1.14 0 0.02 0 0 0 1 0"/>`];
    case "faded": return [`<feComponentTransfer><feFuncR type="linear" slope="0.8" intercept="0.14"/><feFuncG type="linear" slope="0.8" intercept="0.14"/><feFuncB type="linear" slope="0.8" intercept="0.14"/></feComponentTransfer>`, `<feColorMatrix type="saturate" values="0.75"/>`];
    case "dramatic": return [`<feComponentTransfer><feFuncR type="linear" slope="1.45" intercept="-0.2"/><feFuncG type="linear" slope="1.45" intercept="-0.2"/><feFuncB type="linear" slope="1.45" intercept="-0.2"/></feComponentTransfer>`, `<feColorMatrix type="saturate" values="1.2"/>`];
    case "bw": return [`<feColorMatrix type="saturate" values="0"/>`];
    case "sepia": return [`<feColorMatrix type="matrix" values="0.393 0.769 0.189 0 0 0.349 0.686 0.168 0 0 0.272 0.534 0.131 0 0 0 0 0 1 0"/>`];
    case "duo": {
      const [a, b] = (duo ?? ["#000000", "#ffffff"]).map((c) => rgb01(color(c)));
      const t = (i: number) => `${r(a[i])} ${r(b[i])}`;
      return [`<feColorMatrix type="saturate" values="0"/>`, `<feComponentTransfer><feFuncR type="table" tableValues="${t(0)}"/><feFuncG type="table" tableValues="${t(1)}"/><feFuncB type="table" tableValues="${t(2)}"/></feComponentTransfer>`];
    }
    default: return [];
  }
}

/** Anything to draw beyond the plain picture. */
export function hasLook(l: ImageLook): boolean {
  return !!(l.shape || l.zoom !== 100 || l.panX || l.panY || l.straighten || l.flipH || l.flipV || hasFilter(l.adjust) || (l.adjust.tint && l.adjust.tintAmount) || l.adjust.vignette);
}

const r = (x: number) => String(Math.round(x * 1000) / 1000);

/**
 * The SVG filter for the Adjust settings (one for the canvas and the web):
 * brightness and contrast as one linear transfer, saturation, warmth (red up,
 * blue down), clarity (a sharpen), blur. "" when nothing is adjusted.
 */
export function adjustFilterSvg(id: string, a: ImageAdjust, color?: (v: string) => string): string {
  if (!hasFilter(a)) return "";
  const parts: string[] = [];
  if (a.brightness || a.contrast) {
    const b = 1 + a.brightness / 100;
    const c = 1 + a.contrast / 100;
    const slope = r(c * b);
    const icpt = r(0.5 * (1 - c));
    parts.push(`<feComponentTransfer><feFuncR type="linear" slope="${slope}" intercept="${icpt}"/><feFuncG type="linear" slope="${slope}" intercept="${icpt}"/><feFuncB type="linear" slope="${slope}" intercept="${icpt}"/></feComponentTransfer>`);
  }
  if (a.saturation) parts.push(`<feColorMatrix type="saturate" values="${r(Math.max(0, 1 + a.saturation / 100))}"/>`);
  if (a.warmth) {
    const k = a.warmth / 100 * 0.15;
    parts.push(`<feColorMatrix type="matrix" values="${r(1 + k)} 0 0 0 0 0 1 0 0 0 0 0 ${r(1 - k)} 0 0 0 0 0 1 0"/>`);
  }
  if (a.clarity) {
    const k = (a.clarity / 100) * 0.5;
    parts.push(`<feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 ${r(-k)} 0 ${r(-k)} ${r(1 + 4 * k)} ${r(-k)} 0 ${r(-k)} 0"/>`);
  }
  if (a.blur) parts.push(`<feGaussianBlur stdDeviation="${r(a.blur)}"/>`);
  parts.push(...presetFilterParts(a.preset, a.duo, color));
  return `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1">${parts.join("")}</filter>`;
}

/** How much a picture turned by `deg` must grow to still cover a box of this shape (no corners showing). */
export function straightenCover(deg: number, w: number, h: number): number {
  if (!deg) return 1;
  const a = (Math.abs(deg) * Math.PI) / 180;
  const k = Math.max(w / Math.max(1, h), h / Math.max(1, w));
  return Math.cos(a) + Math.sin(a) * k;
}

/** The inner box a ratio crop leaves in a frame ("4/3"), centered; the frame itself when none. */
export function ratioBox(w: number, h: number, ratio: string): { x: number; y: number; w: number; h: number } {
  const m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(ratio || "");
  if (!m) return { x: 0, y: 0, w, h };
  const want = Number(m[1]) / Number(m[2]);
  if (!(want > 0)) return { x: 0, y: 0, w, h };
  let bw = w, bh = w / want;
  if (bh > h) { bh = h; bw = h * want; }
  return { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh };
}

/**
 * The picture with its look, as SVG drawn at the origin of a box `w` x `h`
 * (the canvas; the Frame widget). `href` is the picture's address; `id` makes
 * the clip and filter names unique in the file; `color` resolves tokens.
 */
export function imageLookSvg(o: { id: string; href: string; w: number; h: number; look: ImageLook; ratio?: string; fit?: "cover" | "contain"; color: (v: string) => string; radius?: number }): string {
  const { look } = o;
  const box = ratioBox(o.w, o.h, o.ratio ?? "");
  const defs: string[] = [];
  const clipD = cropD(look.shape);
  const clipId = `clip-${o.id}`;
  const fxId = `fx-${o.id}`;
  let clip = "";
  if (clipD) {
    defs.push(`<clipPath id="${clipId}"><path d="${clipD}" transform="translate(${r(box.x)} ${r(box.y)}) scale(${r(box.w / 100)} ${r(box.h / 100)})"/></clipPath>`);
    clip = ` clip-path="url(#${clipId})"`;
  } else if (o.ratio || look.zoom !== 100 || look.straighten || look.panX || look.panY || (o.radius ?? 0) > 0) {
    defs.push(`<clipPath id="${clipId}"><rect x="${r(box.x)}" y="${r(box.y)}" width="${r(box.w)}" height="${r(box.h)}" rx="${r(o.radius ?? 0)}"/></clipPath>`);
    clip = ` clip-path="url(#${clipId})"`;
  }
  const filter = adjustFilterSvg(fxId, look.adjust, o.color);
  if (filter) defs.push(filter);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const z = (look.zoom / 100) * straightenCover(look.straighten, box.w, box.h);
  const tx = (look.panX / 100) * (box.w * (z - 1)) / 2;
  const ty = (look.panY / 100) * (box.h * (z - 1)) / 2;
  const tf: string[] = [];
  if (tx || ty) tf.push(`translate(${r(tx)} ${r(ty)})`);
  if (z !== 1 || look.straighten || look.flipH || look.flipV) {
    tf.push(`translate(${r(cx)} ${r(cy)})`);
    if (look.straighten) tf.push(`rotate(${r(look.straighten)})`);
    tf.push(`scale(${r(z * (look.flipH ? -1 : 1))} ${r(z * (look.flipV ? -1 : 1))})`);
    tf.push(`translate(${r(-cx)} ${r(-cy)})`);
  }
  const par = o.fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const img = `<image href="${escAttr(o.href)}" x="${r(box.x)}" y="${r(box.y)}" width="${r(box.w)}" height="${r(box.h)}" preserveAspectRatio="${par}"${filter ? ` filter="url(#${fxId})"` : ""}/>`;
  const turned = tf.length ? `<g transform="${tf.join(" ")}">${img}</g>` : img;
  const over: string[] = [];
  const a = look.adjust;
  if (a.tint && a.tintAmount) over.push(`<rect x="${r(box.x)}" y="${r(box.y)}" width="${r(box.w)}" height="${r(box.h)}" fill="${escAttr(o.color(a.tint))}" opacity="${r(a.tintAmount / 100 * 0.6)}" style="mix-blend-mode:color"/>`);
  if (a.vignette) {
    const vid = `vg-${o.id}`;
    defs.push(`<radialGradient id="${vid}" cx="0.5" cy="0.5" r="0.72"><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${r(a.vignette / 100 * 0.85)}"/></radialGradient>`);
    over.push(`<rect x="${r(box.x)}" y="${r(box.y)}" width="${r(box.w)}" height="${r(box.h)}" fill="url(#${vid})"/>`);
  }
  return `${defs.length ? `<defs>${defs.join("")}</defs>` : ""}<g${clip}>${turned}${over.join("")}</g>`;
}

/**
 * The same look on a web page or a document: CSS variables on the picture's
 * root (read by the Image widget's look CSS) and the SVG defs the CSS points
 * at. Null when the picture is as it is.
 */
export function imageLookWeb(id: string, look: ImageLook, aspect: number, color: (v: string) => string): { vars: string[]; defs: string } | null {
  if (!hasLook(look)) return null;
  const vars: string[] = [];
  const defs: string[] = [];
  const clipD = cropD(look.shape);
  if (look.shape === "circle") vars.push("--ds-fx-clip:ellipse(50% 50%)");
  else if (look.shape === "rounded") vars.push("--ds-fx-clip:inset(0 round 12%)");
  else if (clipD) {
    defs.push(`<clipPath id="clip-${id}" clipPathUnits="objectBoundingBox"><path transform="scale(0.01)" d="${clipD}"/></clipPath>`);
    vars.push(`--ds-fx-clip:url(#clip-${id})`);
  }
  const z = (look.zoom / 100) * straightenCover(look.straighten, aspect, 1);
  const tf: string[] = [];
  if (look.panX || look.panY) tf.push(`translate(${r((look.panX / 100) * ((z - 1) / 2) * 100)}%,${r((look.panY / 100) * ((z - 1) / 2) * 100)}%)`);
  if (look.straighten) tf.push(`rotate(${r(look.straighten)}deg)`);
  if (z !== 1 || look.flipH || look.flipV) tf.push(`scale(${r(z * (look.flipH ? -1 : 1))},${r(z * (look.flipV ? -1 : 1))})`);
  if (tf.length) vars.push(`--ds-fx-t:${tf.join(" ")}`);
  const filter = adjustFilterSvg(`fx-${id}`, look.adjust, color);
  if (filter) { defs.push(filter); vars.push(`--ds-fx-f:url(#fx-${id})`); }
  const a = look.adjust;
  if (a.tint && a.tintAmount) vars.push(`--ds-fx-tint:${color(a.tint) || a.tint}`, `--ds-fx-tinta:${r(a.tintAmount / 100 * 0.6)}`);
  if (a.vignette) vars.push(`--ds-fx-vig:${r(a.vignette / 100 * 0.85)}`);
  return { vars, defs: defs.length ? `<svg class="ds-fx-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${defs.join("")}</defs></svg>` : "" };
}

/** The look CSS of the Image widget, written once on a page that uses it. */
export const IMAGE_LOOK_CSS = ".ds-img .ds-fx{display:block;position:relative;overflow:hidden;clip-path:var(--ds-fx-clip,none)}.ds-img .ds-fx img{transform:var(--ds-fx-t,none);filter:var(--ds-fx-f,none)}"
  + ".ds-img .ds-fx::before{content:\"\";position:absolute;inset:0;z-index:1;pointer-events:none;background:var(--ds-fx-tint,transparent);opacity:var(--ds-fx-tinta,0);mix-blend-mode:color}"
  + ".ds-img .ds-fx::after{content:\"\";position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,var(--ds-fx-vig,0)) 100%)}"
  + ".ds-fx-defs{position:absolute;width:0;height:0;overflow:hidden}";

function escAttr(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/* ── Remove background (11 Nov 2026 port) ──────────────────────────────── */

/**
 * The older Creative Studio's Remove background, reused as it was: LUMEN's
 * image studio edit on a Media Library picture (POST
 * /api/v1/my-brand/image-studio/:assetId/edit with { edits: { bg_remove: true } }),
 * behind the same catalog key (my_brand_bg_remove, a spend). It answers a NEW
 * library picture; the first one stays in the library.
 */
export const REMOVE_BACKGROUND = {
  feature: "my_brand_bg_remove",
  path: (assetId: string) => `/api/v1/my-brand/image-studio/${encodeURIComponent(assetId)}/edit`,
  body: { edits: { bg_remove: true } },
} as const;

/** The picture after Remove background answered (envelope or not), or null when no picture came back. */
export function pictureAfterRemoval<T extends { src: string; alt: string; assetId?: string }>(img: T, answer: unknown): T | null {
  const a = (answer ?? {}) as Record<string, unknown>;
  const d = (a.data && typeof a.data === "object" ? a.data : a) as Record<string, unknown>;
  const id = String(d.assetId ?? d.asset_id ?? "").toLowerCase();
  const url = String(d.url ?? "");
  if (!id || !url) return null;
  // Its own size and formats are the new file's: the old srcset no longer applies.
  const { sizes: _s, variants: _v, ...rest } = img as T & { sizes?: unknown; variants?: unknown };
  void _s; void _v;
  return { ...(rest as T), src: url, assetId: id };
}
