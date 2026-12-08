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
import { NEUTRAL_BRAND_KIT, fontStack, type BrandKit } from "../lib/brandKit";
import { socialReelPages, socialPostPage, type ReelEnd } from "../design/socialReel";
import { makeVideo } from "../design/ui/videoExport";
import { rasterize } from "../design/ui/exporters";
import { compileCanvas } from "../design/canvas";
import { pagesAtSize } from "../design/animateFrames";
import { browserMeasure } from "../design/ui/textMeasure";
import { tldrDeck, TLDR_IDS, isInfoId, type TldrFormat, type TldrId, type WidthOf } from "../design/samples/tldrTemplates";
import { pdfFromJpegs } from "../design/video/pdf";
import { loadKitFonts } from "./kitFonts";

/** What a TLDR job may ask for in one render (one wake-up of the render server, scope section 5). */
export type TldrOutput = "post" | "slides" | "pdf" | "reel" | "story" | "loop";

export interface SocialRenderJob {
  /** "tldr": one of the TLDR templates (design/samples/tldrTemplates.ts) from its fields: every output asked for, in one job. */
  kind: "reel" | "post" | "tldr";
  /** kind "tldr": the template id, its fields (the words IDA wrote; code cleans them), and which outputs to make. */
  template_id?: string;
  fields?: unknown;
  outputs?: TldrOutput[];
  screens: string[];
  title?: string;
  end?: ReelEnd;
  kit?: BrandKit | null;
  business?: string;
  template?: string | null;
  seconds?: number;
  size?: "reel" | "square" | "portrait";
}

/** The one file type a multi-output job returns: a JSON list of files, each base64 (the render server's answer carries one body). */
export const BUNDLE_MIME = "application/vnd.ida.bundle+json";
export interface BundleFile { name: string; mime: string; base64: string; width: number; height: number; seconds: number | null }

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

async function base64OfBytes(bytes: Uint8Array): Promise<string> {
  return base64Of(new Blob([bytes as BlobPart]));
}

/**
 * A TLDR template, every output the job asks for, from ONE page load: the post picture (1:1 or 4:5), a carousel's
 * slides (4:5 PNGs) and its PDF, the reel (MP4 1080 x 1920; a carousel's is its slideshow), the story (the story
 * frames of the stat and the how-to). Nothing is made that was not asked for.
 */
/**
 * An infographic (7 Dec 2026: one 4:5 frame, a background picture or a real chart, one or two short sentences):
 * "post" is the still picture (PNG 1080 x 1350) and "loop" the same frame moving for about 8 seconds (MP4 1080 x 1350,
 * silent, made to loop). The picture comes in with the fields (a data picture); the words are measured in the
 * business's own heading font so a marked word sits exactly on its marker.
 */
/** A picture's width over its height: an SVG's own viewBox (or width and height), else what the browser reads. Null when unknown. */
export function svgAspect(svg: string): number | null {
  const tag = /<svg\b[^>]*>/i.exec(svg)?.[0] || "";
  const vb = /\bviewBox\s*=\s*["']\s*[-\d.eE]+[\s,]+[-\d.eE]+[\s,]+([\d.eE]+)[\s,]+([\d.eE]+)\s*["']/i.exec(tag);
  if (vb && Number(vb[1]) > 0 && Number(vb[2]) > 0) return Number(vb[1]) / Number(vb[2]);
  const w = /\bwidth\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i.exec(tag), h = /\bheight\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i.exec(tag);
  return w && h && Number(w[1]) > 0 && Number(h[1]) > 0 ? Number(w[1]) / Number(h[1]) : null;
}
async function logoAspectOf(src: string | null | undefined): Promise<number | null> {
  if (!src) return null;
  try {
    const m = /^data:image\/svg\+xml(;[^,]*)?,(.*)$/is.exec(src);
    if (m) { const a = svgAspect(/;base64/i.test(m[1] || "") ? atob(m[2]) : decodeURIComponent(m[2])); if (a) return a; }
    const img = new Image();
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("logo")); img.src = src; });
    return img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : null;
  } catch { return null; }
}

async function infoRender(job: SocialRenderJob): Promise<SocialRenderResult> {
  const id = String(job.template_id || "");
  if (!isInfoId(id)) return { ok: false, error: `no template ${id}` };
  const kit = kitOf(job.kit);
  await loadKitFonts(kit);
  const measure = browserMeasure();
  const family = fontStack(kit, "heading");
  const widthOf: WidthOf | undefined = measure ? (text, size, weight) => measure(text, { family, size, weight }) : undefined;
  const wanted = new Set<TldrOutput>(job.outputs?.length ? job.outputs : ["post", "loop"]);
  const deck = tldrDeck(id, job.fields, { format: "portrait", business: job.business, end: job.end, widthOf, logo: !!kit.logo_url, logoAspect: await logoAspectOf(kit.logo_url) });
  if (!deck) return { ok: false, error: "the words do not fill this look" };
  const files: BundleFile[] = [];
  if (wanted.has("post")) {
    const { blob } = await rasterize(compileCanvas(deck.stillDoc ?? deck.pages[deck.still], { kit, withBleed: false, measure }), 1, "image/png");
    files.push({ name: "post.png", mime: "image/png", base64: await base64Of(blob), width: 1080, height: 1350, seconds: null });
  }
  if (wanted.has("loop")) {
    const v = await makeVideo({ kind: "mp4", pages: deck.pages, kit, size: "portrait", measure });
    files.push({ name: "loop.mp4", mime: "video/mp4", base64: await base64Of(v.blob), width: v.width, height: v.height, seconds: v.seconds });
  }
  const bytes = new TextEncoder().encode(JSON.stringify({ files }));
  return { ok: true, base64: await base64OfBytes(bytes), mime: BUNDLE_MIME, width: 1080, height: 1350, seconds: files.find((f) => f.seconds)?.seconds ?? null, template: id };
}

async function tldrRender(job: SocialRenderJob): Promise<SocialRenderResult> {
  if (isInfoId(job.template_id)) return infoRender(job);
  const id = String(job.template_id || "") as TldrId;
  if (!TLDR_IDS.includes(id)) return { ok: false, error: `no template ${id}` };
  const kit = kitOf(job.kit);
  await loadKitFonts(kit);
  const measure = browserMeasure();
  const wanted = new Set<TldrOutput>(job.outputs?.length ? job.outputs : ["post"]);
  const base = { business: job.business, end: job.end };
  const png = async (page: Parameters<typeof compileCanvas>[0], w: number, h: number) => {
    const [sized] = pagesAtSize([page], w, h);
    const { blob } = await rasterize(compileCanvas(sized, { kit, withBleed: false, measure }), 1, "image/png");
    return blob;
  };
  const files: BundleFile[] = [];
  const add = async (name: string, mime: string, blob: Blob | Uint8Array, width: number, height: number, seconds: number | null = null) => {
    files.push({ name, mime, base64: blob instanceof Blob ? await base64Of(blob) : await base64OfBytes(blob), width, height, seconds });
  };
  const feed: TldrFormat = job.size === "square" ? "square" : "portrait";
  if (wanted.has("post") || wanted.has("slides") || wanted.has("pdf")) {
    const isCarousel = id === "ia-tldr-carousel";
    // A carousel's slides are always 4:5 (LinkedIn's PDF and the feed); a single post follows the job's size (the how-to's feed picture is portrait).
    const deck = tldrDeck(id, job.fields, { ...base, format: isCarousel ? "portrait" : feed });
    if (!deck) return { ok: false, error: "the words do not fill this template" };
    const { width, height } = { width: 1080, height: isCarousel ? 1350 : feed === "square" ? 1080 : 1350 };
    if (wanted.has("post")) await add("post.png", "image/png", await png(deck.pages[deck.still], width, height), width, height);
    if (isCarousel && (wanted.has("slides") || wanted.has("pdf"))) {
      const jpegs: { jpeg: Uint8Array; width: number; height: number }[] = [];
      for (let i = 0; i < deck.pages.length; i++) {
        const page = deck.pages[i];
        if (wanted.has("slides")) await add(`slide-${String(i + 1).padStart(2, "0")}.png`, "image/png", await png(page, 1080, 1350), 1080, 1350);
        if (wanted.has("pdf")) {
          const { blob } = await rasterize(compileCanvas(page, { kit, withBleed: false, measure }), 1, "image/jpeg", 0.92);
          jpegs.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: 1080, height: 1350 });
        }
      }
      if (wanted.has("pdf")) await add("carousel.pdf", "application/pdf", pdfFromJpegs(jpegs, String((job.fields as { hook?: string })?.hook || "Carousel")), 1080, 1350);
    }
  }
  for (const kind of ["reel", "story"] as const) {
    if (!wanted.has(kind)) continue;
    const deck = tldrDeck(id, job.fields, { ...base, format: "story", ...(kind === "story" ? { variant: "story" as const } : {}) });
    if (!deck) return { ok: false, error: "the words do not fill this template" };
    const v = await makeVideo({ kind: "mp4", pages: deck.pages, kit, size: "reel", measure });
    await add(`${kind}.mp4`, "video/mp4", v.blob, v.width, v.height, v.seconds);
  }
  const first = files[0];
  const bundle = JSON.stringify({ files });
  const bytes = new TextEncoder().encode(bundle);
  return { ok: true, base64: await base64OfBytes(bytes), mime: BUNDLE_MIME, width: first?.width ?? 0, height: first?.height ?? 0, seconds: files.find((f) => f.seconds)?.seconds ?? null, template: id };
}

export async function idaSocialRender(job: SocialRenderJob): Promise<SocialRenderResult> {
  try {
    if (job.kind === "tldr") return await tldrRender(job);
    const kit = kitOf(job.kit);
    await loadKitFonts(kit);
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
