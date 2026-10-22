import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { Card, ErrorBanner } from '../../components/Ui';
import { useAppState } from '../../../app/AppState';
import { submitWaitlist } from '../../../lib/signupCheckout';

/**
 * ARION → Website → Shop (coming soon)
 * ---------------------------------------------------------------------------
 * SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22: the Shop and
 * donations run on OLIVER Payments, and are step 6 of the work. Until then the
 * menu row opens this page and nothing else: what it will do, and "Notify me
 * when it's ready", which stores the request (oliver-api POST /api/v1/waitlist,
 * product arion_shop, core.product_waitlist). Nothing is emailed from here.
 */
export function WebsiteShop() {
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
