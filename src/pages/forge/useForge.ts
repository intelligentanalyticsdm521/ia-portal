/**
 * useForge.ts — one place that turns app state + auth into a stable forge-api
 * params object, per the portal data-fetching convention (fetch once per page,
 * memoized api object — never a new object every render).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import {
  ForgeApiError, getLookups, getMyAccess, listOrgMembers,
  type ForgeParams, type LookupSets, type MyAccess, type OrgMember,
} from '../../lib/forgeApi';
import { describeError } from './forgeErrors';
import { accessEnabled } from './forgeSoftware';

export function useForgeApi() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const baseUrl = import.meta.env.VITE_FORGE_API_BASE_URL as string | undefined;

  // Local dev needs no special case here: the portal's own fetch interceptor
  // (lib/devAuth.ts) attaches x-dev-tenant to loopback origins under
  // VITE_DEV_AUTH=1 and is compiled out of production builds.
  const ready = Boolean(activeTenantId && baseUrl);

  const withParams = useCallback(
    async <T,>(fn: (p: ForgeParams) => Promise<T>): Promise<T> => {
      if (!activeTenantId || !baseUrl) throw new ForgeApiError(0, 'FORGE is not configured for this session.');
      const token = await getToken();
      return fn({ baseUrl, bearerToken: token.accessToken, tenantId: activeTenantId });
    },
    [activeTenantId, baseUrl, getToken]
  );

  return useMemo(() => ({ ready, withParams, tenantId: activeTenantId }), [ready, withParams, activeTenantId]);
}

/* Lives in forgeErrors.ts (pure, so it can be tested); re-exported here so
   every screen keeps importing it from where it always has. */
export { describeError } from './forgeErrors';

/* Who am I in HESTIA — fetched once per organization and shared by every
   screen for a minute, rather than once per list, modal and form. A role an
   administrator changes takes effect in the API at once; the screens catch up
   within the minute, or straight away after forgetForgeAccess(). */
const ACCESS_TTL_MS = 60_000;
const accessCache = new Map<string, { at: number; promise: Promise<MyAccess> }>();

export function forgetForgeAccess() { accessCache.clear(); }

export function useForgeAccess(): MyAccess | null {
  const { ready, withParams, tenantId } = useForgeApi();
  const [access, setAccess] = useState<MyAccess | null>(null);

  useEffect(() => {
    /* Before the Phase 3 access release there is no /me/access to ask, and
       every screen behaves as it always has (writeAllowed(null) is yes; the
       API is the gate). */
    if (!accessEnabled) return;
    if (!ready || !tenantId) return;
    let cancelled = false;
    let hit = accessCache.get(tenantId);
    if (!hit || Date.now() - hit.at > ACCESS_TTL_MS) {
      hit = { at: Date.now(), promise: withParams(getMyAccess) };
      accessCache.set(tenantId, hit);
      hit.promise.catch(() => accessCache.delete(tenantId));
    }
    hit.promise
      .then((a) => { if (!cancelled) setAccess(a); })
      .catch((err) => console.error(err));
    return () => { cancelled = true; };
  }, [ready, tenantId, withParams]);

  return access;
}

/** The organization's members, for "Assigned to". Names only. */
export function useOrgMembers() {
  const { ready, withParams } = useForgeApi();
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!accessEnabled) return; // no /members before the Phase 3 access release
    if (!ready || started.current) return;
    started.current = true;
    withParams(listOrgMembers)
      .then((m) => { setMembers(m); setLoaded(true); })
      .catch((err) => { setError(describeError(err, 'the list of people in your organization')); console.error(err); });
  }, [ready, withParams]);

  return { members, error, loaded };
}

/** Lookups are small and shared across every screen — fetched once per mount. */
export function useForgeLookups() {
  const { ready, withParams } = useForgeApi();
  const [lookups, setLookups] = useState<LookupSets>({});
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    if (!ready || loaded.current) return;
    loaded.current = true;
    withParams(getLookups)
      .then(setLookups)
      .catch((err) => { setError(describeError(err, 'lookup lists')); console.error(err); });
  }, [ready, withParams]);

  return { lookups, error };
}

/** Debounced value, for search boxes that must not fire per keystroke. */
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
