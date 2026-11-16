/**
 * render/socialRender.ts — the page arion-api's server opens in headless Chromium to make a social
 * draft's reel (MP4) or post picture (PNG) with CANVAS STUDIO'S OWN CODE (IDA runs your social media,
 * approved by Brandon 16 Nov 2026, questions 5 and 6; arion-api lib/socialPlan/canvasRender.js).
 *
 *   window.idaSocialRender(job) -> { ok, base64, mime, width, height, seconds, template } | { ok: false, error }
 *
 *   job.kind "reel"  design/socialReel.ts socialReelPages (our reel templates, the words IDA wrote, the
 *                    plan's end screen) -> design/ui/videoExport.ts makeVideo: each frame the canvas
 *                    compiler's SVG, the browser's own H.264 encoder (WebCodecs) in our own MP4 muxer,
 *                    silent, 30 frames a second, 1080 x 1920
 *   job.kind "post"  design/socialReel.ts socialPostPage -> design/ui/exporters.ts rasterize: PNG
 *
 * The business's brand kit comes in with the job (platform-api's one kit, read by arion-api). Nothing
 * here signs in, reads a business, calls a model or a paid service. Built by Vite as its own page
 * (render/social.html), so it carries none of the app: no sign-in, no routes.
 */
import { NEUTRAL_BRAND_KIT, type BrandKit } from "../lib/brandKit";
import { socialReelPages, socialPostPage, type ReelEnd } from "../design/socialReel";
import { makeVideo } from "../design/ui/videoExport";
import { rasterize } from "../design/ui/exporters";
import { compileCanvas } from "../design/canvas";
import { pagesAtSize } from "../design/animateFrames";
import { browserMeasure } from "../design/ui/textMeasure";

export interface SocialRenderJob {
  kind: "reel" | "post";
  screens: string[];
  title?: string;
  end?: ReelEnd;
  kit?: BrandKit | null;
  business?: string;
  template?: string | null;
  seconds?: number;
  size?: "reel" | "square" | "portrait";
}

export type SocialRenderResult =
  | { ok: true; base64: string; mime: string; width: number; height: number; seconds: number | null; template: string }
  | { ok: false; error: string };

/** A brand kit from the job, read leniently over the neutral one (never another business's colors). */
export function kitOf(raw: unknown): BrandKit {
  const k = raw && typeof raw === "object" ? (raw as Partial<BrandKit>) : null;
  if (!k || !k.colours || typeof k.colours.primary !== "string") return NEUTRAL_BRAND_KIT;
  return { ...NEUTRAL_BRAND_KIT, ...k, colours: { ...NEUTRAL_BRAND_KIT.colours, ...k.colours }, fonts: { ...NEUTRAL_BRAND_KIT.fonts, ...(k.fonts || {}) } } as BrandKit;
}

async function base64Of(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function idaSocialRender(job: SocialRenderJob): Promise<SocialRenderResult> {
  try {
    const kit = kitOf(job.kit);
    const measure = browserMeasure();
    if (job.kind === "reel") {
      const { pages, template } = socialReelPages({ screens: job.screens || [], end: job.end, business: job.business, template: job.template, seconds: job.seconds });
      const v = await makeVideo({ kind: "mp4", pages, kit, size: "reel", measure });
      return { ok: true, base64: await base64Of(v.blob), mime: "video/mp4", width: v.width, height: v.height, seconds: v.seconds, template };
    }
    const portrait = job.size === "portrait";
    const { page, template } = socialPostPage({ screens: job.screens?.length ? job.screens : [job.title || ""], end: job.end, business: job.business, portrait });
    const height = portrait ? 1350 : 1080;
    // The page is laid out at the post's own size; pagesAtSize keeps it as it is (it only refits another size).
    const [sized] = pagesAtSize([page], 1080, height);
    const compiled = compileCanvas(sized, { kit, withBleed: false, measure });
    const { blob } = await rasterize(compiled, 1, "image/png");
    return { ok: true, base64: await base64Of(blob), mime: "image/png", width: 1080, height, seconds: null, template };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

declare global {
  interface Window { idaSocialRender?: typeof idaSocialRender }
}
if (typeof window !== "undefined") window.idaSocialRender = idaSocialRender;
