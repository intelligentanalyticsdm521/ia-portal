/**
 * forgeFeatures.ts — which features this organization has turned on (Phase 3,
 * stream B): Documents on records, and Board review.
 *
 * Both are OFF for every organization until one of its administrators turns
 * them on (Customize → Features), and forge-api refuses their routes while
 * they are off; screens read this only to stop offering a tab or a screen
 * that would be refused. Read once per organization and shared by every
 * screen through a small store, so the Documents tab appears on the next
 * record opened after an administrator turns it on, without a reload.
 *
 * Nothing is fetched until the release carries forge-api's routes and
 * migrations 022-024 (recordsEnabled); until then every feature reads as off.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { getFeatures, type FeatureKey, type FeatureSet } from '../../lib/forgeApi';
import { recordsEnabled } from './forgeSoftware';
import { useForgeApi } from './useForge';

interface State { tenant: string | null; features: FeatureSet; failed: string | null }
let state: State = { tenant: null, features: {}, failed: null };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;
let inflight: string | null = null;
const EMPTY: FeatureSet = {};

/** The Customize screen calls this after a switch is turned, so every screen follows at once. */
export function publishFeatures(tenantId: string, features: FeatureSet) {
  state = { tenant: tenantId, features, failed: null };
  listeners.forEach((l) => l());
}

/**
 * Every feature and whether it is on, for this organization. `loaded` is
 * false until the answer is in; until then — and if it cannot be read —
 * every feature reads as off, so nothing is offered that might be refused.
 */
export function useForgeFeatures(load = true): { features: FeatureSet; loaded: boolean; failed: boolean } {
  const { ready, withParams, tenantId } = useForgeApi();
  const s = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    if (!load || !recordsEnabled || !ready || !tenantId) return;
    if (state.tenant === tenantId || inflight === tenantId) return;
    inflight = tenantId;
    withParams(getFeatures)
      .then((data) => publishFeatures(tenantId, data))
      .catch((err) => {
        console.error('[forge] could not read which features are on', err);
        state = { ...state, failed: tenantId };
        listeners.forEach((l) => l());
      })
      .finally(() => { if (inflight === tenantId) inflight = null; });
  }, [load, ready, withParams, tenantId]);
  const mine = Boolean(s.tenant && s.tenant === tenantId);
  return { features: mine ? s.features : EMPTY, loaded: mine, failed: s.failed === tenantId };
}

export const featureOn = (features: FeatureSet, key: FeatureKey) => Boolean(features[key]?.on);
