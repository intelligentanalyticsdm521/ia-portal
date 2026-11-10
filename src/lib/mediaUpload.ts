// src/lib/mediaUpload.ts - the Media Library uploader's file rules and the video upload
// (10 Nov 2026, FIX flow: there was no video upload anywhere in the Portal, so reels and the
// TikTok and YouTube publishers had nothing to post).
//
// ONE uploader, two kinds of file. A picture goes as before (one JSON call with a data URL,
// POST /api/v1/my-brand/assets/upload). A video goes to LUMEN in pieces (lib/myBrand/mediaVideo.js
// there):
//   POST /api/v1/my-brand/assets/video/start                    { content_type, size, filename }
//   PUT  /api/v1/my-brand/assets/video/:uploadId/piece/:index   raw bytes, one piece each
//   POST /api/v1/my-brand/assets/video/:uploadId/finish         { chunks, content_type, ..., poster }
// The server is the judge of type (first bytes), size (the plan's limit) and storage (the plan's
// GB); the checks here only save the owner a long wait for a file that would be refused anyway.
//
// The transport is passed in (the Media Library page signs its own fetch; the composer uses the
// shared client), so this file stays free of React, MSAL and import.meta.env and runs under
// `node --test`. capturePoster() needs a browser and is never called by the tests.

export const IMAGE_UPLOAD_MIME = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"] as const;
export const VIDEO_UPLOAD_MIME = ["video/mp4", "video/quicktime", "video/webm"] as const;
export const ACCEPTED_MEDIA_MIME = [...IMAGE_UPLOAD_MIME, ...VIDEO_UPLOAD_MIME].join(",");

const MB = 1024 * 1024;
export const MAX_IMAGE_BYTES = 10 * MB;
/** The largest video any plan takes (the server's per-plan limit may be lower). */
export const MAX_VIDEO_BYTES = 500 * MB;

/** The words the owner reads. Plain American English, no em dashes. */
export const MEDIA_WORDS = {
  wrongType: "Upload a JPG, PNG, WEBP or SVG picture, or an MP4, MOV or WEBM video.",
  imageTooLarge: "This picture is too large. Pictures can be up to 10 MB.",
  videoTooLarge: "This video is too large. Videos can be up to 500 MB.",
  hint: "JPG, PNG, WEBP, SVG pictures up to 10 MB. MP4, MOV, WEBM videos up to 500 MB.",
  pieceFailed: "Part of the video did not arrive. Please try again.",
} as const;

/** Is this file a video the uploader takes? An empty type falls back to the name (some browsers send none for .mov). */
export function videoTypeOf(file: { type?: string; name?: string }): string | null {
  const t = String(file.type || "").toLowerCase();
  if ((VIDEO_UPLOAD_MIME as readonly string[]).includes(t)) return t;
  if (!t) {
    const n = String(file.name || "").toLowerCase();
    if (n.endsWith(".mp4") || n.endsWith(".m4v")) return "video/mp4";
    if (n.endsWith(".mov")) return "video/quicktime";
    if (n.endsWith(".webm")) return "video/webm";
  }
  return null;
}

/** Why this file cannot be uploaded, or null when it can. */
export function mediaFileProblem(file: { type?: string; name?: string; size: number }): string | null {
  const video = videoTypeOf(file);
  if (video) return file.size > MAX_VIDEO_BYTES ? MEDIA_WORDS.videoTooLarge : null;
  if (!(IMAGE_UPLOAD_MIME as readonly string[]).includes(String(file.type || "").toLowerCase())) return MEDIA_WORDS.wrongType;
  return file.size > MAX_IMAGE_BYTES ? MEDIA_WORDS.imageTooLarge : null;
}

/** The byte ranges of each piece: [start, end) for piece 0..n-1. */
export function pieceRanges(size: number, chunkBytes: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  if (!(size > 0) || !(chunkBytes > 0)) return out;
  for (let start = 0; start < size; start += chunkBytes) out.push([start, Math.min(size, start + chunkBytes)]);
  return out;
}

export interface VideoPoster {
  poster: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
}

export interface VideoTransport {
  /** POST JSON to a LUMEN path; resolves to the parsed body (the `data` envelope already unwrapped or not). */
  postJson: (path: string, body: unknown) => Promise<unknown>;
  /** PUT raw bytes (application/octet-stream) to a LUMEN path. */
  putBytes: (path: string, bytes: Blob) => Promise<unknown>;
}

export interface UploadedVideo {
  assetId: string;
  url: string | null;
  poster_url: string | null;
  width: number | null;
  height: number | null;
  mime_type: string | null;
}

const unwrap = (r: unknown): Record<string, unknown> => {
  const o = (r && typeof r === "object" ? (r as Record<string, unknown>) : {}) || {};
  const d = o.data;
  return d && typeof d === "object" ? (d as Record<string, unknown>) : o;
};

/**
 * Upload one video: start, every piece in order, finish. `onProgress` gets 0..100.
 * A refused start or finish throws with the server's own words.
 */
export async function uploadVideo(
  file: Blob & { name?: string; type?: string; size: number },
  t: VideoTransport,
  opts: { poster?: VideoPoster | null; tags?: string; onProgress?: (pct: number) => void } = {},
): Promise<UploadedVideo> {
  const contentType = videoTypeOf(file);
  if (!contentType) throw new Error(MEDIA_WORDS.wrongType);
  const started = unwrap(await t.postJson("/api/v1/my-brand/assets/video/start", {
    content_type: contentType, size: file.size, filename: file.name || null,
  }));
  const uploadId = String(started.upload_id || "");
  const chunkBytes = Number(started.chunk_bytes) || 4 * MB;
  if (!uploadId) throw new Error(MEDIA_WORDS.pieceFailed);
  const ranges = pieceRanges(file.size, chunkBytes);
  const report = (n: number) => opts.onProgress && opts.onProgress(Math.min(99, Math.round((n / Math.max(1, ranges.length)) * 100)));
  report(0);
  for (let i = 0; i < ranges.length; i++) {
    const [a, b] = ranges[i];
    await t.putBytes(`/api/v1/my-brand/assets/video/${encodeURIComponent(uploadId)}/piece/${i}`, file.slice(a, b));
    report(i + 1);
  }
  const p = opts.poster || null;
  const done = unwrap(await t.postJson(`/api/v1/my-brand/assets/video/${encodeURIComponent(uploadId)}/finish`, {
    chunks: ranges.length,
    content_type: contentType,
    filename: file.name || null,
    poster: p?.poster || null,
    duration_s: p?.duration ?? null,
    width: p?.width ?? null,
    height: p?.height ?? null,
    tags: opts.tags || null,
  }));
  if (opts.onProgress) opts.onProgress(100);
  return {
    assetId: String(done.assetId || ""),
    url: (done.url as string) || null,
    poster_url: (done.poster_url as string) || null,
    width: (done.width as number) ?? null,
    height: (done.height as number) ?? null,
    mime_type: (done.mime_type as string) || contentType,
  };
}

/**
 * The poster picture: the browser draws a frame of the video it already has (there is no
 * server video tool). Never throws; a video that will not draw resolves with poster null.
 */
export function capturePoster(file: Blob, timeoutMs = 8000): Promise<VideoPoster> {
  const none: VideoPoster = { poster: null, width: null, height: null, duration: null };
  if (typeof document === "undefined" || typeof URL === "undefined") return Promise.resolve(none);
  return new Promise((resolve) => {
    let finished = false;
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = (v: VideoPoster) => {
      if (finished) return;
      finished = true;
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      resolve(v);
    };
    const timer = setTimeout(() => finish(none), timeoutMs);
    video.muted = true;
    video.preload = "metadata";
    video.playsInline = true;
    video.onerror = () => { clearTimeout(timer); finish(none); };
    video.onloadedmetadata = () => {
      const d = Number.isFinite(video.duration) ? video.duration : 0;
      try { video.currentTime = Math.min(0.5, d > 0 ? d / 2 : 0); } catch { /* seek refused */ }
    };
    video.onseeked = () => {
      clearTimeout(timer);
      try {
        const w = video.videoWidth || 0;
        const h = video.videoHeight || 0;
        const duration = Number.isFinite(video.duration) ? video.duration : null;
        if (!w || !h) return finish({ ...none, duration });
        const scale = Math.min(1, 1280 / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return finish({ poster: null, width: w, height: h, duration });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish({ poster: canvas.toDataURL("image/jpeg", 0.8), width: w, height: h, duration });
      } catch {
        finish(none);
      }
    };
    video.src = url;
  });
}
