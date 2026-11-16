/**
 * useBusinessBrand - the brand THIS business sees after sign-in
 * (MOCKUP_AGENCY_PLATFORM_2026-11-10 question 10, Recommended: its OWN agency's
 * brand, whatever address it signed in on; built 16 Nov 2026).
 *
 * null while the agency platform is switched off, while loading, on any
 * failure, and for a business whose agency has no brand (Intelligent Analytics
 * today): every caller then keeps the Portal's own brand, exactly as before.
 * One read per business per tab (platform-api GET /me/brand).
 */
import { useEffect, useState } from 'react';
import { useAppState } from '../app/AppState';
import { useAccessToken } from '../auth/useAccessToken';
import { AGENCY_PLATFORM_ENABLED } from '../config/featureFlags';
import { getBusinessBrand, type PresentedBrand } from '../lib/agencyApi';

const cache = new Map<string, Promise<PresentedBrand | null>>();

export function useBusinessBrand(): PresentedBrand | null {
  const { activeTenantId } = useAppState();
  const { getToken, activeAccount } = useAccessToken();
  const [brand, setBrand] = useState<PresentedBrand | null>(null);
  useEffect(() => {
    if (!AGENCY_PLATFORM_ENABLED || !activeTenantId || !activeAccount) { setBrand(null); return; }
    const key = activeTenantId.toLowerCase();
    if (!cache.has(key)) {
      cache.set(key, (async () => {
        try {
          const r = await getBusinessBrand({ token: (await getToken()).accessToken, tenantId: activeTenantId });
          return r?.data?.source === 'agency' ? r.data : null;
        } catch { return null; }
      })());
    }
    let live = true;
    void cache.get(key)!.then((b) => { if (live) setBrand(b); });
    return () => { live = false; };
  }, [activeTenantId, activeAccount, getToken]);
  return brand;
}
