// useArgusDo - the React side of ARGUS does it (lib/argusDo.ts is the contract,
// lib/argusDoStore.ts the shared conversation).
//
//   useArgusDoApi()            the /argus/do* client on the SPARK/LUMEN transport (hooks/useSparkApi.ts)
//   useArgusDoEnabled(id)      GET /argus/do/enabled once per business per page load; null while it is read,
//                              false when it can't be read (the Portal then stays exactly as today)
//   useArgusDoConversation(id) the business's one conversation, shared by the bubble and ARGUS AI
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSparkApi } from "./useSparkApi";
import { createArgusDoApi, type ArgusDoApi, type DoStorage } from "../lib/argusDo";
import { doStoreFor, type DoState, type DoStore } from "../lib/argusDoStore";

export function useArgusDoApi(): ArgusDoApi & { ready: boolean } {
  const spark = useSparkApi();
  return useMemo(() => ({ ...createArgusDoApi({ get: spark.get, post: spark.post, put: spark.put }), ready: spark.ready }), [spark]);
}

const ENABLED = new Map<string, boolean>();
const ASKING = new Map<string, Promise<boolean>>();

/** Tests only: forget what was read. */
export function forgetArgusDoEnabled(): void {
  ENABLED.clear();
  ASKING.clear();
}

export function useArgusDoEnabled(businessId: string | null): boolean | null {
  const api = useArgusDoApi();
  const key = businessId || "";
  const [enabled, setEnabled] = useState<boolean | null>(() => (businessId && ENABLED.has(key) ? ENABLED.get(key)! : null));
  useEffect(() => {
    if (!businessId) { setEnabled(false); return; }
    if (ENABLED.has(key)) { setEnabled(ENABLED.get(key)!); return; }
    if (!api.ready) return;
    let gone = false;
    let asking = ASKING.get(key);
    if (!asking) {
      asking = api.enabled().catch(() => false).then((on) => { ENABLED.set(key, on); ASKING.delete(key); return on; });
      ASKING.set(key, asking);
    }
    void asking.then((on) => { if (!gone) setEnabled(on); });
    return () => { gone = true; };
  }, [businessId, key, api]);
  return enabled;
}

function browserStorage(): DoStorage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function useArgusDoConversation(businessId: string | null, api: ArgusDoApi & { ready?: boolean }): { store: DoStore; state: DoState } {
  const store = useMemo(() => doStoreFor(businessId, browserStorage()), [businessId]);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => {
    if (api.ready === false) return;
    void store.load(api);
  }, [store, api]);
  return { store, state };
}
