// useConnectYourAi - the plumbing for Settings > IDA > Connect your AI and its consent page
// (16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html). The words and the readers are in
// lib/connectYourAi.ts (pure).
//
//   useConnectAiSwitch(id)   LUMEN GET /api/v1/argus/connect-ai once per business per page load:
//                            { enabled, connectorUrl, rollout, reason }. null while it is read; off when it
//                            can't be read (the menu then shows no row: the rollout switch is off by default).
//                            rollout = the Settings row shows; enabled = the plan allows it too (16 Nov 2026).
//   useConnectedAiApi(id)    platform-api /me/connected-ai: the list, Disconnect, and who may connect.
import { useEffect, useMemo, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount, useAccessToken } from "../auth/useAccessToken";
import { sparkGet } from "../lib/sparkApi";
import { deleteConnectedAi, getConnectAiPolicy, getConnectedAi, putConnectAiPolicy } from "../lib/platformApi";
import { readConnectedApps, readPolicy, readSwitch, type ConnectedApp, type SwitchReason, type WhoMayConnect } from "../lib/connectYourAi";

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "";
export const CONNECT_AI_SWITCH_PATH = "/api/v1/argus/connect-ai";

export interface ConnectAiSwitch { enabled: boolean | null; connectorUrl: string | null; rollout?: boolean; reason?: SwitchReason; words?: string | null; acts?: boolean }
type Known = { enabled: boolean; connectorUrl: string | null; rollout: boolean; reason: SwitchReason; words: string | null; acts: boolean };
const OFF: Known = Object.freeze({ enabled: false, connectorUrl: null, rollout: false, reason: "off", words: null, acts: false }) as Known;

const KNOWN = new Map<string, Known>();
const ASKING = new Map<string, Promise<Known>>();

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
    if (!businessId) { setState(OFF); return; }
    if (KNOWN.has(key)) { setState(KNOWN.get(key)!); return; }
    if (!account) return;
    let gone = false;
    let asking = ASKING.get(key);
    if (!asking) {
      asking = sparkGet<unknown>(instance, account, CONNECT_AI_SWITCH_PATH, businessId)
        .then(readSwitch, () => OFF)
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
  /** Who may connect (answer 4); optional so a stand-in api without it shows no policy card. */
  policy?: () => Promise<{ whoMayConnect: WhoMayConnect; canChange: boolean }>;
  setPolicy?: (who: WhoMayConnect) => Promise<{ whoMayConnect: WhoMayConnect; canChange: boolean }>;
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
      policy: async () => readPolicy(await getConnectAiPolicy(await params())),
      setPolicy: async (who: WhoMayConnect) => readPolicy(await putConnectAiPolicy({ ...(await params()), whoMayConnect: who })),
    };
  }, [businessId, getToken]);
}
