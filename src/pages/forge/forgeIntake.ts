/**
 * forgeIntake.ts — whether this organization has intake turned on (HESTIA
 * Phase 3, D6), read ONCE per organization and shared by every place that
 * depends on it: the menu (the Intake item), the Intake screen, the Overview
 * tile and Organization Setup's switch. Turning it on or off on Setup
 * publishes the new answer, so the menu follows without a reload.
 *
 * Intake is OFF until an administrator turns it on. While the answer is not
 * known yet, nothing about intake is shown (forgeIntakeCore intakeShown), so
 * an organization that never turns it on never sees it flash past.
 *
 * Nothing is fetched before the intake API ships (intakeReleased) or on a
 * page that cannot know whether this organization has HESTIA (`load`).
 */
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getIntakeSettings, type IntakeSettings } from '../../lib/forgeApi';
import { intakeReleased } from './forgeSoftware';
import { useForgeApi } from './useForge';

interface State { tenant: string | null; settings: IntakeSettings | null; failed: boolean }

let state: State = { tenant: null, settings: null, failed: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;
let inflight: string | null = null;

/** Organization Setup calls this after turning intake on or off, or making a key. */
export function publishIntakeSettings(tenantId: string, settings: IntakeSettings) {
  state = { tenant: tenantId, settings, failed: false };
  emit();
}

export function useForgeIntake(load = true) {
  const { ready, withParams, tenantId } = useForgeApi();
  const s = useSyncExternalStore(subscribe, snapshot);

  const fetchNow = useCallback(() => {
    if (!intakeReleased || !ready || !tenantId) return;
    inflight = tenantId;
    withParams(getIntakeSettings)
      .then((data) => publishIntakeSettings(tenantId, data))
      .catch((err) => {
        /* An unreadable setting is treated as off: intake stays out of sight. */
        console.error('[forge] could not read the intake setting', err);
        state = { tenant: tenantId, settings: null, failed: true };
        emit();
      })
      .finally(() => { if (inflight === tenantId) inflight = null; });
  }, [ready, withParams, tenantId]);

  useEffect(() => {
    if (!load || !intakeReleased || !ready || !tenantId) return;
    if (state.tenant === tenantId || inflight === tenantId) return;
    fetchNow();
  }, [load, ready, tenantId, fetchNow]);

  const mine = s.tenant && s.tenant === tenantId;
  return {
    settings: mine ? s.settings : null,
    /** True once the answer (or a failure to get one) is in. */
    loaded: Boolean(mine),
    /** The setting could not be read: intake is kept out of sight, and a screen that needs it says so. */
    failed: Boolean(mine && s.failed),
    refresh: fetchNow,
  };
}
