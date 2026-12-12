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
export { describeError, isInformation } from './forgeErrors';

/* Who am I in HESTIA — fetched once per organization and shared by every
   screen for a minute, rather than once per list, modal and form. A role an
   administrator changes takes effect in the API at once; the screens catch up
   within the minute, or straight away after forgetForgeAccess(). */
const ACCESS_TTL_MS = 60_000;
const accessCache = new Map<string, { at: number; promise: Promise<MyAccess> }>();

export function forgetForgeAccess() { accessCache.clear(); }

export function useForgeAccess(): MyAccess | null {
  return useForgeAccessState().access;
}

/**
 * The same answer, with whether it is in yet. `settled` is true once
 * /me/access has answered OR failed (17 Nov 2026, the plan ladder): a page
 * above the lowest plan waits for it before drawing itself or its lock, so a
 * reload on a locked page never flashes the page first. `load` false asks
 * nothing (the menu asks only on the FORGE nav).
 */
export function useForgeAccessState(load = true): { access: MyAccess | null; settled: boolean } {
  const { ready, withParams, tenantId } = useForgeApi();
  // Kept WITH the organization it was read for (code sweep 1210 S10): after an
  // in-app business switch the previous organization's access is not used.
  const [got, setGot] = useState<{ tid: string; access: MyAccess | null } | null>(null);

  useEffect(() => {
    /* Before the Phase 3 access release there is no /me/access to ask, and
       every screen behaves as it always has (writeAllowed(null) is yes; the
       API is the gate). */
    if (!accessEnabled) return;
    if (!load || !ready || !tenantId) return;
    let cancelled = false;
    let hit = accessCache.get(tenantId);
    if (!hit || Date.now() - hit.at > ACCESS_TTL_MS) {
      hit = { at: Date.now(), promise: withParams(getMyAccess) };
      accessCache.set(tenantId, hit);
      hit.promise.catch(() => accessCache.delete(tenantId));
    }
    const tid = tenantId;
    hit.promise
      .then((a) => { if (!cancelled) setGot({ tid, access: a }); })
      .catch((err) => { if (!cancelled) setGot({ tid, access: null }); console.error(err); });
    return () => { cancelled = true; };
  }, [load, ready, tenantId, withParams]);

  const mine = got && tenantId && got.tid === tenantId ? got : null;
  return { access: mine ? mine.access : null, settled: !accessEnabled || Boolean(mine) };
}

const NO_MEMBERS: OrgMember[] = [];
const NO_LOOKUPS: LookupSets = {};

/** The organization's members, for "Assigned to". Names only. */
export function useOrgMembers() {
  const { ready, withParams, tenantId } = useForgeApi();
  // Read once PER ORGANIZATION and kept with it (code sweep 1210 S10): the
  // `started` flag used to stop any read after an in-app business switch, so
  // "Assigned to" kept listing the previous organization's people.
  const [got, setGot] = useState<{ tid: string; members: OrgMember[]; error: string | null; loaded: boolean } | null>(null);
  const startedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!accessEnabled) return; // no /members before the Phase 3 access release
    if (!ready || !tenantId || startedFor.current === tenantId) return;
    startedFor.current = tenantId;
    const tid = tenantId;
    withParams(listOrgMembers)
      .then((m) => { setGot({ tid, members: m, error: null, loaded: true }); })
      .catch((err) => { setGot({ tid, members: NO_MEMBERS, error: describeError(err, 'the list of people in your organization'), loaded: false }); console.error(err); });
  }, [ready, withParams, tenantId]);

  const mine = got && got.tid === tenantId ? got : null;
  return { members: mine ? mine.members : NO_MEMBERS, error: mine ? mine.error : null, loaded: mine ? mine.loaded : false };
}

/** Lookups are small and shared across every screen — fetched once per mount. */
export function useForgeLookups() {
  const { ready, withParams, tenantId } = useForgeApi();
  // Per organization, kept with it (code sweep 1210 S10): see useOrgMembers.
  const [got, setGot] = useState<{ tid: string; lookups: LookupSets; error: string | null } | null>(null);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || !tenantId || loadedFor.current === tenantId) return;
    loadedFor.current = tenantId;
    const tid = tenantId;
    withParams(getLookups)
      .then((l) => setGot({ tid, lookups: l, error: null }))
      .catch((err) => { setGot({ tid, lookups: NO_LOOKUPS, error: describeError(err, 'lookup lists') }); console.error(err); });
  }, [ready, withParams, tenantId]);

  const mine = got && got.tid === tenantId ? got : null;
  return { lookups: mine ? mine.lookups : NO_LOOKUPS, error: mine ? mine.error : null };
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
