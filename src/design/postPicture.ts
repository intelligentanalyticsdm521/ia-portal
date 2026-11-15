/**
 * design/postPicture.ts — the post builder's round trip to the one Design
 * Studio (Brandon, 11 Nov 2026: "Social Studio" is Social Hub; its post
 * builder gets "Create this with Canvas Studio", and a photo already in the
 * post gets "Edit in Media Studio").
 *
 *   Create this with Canvas Studio  Canvas Studio (mode designhub) opens at
 *                                   the size of the post's network(s) and
 *                                   format: postCanvasSize.
 *   Edit in Media Studio            Media Studio (mode logo) opens with the
 *                                   post's photo on the canvas at its size:
 *                                   photoEditSite.
 *   Use in this post                our code draws the PNG and stores it in
 *                                   the asset library (ui/PostPictureStudio),
 *                                   then attachPicture adds it to THIS post
 *                                   or replacePicture swaps the edited photo,
 *                                   in place. Never a new post, never a model
 *                                   call (feedback_ai_writes_content_code_converts).
 *
 * Pure: no DOM, no React (test/social-hub.test.mjs runs it directly).
 */
import { CANVAS_SIZES, blankCanvasSite, resizeDesign, type NamedSize } from "./canvasSizes";
import { socialSample } from "./samples/canvas";
import type { DesignSite, PageSize, WidgetNode } from "./schema";

/** The post builder's Content type. */
export type PostFormat = "post" | "story" | "reel";

const SIZE = (id: string): NamedSize => {
  const s = CANVAS_SIZES.find((n) => n.id === id);
  if (!s) throw new Error(`No canvas size "${id}"`);
  return s;
};

/**
 * The canvas size for the post as it is set up now:
 *   a Story or a Reel           Story, 1080 x 1920 (tall);
 *   a feed post on LinkedIn only LinkedIn, 1200 x 627;
 *   a feed post on X only        X post, 1600 x 900;
 *   any other feed post          Square post, 1080 x 1080 (Facebook and
 *                                Instagram, or a mix: square shows whole
 *                                on every network).
 */
export function postCanvasSize(format: PostFormat | string | null | undefined, networks: Iterable<string> = []): NamedSize {
  if (format === "story" || format === "reel") return SIZE("story");
  const set = new Set([...networks].map((n) => String(n).toLowerCase()));
  if (set.size === 1 && set.has("linkedin")) return SIZE("linkedin");
  if (set.size === 1 && set.has("x")) return SIZE("x");
  return SIZE("square");
}

/**
 * The design Canvas Studio opens with from a post: the in-brand post starter,
 * fitted to the post's size (scaled and centered), named for the post.
 */
export function canvasPostSite(size: NamedSize, business: string): DesignSite {
  const start = socialSample(business, "designhub");
  const fitted = size.id === "square" ? start : resizeDesign(start, 0, { ...size.size }, "fit");
  return { ...fitted, pages: fitted.pages.map((p, i) => (i === 0 ? { ...p, title: `Post picture (${size.label})` } : p)) };
}

/** The longest side a photo opens at in Media Studio (a 6000 px camera photo is drawn at 4096). */
export const PHOTO_MAX_SIDE = 4096;

/** The photo's own size in pixels, kept to PHOTO_MAX_SIDE; a photo that does not say its size opens square. */
export function photoSize(width: number | null | undefined, height: number | null | undefined): PageSize {
  const w = Number(width) || 0, h = Number(height) || 0;
  if (w < 16 || h < 16) return { width: 1080, height: 1080, unit: "px" };
  const k = Math.min(1, PHOTO_MAX_SIDE / Math.max(w, h));
  return { width: Math.round(w * k), height: Math.round(h * k), unit: "px" };
}

/** A photo already on the post: what Edit in Media Studio opens. */
export interface PostPhoto {
  assetId: string;
  url: string;
  width?: number | null;
  height?: number | null;
}

/** The id the photo has on the Media Studio canvas (it fills the page). */
export const PHOTO_WIDGET_ID = "post-photo";

/** Media Studio with the post's photo filling a canvas of its own size. */
export function photoEditSite(photo: PostPhoto, business: string): DesignSite {
  const size = photoSize(photo.width, photo.height);
  const site = blankCanvasSite("logo", size, "Post photo", business);
  const image: WidgetNode = {
    id: PHOTO_WIDGET_ID,
    type: "image",
    content: { image: { src: photo.url, alt: "", width: size.width, height: size.height, origin: "library", assetId: photo.assetId } },
    options: { fit: "cover" },
    frame: { x: 0, y: 0, w: size.width, h: size.height },
  };
  return {
    ...site,
    pages: site.pages.map((p, i) => (i === 0
      ? { ...p, sections: p.sections.map((s, j) => (j === 0 ? { ...s, columns: s.columns.map((c, k) => (k === 0 ? { ...c, widgets: [image] } : c)) } : s)) }
      : p)),
  };
}

/** A picture on the post (the post builder's attachment row). */
export interface PostPictureLike { asset_id: string }

/** Use in this post (Canvas Studio): the new picture joins THIS post's pictures, unless the post is full. */
export function attachPicture<T extends PostPictureLike>(list: T[], picture: T, max: number): T[] {
  if (list.some((a) => a.asset_id.toLowerCase() === picture.asset_id.toLowerCase())) return list;
  if (list.length >= max) return list;
  return [...list, picture];
}

/** Use in this post (Media Studio): the edited picture takes the photo's place on THIS post, in the same spot. */
export function replacePicture<T extends PostPictureLike>(list: T[], oldId: string, picture: T): T[] {
  const at = list.findIndex((a) => a.asset_id === oldId);
  if (at < 0) return [...list, picture];
  return list.map((a, i) => (i === at ? picture : a));
}

/** The upload answer, envelope or not (LUMEN /my-brand/assets/upload): the stored picture's id, address and size. */
export function uploadedPicture(r: unknown): { assetId: string; url: string | null; width: number | null; height: number | null } | null {
  const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
  const d = (o.data && typeof o.data === "object" ? o.data : o) as Record<string, unknown>;
  const id = d.assetId ?? d.asset_id;
  if (!id) return null;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  return { assetId: String(id), url: typeof d.url === "string" ? d.url : null, width: num(d.width ?? d.width_px), height: num(d.height ?? d.height_px) };
}

/** The file name the stored picture gets: the design's name, letters and numbers only. */
export function pictureFileName(title: string | null | undefined): string {
  return `${String(title || "post").replace(/[^A-Za-z0-9 -]+/g, "").trim() || "post"}.png`;
}
