/**
 * useAgencyWorkspace - the agency platform facts for the signed-in person
 * (MOCKUP_AGENCY_PLATFORM_2026-11-10, 16 Nov 2026). Reads only bootstrap
 * state; every rule is in lib/agencyWorkspace.ts (pure, tested).
 *
 *   agencyTenantId  the person's own agency (lower case) when they are working
 *                   in it with the switch on, else null (the founder is null:
 *                   founder screens keep their own path)
 *   canOpen         may open the agency workspace pages (founder or agency)
 */
import { useMemo } from 'react';
import { useAppState } from '../app/AppState';
import { AGENCY_PLATFORM_ENABLED } from '../config/featureFlags';
import { agencyWorkspaceTenant, canOpenAgencyWorkspace } from '../lib/agencyWorkspace';
import { hasConsultantWorkspaceFlag } from '../lib/actingAsClient';

export function useAgencyWorkspace(): { agencyTenantId: string | null; canOpen: boolean; enabled: boolean } {
  const appState = useAppState();
  const isFounder = !!appState.bootstrap?.user?.isFounder;
  const agencyGrant = appState.bootstrap?.user?.agencyGrant;
  const activeTenantId = appState.activeTenantId;
  return useMemo(() => {
    const facts = {
      enabled: AGENCY_PLATFORM_ENABLED,
      isFounder,
      agencyGrant,
      activeTenantId,
      actingAsClient: hasConsultantWorkspaceFlag(),
    };
    return { agencyTenantId: agencyWorkspaceTenant(facts), canOpen: canOpenAgencyWorkspace(facts), enabled: AGENCY_PLATFORM_ENABLED };
  }, [isFounder, agencyGrant, activeTenantId]);
}
