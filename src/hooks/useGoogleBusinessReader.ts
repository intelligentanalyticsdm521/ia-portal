// useGoogleBusinessReader - two GETs on arion-api: is a Google Business Profile
// connected on one of the business's websites (GET /arion/setup-signals, the
// answer the Get started card reads), and does an agency connect it for this
// business (GET /arion/agency/identity agencyClient). Ask IDA reads it when
// someone asks how to connect Google Business Profile (lib/googleBusinessConnect.ts,
// 16 Nov 2026, D-ASKIDA-GBP-SAYS-NOT-OPEN). GETs only: it never posts, and never
// reaches a model.
import { useCallback } from "react";
import { useAccessToken } from "../auth/useAccessToken";
import { useAppState } from "../app/AppState";
import { getArionSetupSignals, getAgencyIdentity } from "../lib/arionApi";
import type { GoogleBusinessState } from "../lib/googleBusinessConnect";

/** PURE: the state from the two answers (either may be null when it could not be read). */
export function googleBusinessStateFrom(
  signals: { sites?: Array<{ integrations?: { googleBusinessProfile?: boolean } }> } | null,
  identity: { name?: string | null; agencyClient?: boolean | null } | null,
): GoogleBusinessState {
  const sites = Array.isArray(signals?.sites) ? signals!.sites! : null;
  return {
    connected: sites ? sites.some((s) => s?.integrations?.googleBusinessProfile === true) : null,
    agencyClient: typeof identity?.agencyClient === "boolean" ? identity.agencyClient : null,
    agencyName: identity?.name ? String(identity.name) : null,
  };
}

/** The reader, or null when this page has no ARION address or no business yet. */
export function useGoogleBusinessReader(): (() => Promise<GoogleBusinessState>) | null {
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();
  const baseUrl = ((import.meta.env.VITE_ARION_API_BASE_URL as string) || "").replace(/\/$/, "");
  const read = useCallback(async (): Promise<GoogleBusinessState> => {
    const token = await getToken();
    const call = { baseUrl, bearerToken: token.accessToken, tenantId: String(activeTenantId) };
    const [signals, identity] = await Promise.all([
      getArionSetupSignals(call).catch(() => null),
      getAgencyIdentity(call).catch(() => null),
    ]);
    return googleBusinessStateFrom(signals, identity);
  }, [baseUrl, activeTenantId, getToken]);
  return baseUrl && activeTenantId ? read : null;
}
