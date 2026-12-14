// useArionInsightsPayload — the tenant's ARION insights payload for surfaces
// OUTSIDE the ARION section (home strip, other platforms' Health pages, the
// ARGUS roll-ups).
//
// Why this exists (Brandon 2026-07-25): the home screen showed ARION 69 while
// the ARION Health page showed 68 — composite surfaces were scoring a
// client-generated series (seeded by tenant) while the ARION pages score the
// SERVER payload from GET /arion/insights/metrics (seeded by site). Every
// surface that shows an ARION number must derive it from the SAME payload, so
// composites fetch the server payload for the tenant's first site and only
// fall back to the client generator when the fetch fails (signed-out, no
// site, network).
import { useEffect, useState } from "react";
import { useAppState } from "../app/AppState";
import { useAccessToken } from "../auth/useAccessToken";
import { listArionSites, getInsightsMetrics } from "../lib/arionApi";
import type { MetricsPayload } from "../analytics/arionDashboards";

export function useArionInsightsPayload(): MetricsPayload | null {
  return useArionInsightsRead().payload;
}

/** The payload and whether the read has finished (null + done = nothing to read; null + not done = still reading).
 *  Home's At a glance says nothing about a score until its read is done (UAT click 13 Dec 2026). */
export function useArionInsightsRead(): { payload: MetricsPayload | null; done: boolean; failed: boolean; notOnPlan: boolean } {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [payload, setPayload] = useState<MetricsPayload | null>(null);
  const [done, setDone] = useState(false);
  // failed: the read itself went wrong, so how much data exists is not known (Codex live grade r2, 13 Dec 2026).
  const [failed, setFailed] = useState(false);
  const [notOnPlan, setNotOnPlan] = useState(false);

  useEffect(() => {
    if (!activeTenantId) return;
    let cancelled = false;
    setPayload(null); // tenant switch — never show the previous tenant's series
    setDone(false);
    setFailed(false);
    setNotOnPlan(false);
    (async () => {
      try {
        const token = await getToken();
        const auth = {
          baseUrl: import.meta.env.VITE_ARION_API_BASE_URL as string,
          bearerToken: token.accessToken,
          tenantId: activeTenantId,
        };
        const s = await listArionSites(auth);
        const site = s?.sites?.[0];
        if (!site || cancelled) return;
        const p = await getInsightsMetrics({ ...auth, siteId: site.siteId, months: 13 });
        if (!cancelled && p && (p as any).metrics) setPayload(p as MetricsPayload);
      } catch (err) {
        // 403/404: ARION is not on this business's plan or has no site, which is an answer, not a failed read
        // (UAT click 13 Dec 2026: Fox & Finch's /arion/sites is 403 and its chip briefly said "Could not be read").
        const status = (err as { status?: number } | null)?.status;
        if (!cancelled && status === 403) setNotOnPlan(true);
        if (!cancelled && status !== 403 && status !== 404) setFailed(true);
        /* composite falls back to the client generator */
      }
      finally { if (!cancelled) setDone(true); }
    })();
    return () => { cancelled = true; };
  }, [activeTenantId, getToken]);

  return { payload, done, failed, notOnPlan };
}
