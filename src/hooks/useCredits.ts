// useCredits — the reads and writes behind Settings → AI and agent usage and the
// usage line on ARGUS → Agents → Overview and Ask ARGUS
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21). Kept out of the screens;
// the words are lib/usagePlan.ts. The numbers here are internal: the screens
// show percentages, never credits.
//
//   balance()            oliver-api GET /argus/credits/balance (the meter: used_percent)
//   usage(days)          arion-api GET /argus/usage?days=N (metered work, by kind)
//   pricing()            arion-api GET /argus/pricing (what each kind of work uses)
//   offers()             oliver-api GET /argus/offers (boosts, plans, agents, Stripe's prices; SPARK Sales is no longer sold, 3 Nov 2026)
//   checkout(kind, key)  oliver-api POST /argus/checkout → a Stripe checkout address
//
// The automatic top-up and the credit packs are gone: nothing is ever charged
// automatically. Every returned object is memoised, so a screen that lists it
// in an effect's deps fetches once per page (convention_data_fetching). No polling.
import { useCallback, useMemo } from 'react';
import { useAppState } from '../app/AppState';
import { useAccessToken } from '../auth/useAccessToken';
import { useOliverApi } from './useOliverApi';
import { getArgusExpectedShare, getArgusPricing, getArgusUsage } from '../lib/arionApi';
import { CHECKOUT_PATH, OFFERS_PATH, checkoutBody, type CreditBalance, type OfferKind, type Offers } from '../lib/usagePlan';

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
  const offers = useCallback(async () => oliver.get<Offers>(OFFERS_PATH), [oliver]);
  // Before a big job: the share of this month's AI usage one job of the kind typically takes.
  const expectedShare = useCallback(async (action: string) => (await getArgusExpectedShare({ ...(await arionParams()), action })).data || null, [arionParams]);
  const checkout = useCallback(async (kind: OfferKind, key: string) => {
    const body = checkoutBody(kind, key);
    if (!body) throw new Error("That isn't something this page can buy.");
    return oliver.post<{ checkout_url: string; price_cents?: number }>(CHECKOUT_PATH, body);
  }, [oliver]);

  const ready = !!activeTenantId;
  return useMemo(
    () => ({ ready, balance, usage, pricing, offers, checkout, expectedShare }),
    [ready, balance, usage, pricing, offers, checkout, expectedShare],
  );
}

export default useCredits;
