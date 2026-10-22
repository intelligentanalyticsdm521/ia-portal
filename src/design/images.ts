/**
 * design/images.ts — every picture the engine draws goes through here.
 *
 *   · width and height always (no layout shift); when the author's picture has
 *     none, the compiler notes it and the weight readout names it;
 *   · srcset from the sizes the media library made, and `sizes` from the
 *     column the picture sits in;
 *   · modern formats (AVIF, WebP) as <source> in a <picture> when the library
 *     made them;
 *   · lazy below the first screen; the first picture on the first screen is
 *     eager with fetchpriority=high (it is usually the LCP element).
 */
import type { ImageValue, SlotValue } from "./schema";
import { attrs, esc, safeSrc } from "./html";
import type { RenderCtx } from "./widgets/types";
import { BP_PHONE } from "./tokens";

export function asImage(v: SlotValue | undefined): ImageValue | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as unknown as ImageValue;
  return typeof o.src === "string" && o.src ? o : null;
}

/** The `sizes` attribute for a picture in a column of this share. */
export function sizesFor(ctx: RenderCtx, maxPx?: number): string {
  const col = Math.max(1, Math.round(ctx.contentWidth * Math.max(0.05, Math.min(1, ctx.colShare))));
  const desk = maxPx ? Math.min(maxPx, col) : col;
  return `(max-width:${BP_PHONE}px) 100vw, ${desk}px`;
}

export interface PictureOpts {
  className?: string;
  /** Extra attributes on the <img> (already rendered). */
  extra?: string;
  /** Force lazy even above the fold (a logo is small, never the LCP). */
  lazy?: boolean;
  /** Never claim the LCP slot (logos, icons). */
  noLcp?: boolean;
  maxPx?: number;
}

export function pictureHtml(img: ImageValue, ctx: RenderCtx, o: PictureOpts = {}): string {
  const src = safeSrc(img.src);
  if (!src) return "";
  const w = typeof img.width === "number" && img.width > 0 ? Math.round(img.width) : undefined;
  const h = typeof img.height === "number" && img.height > 0 ? Math.round(img.height) : undefined;
  if (!w || !h) ctx.note("image-no-size", src);
  if (!img.alt) ctx.note("image-no-alt", src);
  let eager = false;
  let high = false;
  if (ctx.aboveFold && !o.lazy) {
    eager = true;
    if (!o.noLcp && ctx.claimLcp()) high = true;
  }
  const srcset = Array.isArray(img.sizes) && img.sizes.length
    ? [...img.sizes].sort((a, b) => a.w - b.w).map((s) => `${safeSrc(s.src)} ${Math.round(s.w)}w`).join(", ")
    : "";
  const sizes = srcset ? sizesFor(ctx, o.maxPx) : "";
  const tag = `<img${attrs([
    ["class", o.className],
    ["src", src],
    ["srcset", srcset],
    ["sizes", sizes],
    ["alt", img.alt ?? ""],
    ["width", w],
    ["height", h],
    ["loading", eager ? "eager" : "lazy"],
    ["fetchpriority", high ? "high" : undefined],
    ["decoding", "async"],
  ])}${o.extra ?? ""}>`;
  // `alt=""` must survive `attrs` (which drops empties) for decorative pictures.
  const withAlt = img.alt ? tag : tag.replace("<img", '<img alt=""');
  const variants = Array.isArray(img.variants) ? img.variants.filter((v) => v && v.type && v.srcset) : [];
  if (!variants.length) return withAlt;
  const order = (t: string) => (t === "image/avif" ? 0 : t === "image/webp" ? 1 : 2);
  const sources = [...variants].sort((a, b) => order(a.type) - order(b.type))
    .map((v) => `<source type="${esc(v.type)}" srcset="${esc(v.srcset)}"${sizes ? ` sizes="${esc(sizes)}"` : ""}>`).join("");
  return `<picture>${sources}${withAlt}</picture>`;
}
