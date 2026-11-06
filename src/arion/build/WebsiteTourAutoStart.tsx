/**
 * arion/build/WebsiteTourAutoStart.tsx — H, the Website Tour, on the first
 * portal visit after an AI website build (Brandon's approved mockup, 6 Nov
 * 2026, tab H): Website > Pages, Edit on Home, Website Studio, Brand & Layout
 * headers and footers, Publish, ending on the Pages list.
 *
 * Mounted beside the header's Help menu (GuidedTourLauncher). It asks arion
 * for this business's latest build (GET /arion/website-build/status) once per
 * sign-in; when the build is ready, its preview is published and the tour has
 * not been shown, it starts the tour from its first stop and marks it shown
 * (POST /tour-seen), so it never comes back by itself. Help keeps it under
 * Digital Presence, Your new website. A business without ARION, or with no
 * build, asks nothing more.
 */
import { useEffect } from 'react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { getCurrentTenantOverride } from '../../lib/tenantContext';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { buildApi, tenantTransport, type BuildView } from './buildApi';
import { launchJourneyStep, launchListenerCount } from '../../components/walkthroughs/walkthroughLaunchBus';
import { WEBSITE_TOUR_FIRST_STEP } from '../../journeys/content/websiteBuild';

/** Start the Website Tour for this build? Pure. */
export function shouldStartWebsiteTour(b: Pick<BuildView, 'status' | 'previewPublishedAt' | 'tourSeenAt'> | null | undefined, viewingAs: boolean): boolean {
  if (!b || viewingAs) return false;
  return b.status === 'ready' && !!b.previewPublishedAt && !b.tourSeenAt;
}

const ASKED = 'ia.website-tour.asked';

export function WebsiteTourAutoStart({ arionOwned }: { arionOwned: boolean }) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();

  useEffect(() => {
    if (!arionOwned || !activeTenantId) return;
    const viewingAs = !!(getCurrentTenantOverride() || '').trim();
    let asked = false;
    try { asked = sessionStorage.getItem(`${ASKED}:${activeTenantId}`) === '1'; } catch { /* no storage: ask once per load */ }
    if (asked || viewingAs) return;
    let cancelled = false;
    const api = buildApi(tenantTransport({ getToken: async () => (await getToken()).accessToken, tenantId: activeTenantId, extraHeaders: emergencyActAsHeaders }));
    (async () => {
      try {
        try { sessionStorage.setItem(`${ASKED}:${activeTenantId}`, '1'); } catch { /* fine */ }
        const { build } = await api.status();
        if (cancelled || !shouldStartWebsiteTour(build, viewingAs)) return;
        // The Help menu registers its launcher on mount; wait for it (at most 10 seconds).
        for (let i = 0; i < 20 && launchListenerCount() === 0; i++) await new Promise((r) => setTimeout(r, 500));
        if (cancelled || launchListenerCount() === 0) return;
        launchJourneyStep(WEBSITE_TOUR_FIRST_STEP, 'explain');
        await api.tourSeen(build.buildId);
      } catch {
        // No build for this business, or ARION did not answer: nothing on screen.
      }
    })();
    return () => { cancelled = true; };
  }, [arionOwned, activeTenantId, getToken]);

  return null;
}

export default WebsiteTourAutoStart;
