// UsagePlanPage — Settings → Usage plan (/app/settings/usage-plan).
//
// Scope SCOPE_PLATFORM_AGENTS_2026-10-15 §2.4 and §2.7. It replaced, and
// deleted, the ARGUS AI Data Plan screen (/app/settings/argus-data-plan, whose
// old address now lands here): the credits are one business-wide usage plan,
// and the agents are bought here, one per product.
//
//   Your plan          the plan (Free, Standard, Pro, Max), credits left this
//                      month, and when the month starts again
//   Used this month    credits by agent and by role, then any other work
//   SEO data cost      an agency only: what the data provider charged for each
//                      client's SEO checks this month (SeoDataCostCard; never
//                      charged to the client or taken as credits)
//   Top up             a one-time pack through Stripe checkout (oliver-api
//                      POST /argus/checkout), and the automatic top-up
//   Agents             each agent's switch-on (from Pro); prices are not set
//                      yet, so the button is a "Contact us" line
//   What credits cost  the price list, in plain words
//
// Every word is in lib/usagePlan.ts. Data: one load on arrival (balance, this
// month's usage, prices, the automatic top-up and GET /me/team together). No
// polling (convention_data_fetching). Nothing on this page names a business,
// except the SEO data cost card, which names an agency's own clients to the
// agency and shows nothing to anyone else.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useCredits } from '../../hooks/useCredits';
import { SeoDataCostCard } from './SeoDataCostCard';
import { useTeamApi } from '../../hooks/useTeam';
import { useProductAccess } from '../../hooks/useProductAccess';
import { featuresOf } from '../../lib/entitlements';
import { apiErrorMessage } from '../../lib/apiErrorMessage';
import type { ArgusAutoTopoffConfig, ArgusPricingRow } from '../../lib/arionApi';
import {
  AGENT_FEATURE_KEY, AGENT_KEYS, AGENT_NAME, ROLES, agentRoute, agentRow, type TeamEmployee,
} from '../../lib/team';
import {
  PACK_SIZES, PACK_DISCOUNTS, SWITCH_ON_CONTACT_WORDS, USAGE_PLAN_INTRO, USAGE_PLAN_TITLE,
  agentSwitchOn, creditsLeftWords, currentPlan, daysThisMonth, fmtUsd, outOfCreditsWords, packPriceCents, roleDailyCapWords, usageByAgent,
  type CreditBalance, type UsageByAction,
} from '../../lib/usagePlan';

const card = 'rounded-lg border border-slate-200 bg-white p-5';

export function UsagePlanPage() {
  const credits = useCredits();
  const team = useTeamApi();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const features = featuresOf(payload);

  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageByAction[] | null>(null);
  const [usageError, setUsageError] = useState<string | null>(null);
  const [pricing, setPricing] = useState<ArgusPricingRow[]>([]);
  const [listed, setListed] = useState<TeamEmployee[] | null>(null);
  const [packSize, setPackSize] = useState(200);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [auto, setAuto] = useState<ArgusAutoTopoffConfig | null>(null);
  const [autoDraft, setAutoDraft] = useState<ArgusAutoTopoffConfig | null>(null);
  const [autoSaving, setAutoSaving] = useState(false);
  const [autoNotice, setAutoNotice] = useState<string | null>(null);
  const [autoError, setAutoError] = useState<string | null>(null);
  const days = daysThisMonth();

  const load = useCallback(async () => {
    await Promise.all([
      credits.balance().then((b) => { setBalance(b); setBalanceError(null); })
        .catch((e) => setBalanceError(`We couldn't read your credits just now. ${apiErrorMessage(e)}`)),
      credits.usage(days).then((u) => { setUsage(u); setUsageError(null); })
        .catch((e) => { setUsage(null); setUsageError(`We couldn't read this month's usage just now. ${apiErrorMessage(e)}`); }),
      credits.pricing().then(setPricing).catch(() => setPricing([])),
      credits.autoTopoff().then((a) => { setAuto(a); setAutoDraft(a); }).catch(() => { setAuto(null); setAutoDraft(null); }),
      team.ready ? team.list().then((r) => setListed(r.employees)).catch(() => setListed(null)) : Promise.resolve(),
    ]);
  }, [credits, team, days]);

  useEffect(() => {
    if (!credits.ready) return;
    void load();
  }, [credits.ready, load]);

  const plan = currentPlan(features, balance?.plan, payload?.usage_plan?.tier);
  // Each role's daily share of the month's credits (platform-api usage_plan.role_daily_cap); hidden when the answer has none.
  const roleShare = roleDailyCapWords(payload?.usage_plan?.role_daily_cap);
  const summary = useMemo(() => usageByAgent(usage, pricing), [usage, pricing]);
  const out = outOfCreditsWords(balance);

  const startCheckout = async () => {
    setCheckoutBusy(true);
    setCheckoutError(null);
    try {
      const data = await credits.checkout(packSize);
      if (!data?.checkout_url) throw new Error("The checkout didn't start. Nothing was charged. Try again in a minute.");
      window.location.href = data.checkout_url;
    } catch (e) {
      setCheckoutError(`The checkout didn't start, so nothing was charged. ${apiErrorMessage(e)}`);
    } finally {
      setCheckoutBusy(false);
    }
  };

  const autoDirty = !!auto && !!autoDraft && (
    auto.enabled !== autoDraft.enabled || auto.threshold_credits !== autoDraft.threshold_credits
    || auto.refill_pack_size !== autoDraft.refill_pack_size || auto.max_per_month_usd !== autoDraft.max_per_month_usd
  );
  const saveAuto = async () => {
    if (!autoDraft) return;
    setAutoSaving(true);
    setAutoError(null);
    setAutoNotice(null);
    try {
      const next = await credits.saveAutoTopoff({
        enabled: autoDraft.enabled, threshold_credits: autoDraft.threshold_credits,
        refill_pack_size: autoDraft.refill_pack_size, max_per_month_usd: autoDraft.max_per_month_usd,
      });
      setAuto(next);
      setAutoDraft(next);
      setAutoNotice(next.enabled ? 'Saved. Credits top up by themselves when you run low.' : 'Saved. Credits only top up when you buy a pack.');
    } catch (e) {
      setAutoError(`That didn't save, so nothing changed. ${apiErrorMessage(e)}`);
    } finally {
      setAutoSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div>
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>

      <section className={card}>
        <h1 className="text-2xl font-semibold text-slate-900">{USAGE_PLAN_TITLE}</h1>
        <p className="mt-1 text-sm text-slate-600">{USAGE_PLAN_INTRO}</p>
      </section>

      {/* Your plan */}
      <section className={card} data-usage-plan>
        <h2 className="text-lg font-semibold text-slate-900">Your plan</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <div className="text-xs text-slate-500">Plan</div>
            <div className="text-2xl font-bold text-slate-900" data-plan-name>{plan.name}</div>
            {typeof payload?.usage_plan?.credits_month === 'number' && (
              <div className="text-xs text-slate-500">{payload.usage_plan.credits_month.toLocaleString('en-US')} credits a month</div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500">This month</div>
            <div className="text-sm font-semibold text-slate-900">{balanceError || creditsLeftWords(balance)}</div>
            {balance && Number.isFinite(balance.used) && (
              <div className="text-xs text-slate-500">{balance.used.toLocaleString('en-US')} used so far</div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500">The month starts again</div>
            <div className="text-sm font-semibold text-slate-900">{balance?.renewal_date || '—'}</div>
          </div>
        </div>
        {roleShare && <p className="mt-3 text-xs text-slate-600" data-role-daily-cap>{roleShare}</p>}
        {out && <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="alert">{out}</p>}
      </section>

      {/* Used this month, by agent and by role */}
      <section className={card} data-usage-by-agent>
        <h2 className="text-lg font-semibold text-slate-900">Used this month</h2>
        <p className="mt-0.5 text-xs text-slate-500">Credits each agent used since the 1st, and which role used them.</p>
        {usageError && <p className="mt-2 text-xs text-rose-700" role="alert">{usageError}</p>}
        {!usageError && usage && summary.total === 0 && (
          <p className="mt-2 text-sm text-slate-600">No credits used this month yet.</p>
        )}
        <div className="mt-3 space-y-3">
          {summary.agents.map((a) => (
            <div key={a.agent} className="rounded-md border border-slate-200 p-3">
              <div className="flex items-center justify-between text-sm">
                <Link to={agentRoute(a.agent)} className="font-semibold text-slate-900 underline-offset-2 hover:underline">{a.name}</Link>
                <span className="font-semibold text-slate-900">{a.credits.toLocaleString('en-US')} credits</span>
              </div>
              <ul className="mt-1 space-y-0.5">
                {a.roles.map((r) => (
                  <li key={r.key || 'other'} className="flex justify-between text-xs text-slate-600">
                    <span>{r.name}</span>
                    <span>{r.credits.toLocaleString('en-US')}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {summary.other.length > 0 && (
            <div className="rounded-md border border-slate-200 p-3">
              <div className="text-sm font-semibold text-slate-900">Other work</div>
              <ul className="mt-1 space-y-0.5">
                {summary.other.map((o) => (
                  <li key={o.words} className="flex justify-between text-xs text-slate-600">
                    <span>{o.words}</span>
                    <span>{o.credits.toLocaleString('en-US')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* An agency only: each client's SEO data cost this month (never charged to the client) */}
      <SeoDataCostCard className={card} />

      {/* Top up */}
      <section className={card} data-top-up>
        <h2 className="text-lg font-semibold text-slate-900">Top up</h2>
        <p className="mt-0.5 text-xs text-slate-500">A one-time pack, added to this month&rsquo;s credits as soon as it&rsquo;s paid.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Pack</span>
            <select
              value={packSize}
              onChange={(e) => setPackSize(Number(e.target.value))}
              className="mt-1 block rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {PACK_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s.toLocaleString('en-US')} credits — {fmtUsd(packPriceCents(s))}{PACK_DISCOUNTS[s] ? ` (${PACK_DISCOUNTS[s] * 100}% off)` : ''}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void startCheckout()}
            disabled={checkoutBusy}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            data-top-up-button
          >
            {checkoutBusy ? 'Starting checkout…' : `Buy ${packSize.toLocaleString('en-US')} credits — ${fmtUsd(packPriceCents(packSize))}`}
          </button>
        </div>
        {checkoutError && <p className="mt-2 text-xs text-rose-700" role="alert">{checkoutError}</p>}

        <div className="mt-5 border-t border-slate-100 pt-4" data-auto-top-up>
          <h3 className="text-sm font-semibold text-slate-900">Top up by itself</h3>
          {!autoDraft ? (
            <p className="mt-1 text-xs text-slate-500">We couldn&rsquo;t read this setting just now.</p>
          ) : (
            <div className="mt-2 space-y-3">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  role="switch"
                  checked={autoDraft.enabled}
                  onChange={(e) => setAutoDraft({ ...autoDraft, enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Buy a pack by itself when credits run low
              </label>
              <div className={`grid gap-3 sm:grid-cols-3 ${autoDraft.enabled ? '' : 'opacity-60'}`}>
                <label className="block text-xs text-slate-700">
                  When fewer than
                  <span className="mt-1 flex items-center gap-2">
                    <input
                      type="number" min={1} max={100000}
                      value={autoDraft.threshold_credits}
                      onChange={(e) => setAutoDraft({ ...autoDraft, threshold_credits: Math.max(1, Math.min(100000, Number(e.target.value) || 0)) })}
                      className="w-28 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                    />
                    credits are left
                  </span>
                </label>
                <label className="block text-xs text-slate-700">
                  Buy
                  <select
                    value={autoDraft.refill_pack_size}
                    onChange={(e) => setAutoDraft({ ...autoDraft, refill_pack_size: Number(e.target.value) })}
                    className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {PACK_SIZES.map((s) => <option key={s} value={s}>{s.toLocaleString('en-US')} credits — {fmtUsd(packPriceCents(s))}</option>)}
                  </select>
                </label>
                <label className="block text-xs text-slate-700">
                  Never more than, a month
                  <span className="mt-1 flex items-center gap-1">
                    $<input
                      type="number" min={1} max={100000}
                      value={autoDraft.max_per_month_usd}
                      onChange={(e) => setAutoDraft({ ...autoDraft, max_per_month_usd: Math.max(1, Math.min(100000, Number(e.target.value) || 0)) })}
                      className="w-28 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
                    />
                  </span>
                </label>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!autoDirty || autoSaving}
                  onClick={() => void saveAuto()}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-40"
                >
                  {autoSaving ? 'Saving…' : 'Save'}
                </button>
                {autoNotice && <span className="text-xs text-emerald-700" role="status">{autoNotice}</span>}
                {autoError && <span className="text-xs text-rose-700" role="alert">{autoError}</span>}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Agents: one switch-on per product agent, from Pro */}
      <section className={card} data-agent-switch-ons>
        <h2 className="text-lg font-semibold text-slate-900">Agents</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Each agent is switched on once for your business and brings all its roles. Agents aren&rsquo;t part of your plan&rsquo;s price.
          Every role they run uses the credits above.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {AGENT_KEYS.map((a) => {
            const row = agentRow(a, listed);
            const st = agentSwitchOn(a, payload?.agents?.[a] || features?.[AGENT_FEATURE_KEY[a]] || null, payload?.products || null, row?.on_team?.yes ?? null);
            const roles = ROLES.filter((r) => r.agent === a).map((r) => r.name).join(', ');
            return (
              <div key={a} className="rounded-md border border-slate-200 p-3" data-switch-on={a} data-switch-state={st.state}>
                <div className="flex items-center justify-between">
                  <Link to={agentRoute(a)} className="text-sm font-semibold text-slate-900 underline-offset-2 hover:underline">{AGENT_NAME[a]}</Link>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {st.state === 'on' ? 'Switched on' : st.state === 'trial' ? 'On trial' : st.state === 'coming_soon' ? 'Coming soon' : st.state === 'unknown' ? '' : 'Not switched on'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">Roles: {roles}</p>
                <p className="mt-1 text-xs text-slate-700">{st.words}</p>
                {st.state === 'available' && <p className="mt-1 text-xs font-semibold text-slate-800">{SWITCH_ON_CONTACT_WORDS}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* What credits cost */}
      <section className={card}>
        <h2 className="text-lg font-semibold text-slate-900">What credits cost</h2>
        <p className="mt-0.5 text-xs text-slate-500">How many credits each piece of work uses.</p>
        {pricing.filter((p) => p.is_active).length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">We couldn&rsquo;t read the price list just now.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-slate-500">
                <th className="py-1.5 font-medium">What you get</th>
                <th className="py-1.5 text-right font-medium">Credits</th>
              </tr>
            </thead>
            <tbody>
              {pricing.filter((p) => p.is_active).map((p) => (
                <tr key={p.action_type} className="border-b border-slate-100">
                  <td className="py-1.5 text-slate-700">{p.description || '—'}</td>
                  <td className="py-1.5 text-right text-slate-900">{p.credits_per_call}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default UsagePlanPage;
