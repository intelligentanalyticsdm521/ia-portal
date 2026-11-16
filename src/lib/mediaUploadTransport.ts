// src/lib/mediaUploadTransport.ts - the Media Library upload, signed (moved out of
// pages/myBrand/AssetLibraryPage.tsx on 10 Nov 2026 so the post composer uploads a video
// through the SAME uploader as the Media Library, not a second copy).
//
// A picture: one JSON call with a data URL. A video: lib/mediaUpload.ts uploadVideo in pieces,
// with this file's signed fetch as its transport. Same token and tenant seams as the shared
// sparkFetch client (token via acquireApiToken; tenant precedence: explicit override > view-as
// override > AppState activeTenantId > JWT tid last resort).
import type { AccountInfo, IPublicClientApplication } from "@azure/msal-browser";
import { acquireApiToken } from "./msalToken";
import { emergencyActAsHeaders } from "./emergencyActAs";
import { getCurrentTenantOverride } from "./tenantContext";
import { videoTypeOf, uploadVideo, capturePoster } from "./mediaUpload";
import { PlanLimitError, planLimitFromBody, publishLimitNoteFromBody } from "./planLimit";

/** What the upload stored, picture or video. */
export interface UploadedMedia {
  kind: "image" | "video";
  assetId: string;
  url: string | null;
  poster_url: string | null;
  width: number | null;
  height: number | null;
  mime_type: string | null;
}

// Mirrors the private SPARK_API_BASE in src/lib/sparkApi.ts (not exported —
// keeping the shared client untouched, so the fallback chain is repeated here).
const LUMEN_API_BASE =
  (import.meta.env.VITE_SPARK_API_BASE as string) ||
  (import.meta.env.VITE_LUMEN_API_BASE as string) ||
  "https://app-lumen-api-prod-c6afftekgua4axh9.centralus-01.azurewebsites.net";

// ────────────────────────────────────────────────────────────────────────────
// Upload helper: same auth + tenant seams as the shared sparkFetch client, but a
// video piece is raw bytes, so it must NOT carry the JSON Content-Type
// sparkFetch hardcodes. sparkApi.ts keeps its fetch core private, so this
// signs its own fetch instead of forking shared code.
// ────────────────────────────────────────────────────────────────────────────

export async function uploadBrandAsset(
  msal: IPublicClientApplication,
  account: AccountInfo,
  payload: { file: File; tags?: string; onProgress?: (pct: number) => void },
  tenantOverride: string | null
): Promise<UploadedMedia> {
  const token = await acquireApiToken(msal, account);
  const viewAsTid = getCurrentTenantOverride();
  const tenantId =
    (tenantOverride && tenantOverride.trim()) ||
    (viewAsTid && viewAsTid.trim()) ||
    readActiveTenantId() ||
    decodeTid(token);
  const headers = {
    Authorization: `Bearer ${token}`,
    "x-tenant-id": tenantId,
    ...emergencyActAsHeaders(),
  };
  const readBody = async (res: Response) => {
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
    if (!res.ok) {
      // ARION storage full (3.9, lib/planLimit): the one storage sentence and the way up, never a code.
      const limit = planLimitFromBody(body, res.status);
      if (limit) throw new PlanLimitError(limit, body);
      const msg = body && typeof body === "object" && typeof (body as { message?: unknown }).message === "string"
        ? (body as { message: string }).message
        : `Upload failed (${res.status}): ${text || res.statusText}`;
      throw new Error(msg);
    }
    // A "near your limit" note on the answer shows as Media Studio's banner (lib/planLimit).
    publishLimitNoteFromBody(body);
    return body;
  };

  // A video goes in pieces through the same signed headers (lib/mediaUpload.ts).
  if (videoTypeOf(payload.file)) {
    const poster = await capturePoster(payload.file);
    const v = await uploadVideo(payload.file, {
      postJson: async (path, body) => readBody(await fetch(`${LUMEN_API_BASE}${path}`, {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body),
      })),
      putBytes: async (path, bytes) => readBody(await fetch(`${LUMEN_API_BASE}${path}`, {
        method: "PUT", headers: { ...headers, "Content-Type": "application/octet-stream" }, body: bytes,
      })),
    }, { poster, tags: payload.tags, onProgress: payload.onProgress });
    return { kind: "video", assetId: v.assetId, url: v.url, poster_url: v.poster_url, width: v.width, height: v.height, mime_type: v.mime_type };
  }

  // JSON base64 body — the server endpoint is JSON (no multipart parser
  // in LUMEN); the old FormData version posted to a route that never
  // existed, so Library uploads 404'd silently since wave 2.
  const dataUrl: string = await new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onload = () => resolve(String(rd.result));
    rd.onerror = () => reject(new Error("could not read file"));
    rd.readAsDataURL(payload.file);
  });

  const body = await readBody(await fetch(`${LUMEN_API_BASE}/api/v1/my-brand/assets/upload`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ data: dataUrl, filename: payload.file.name }),
  }));
  const d = ((body && typeof body === "object" && (body as { data?: unknown }).data) || body || {}) as Record<string, unknown>;
  return {
    kind: "image", assetId: String(d.assetId || ""), url: (d.url as string) || null, poster_url: null,
    width: (d.width as number) ?? null, height: (d.height as number) ?? null, mime_type: "image/png",
  };
}

// The user's REAL active IADM tenant (AppState → STORAGE_KEYS.activeTenantId).
// Same read the shared API clients use (sparkApi.ts readActiveTenantId). The
// shared CIAM JWT `tid` resolves to the FOUNDER tenant for every user, so it
// is only the last-resort fallback below — never the primary scope.
function readActiveTenantId(): string {
  try {
    return (localStorage.getItem("iadm.portal.activeTenantId") || "").trim();
  } catch {
    return "";
  }
}

function decodeTid(token: string): string {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.tid || "";
  } catch {
    return "";
  }
}
