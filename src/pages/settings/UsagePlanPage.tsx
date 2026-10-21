// UsagePlanPage — Settings → AI and agent usage (/app/settings/usage-plan).
//
// SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 sections 1 to 4 (agreed with
// Brandon, 21 Oct 2026). One usage pool for the whole business. Customers
// never see credits: the meter says "62% used this month", and each agent's
// and tool's share of the pool.
//
//   This month        the meter (a percentage), the plan, when it starts
//                     again, the boosts held and when each ends
//   Used this month   each agent's share of the pool, and each role's
//   SEO data cost     an agency only (SeoDataCostCard; never charged to the client)
//   Plans             Free (comes with Pro), Lite (comes with Business),
//                     Standard / Extra / Max with Stripe's price, and what
//                     each covers ("about N blog posts a month")
//   Boosts            20x and 50x, one time, good for 90 days
//   Agents            each agent: included, switched on, or Switch on at its
//                     price ($10 for the first, $5 for each after)
//   At 100%           work waits; boosts last 90 days; the terms
//
// Every purchase is an OLIVER checkout (oliver-api POST /argus/checkout):
// nothing changes here until Stripe says it is paid, and nothing is ever
// charged automatically. Every word is in lib/usagePlan.ts. Data: one load on
// arrival. No polling (convention_data_fetching).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useCredits } from '../../hooks/useCredits';
import { SeoDataCostCard } from './SeoDataCostCard';
import { useTeamApi } from '../../hooks/useTeam';
import { useProductAccess } from '../../hooks/useProductAccess';
import { featuresOf } from '../../lib/entitlements';
import { apiErrorMessage } from '../../lib/apiErrorMessage';
import type { ArgusPricingRow } from '../../lib/arionApi';
import {
  AGENT_FEATURE_KEY, AGENT_KEYS, AGENT_NAME, ROLES, agentRoute, agentRow, type AgentKey, type TeamEmployee,
} from '../../lib/team';
import {
  AT_100_WORDS, BOOSTS, BOOST_TERMS_WORDS, SWITCH_ON_CONTACT_WORDS, USAGE_PLANS, USAGE_PLAN_INTRO, USAGE_PLAN_TITLE,
  agentPriceWords, agentSwitchOn, boostLines, coversWords, currentPlan, daysThisMonth, hasNoPool, offerOf, planCredits,
  priceWords, roleDailyCapWords, shareWords, usageByAgent, usageFullWords, usedPercent, usedWords,
  type CreditBalance, type OfferKind, type Offers, type UsageByAction, type UsagePlanAnswer,
} from '../../lib/usagePlan';

const card = 'rounded-lg border border-slate-200 bg-white p-5';
const buyBtn = 'rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40';

/** The page's notice after a checkout came back (?purchased=kind:key / ?cancelled=1). */
function returnNotice(search: string): string | null {
  const q = new URLSearchParams(search);
  if (q.get('cancelled')) return 'The checkout was cancelled. Nothing was charged.';
  const p = q.get('purchased');
  if (!p) return null;
  return 'Thank you. It shows here as soon as the payment is confirmed, usually within a minute.';
}

export function UsagePlanPage() {
  const credits = useCredits();
  const team = useTeamApi();
  const { pathname, search } = useLocation();
  const { payload } = useProductAccess(pathname);
  const features = featuresOf(payload);
  const usagePlan = (payload?.usage_plan || null) as UsagePlanAnswer | null;

  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [balanceFailed, setBalanceFailed] = useState(false);
  const [usage, setUsage] = useState<UsageByAction[] | null>(null);
  const [usageError, setUsageError] = useState<string | null>(null);
  const [pricing, setPricing] = useState<ArgusPricingRow[]>([]);
  const [offers, setOffers] = useState<Offers | null>(null);
  const [listed, setListed] = useState<TeamEmployee[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [buyError, setBuyError] = useState<string | null>(null);
  const days = daysThisMonth();

  const load = useCallback(async () => {
    await Promise.all([
      credits.balance().then((b) => { setBalance(b); setBalanceFailed(false); }).catch(() => setBalanceFailed(true)),
      credits.usage(days).then((u) => { setUsage(u); setUsageError(null); })
        .catch((e) => { setUsage(null); setUsageError(`We couldn't read this month's usage just now. ${apiErrorMessage(e)}`); }),
      credits.pricing().then(setPricing).catch(() => setPricing([])),
      credits.offers().then(setOffers).catch(() => setOffers(null)),
      team.ready ? team.list().then((r) => setListed(r.employees)).catch(() => setListed(null)) : Promise.resolve(),
    ]);
  }, [credits, team, days]);

  useEffect(() => {
    if (!credits.ready) return;
    void load();
  }, [credits.ready, load]);

  const plan = currentPlan(features, balance?.plan, usagePlan?.tier);
  const pct = usedPercent(balance, usagePlan);
  const noPool = hasNoPool(balance, usagePlan);
  const full = usageFullWords(balance, usagePlan);
  const roleShare = roleDailyCapWords(usagePlan?.role_daily_cap, usagePlan?.credits_month);
  const summary = useMemo(() => usageByAgent(usage, pricing), [usage, pricing]);
  // The month's pool, for each agent's share (internal numbers, never shown).
  const pool = balance && Number.isFinite(balance.remaining) ? (balance.used_month ?? summary.total) + balance.remaining : null;
  const notice = returnNotice(search);
  const boosts = boostLines(usagePlan);
  const agentPrices = agentPriceWords(offers);

  const buy = async (kind: OfferKind, key: string) => {
    setBusy(`${kind}:${key}`);
    setBuyError(null);
    try {
      const data = await credits.checkout(kind, key);
      if (!data?.checkout_url) throw new Error("The checkout didn't start. Nothing was charged. Try again in a minute.");
      window.location.href = data.checkout_url;
    } catch (e) {
      setBuyError(`The checkout didn't start, so nothing was charged. ${apiErrorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
        <Link to="/app/settings/plan-pricing" className="text-xs font-semibold text-slate-700 underline">Plan &amp; Pricing</Link>
      </div>

      <section className={card}>
        <h1 className="text-2xl font-semibold text-slate-900">{USAGE_PLAN_TITLE}</h1>
        <p className="mt-1 text-sm text-slate-600">{USAGE_PLAN_INTRO}</p>
        {notice && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status">{notice}</p>}
      </section>

      {/* This month: the meter */}
      <section className={card} data-usage-plan>
        <h2 className="text-lg font-semibold text-slate-900">This month</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <div className="text-3xl font-bold text-slate-900" data-usage-percent>{balanceFailed && !usagePlan ? 'We couldn’t read your usage just now.' : usedWords(balance, usagePlan)}</div>
            {pct !== null && !noPool && (
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="AI and agent usage this month">
                <div className={`h-full ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
              </div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500">Plan</div>
            <div className="text-lg font-bold text-slate-900" data-plan-name>{plan.name}</div>
            <div className="text-xs text-slate-500">Starts again on {balance?.renewal_date || 'the 1st'}</div>
          </div>
        </div>
        {boosts.length > 0 && (
          <ul className="mt-3 space-y-0.5 text-xs text-slate-700" data-boosts-held>
            {boosts.map((b) => <li key={b}>{b}</li>)}
          </ul>
        )}
        {roleShare && <p className="mt-3 text-xs text-slate-600" data-role-daily-cap>{roleShare}</p>}
        {full && <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="alert" data-usage-full>{full}</p>}
      </section>

      {/* Used this month, by agent and by role, as shares of the pool */}
      <section className={card} data-usage-by-agent>
        <h2 className="text-lg font-semibold text-slate-900">Used this month</h2>
        <p className="mt-0.5 text-xs text-slate-500">How much of this month&rsquo;s usage each agent and tool used since the 1st.</p>
        {usageError && <p className="mt-2 text-xs text-rose-700" role="alert">{usageError}</p>}
        {!usageError && usage && summary.total === 0 && (
          <p className="mt-2 text-sm text-slate-600">Nothing used this month yet.</p>
        )}
        <div className="mt-3 space-y-3">
          {summary.agents.map((a) => (
            <div key={a.agent} className="rounded-md border border-slate-200 p-3">
              <div className="flex items-center justify-between text-sm">
                <Link to={agentRoute(a.agent)} className="font-semibold text-slate-900 underline-offset-2 hover:underline">{a.name}</Link>
                <span className="font-semibold text-slate-900">{shareWords(a.credits, pool) || ''}</span>
              </div>
              <ul className="mt-1 space-y-0.5">
                {a.roles.map((r) => (
                  <li key={r.key || 'other'} className="flex justify-between text-xs text-slate-600">
                    <span>{r.name}</span>
                    <span>{shareWords(r.credits, pool) || ''}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {summary.other.length > 0 && (
            <div className="rounded-md border border-slate-200 p-3">
              <div className="text-sm font-semibold text-slate-900">Your own AI tools</div>
              <ul className="mt-1 space-y-0.5">
                {summary.other.map((o) => (
                  <li key={o.words} className="flex justify-between text-xs text-slate-600">
                    <span>{o.words}</span>
                    <span>{shareWords(o.credits, pool) || ''}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* An agency only: each client's SEO data cost this month (never charged to the client) */}
      <SeoDataCostCard className={card} />

      {buyError && <p className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{buyError}</p>}

      {/* Plans */}
      <section className={card} data-usage-plans>
        <h2 className="text-lg font-semibold text-slate-900">Plans</h2>
        <p className="mt-0.5 text-xs text-slate-500">Each plan is a month&rsquo;s usage for your whole business. A bigger plan replaces the one you have.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {USAGE_PLANS.map((p) => {
            const offer = p.comesWith ? null : offerOf(offers, 'usage_plan', p.key);
            const covers = coversWords(p.name, planCredits(features, p.key), pricing);
            const here = plan.key === p.key;
            return (
              <div key={p.key} className={`rounded-md border p-3 ${here ? 'border-slate-900' : 'border-slate-200'}`} data-plan={p.key}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">{p.name} <span className="text-xs font-normal text-slate-500">({p.times})</span></span>
                  {here && <span className="text-[11px] font-semibold text-emerald-700">Your plan</span>}
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{p.comesWith || priceWords(offer) || ''}</p>
                {covers && <p className="mt-1 text-xs text-slate-700" data-covers>{covers}</p>}
                {offer?.on_sale && !here && (
                  <button type="button" className={`${buyBtn} mt-2`} disabled={!!busy} onClick={() => void buy('usage_plan', p.key)} data-buy-plan={p.key}>
                    {busy === `usage_plan:${p.key}` ? 'Starting checkout…' : `Move to ${p.name}`}
                  </button>
                )}
                {offer && !offer.on_sale && offer.refused && !here && <p className="mt-1 text-[11px] text-slate-500">{offer.refused.message}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Boosts */}
      <section className={card} data-boosts>
        <h2 className="text-lg font-semibold text-slate-900">Boosts</h2>
        <p className="mt-0.5 text-xs text-slate-500">{BOOST_TERMS_WORDS}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {BOOSTS.map((b) => {
            const offer = offerOf(offers, 'boost', b.key);
            return (
              <div key={b.key} className="rounded-md border border-slate-200 p-3" data-boost={b.key}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">{b.name}</span>
                  <span className="text-xs font-semibold text-slate-700">{priceWords(offer) || ''}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{b.words}</p>
                {offer?.on_sale ? (
                  <button type="button" className={`${buyBtn} mt-2`} disabled={!!busy} onClick={() => void buy('boost', b.key)} data-buy-boost={b.key}>
                    {busy === `boost:${b.key}` ? 'Starting checkout…' : `Buy ${b.name}`}
                  </button>
                ) : offer?.refused ? <p className="mt-1 text-[11px] text-slate-500">{offer.refused.message}</p> : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Agents */}
      <section className={card} data-agent-switch-ons>
        <h2 className="text-lg font-semibold text-slate-900">Agents</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Each agent is switched on once for your business and brings all its roles. {agentPrices || SWITCH_ON_CONTACT_WORDS} Every role they run uses the usage above.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {AGENT_KEYS.map((a: AgentKey) => {
            const row = agentRow(a, listed);
            const st = agentSwitchOn(a, payload?.agents?.[a] || features?.[AGENT_FEATURE_KEY[a]] || null, payload?.products || null, row?.on_team?.yes ?? null);
            const roles = ROLES.filter((r) => r.agent === a).map((r) => r.name).join(', ');
            const offer = offerOf(offers, 'agent', a);
            return (
              <div key={a} className="rounded-md border border-slate-200 p-3" data-switch-on={a} data-switch-state={st.state}>
                <div className="flex items-center justify-between">
                  <Link to={agentRoute(a)} className="text-sm font-semibold text-slate-900 underline-offset-2 hover:underline">{AGENT_NAME[a]}</Link>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {st.state === 'on' ? 'Switched on' : st.state === 'included' ? 'Included' : st.state === 'trial' ? 'On trial' : st.state === 'coming_soon' ? 'Coming soon' : st.state === 'unknown' ? '' : 'Not switched on'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">Roles: {roles}</p>
                <p className="mt-1 text-xs text-slate-700">{st.words}</p>
                {(st.state === 'available' || st.state === 'trial') && offer?.on_sale && (
                  <button type="button" className={`${buyBtn} mt-2`} disabled={!!busy} onClick={() => void buy('agent', a)} data-buy-agent={a}>
                    {busy === `agent:${a}` ? 'Starting checkout…' : `Switch on ${AGENT_NAME[a]} — ${priceWords(offer) || ''}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* At 100%, boosts, the terms */}
      <section className={card} data-usage-terms>
        <h2 className="text-lg font-semibold text-slate-900">How usage works</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>{AT_100_WORDS}</li>
          <li>{BOOST_TERMS_WORDS}</li>
          <li>Standard, Extra and Max renew on the 1st of each month. The usage a plan gives is for that month; what is left does not carry over.</li>
          <li>Our terms of service say how usage, renewals and boosts work.</li>
        </ul>
      </section>
    </div>
  );
}

export default UsagePlanPage;
