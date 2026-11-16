// useConnectYourAi - the plumbing for Settings > IDA > Connect your AI and its consent page
// (16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html). The words and the readers are in
// lib/connectYourAi.ts (pure).
//
//   useConnectAiSwitch(id)   LUMEN GET /api/v1/argus/connect-ai once per business per page load:
//                            { enabled, connectorUrl }. null while it is read; off when it can't be
//                            read (the menu then shows no row: THE SWITCH is off by default).
//   useConnectedAiApi(id)    platform-api /me/connected-ai: the list and Disconnect, for that business.
import { useEffect, useMemo, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount, useAccessToken } from "../auth/useAccessToken";
import { sparkGet } from "../lib/sparkApi";
import { deleteConnectedAi, getConnectedAi } from "../lib/platformApi";
import { readConnectedApps, readSwitch, type ConnectedApp } from "../lib/connectYourAi";

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "";
export const CONNECT_AI_SWITCH_PATH = "/api/v1/argus/connect-ai";

export interface ConnectAiSwitch { enabled: boolean | null; connectorUrl: string | null }

const KNOWN = new Map<string, { enabled: boolean; connectorUrl: string | null }>();
const ASKING = new Map<string, Promise<{ enabled: boolean; connectorUrl: string | null }>>();

/** Tests only: forget what was read. */
export function forgetConnectAiSwitch(): void {
  KNOWN.clear();
  ASKING.clear();
}

export function useConnectAiSwitch(businessId: string | null): ConnectAiSwitch {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const key = businessId || "";
  const [state, setState] = useState<ConnectAiSwitch>(() => (businessId && KNOWN.has(key) ? KNOWN.get(key)! : { enabled: null, connectorUrl: null }));
  useEffect(() => {
    if (!businessId) { setState({ enabled: false, connectorUrl: null }); return; }
    if (KNOWN.has(key)) { setState(KNOWN.get(key)!); return; }
    if (!account) return;
    let gone = false;
    let asking = ASKING.get(key);
    if (!asking) {
      asking = sparkGet<unknown>(instance, account, CONNECT_AI_SWITCH_PATH, businessId)
        .then(readSwitch, () => ({ enabled: false, connectorUrl: null }))
        .then((v) => { KNOWN.set(key, v); ASKING.delete(key); return v; });
      ASKING.set(key, asking);
    }
    void asking.then((v) => { if (!gone) setState(v); });
    return () => { gone = true; };
  }, [businessId, key, instance, account]);
  return state;
}

export interface ConnectedAiApi {
  ready: boolean;
  list: () => Promise<ConnectedApp[]>;
  disconnect: (grantId: string) => Promise<void>;
}

export function useConnectedAiApi(businessId: string | null): ConnectedAiApi {
  const { getToken } = useAccessToken();
  return useMemo(() => {
    const params = async () => {
      if (!PLATFORM_API_BASE || !businessId) throw new Error("No business.");
      const t = await getToken();
      return { baseUrl: PLATFORM_API_BASE, bearerToken: t.accessToken, tenantId: businessId };
    };
    return {
      ready: !!businessId && !!PLATFORM_API_BASE,
      list: async () => readConnectedApps(await getConnectedAi(await params())),
      disconnect: async (grantId: string) => { await deleteConnectedAi({ ...(await params()), grantId }); },
    };
  }, [businessId, getToken]);
}
