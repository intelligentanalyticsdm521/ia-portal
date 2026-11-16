// useBusinessTimeZone — the business's own clock for every date on the screen
// (13 Nov 2026: a quote accepted in a Central evening read "Accepted Nov 14").
//
// useLoadBusinessTimeZone (AppShell, once for every page) reads Settings > Your
// business > Time zone (core.business_profile.time_zone), else the zone its
// address tells, once per business, and hands it to lib/businessDates.ts. A
// page that formats dates calls useBusinessTimeZone, which only listens, so it
// re-renders when the zone arrives. A failed read leaves the browser's clock
// (never UTC).
import { useEffect, useSyncExternalStore } from 'react';
import { useMsal } from '@azure/msal-react';
import { useActiveAccount } from '../auth/useAccessToken';
import { useEffectiveTenantId } from '../lib/tenantContext';
import { acquireApiToken } from '../lib/msalToken';
import { getBusinessTimeZone } from '../lib/platformApi';
import { businessTimeZone, setBusinessTimeZone, subscribeBusinessTimeZone } from '../lib/businessDates';

// Per business (an agency opening a client's portal switches business): its zone once read.
const zones = new Map<string, string | null>();
const reading = new Map<string, Promise<string | null>>();

export function useLoadBusinessTimeZone(): string | undefined {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantId = useEffectiveTenantId();

  useEffect(() => {
    if (!account || !tenantId) return;
    if (zones.has(tenantId)) { setBusinessTimeZone(zones.get(tenantId)); return; }
    setBusinessTimeZone(null); // not another business's clock while this one's is read
    let alive = true;
    let read = reading.get(tenantId);
    if (!read) {
      read = (async () => {
        // The clock only (?view=timezone): the full profile read the services
        // database three times on every page (15 Nov 2026 load review).
        const res = await getBusinessTimeZone({
          baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL,
          bearerToken: await acquireApiToken(instance, account),
          tenantId,
        });
        const z = res.profile?.timeZone || res.timeZoneFromAddress?.zone || null;
        zones.set(tenantId, z);
        return z;
      })().finally(() => reading.delete(tenantId));
      reading.set(tenantId, read);
    }
    read.then((z) => { if (alive) setBusinessTimeZone(z); }, () => { /* the browser's clock; read again next time */ });
    return () => { alive = false; };
  }, [account, tenantId, instance]);

  return useBusinessTimeZone();
}

/** The business's zone as it is known now (undefined = the browser's clock); re-renders when it arrives. */
export function useBusinessTimeZone(): string | undefined {
  return useSyncExternalStore(subscribeBusinessTimeZone, businessTimeZone, businessTimeZone);
}
