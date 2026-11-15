/**
 * CatalogPlanPicker — a product's plans, priced from OLIVER's catalog, each
 * one click into the OLIVER checkout (POST /billing/change).
 *
 * Brandon, 21 Oct 2026: make STELLA self-serve like OLIVER, SPARK and ARION,
 * and add FORGE HESTIA's plans to Plan & Pricing, with "Integrations - Coming
 * soon". The prices are read at runtime from oliver-api /signup/catalog (the
 * Stripe prices), exactly as the other products' plan pages read them;
 * nothing here holds an amount. A plan with no price in the catalog is simply
 * not listed.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { changePlan, type BillingChangeBody } from '../../lib/billingApi';
import { fetchSignupCatalog, type OliverPlan } from '../../lib/signupCheckout';
import { leaveForCheckout } from '../../lib/leaveForCheckout';

export type CatalogProduct = 'stella' | 'forge_hestia';

/** "$49.99/mo" from a catalog plan, or null when it has no monthly price. PURE. */
export function monthlyPriceWords(plan: Pick<OliverPlan, 'monthly_usd' | 'pricing'>): string | null {
  const v = plan.pricing?.monthly_usd ?? plan.monthly_usd;
  return typeof v === 'number' && v > 0 ? `$${v.toFixed(2)}/mo` : null;
}

export function CatalogPlanPicker({ product, label, accent, sentence, onDone, buttonWords, after, plain = false }: {
  product: CatalogProduct;
  /** "STELLA" / "HESTIA": the plan buttons read "<label> <plan>" and "$x/mo" */
  label: string;
  accent: string;
  sentence?: string;
  onDone?: (message: string) => void;
  /** One sentence per button instead of name + price (STELLA Free's card, 13 Nov 2026:
   *  "STELLA Standard, $49.99 a month"). null leaves the plan off the list. */
  buttonWords?: (plan: OliverPlan) => string | null;
  /** Drawn under the plans (STELLA Free: "Or keep Free and add:" and the bank sync add-on). */
  after?: ReactNode;
  /** Outline buttons instead of the product's filled color. */
  plain?: boolean;
}) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [plans, setPlans] = useState<OliverPlan[] | null>(null);
  const [comingSoon, setComingSoon] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const c = await fetchSignupCatalog(product, 'monthly') as { plans?: OliverPlan[]; coming_soon?: string[] };
        if (!cancelled) { setPlans(c.plans || []); setComingSoon(c.coming_soon || []); }
      } catch {
        if (!cancelled) { setPlans([]); setErr('The plans could not be loaded just now. Try again in a minute.'); }
      }
    })();
    return () => { cancelled = true; };
  }, [product]);

  async function pick(plan: string) {
    if (!activeTenantId) return;
    setBusy(plan); setErr(null);
    try {
      const t = await getToken();
      const r = await changePlan({ token: t.accessToken, tenantId: activeTenantId, body: { product, billing_cycle: 'monthly', plan } as BillingChangeBody });
      if (r?.url) { leaveForCheckout(r.url); return; }
      onDone?.(r?.message || `${label} is on your plan.`);
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : 'That did not go through. Nothing was changed. Try again in a minute.');
    } finally { setBusy(null); }
  }

  // A free plan (monthly 0) is never a button here: it has no checkout (STELLA Free, OLIVER Payments).
  const priced = (plans || []).filter((p) => monthlyPriceWords(p) && (!buttonWords || buttonWords(p)));
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5" data-plan-pick={product}>
      {sentence && <p className="text-xs text-slate-700">{sentence}</p>}
      {plans === null && <p className="text-xs text-slate-500">Loading the plans…</p>}
      {plans !== null && priced.length === 0 && !err && <p className="text-xs text-slate-500">These plans can't be bought right now. Contact us and we'll set it up for you.</p>}
      <div className="mt-2 flex flex-col gap-1.5">
        {priced.map((p) => (
          <button key={p.key} type="button" onClick={() => pick(p.key)} disabled={!!busy}
            data-plan-control={`pick-${p.key}`}
            className={`inline-flex items-center ${buttonWords ? 'justify-center' : 'justify-between'} gap-2 rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${plain ? 'border border-gray-300 bg-white text-gray-800 hover:bg-gray-50' : 'text-white'}`}
            style={plain ? undefined : { background: accent }}>
            {buttonWords ? (
              <span>{busy === p.key ? 'Opening checkout…' : buttonWords(p)}</span>
            ) : (
              <>
                <span>{busy === p.key ? 'Opening checkout…' : `${label} ${p.name}`}</span>
                <span className="tabular-nums">{monthlyPriceWords(p)}</span>
              </>
            )}
          </button>
        ))}
      </div>
      {after}
      {comingSoon.map((c) => (
        <p key={c} className="mt-2 text-[11px] text-slate-500" data-coming-soon>{c} - Coming soon</p>
      ))}
      {err && <p className="mt-1 text-xs text-red-700" role="alert">{err}</p>}
    </div>
  );
}

export default CatalogPlanPicker;
