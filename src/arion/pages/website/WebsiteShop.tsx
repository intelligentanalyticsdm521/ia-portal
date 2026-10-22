import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, ShoppingBag } from 'lucide-react';
import { Card, ErrorBanner, Loading } from '../../components/Ui';
import { useAppState } from '../../../app/AppState';
import { submitWaitlist } from '../../../lib/signupCheckout';
import { useOliverApi, isTierGateError } from '../../../hooks/useOliverApi';
import { shopApi, type ShopStatus } from '../../../lib/shopApi';
import { setShopContext } from '../../../design/shopContext';
import { OLIVER_API_BASE } from '../../../lib/oliverApi';
import { loadShopContext } from '../../../lib/useShopContextLoader';
import { ShopProducts } from './shop/ShopProducts';
import { ShopOrders } from './shop/ShopOrders';
import { ShopStorefront } from './shop/ShopStorefront';
import { ShopFeeTotals } from './shop/ShopFeeTotals';

/**
 * ARION → Website → Shop
 * ---------------------------------------------------------------------------
 * SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, step 6: the Shop
 * and donations run on OLIVER Payments. Every purchase goes through OLIVER:
 * products are OLIVER's catalog, an order is a paid OLIVER invoice, refunds
 * are OLIVER's own.
 *
 *   ARION Pro and up (Brandon, 22 Oct 2026) with OLIVER on (OLIVER Payments,
 *     the free plan, or any OLIVER plan):
 *     tabs Products · Orders · Storefront design (?tab=orders, ?tab=storefront)
 *   ARION Lite or Standard: the locked card with an upgrade to ARION Pro and the
 *     total per sale at each plan (never our share; "See full fee terms" opens
 *     /fees), over the Shop's tabs. Never an error. The page's PlanWall shows
 *     the same lock from the catalog (arion_website_shop, ARION Pro).
 *   No OLIVER: "coming soon" with Notify me (oliver-api POST /api/v1/waitlist,
 *     product arion_shop), as before.
 *
 * Whether OLIVER is on is OLIVER's own answer: GET /shop/status runs behind
 * OLIVER's sign-in chain, which refuses a business without OLIVER.
 */
type Load = { state: 'loading' } | { state: 'soon' } | { state: 'locked'; needs: string } | { state: 'error'; message: string } | { state: 'ready'; status: ShopStatus };

const TABS = [
  { id: 'products', label: 'Products' },
  { id: 'orders', label: 'Orders' },
  { id: 'storefront', label: 'Storefront design' },
] as const;

/** The Shop needs a higher ARION plan: what to buy, in the catalog's words ("ARION Pro"), else null. */
export function shopPlanNeeded(e: unknown): string | null {
  if (!isTierGateError(e)) return null;
  return (e.needs && e.needs.trim()) || 'ARION Pro';
}

function notOnOliver(e: unknown): boolean {
  const err = e as { status?: number; code?: string } | null;
  return !!err && err.status === 403 && (err.code === 'feature_not_available' || err.code === 'product_access_denied');
}

export function WebsiteShop() {
  const api = useOliverApi();
  const [load, setLoad] = React.useState<Load>({ state: 'loading' });
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'products';

  const refresh = React.useCallback(async () => {
    try {
      const status = await shopApi.status(api);
      // The Design Builder's Shop widgets sell from this shop without anyone typing a key.
      setShopContext({ shopKey: status.settings.shop_key, apiBase: status.public_base || OLIVER_API_BASE, orgName: status.settings.donation_org_name || status.business_name });
      void loadShopContext(api); // and the products, for the builder's preview
      setLoad({ state: 'ready', status });
    } catch (e) {
      const needs = shopPlanNeeded(e);
      if (needs) { setLoad({ state: 'locked', needs }); return; }
      if (notOnOliver(e)) { setLoad({ state: 'soon' }); return; }
      const err = e as { body?: { message?: string; details?: string } } | null;
      setLoad({ state: 'error', message: err?.body?.message || err?.body?.details || 'The shop could not be loaded just now. Try again in a minute.' });
    }
  }, [api]);

  React.useEffect(() => { if (api.ready) void refresh(); }, [api.ready, refresh]);

  if (load.state === 'loading') return <Card title="Shop"><Loading message="Loading your shop…" /></Card>;
  if (load.state === 'soon') return <ShopComingSoon />;
  if (load.state === 'locked') return <ShopLocked needs={load.needs} />;
  if (load.state === 'error') {
    return (
      <Card title="Shop">
        <ErrorBanner message={load.message} />
        <button type="button" className="abtn" style={{ marginTop: 10, minHeight: 40 }} onClick={() => { setLoad({ state: 'loading' }); void refresh(); }}>Try again</button>
      </Card>
    );
  }

  const status = load.status;
  const choose = (id: string) => {
    const next = new URLSearchParams(params);
    if (id === 'products') next.delete('tab'); else next.set('tab', id);
    setParams(next, { replace: false });
  };

  return (
    <div data-testid="website-shop">
      <style>{".shop-ghost{border:1px solid #CBD5E1;background:#fff;color:#0B1C24;border-radius:8px;padding:6px 12px;cursor:pointer}.shop-ghost:hover{border-color:#2D9CDB}"}</style>
      {!status.payments.charges_enabled && (
        <div role="status" data-tour="shop-connect-stripe" style={{ background: '#FFFBEB', border: '1px solid #FCD34D', color: '#78350F', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 14 }}>
          {status.payments.connected
            ? 'Your Stripe account is not ready to take payments yet. Finish setting it up, then your shop can take orders.'
            : 'Connect a Stripe account (a new one, or the one you already have) to take payments. You can add products now.'}
          {' '}<Link to="/app/services/oliver_dashboard" style={{ fontWeight: 600 }}>Set up payments</Link>
        </div>
      )}
      <div className="ptabs" role="tablist" aria-label="Shop" style={{ marginBottom: 16 }}>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} data-tour={`shop-tab-${t.id}`}
            className={`ptab${tab === t.id ? ' active' : ''}`} onClick={() => choose(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'products' && <ShopProducts />}
        {tab === 'orders' && <ShopOrders />}
        {tab === 'storefront' && <ShopStorefront status={status} onSaved={refresh} />}
      </div>
    </div>
  );
}

/**
 * ARION Lite or Standard: the Shop's tabs, and the locked card with the upgrade.
 * The fee sentence is the TOTAL per sale at each plan (ShopFeeTotals); our
 * share is only on /fees.
 */
function ShopLocked({ needs }: { needs: string }) {
  return (
    <div data-testid="website-shop-locked">
      <div className="ptabs" role="tablist" aria-label="Shop" style={{ marginBottom: 16, opacity: 0.5 }}>
        {TABS.map((t, i) => (
          <button key={t.id} type="button" role="tab" aria-selected={i === 0} disabled className={`ptab${i === 0 ? ' active' : ''}`}>{t.label}</button>
        ))}
      </div>
      <Card title="Shop">
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#E0F2FE', color: '#0369A1', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 48px' }}>
            <Lock size={22} aria-hidden />
          </div>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div data-shop-locked-plan style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', color: '#0369A1', background: '#E0F2FE', borderRadius: 999, padding: '2px 10px', marginBottom: 8 }}>
              {needs}
            </div>
            <p style={{ margin: '0 0 8px', fontSize: 14, color: '#0B1C24' }}>
              Sell products and take donations straight from your website, paid through OLIVER Payments. The Shop is part of {needs} and up.
            </p>
            <ShopFeeTotals style={{ margin: '0 0 16px' }} />
            <a href="/app/settings/plan-pricing" className="abtn abtn-sky" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }} data-tour="shop-upgrade">
              Upgrade to {needs}
            </a>
          </div>
        </div>
      </Card>
    </div>
  );
}

/** No OLIVER: the coming-soon page with Notify me (unchanged in what it does). */
function ShopComingSoon() {
  const { active } = useAppState();
  const email = active?.user?.email || '';
  const name = active?.user?.displayName
    || [active?.user?.firstName, active?.user?.lastName].filter(Boolean).join(' ')
    || undefined;
  const business = active?.tenant?.tenantFullName || active?.tenant?.tenantName || undefined;

  const [state, setState] = React.useState<'idle' | 'saving' | 'done'>('idle');
  const [error, setError] = React.useState<string | null>(null);

  const notify = async () => {
    if (!email) { setError('We could not find the email address you sign in with.'); return; }
    setState('saving'); setError(null);
    try {
      await submitWaitlist({
        product: 'arion_shop',
        email,
        name,
        company: business,
        note: 'Asked from Website > Shop',
        source_url: typeof window !== 'undefined' ? window.location.href : undefined,
      });
      setState('done');
    } catch (e: any) {
      setError(e?.message || 'We could not save that just now. Try again in a minute.');
      setState('idle');
    }
  };

  return (
    <Card title="Shop">
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{
          width: 48, height: 48, borderRadius: 12, background: '#E0F2FE', color: '#0369A1',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 48px',
        }}>
          <ShoppingBag size={24} aria-hidden />
        </div>
        <div style={{ flex: 1, minWidth: 240 }}>
          <div style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase', color: '#B45309', background: '#FEF3C7', borderRadius: 999, padding: '2px 10px', marginBottom: 8 }}>
            Coming soon
          </div>
          <p style={{ margin: '0 0 8px', fontSize: 14, color: '#0B1C24' }}>
            Sell products and take donations straight from your website, paid through OLIVER Payments.
          </p>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)' }}>
            It is not ready yet. Ask us to tell you, and we will let you know the day it is.
          </p>
          {error && <ErrorBanner message={error} />}
          {state === 'done' ? (
            <div role="status" style={{ background: '#ECFDF5', color: '#065F46', border: '1px solid #A7F3D0', borderRadius: 10, padding: '10px 12px', fontSize: 13 }}>
              Thanks. We will tell you at {email} when the Shop is ready.
            </div>
          ) : (
            <button
              type="button"
              className="abtn abtn-sky"
              data-tour="shop-notify"
              style={{ minHeight: 44 }}
              disabled={state === 'saving'}
              onClick={() => void notify()}
            >
              {state === 'saving' ? 'Saving…' : 'Notify me when it’s ready'}
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
