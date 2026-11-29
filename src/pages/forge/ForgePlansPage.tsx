/**
 * ForgePlansPage - FORGE Plan & Pricing, /app/services/forge_plans?software=<slug>.
 *
 * Approved 19 Nov 2026 (Brandon: "forge mockup approved"): built to
 * walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html screen 1 (and screen 4, the
 * phone width) and scope SCOPE_FORGE_PLANS_PAGE_2026-11-19.md section 3a, laid
 * out like OLIVER's plan page (OliverUsagePage): title, the software picker,
 * Live usage, Choose your plan, "<Plan>: included", the Your plan panel, the
 * extra staff users and the way back to the hub.
 *
 * Reached from: Plan & Pricing's FORGE card (Manage plan / See FORGE plans),
 * HESTIA > Settings > Plan & Pricing (the last row), and every HESTIA lock
 * card's See HESTIA plans (&feature=<ladder row>, which picks the plan that
 * has it).
 *
 * Nothing new is billed here: the button is POST /billing/change (product
 * forge_hestia: up = now and prorated, down = at the renewal date, none =
 * checkout), the extra staff users are the add-on window of Plan & Pricing >
 * Add-ons (AddonDialog: the price before anything is charged), and "Tell me
 * when it's ready" is the waitlist the Shop's Notify me uses. Every word and
 * rule is forgePlansCatalog.ts (pure, tested).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { useBillingViewer } from '../../hooks/useBillingViewer';
import { useOliverApi } from '../../hooks/useOliverApi';
import { changePlan, clearSubscriptionsCache, fetchSubscriptionsShared, type SubscriptionsResponse } from '../../lib/billingApi';
import { fetchSignupCatalog, submitWaitlist, type OliverPlan } from '../../lib/signupCheckout';
import { listPendingInvitations, listTenantUsers } from '../../lib/platformApi';
import { listEntity } from '../../lib/forgeApi';
import { leaveForCheckout } from '../../lib/leaveForCheckout';
import { rowForProduct, rowIsLive, SWITCH_TO_OWN_BUSINESS } from '../../lib/productAccess';
import { AddonDialog, type Open as AddonOpen } from '../../components/billing/AddonsSection';
import type { AddonOffer, AddonOffers } from '../../lib/addonOffers';
import { BRAND } from '../../config/brand';
import { ForgePage } from './ForgePage';
import { useForgeApi, forgetForgeAccess } from './useForge';
import { useForgePlanState } from './ForgePlanLock';
import {
  COMING_SOON_BANNER, CUSTOM_DATA_SOLUTIONS, EXTRA_STAFF_ADDON, EXTRA_STAFF_MONTHLY, FINE_PRINT, FORGE_BOOKING_URL,
  FORGE_PLANS_SOFTWARE, HESTIA_STAFF_INCLUDED, MEMBER_BUTTON, MEMBER_NOTE, PLAN_HUB_ROUTE, UP_NOTE,
  buttonWords, comparisonRows, cyclePrice, direction, discountPercent, discountWords, headline, initialPlan,
  locksOnMoveDown, lockFeature, longDay, money, openSoftware, otherSoftware, ownedForgeSoftware, pickerSoftware,
  pickerSub, planHasFeature, planOf, plansWithFeature, staffSeatsForSale, staffWarning, STAFF_NOT_FOR_SALE_WORDS, type ForgePlansSlug, type PlanDiscount,
} from './forgePlansCatalog';
import { normalizePlan } from './forgePlan';

const DARK = '#0F3D2E';
const HI = '#7BE0B5';
const GREEN = '#27AE7A';
const SOFT = '#E6F7EF';

type Cycle = 'monthly' | 'annual';
type CatalogPrice = { monthly: number | null; annualPerMonth: number | null };

const toldKey = (tenantId: string | null, sw: string) => `forgePlans.told.${tenantId || 'none'}.${sw}`;
const readTold = (tenantId: string | null, sw: string): boolean => {
  try { return window.localStorage.getItem(toldKey(tenantId, sw)) === '1'; } catch { return false; }
};

export function ForgePlansPage() {
  const [params, setParams] = useSearchParams();
  const { activeTenantId, ownedProducts, active } = useAppState();
  const { getToken } = useAccessToken();
  const viewer = useBillingViewer();
  const canBill = viewer === 'admin';
  const oliver = useOliverApi();
  const forge = useForgeApi();

  const owned = ownedProducts;
  const ownsHestia = owned.has(FORGE_PLANS_SOFTWARE.hestia.ownKey);
  const mine = useMemo(() => ownedForgeSoftware(owned), [owned]);
  const sw = openSoftware(params.get('software'), owned);
  const S = FORGE_PLANS_SOFTWARE[sw];
  const feature = sw === 'hestia' ? params.get('feature') : null;
  const fromLock = lockFeature(feature);

  const [subs, setSubs] = useState<SubscriptionsResponse | null>(null);
  const [subsRead, setSubsRead] = useState(false);
  const [subsKey, setSubsKey] = useState(0);
  const [prices, setPrices] = useState<Record<string, CatalogPrice>>({});
  const [staffActive, setStaffActive] = useState<number | null>(null);
  const [volunteers, setVolunteers] = useState<number | null>(null);
  const [offers, setOffers] = useState<AddonOffers | null>(null);
  /** The offers were asked (answered or failed): only then may the page say staff seats are not for sale. */
  const [offersRead, setOffersRead] = useState(false);
  const [offersKey, setOffersKey] = useState(0);
  const [cycle, setCycle] = useState<Cycle>('monthly');
  const [picked, setPicked] = useState<string | null>(null);
  const [showOthers, setShowOthers] = useState(false);
  const [showCmp, setShowCmp] = useState(false);
  const [extra, setExtra] = useState(0);
  const [addonOpen, setAddonOpen] = useState<AddonOpen | null>(null);
  const [acting, setActing] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [told, setTold] = useState<Record<string, boolean>>({});
  const [telling, setTelling] = useState(false);

  const { plan: forgePlan, settled: forgePlanSettled } = useForgePlanState(ownsHestia);

  /* The subscriptions (HESTIA's row: plan, renewal, coupon, a scheduled change). */
  useEffect(() => {
    if (!activeTenantId) return;
    let cancelled = false;
    (async () => {
      try {
        const t = await getToken();
        const r = await fetchSubscriptionsShared({ token: t.accessToken, tenantId: activeTenantId, force: subsKey > 0 });
        if (!cancelled) setSubs(r);
      } catch { if (!cancelled) setSubs(null); }
      finally { if (!cancelled) setSubsRead(true); }
    })();
    return () => { cancelled = true; };
  }, [activeTenantId, getToken, subsKey]);

  /* HESTIA's checkout prices (Stripe's, through /signup/catalog); the ladder's list prices until they arrive. */
  useEffect(() => {
    let cancelled = false;
    fetchSignupCatalog('forge_hestia', 'monthly')
      .then((c) => {
        if (cancelled) return;
        const m: Record<string, CatalogPrice> = {};
        for (const p of (c.plans || []) as OliverPlan[]) {
          m[p.key] = { monthly: p.pricing?.monthly_usd ?? p.monthly_usd ?? null, annualPerMonth: p.pricing?.annual_per_month_usd ?? null };
        }
        setPrices(m);
      })
      .catch(() => { /* the ladder's list prices stand */ });
    return () => { cancelled = true; };
  }, []);

  /* Live usage: staff users (members and open invitations, platform-api's count; a business admin's read). */
  useEffect(() => {
    if (!activeTenantId || !ownsHestia || !canBill) return;
    let cancelled = false;
    (async () => {
      try {
        const t = await getToken();
        const common = { baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL as string, bearerToken: t.accessToken, tenantId: activeTenantId };
        const [u, inv] = await Promise.all([
          listTenantUsers(common),
          listPendingInvitations(common).catch(() => ({ invitations: [] as unknown[] })),
        ]);
        if (!cancelled) setStaffActive(u.users.length + (inv.invitations?.length || 0));
      } catch { if (!cancelled) setStaffActive(null); }
    })();
    return () => { cancelled = true; };
  }, [activeTenantId, ownsHestia, canBill, getToken]);

  /* Volunteers (free, no limit): HESTIA's own count. */
  useEffect(() => {
    if (!ownsHestia || !forge.ready) return;
    let cancelled = false;
    forge.withParams((p) => listEntity(p, 'volunteers', { page: 1, pageSize: 1 }))
      .then((r) => { if (!cancelled) setVolunteers(typeof r.total === 'number' ? r.total : null); })
      .catch(() => { if (!cancelled) setVolunteers(null); });
    return () => { cancelled = true; };
  }, [ownsHestia, forge]);

  /* The extra staff user add-on: its price, whether it is on sale, and how many are held. */
  useEffect(() => {
    if (!ownsHestia || !oliver.ready) return;
    let cancelled = false;
    oliver.get<AddonOffers>('/addons/offers')
      .then((o) => { if (!cancelled) setOffers(o || null); })
      .catch(() => { if (!cancelled) setOffers(null); })
      .finally(() => { if (!cancelled) setOffersRead(true); });
    return () => { cancelled = true; };
  }, [ownsHestia, oliver, offersKey]);

  useEffect(() => {
    const m: Record<string, boolean> = {};
    for (const k of ['hestia', 'analytics', 'database']) m[k] = readTold(activeTenantId, k);
    setTold(m);
  }, [activeTenantId]);

  const hestiaRow = useMemo(() => {
    const r = rowForProduct(subs?.subscriptions || [], 'forge_hestia');
    return r && rowIsLive(r) ? r : null;
  }, [subs]);
  const owner = !!subs?.owner;
  const renewsAt = hestiaRow?.current_period_end ?? null;
  const discount = ((hestiaRow as unknown as { discount?: PlanDiscount | null } | null)?.discount) ?? null;
  const pending = hestiaRow?.next_change && hestiaRow.next_change.kind === 'tier' ? hestiaRow.next_change : null;

  /* The current plan of the picked software: HESTIA's from its subscription, else from HESTIA itself. */
  const current: string | null = sw !== 'hestia'
    ? null
    : owner ? 'premium'
    : hestiaRow?.tier ? normalizePlan(hestiaRow.tier)
    : ownsHestia && forgePlan ? forgePlan
    : null;

  const selected = picked && planOf(sw, picked) ? picked : initialPlan(sw, current, feature);
  const sel = planOf(sw, selected) ?? S.plans[0];
  const curPlan = current ? planOf(sw, current) : null;
  const dir = direction(sw, current, sel.key);
  /* Until the plan is read, nothing says what the button would do (it said Get HESTIA PRO for a moment after a
     lock card's See HESTIA plans, clicked 19 Nov 2026): the subscription first, then HESTIA's own answer. */
  const planKnown = sw !== 'hestia' || (subsRead && (owner || !!hestiaRow || !ownsHestia || forgePlanSettled));

  const listMonthly = useCallback((s: ForgePlansSlug, key: string): number => {
    const def = planOf(s, key);
    const live = s === 'hestia' ? prices[key]?.monthly : null;
    return typeof live === 'number' && live > 0 ? live : def?.monthly ?? 0;
  }, [prices]);
  const shown = useCallback((s: ForgePlansSlug, key: string): number => cyclePrice(
    listMonthly(s, key), cycle, s === 'hestia' ? prices[key]?.annualPerMonth : null,
  ), [listMonthly, cycle, prices]);

  const staffOffer: AddonOffer | null = offers?.items?.find((o) => o.key === EXTRA_STAFF_ADDON) ?? null;
  // PBP-45: staff seats are for sale in the app only when the offer says so; until then no counter and no Add.
  const staffForSale = staffSeatsForSale(staffOffer);
  const extraHeld = staffOffer?.held?.quantity ?? 0;
  const pct = discountPercent(discount);
  const discWords = discountWords(discount);

  const goSoftware = (k: ForgePlansSlug) => {
    setParams({ software: k });
    setPicked(null);
    setShowCmp(false);
    setMsg(null);
  };

  async function changeHestiaPlan() {
    if (!activeTenantId) return;
    setActing(true); setMsg(null);
    try {
      const t = await getToken();
      const r = await changePlan({ token: t.accessToken, tenantId: activeTenantId, body: { product: 'forge_hestia', billing_cycle: cycle, plan: sel.key } });
      if (r?.mode === 'checkout' && r.url) { leaveForCheckout(r.url); return; }
      setMsg({ ok: true, text: r?.message || 'Done.' });
      clearSubscriptionsCache();
      forgetForgeAccess();
      setPicked(null);
      setSubsKey((k) => k + 1);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error && e.message ? e.message : 'That did not go through. Nothing was changed. Try again in a minute.' });
    } finally { setActing(false); }
  }

  async function tellMe() {
    const email = active?.user?.email || '';
    if (!email) { setMsg({ ok: false, text: 'We could not find the email address you sign in with.' }); return; }
    setTelling(true); setMsg(null);
    try {
      await submitWaitlist({
        product: 'forge', email,
        name: active?.user?.displayName || undefined,
        company: active?.tenant?.tenantFullName || active?.tenant?.tenantName || undefined,
        note: `Asked from FORGE Plan & Pricing: ${S.name}`,
        source_url: typeof window !== 'undefined' ? window.location.href : undefined,
      });
      try { window.localStorage.setItem(toldKey(activeTenantId, sw), '1'); } catch { /* the page still says it */ }
      setTold((m) => ({ ...m, [sw]: true }));
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error && e.message ? e.message : 'We could not save that just now. Try again in a minute.' });
    } finally { setTelling(false); }
  }

  const pickList = pickerSoftware(owned);
  const others = otherSoftware(owned);
  const staffCap = current ? HESTIA_STAFF_INCLUDED[normalizePlan(current)] + extraHeld : null;
  const staffPct = staffActive !== null && staffCap ? Math.min(100, Math.round((staffActive / staffCap) * 100)) : 0;
  const warn = dir === 'down' && sw === 'hestia' ? staffWarning({ active: staffActive, selected: sel.key, extra: extraHeld, renewsAt }) : null;
  const curPrice = curPlan ? shown(sw, curPlan.key) : 0;
  const newPrice = shown(sw, sel.key);
  const off = (v: number) => Math.round(v * pct) / 100;

  return (
    <ForgePage>
      <div className="space-y-4" data-forge-plans={sw}>
        <Link to={PLAN_HUB_ROUTE} className="text-xs text-slate-500 hover:underline">&larr; Plan &amp; Pricing</Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">FORGE Plan &amp; Pricing</h1>
          <p className="text-sm text-slate-500" data-forge-plans-headline>{planKnown ? headline(sw, current, mine.length > 0) : 'Loading your plan…'}</p>
        </div>

        {/* The software picker (his ask): the FORGE software this business has, in the set order; the rest behind
            "See our other custom software solutions". A business with none sees all of them. */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Your custom software" data-tour="forge-plans-picker">
          {pickList.map((k) => {
            const c = k === 'hestia' ? current ?? (ownsHestia ? forgePlan : null) : null;
            const on = k === sw;
            return (
              <button key={k} type="button" onClick={() => goSoftware(k)} data-forge-plans-software={k} aria-pressed={on}
                className="inline-flex items-center gap-2 rounded-[10px] border-[1.5px] bg-white px-3 py-2 text-left text-[12.5px] font-semibold text-slate-900"
                style={on ? { borderColor: GREEN, background: SOFT, boxShadow: '0 0 0 2px rgba(39,174,122,.18)' } : { borderColor: '#CBD5E1' }}>
                <span className="h-2 w-2 flex-none rounded-full" style={{ background: FORGE_PLANS_SOFTWARE[k].live ? GREEN : '#A5B4FC' }} />
                <span>{FORGE_PLANS_SOFTWARE[k].name}<small className="block text-[10.5px] font-medium text-slate-500">{pickerSub(k, c)}</small></span>
              </button>
            );
          })}
          {others.length > 0 && (
            <button type="button" onClick={() => setShowOthers((v) => !v)} data-tour="forge-plans-other" data-forge-plans-others-toggle
              className="px-0.5 py-1.5 text-xs font-semibold text-[#1F6F50] underline underline-offset-[3px]">
              {showOthers ? 'Hide our other custom software solutions' : 'See our other custom software solutions'}
            </button>
          )}
        </div>

        {others.length > 0 && showOthers && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-2.5" data-forge-plans-others>
            {others.map((k) => {
              const O = FORGE_PLANS_SOFTWARE[k];
              return (
                <div key={k} className="flex flex-col gap-1.5 rounded-[10px] border border-slate-200 bg-white p-3" style={k === sw ? { boxShadow: `0 0 0 2px ${GREEN}` } : undefined} data-forge-plans-other={k}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="text-[13px] font-bold">{O.name}</span>
                    {!O.live && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10.5px] font-bold text-indigo-800">COMING SOON</span>}
                  </div>
                  <div className="flex-1 text-[11.5px] text-slate-500">{O.words} From {money(O.plans[0].monthly)} a month.</div>
                  <button type="button" onClick={() => goSoftware(k)} className="self-start rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900">See plans</button>
                </div>
              );
            })}
            <div className="flex flex-col gap-1.5 rounded-[10px] border border-slate-200 bg-white p-3" data-forge-plans-other="custom_data">
              <span className="text-[13px] font-bold">{CUSTOM_DATA_SOLUTIONS.name}</span>
              <div className="flex-1 text-[11.5px] text-slate-500">{CUSTOM_DATA_SOLUTIONS.words}</div>
              <a href={FORGE_BOOKING_URL} target="_blank" rel="noopener noreferrer" className="self-start rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900">Book a discovery call</a>
            </div>
          </div>
        )}

        {fromLock && sw === 'hestia' && current !== null && dir !== 'same' && (
          <div className="rounded-lg border border-[#A7E3C8] px-3 py-2 text-xs text-[#0F3D2E]" style={{ background: SOFT }} data-forge-plans-from-lock>
            <b>You came from {fromLock.label}.</b> It comes with {plansWithFeature(fromLock.plan)}. {sel.name} is chosen below.
          </div>
        )}
        {!S.live && (
          <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700" data-forge-plans-coming-soon>
            <b>{S.name} is coming soon.</b> {COMING_SOON_BANNER(S.name).replace(`${S.name} is coming soon. `, '')}
          </div>
        )}
        {pending && sw === 'hestia' && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900" data-forge-plans-pending>
            Your move to HESTIA {planOf('hestia', normalizePlan(pending.to_tier))?.name ?? pending.to_tier} is set for {longDay(pending.at) ?? 'your renewal'}. Nothing is deleted.
          </div>
        )}

        {sw === 'hestia' && current && (
          <div className="rounded-[10px] border border-slate-200 bg-white p-3.5" data-tour="forge-plans-usage" data-forge-plans-usage>
            <div className="text-sm font-bold">Live usage</div>
            <div className="text-xs text-slate-500">Current plan: <b>HESTIA {curPlan?.name}</b></div>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 p-2.5" data-forge-plans-staff>
                <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-600">Staff users</div>
                <div className="mt-0.5 text-[17px] font-bold">{staffActive !== null ? <>{staffActive} <small className="text-[11px] font-medium text-slate-400">/ {staffCap}</small></> : <>{staffCap} <small className="text-[11px] font-medium text-slate-400">included</small></>}</div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><i className="block h-full" style={{ width: `${staffPct}%`, background: staffPct >= 90 ? '#F59E0B' : '#10B981' }} /></div>
              </div>
              <div className="rounded-lg border border-slate-200 p-2.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-600">Volunteers</div>
                <div className="mt-0.5 text-[17px] font-bold">{volunteers ?? 'Free'} <small className="text-[11px] font-medium text-slate-400">{volunteers === null ? 'no limit' : 'free, no limit'}</small></div>
              </div>
              <div className="rounded-lg border border-slate-200 p-2.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-600">Extra staff users</div>
                <div className="mt-0.5 text-[17px] font-bold">{extraHeld} <small className="text-[11px] font-medium text-slate-400">{money(EXTRA_STAFF_MONTHLY).replace('.00', '')} a month each</small></div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-3.5 lg:col-span-2">
            <div className="flex flex-col gap-3 rounded-xl p-4 text-white" style={{ background: DARK }} data-tour="forge-plans-tiers">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: HI }}>Choose your plan</div>
                <div className="text-[11.5px] text-white/65">{S.words}</div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {S.plans.map((p) => {
                  const on = p.key === sel.key;
                  const has = sw === 'hestia' && planHasFeature(p.key, feature);
                  return (
                    <button key={p.key} type="button" onClick={() => { setPicked(p.key); setMsg(null); }} data-forge-plans-tier={p.key} aria-pressed={on}
                      className="flex min-w-0 flex-col gap-0.5 rounded-[10px] border-2 p-2.5 text-left text-white"
                      style={{ borderColor: on ? HI : 'rgba(255,255,255,.12)', background: on ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)' }}>
                      <span className="min-h-[12px] text-[9px] font-extrabold uppercase tracking-wide" style={{ color: current === p.key ? '#6EE7B7' : HI }}>
                        {current === p.key ? 'Current plan' : !S.live ? 'Coming soon' : ''}
                      </span>
                      <span className="text-[15px] font-bold">{p.name}</span>
                      <span className="text-[11px] text-white/60">{p.line}</span>
                      <span className="mt-1 text-[19px] font-extrabold" data-forge-plans-price={p.key}>{money(shown(sw, p.key))}<small className="text-[11px] font-medium text-white/60"> /mo</small></span>
                      {cycle === 'annual' && <span className="text-[10px] text-emerald-300">10% less, billed yearly</span>}
                      {has && fromLock && <span className="mt-1 self-start rounded-full px-2 py-px text-[10px] font-bold" style={{ background: HI, color: DARK }} data-forge-plans-has>Has {fromLock.label}</span>}
                    </button>
                  );
                })}
              </div>
              {sw === 'hestia' && <div className="text-[11px] text-white/75">More staff users: {money(EXTRA_STAFF_MONTHLY).replace('.00', '')} a month each. One price for your whole organization.</div>}
            </div>

            <div className="flex flex-col gap-2.5 rounded-[10px] border border-slate-200 bg-white p-3.5" data-tour="forge-plans-included">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div>
                  <div className="text-sm font-bold" data-forge-plans-included-title>{S.short} {sel.name}: included</div>
                  <div className="text-xs text-slate-500">{sel.line}</div>
                </div>
                {sw === 'hestia' && (
                  <button type="button" onClick={() => setShowCmp((v) => !v)} className="flex items-center gap-1 text-xs font-semibold text-[#1F6F50] underline underline-offset-2" data-tour="forge-plans-compare">
                    {showCmp ? 'Hide full comparison' : 'See full feature comparison'}
                    {showCmp ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                )}
              </div>
              {sel.lead && <div className="text-xs font-bold text-slate-700">{sel.lead}</div>}
              {sel.inc.length > 0 ? (
                <ul className="flex flex-col gap-1.5 text-[12.5px]" data-forge-plans-included>
                  {sel.inc.map((x) => (
                    <li key={x.label} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
                      <span><span className={x.what ? 'font-semibold' : ''}>{x.label}</span>{x.what ? <span className="text-slate-600">. {x.what}</span> : null}</span>
                    </li>
                  ))}
                  {(sel.soon || []).map((x) => (
                    <li key={x} className="flex items-start gap-2 text-slate-600">
                      <span className="mt-1 h-3 w-3 flex-shrink-0 rounded-full bg-indigo-50" />
                      <span>{x} <span className="ml-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">COMING SOON</span></span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-xs text-slate-500">What each plan includes is published when {S.name} opens.</div>
              )}
              {showCmp && sw === 'hestia' && (
                <div className="overflow-x-auto" data-forge-plans-comparison>
                  <table className="w-full min-w-[430px] text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-[11px] text-slate-500">
                        <th className="p-1.5">What</th>
                        {FORGE_PLANS_SOFTWARE.hestia.plans.map((p) => <th key={p.key} className="p-1.5 text-center">{p.name}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonRows().map((r) => (
                        <tr key={r.what} className="border-b border-slate-100">
                          <td className="p-1.5">{r.what}</td>
                          {r.cells.map((c, i) => (
                            <td key={i} className="p-1.5 text-center">
                              {typeof c === 'number' ? c : c ? <span className="font-extrabold text-emerald-700">&#10003;</span> : <span className="text-slate-300">&middot;</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {sw === 'hestia' && current && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] border border-slate-200 bg-white p-3.5" data-tour="forge-plans-extra-staff" data-forge-plans-extra-staff>
                <div>
                  <div className="text-sm font-bold">Extra staff users</div>
                  <div className="text-xs text-slate-500">{money(EXTRA_STAFF_MONTHLY).replace('.00', '')} a month each, on any HESTIA plan. Volunteers are always free.</div>
                  {offersRead && !staffForSale && <div className="mt-1 text-[11px] text-slate-500" data-forge-plans-extra-soon>{STAFF_NOT_FOR_SALE_WORDS}</div>}
                </div>
                {/* PBP-45 (28 Nov 2026 decisions, Wave 7): the counter and Add only while staff seats can be bought in the app. */}
                {staffForSale && (
                <div className="flex items-center gap-2" data-forge-plans-extra-buy>
                  <span className="inline-flex items-center overflow-hidden rounded-md border border-slate-300">
                    <button type="button" aria-label="One fewer" className="bg-slate-100 px-2.5 py-1 text-[13px] font-bold" onClick={() => setExtra((v) => Math.max(0, v - 1))}>-</button>
                    <span className="px-3 py-1 font-bold" data-forge-plans-extra-qty>{extra}</span>
                    <button type="button" aria-label="One more" className="bg-slate-100 px-2.5 py-1 text-[13px] font-bold" onClick={() => setExtra((v) => Math.min(100, v + 1))}>+</button>
                  </span>
                  <button type="button" data-forge-plans-extra-add
                    disabled={!canBill || extra === 0 || !staffForSale}
                    onClick={() => staffOffer && setAddonOpen({ kind: 'buy', offer: staffOffer })}
                    className="inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-55"
                    style={extra ? { background: GREEN, borderColor: GREEN, color: '#fff' } : { background: '#fff', borderColor: '#CBD5E1', color: '#0B1C24' }}>
                    {extra ? `Add ${extra} for ${money(extra * (staffOffer?.price_cents ? staffOffer.price_cents / 100 : EXTRA_STAFF_MONTHLY))} a month` : 'Add'}
                  </button>
                </div>
                )}
              </div>
            )}
          </div>

          {/* Your plan (right; under the plans on a phone). */}
          <div className="flex flex-col gap-2.5 rounded-xl p-4 text-white lg:sticky lg:top-2" style={{ background: DARK }} data-tour="forge-plans-your-plan" data-forge-plans-your-plan>
            <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: HI }}>Your plan</div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/[.07] p-1">
              {(['monthly', 'annual'] as Cycle[]).map((c) => (
                <button key={c} type="button" onClick={() => setCycle(c)} data-forge-plans-cycle={c} aria-pressed={cycle === c}
                  className="rounded-md p-1.5 text-[11.5px] font-semibold"
                  style={cycle === c ? { background: HI, color: DARK } : { color: 'rgba(255,255,255,.65)' }}>
                  {c === 'monthly' ? 'Monthly' : 'Annual -10%'}
                </button>
              ))}
            </div>

            {!S.live ? (
              <>
                <div className="text-[10px] uppercase tracking-wider text-white/50">{S.short} {sel.name}</div>
                <div className="flex items-baseline justify-between border-t border-white/15 pt-2">
                  <span>Price when it opens</span>
                  <span><b className="text-[26px]">{money(shown(sw, sel.key))}</b><small className="text-[11px] text-white/60"> /mo</small></span>
                </div>
                <button type="button" disabled={!!told[sw] || telling} onClick={tellMe} data-forge-plans-tell
                  className="w-full rounded-lg p-2.5 text-[13px] font-bold"
                  style={told[sw] ? { background: 'rgba(255,255,255,.1)', color: 'rgba(255,255,255,.5)' } : { background: HI, color: DARK }}>
                  {told[sw] ? "Saved: we'll tell you the day it opens" : telling ? 'Saving…' : "Tell me when it's ready"}
                </button>
                <a href={FORGE_BOOKING_URL} target="_blank" rel="noopener noreferrer" className="text-center text-[11.5px] font-semibold underline underline-offset-2" style={{ color: HI }} data-forge-plans-discovery>
                  Want it built around your data? Book a discovery call
                </a>
              </>
            ) : (
              <>
                {curPlan && (
                  <>
                    <div className="text-[10px] uppercase tracking-wider text-white/50">Current</div>
                    <div className={`flex justify-between gap-2 text-[12.5px] ${dir !== 'same' ? 'opacity-50 line-through' : ''}`}>
                      <span>{S.short} {curPlan.name}</span><span>{money(curPrice)}</span>
                    </div>
                    {pct > 0 && <div className="flex justify-between gap-2 text-[11.5px] text-emerald-200" data-forge-plans-discount><span>{discWords}</span><span>-{money(off(curPrice))}</span></div>}
                  </>
                )}
                {dir === 'same' ? (
                  <div className="flex items-baseline justify-between border-t border-white/15 pt-2">
                    <span>Total</span>
                    <span><b className="text-[26px]">{money(curPrice - off(curPrice))}</b><small className="text-[11px] text-white/60"> /mo</small></span>
                  </div>
                ) : (
                  <>
                    <div className="text-[10px] uppercase tracking-wider" style={{ color: HI }}>New plan</div>
                    <div className="flex justify-between gap-2 text-[12.5px]"><span>{S.short} {sel.name}</span><span>{money(newPrice)}</span></div>
                    {pct > 0 && <div className="flex justify-between gap-2 text-[11.5px] text-emerald-200" data-forge-plans-discount-new><span>{discWords} stays on</span><span>-{money(off(newPrice))}</span></div>}
                    {!pct && discWords && <div className="text-[11.5px] text-emerald-200">{discWords} stays on; your invoice shows the exact amount.</div>}
                    <div className="flex items-baseline justify-between border-t border-white/15 pt-2">
                      <span>New total</span>
                      <span><b className="text-[26px]" data-forge-plans-new-total>{money(newPrice - off(newPrice))}</b><small className="text-[11px] text-white/60"> /mo</small></span>
                    </div>
                    {cycle === 'annual' && <div className="text-right text-[10.5px] text-white/55">Billed {money((newPrice - off(newPrice)) * 12)} a year</div>}
                    {dir === 'down' && curPlan && (
                      <div className="flex flex-col gap-1 rounded-lg bg-white/[.07] p-2.5 text-[11.5px]" data-forge-plans-locks>
                        <div><b className="text-amber-200">On {longDay(renewsAt) ?? 'your renewal date'}</b> (your renewal) these lock. Nothing is deleted; they open again if you move back up:</div>
                        <div>{locksOnMoveDown(curPlan.key, sel.key).join(', ')}.</div>
                        {warn && <div data-forge-plans-staff-warning><b className="text-amber-200">{warn.head}</b> {warn.body}</div>}
                      </div>
                    )}
                    {dir === 'up' && <div className="text-[10.5px] text-white/55">{UP_NOTE}</div>}
                  </>
                )}
                {owner ? (
                  <button type="button" disabled className="w-full cursor-default rounded-lg bg-white/10 p-2.5 text-[13px] font-bold text-white/50">Included with the platform account</button>
                ) : viewer === 'viewing_client' ? (
                  <>
                    <button type="button" disabled className="w-full cursor-default rounded-lg bg-white/10 p-2.5 text-[13px] font-bold text-white/50" data-forge-plans-button>{MEMBER_BUTTON}</button>
                    <div className="text-center text-[10.5px] text-white/55">You're viewing a client's business. {SWITCH_TO_OWN_BUSINESS}</div>
                  </>
                ) : !canBill ? (
                  <>
                    <button type="button" disabled className="w-full cursor-default rounded-lg bg-white/10 p-2.5 text-[13px] font-bold text-white/50" data-forge-plans-button>{MEMBER_BUTTON}</button>
                    <div className="text-center text-[10.5px] text-white/55">{MEMBER_NOTE}</div>
                  </>
                ) : (
                  <button type="button" disabled={dir === 'same' || acting || !planKnown} onClick={changeHestiaPlan} data-forge-plans-button
                    className="w-full rounded-lg p-2.5 text-[13px] font-bold"
                    style={dir === 'same' || acting || !planKnown ? { background: 'rgba(255,255,255,.1)', color: 'rgba(255,255,255,.5)' } : { background: HI, color: DARK }}>
                    {!planKnown ? 'Loading your plan…' : acting ? 'Working…' : buttonWords(sw, current, sel.key, renewsAt)}
                  </button>
                )}
                {msg && <div className={`text-center text-[11px] ${msg.ok ? 'text-emerald-300' : 'text-red-200'}`} role="status" data-forge-plans-msg>{msg.text}</div>}
                <div className="text-center text-[10.5px] text-white/55">{FINE_PRINT}</div>
              </>
            )}
            {!S.live && msg && <div className="text-center text-[11px] text-red-200" role="status">{msg.text}</div>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs">
          <span><b>Manage every {BRAND.platformShortName} product in one place.</b> See all your subscriptions, payment method and invoices.</span>
          <Link to={PLAN_HUB_ROUTE} className="font-bold" style={{ color: DARK }}>Open Plan &amp; Pricing &rarr;</Link>
        </div>
      </div>

      {addonOpen && (
        <AddonDialog
          api={oliver}
          open={addonOpen}
          mode={offers?.mode || 'dry_run'}
          initialQty={extra}
          onClose={() => setAddonOpen(null)}
          onDone={(text) => { setAddonOpen(null); setExtra(0); setMsg({ ok: true, text }); setOffersKey((k) => k + 1); }}
        />
      )}
    </ForgePage>
  );
}

export default ForgePlansPage;
