/**
 * design/ui/videoExport.ts — MP4 and GIF from a moving design, in the browser
 * (Animate, approved Canvas mockup piece 14, 16 Nov 2026). No server, no
 * paid service, no model: each frame is the engine's SVG at that moment
 * (design/animateFrames.ts), drawn on a canvas like the PNG download
 * (exporters.ts), then
 *   MP4  the browser's own H.264 encoder (WebCodecs VideoEncoder), boxed by
 *        design/video/mp4.ts; 30 frames a second; no sound track (silent);
 *   GIF  design/video/gif.ts; 10 frames a second; loops forever.
 */
import type { BrandKit } from "../../lib/brandKit";
import type { DesignDoc } from "../schema";
import { compileCanvas } from "../canvas";
import { GIF_FPS, MP4_FPS, frameTimes, timeline, VIDEO_SIZES, type VideoSizeId } from "../animate";
import { frameSvg, pagesAtSize } from "../animateFrames";
import { muxMp4, type Mp4Sample } from "../video/mp4";
import { GifWriter } from "../video/gif";
import { toDataUrl } from "./exporters";
import type { TextMeasure } from "../canvas";

export interface VideoJob {
  kind: "mp4" | "gif";
  pages: DesignDoc[];
  kit: BrandKit;
  size: VideoSizeId;
  measure?: TextMeasure;
  /** 0 to 1, as the frames are made. */
  onProgress?: (share: number) => void;
}

export interface VideoResult {
  blob: Blob;
  width: number;
  height: number;
  seconds: number;
  frames: number;
  /** Pictures that could not be read (left out, as in the PNG download). */
  missing: number;
}

/** Can this browser make an MP4 here (WebCodecs with H.264)? */
export async function canMakeMp4(width = 1080, height = 1920): Promise<string | null> {
  const VE = (globalThis as { VideoEncoder?: typeof VideoEncoder }).VideoEncoder;
  if (!VE) return null;
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.640033"]) {
    try {
      const r = await VE.isConfigSupported({ codec, width, height, bitrate: 6_000_000, framerate: MP4_FPS, avc: { format: "avc" } });
      if (r.supported) return codec;
    } catch { /* try the next */ }
  }
  return null;
}

/** Draws frames (SVG strings) onto one canvas, pictures inlined once for the whole video. */
async function painter(width: number, height: number, images: string[]) {
  const data = new Map<string, string>();
  let missing = 0;
  for (const src of images) {
    const d = await toDataUrl(src);
    if (d) data.set(src, d); else missing++;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  const draw = async (svg: string) => {
    let s = svg;
    for (const [src, d] of data) s = s.split(`href="${src.replace(/&/g, "&amp;")}"`).join(`href="${d}"`);
    const url = URL.createObjectURL(new Blob([s], { type: "image/svg+xml" }));
    try {
      const img = new Image();
      img.decoding = "sync";
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("A frame could not be drawn.")); img.src = url; });
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, width, height);
      g.drawImage(img, 0, 0, width, height);
    } finally { URL.revokeObjectURL(url); }
  };
  return { canvas, g, draw, missing };
}

/** The design as an MP4 or a GIF at one of the three video sizes. */
export async function makeVideo(job: VideoJob): Promise<VideoResult> {
  const size = VIDEO_SIZES.find((s) => s.id === job.size) ?? VIDEO_SIZES[0];
  const { width, height } = size;
  const pages = pagesAtSize(job.pages, width, height);
  const tl = timeline(pages);
  const fps = job.kind === "mp4" ? MP4_FPS : GIF_FPS;
  const times = frameTimes(tl.total, fps);
  const opts = { kit: job.kit, measure: job.measure, now: Date.now(), tl };
  const images = [...new Set(pages.flatMap((p) => compileCanvas(p, { kit: job.kit, withBleed: false }).images))];
  const paint = await painter(width, height, images);
  if (job.kind === "gif") {
    const gif = new GifWriter(width, height);
    for (let i = 0; i < times.length; i++) {
      await paint.draw(frameSvg(pages, times[i], opts).svg);
      gif.addFrame(paint.g.getImageData(0, 0, width, height).data, 100 / fps);
      job.onProgress?.((i + 1) / times.length);
      if (i % 5 === 4) await new Promise((r) => setTimeout(r, 0));
    }
    const bytes = gif.finish();
    return { blob: new Blob([bytes as BlobPart], { type: "image/gif" }), width, height, seconds: tl.total, frames: times.length, missing: paint.missing };
  }
  const codec = await canMakeMp4(width, height);
  if (!codec) throw new Error("This browser cannot make an MP4. Use Chrome, Edge or Safari (version 17 or later), or save a GIF.");
  const samples: Mp4Sample[] = [];
  // Filled by the encoder's callbacks.
  const got: { avcC: Uint8Array | null; failed: Error | null } = { avcC: null, failed: null };
  const enc = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({ data, key: chunk.type === "key" });
      const d = meta?.decoderConfig?.description;
      if (d && !got.avcC) got.avcC = d instanceof ArrayBuffer ? new Uint8Array(d.slice(0)) : new Uint8Array((d as ArrayBufferView).buffer.slice((d as ArrayBufferView).byteOffset, (d as ArrayBufferView).byteOffset + (d as ArrayBufferView).byteLength));
    },
    error: (e) => { got.failed = e instanceof Error ? e : new Error(String(e)); },
  });
  enc.configure({ codec, width, height, bitrate: width * height >= 1920 * 1080 ? 8_000_000 : 6_000_000, framerate: fps, latencyMode: "quality", avc: { format: "avc" } });
  const frameUs = Math.round(1_000_000 / fps);
  for (let i = 0; i < times.length; i++) {
    if (got.failed) break;
    await paint.draw(frameSvg(pages, times[i], opts).svg);
    const frame = new VideoFrame(paint.canvas, { timestamp: i * frameUs, duration: frameUs });
    enc.encode(frame, { keyFrame: i % (fps * 2) === 0 });
    frame.close();
    job.onProgress?.((i + 1) / times.length);
    // Let the encoder catch up so frames do not pile up in memory.
    while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5));
  }
  await enc.flush();
  enc.close();
  if (got.failed) throw got.failed;
  if (!got.avcC) throw new Error("The video encoder gave no description; try again or save a GIF.");
  const bytes = muxMp4({ width, height, fps, avcC: got.avcC, samples });
  return { blob: new Blob([bytes as BlobPart], { type: "video/mp4" }), width, height, seconds: tl.total, frames: samples.length, missing: paint.missing };
}
