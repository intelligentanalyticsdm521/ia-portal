// useCredits — the reads and writes behind Settings → Usage plan and the
// credits line on ARGUS → Agents → Overview (scope SCOPE_PLATFORM_AGENTS
// 2026-10-15 §2.4, §2.7). Kept out of the screens; the words are lib/usagePlan.ts.
//
//   balance()          oliver-api GET /argus/credits/balance (the canonical meter)
//   usage(days)        arion-api GET /argus/usage?days=N (metered work, by kind)
//   pricing()          arion-api GET /argus/pricing (what each kind of work costs)
//   autoTopoff() / saveAutoTopoff(body)   arion-api /argus/auto-topoff
//   checkout(credits)  oliver-api POST /argus/checkout → a Stripe checkout address
//
// Every returned object is memoised, so a screen that lists it in an effect's
// deps fetches once per page (convention_data_fetching). No polling.
import { useCallback, useMemo } from 'react';
import { useAppState } from '../app/AppState';
import { useAccessToken } from '../auth/useAccessToken';
import { useOliverApi } from './useOliverApi';
import {
  getArgusAutoTopoff, getArgusPricing, getArgusUsage, patchArgusAutoTopoff,
  type ArgusAutoTopoffConfig,
} from '../lib/arionApi';
import { CHECKOUT_PATH, topUpBody, type CreditBalance } from '../lib/usagePlan';

const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string) || '';

export function useCredits() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const oliver = useOliverApi();

  const arionParams = useCallback(async () => {
    const t = await getToken();
    return { baseUrl: ARION_API_BASE, bearerToken: t.accessToken, tenantId: activeTenantId as string };
  }, [getToken, activeTenantId]);

  // useOliverApi strips the { data } envelope.
  const balance = useCallback(async () => oliver.get<CreditBalance>('/argus/credits/balance'), [oliver]);
  const usage = useCallback(async (days: number) => (await getArgusUsage({ ...(await arionParams()), days })).data?.by_action || [], [arionParams]);
  const pricing = useCallback(async () => (await getArgusPricing(await arionParams())).data || [], [arionParams]);
  const autoTopoff = useCallback(async () => (await getArgusAutoTopoff(await arionParams())).data, [arionParams]);
  const saveAutoTopoff = useCallback(
    async (body: Pick<ArgusAutoTopoffConfig, 'enabled' | 'threshold_credits' | 'refill_pack_size' | 'max_per_month_usd'>) =>
      (await patchArgusAutoTopoff({ ...(await arionParams()), body })).data,
    [arionParams],
  );
  const checkout = useCallback(async (credits: number) => {
    const body = topUpBody(credits);
    if (!body) throw new Error("Pick one of the pack sizes shown.");
    return oliver.post<{ checkout_url: string }>(CHECKOUT_PATH, body);
  }, [oliver]);

  const ready = !!activeTenantId;
  return useMemo(
    () => ({ ready, balance, usage, pricing, autoTopoff, saveAutoTopoff, checkout }),
    [ready, balance, usage, pricing, autoTopoff, saveAutoTopoff, checkout],
  );
}

export default useCredits;
