// useSocialConnectionsReader - one GET: the business's social connections, from
// platform-api GET /api/v1/social-oauth/connections (the list Social Channels draws,
// src/pages/myBrand/SocialChannelsPage.tsx). Ask IDA reads it to say whether LinkedIn
// (or Facebook, or Instagram) is connected when someone asks how to connect it
// (lib/socialConnect.ts, 16 Nov 2026, D-ASKIDA-CANNED-HELP-MISSES-QUESTION).
// A GET only: it never posts, and never reaches a model.
import { useCallback } from "react";
import { useAccessToken } from "../auth/useAccessToken";
import { useAppState } from "../app/AppState";
import { emergencyActAsHeaders } from "../lib/emergencyActAs";
import type { SocialConnectionLike } from "../lib/socialConnect";

/** The reader, or null when this page has no platform address or no business yet. */
export function useSocialConnectionsReader(): (() => Promise<SocialConnectionLike[]>) | null {
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();
  // platform-api mounts social-oauth only under /api/v1 (the redirect addresses are registered there).
  const platformHost = ((import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "").replace(/\/$/, "");
  const read = useCallback(async (): Promise<SocialConnectionLike[]> => {
    const token = await getToken();
    const res = await fetch(`${platformHost}/api/v1/social-oauth/connections`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token.accessToken}`, "x-tenant-key": String(activeTenantId), ...emergencyActAsHeaders() },
    });
    if (!res.ok) throw new Error(`connections ${res.status}`);
    const body = await res.json();
    return Array.isArray(body?.data) ? body.data : [];
  }, [platformHost, activeTenantId, getToken]);
  return platformHost && activeTenantId ? read : null;
}
