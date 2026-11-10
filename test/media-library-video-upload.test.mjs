// 10 Nov 2026 (FIX flow, MASTER_DEFECT_REGISTER): there was no video upload anywhere in the Portal,
// so reels and the TikTok and YouTube publishers had nothing to post. The Media Library's SAME
// uploader now takes MP4, MOV and WEBM videos (in pieces, with a poster), and the post composer
// uploads and picks videos through it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ACCEPTED_MEDIA_MIME, MEDIA_WORDS, videoTypeOf, mediaFileProblem, pieceRanges, uploadVideo, MAX_VIDEO_BYTES,
} from "../src/lib/mediaUpload.ts";

const MB = 1024 * 1024;
const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("the uploader takes pictures and MP4, MOV, WEBM videos, and refuses the rest in plain words", () => {
  for (const t of ["image/jpeg", "image/png", "image/webp", "image/svg+xml", "video/mp4", "video/quicktime", "video/webm"]) {
    assert.ok(ACCEPTED_MEDIA_MIME.split(",").includes(t), t);
  }
  assert.equal(videoTypeOf({ type: "video/quicktime" }), "video/quicktime");
  assert.equal(videoTypeOf({ type: "", name: "Shop Tour.MOV" }), "video/quicktime", "a browser that sends no type for .mov");
  assert.equal(videoTypeOf({ type: "image/png" }), null);
  assert.equal(mediaFileProblem({ type: "video/mp4", size: 300 * MB }), null);
  assert.equal(mediaFileProblem({ type: "video/mp4", size: MAX_VIDEO_BYTES + 1 }), MEDIA_WORDS.videoTooLarge);
  assert.equal(mediaFileProblem({ type: "image/png", size: 11 * MB }), MEDIA_WORDS.imageTooLarge);
  assert.equal(mediaFileProblem({ type: "application/pdf", size: 10 }), MEDIA_WORDS.wrongType);
  for (const w of Object.values(MEDIA_WORDS)) assert.ok(!/—/.test(w), `no em dash: ${w}`);
});

test("pieces cover the file exactly, in order", () => {
  assert.deepEqual(pieceRanges(10, 4), [[0, 4], [4, 8], [8, 10]]);
  assert.deepEqual(pieceRanges(8, 4), [[0, 4], [4, 8]]);
  assert.deepEqual(pieceRanges(0, 4), []);
});

test("a video uploads as start, every piece in order, then finish with its poster; progress ends at 100", async () => {
  const calls = [];
  const transport = {
    postJson: async (path, body) => {
      calls.push(["POST", path, body]);
      if (path.endsWith("/start")) return { data: { upload_id: "u-1.mp4", chunk_bytes: 4 } };
      return { data: { assetId: "a1", url: "https://v", poster_url: "https://p", width: 1080, height: 1920, mime_type: "video/mp4" } };
    },
    putBytes: async (path, bytes) => { calls.push(["PUT", path, bytes.size]); return { data: { ok: true } }; },
  };
  const file = new Blob([new Uint8Array(10)], { type: "video/mp4" });
  Object.defineProperty(file, "name", { value: "reel.mp4" });
  const pct = [];
  const out = await uploadVideo(file, transport, { poster: { poster: "data:image/jpeg;base64,AA", width: 1080, height: 1920, duration: 12 }, tags: "reel", onProgress: (p) => pct.push(p) });
  assert.deepEqual(calls.map((c) => [c[0], c[1]]), [
    ["POST", "/api/v1/my-brand/assets/video/start"],
    ["PUT", "/api/v1/my-brand/assets/video/u-1.mp4/piece/0"],
    ["PUT", "/api/v1/my-brand/assets/video/u-1.mp4/piece/1"],
    ["PUT", "/api/v1/my-brand/assets/video/u-1.mp4/piece/2"],
    ["POST", "/api/v1/my-brand/assets/video/u-1.mp4/finish"],
  ]);
  assert.deepEqual(calls[0][2], { content_type: "video/mp4", size: 10, filename: "reel.mp4" });
  assert.deepEqual(calls.slice(1, 4).map((c) => c[2]), [4, 4, 2]);
  assert.equal(calls[4][2].chunks, 3);
  assert.equal(calls[4][2].poster, "data:image/jpeg;base64,AA");
  assert.equal(calls[4][2].duration_s, 12);
  assert.equal(out.assetId, "a1");
  assert.equal(out.poster_url, "https://p");
  assert.equal(pct[pct.length - 1], 100);
});

test("the Media Library page uses the shared uploader for both kinds, shows a video with its poster, and has a tour step on Upload", () => {
  const page = read("src/pages/myBrand/AssetLibraryPage.tsx");
  assert.match(page, /accept=\{ACCEPTED_MEDIA_MIME\}/);
  assert.match(page, /import \{ uploadBrandAsset \} from "..\/..\/lib\/mediaUploadTransport"/);
  assert.match(page, /validate = useCallback\(\(f: File\): string \| null => mediaFileProblem\(f\)/);
  assert.match(page, /video: +\{ label: "Video"/);
  assert.match(page, /<video\s+src=\{asset\.preview_url\}\s+poster=/);
  assert.match(page, /row\.kind === "video" \? \(\(row\.poster_url/, "a video tile is its poster, never the video in an <img>");
  assert.match(page, /data-tour="media-upload"/);
  assert.doesNotMatch(page, /ACCEPTED_UPLOAD_MIME|MAX_UPLOAD_BYTES/);
  const tours = read("src/journeys/content/arionPages.ts");
  assert.match(tours, /targetSelector: '\[data-tour="media-upload"\]'/);
  const transport = read("src/lib/mediaUploadTransport.ts");
  assert.match(transport, /"Content-Type": "application\/octet-stream"/);
  assert.match(transport, /capturePoster\(payload\.file\)/);
});

test("the post composer uploads a video through the same uploader and lets a video be picked for a reel", () => {
  const c = read("src/components/myBrand/SocialComposerModal.tsx");
  assert.match(c, /uploadBrandAsset\(msalInstance, activeAccount, \{ file, onProgress: setUploadPct \}, uploadTenantOverride\)/);
  assert.match(c, /a\.kind === "logo" \|\| a\.kind === "video"/);
  assert.match(c, /accept=\{ACCEPTED_MEDIA_MIME\}/);
  assert.match(c, /function AttachmentPicture/);
  // The picture path is unchanged (the 26 Oct fix stays).
  assert.match(c, /spark\.post\("\/api\/v1\/my-brand\/assets\/upload", \{ data, filename: file\.name \}\)/);
});
