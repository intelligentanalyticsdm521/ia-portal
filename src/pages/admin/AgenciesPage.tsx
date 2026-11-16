/**
 * AgenciesPage - Founder > Agencies (the IDA side of the agency platform, 16 Nov 2026).
 *
 * MOCKUP_AGENCY_PLATFORM_2026-11-10 draws the agency's screens, not IDA's; this page is the
 * least the decided answers need, listed for Brandon to shape:
 *   question 2 (Recommended): a new agency waits for IDA's approval -> Approve
 *   question 7 (decided 10 Nov): white-label agencies get their own sign-in directory -> its id
 *   question 11 / plan rows 4.3 and 4.7: wholesale by licenses in use plus usage, agency plan fees ->
 *     the wholesale table, as settings IDA fills in. NO number is typed in this file: every fee
 *     and percent comes from oliver-api GET /platform/wholesale, and a blank one shows "Not set".
 *
 * Where: Founder > Platform admin > Agencies (/app/admin/agencies), founder only. Shown only
 * with the agency platform switched on (VITE_AGENCY_PLATFORM). Behind it: oliver-api /platform/*
 * (founder platform role only). Nothing here bills anyone: the agency billing gateway bills nothing.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useOliverApi } from '../../hooks/useOliverApi';
import { AGENCY_PLATFORM_ENABLED } from '../../config/featureFlags';
import { agencyStatusWords, dollarsToCents, feeWords, percentToBps, percentWords } from '../../lib/agencyWorkspace';

interface AgencyRow { id: string; name: string; plan_key: string; license_count: number | null; status: string; owner_email: string | null; client_count: number }
interface PlanRow { plan_key: string; display_name: string; monthly_fee_cents: number | null; license_basis: string; is_placeholder: boolean | number }
interface TierRow { min_licenses: number; plan_discount_bps: number | null; usage_discount_bps: number | null }
interface Wholesale { plans: PlanRow[]; tiers: TierRow[]; placeholders: boolean }

const BASIS_WORDS: Record<string, string> = { in_use: 'Licenses in use', committed: 'Licenses signed up for', greater_of_committed: 'The greater of the two' };
const input = 'min-h-[34px] rounded-md border border-gray-300 px-2 py-1 text-sm';

export function AgenciesPage() {
  const { getFounder, postFounder, putFounder } = useOliverApi();
  const [agencies, setAgencies] = useState<AgencyRow[] | null>(null);
  const [wholesale, setWholesale] = useState<Wholesale | null>(null);
  const [fees, setFees] = useState<Record<string, string>>({});
  const [bases, setBases] = useState<Record<string, string>>({});
  const [tiers, setTiers] = useState<{ min: string; plan: string; usage: string }[]>([]);
  const [plans, setPlans] = useState<Record<string, { plan: string; dir: string }>>({});
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const a = await getFounder<{ agencies: AgencyRow[] }>('/platform/agencies');
      const w = await getFounder<Wholesale>('/platform/wholesale');
      setAgencies(a.agencies || []);
      setWholesale(w);
      setFees(Object.fromEntries(w.plans.map((p) => [p.plan_key, p.monthly_fee_cents == null ? '' : (p.monthly_fee_cents / 100).toFixed(2)])));
      setBases(Object.fromEntries(w.plans.map((p) => [p.plan_key, p.license_basis])));
      setTiers(w.tiers.map((t) => ({
        min: String(t.min_licenses),
        plan: t.plan_discount_bps == null ? '' : String(t.plan_discount_bps / 100),
        usage: t.usage_discount_bps == null ? '' : String(t.usage_discount_bps / 100),
      })));
      setPlans(Object.fromEntries((a.agencies || []).map((r) => [r.id, { plan: r.plan_key, dir: '' }])));
      setError(null);
    } catch (e) {
      setError((e as Error).message || 'The agencies could not be loaded.');
    }
  }, [getFounder]);

  useEffect(() => { if (AGENCY_PLATFORM_ENABLED) void load(); }, [load]);

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true); setError(null); setNote(null);
    try { await fn(); setNote(done); await load(); }
    catch (e) { setError((e as Error).message || "That didn't save. Try again."); }
    finally { setBusy(false); }
  };

  if (!AGENCY_PLATFORM_ENABLED) {
    return <div className="mx-auto max-w-5xl p-6 text-sm text-gray-600">The agency platform is switched off.</div>;
  }

  function savePlanFee(key: string) {
    const cents = dollarsToCents(fees[key] ?? '');
    if (Number.isNaN(cents)) { setError('Enter the fee in dollars and cents, or leave it blank for Not set.'); return; }
    void run(() => putFounder(`/platform/wholesale/plans/${encodeURIComponent(key)}`, { monthly_fee_cents: cents, license_basis: bases[key] }), 'The plan is saved.');
  }

  function saveTiers() {
    const body = tiers.map((t) => ({ min_licenses: Number(t.min), plan_discount_bps: percentToBps(t.plan), usage_discount_bps: percentToBps(t.usage) }));
    if (body.some((t) => !Number.isInteger(t.min_licenses) || Number.isNaN(t.plan_discount_bps as number) || Number.isNaN(t.usage_discount_bps as number))) {
      setError('Each tier starts at a whole number of licenses; discounts are percents from 0 to 100, or blank for Not set.');
      return;
    }
    void run(() => putFounder('/platform/wholesale/tiers', { tiers: body }), 'The discount tiers are saved.');
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6" data-testid="agencies-page">
      <Link to="/app/admin" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
        <ChevronLeft className="h-3.5 w-3.5" /> Platform admin
      </Link>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">Agencies</h1>
        <p className="mt-1 text-sm text-gray-500">Every agency on the platform, its plan and its status, and the wholesale prices agencies pay. Nothing here bills anyone yet.</p>
        {error && <div role="alert" className="mt-3 text-sm text-[#B42318]">{error}</div>}
        {note && <div className="mt-3 text-sm text-[#1D9E75]">{note}</div>}
      </section>

      <section className="rounded-lg border bg-white p-5" data-tour="agencies-list">
        <h2 className="text-lg font-semibold">Agencies</h2>
        {!agencies ? <p className="mt-2 text-sm text-gray-500">Loading...</p> : !agencies.length ? <p className="mt-2 text-sm text-gray-500">No agencies yet.</p> : (
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="py-2 pr-3">Agency</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Clients</th><th className="py-2 pr-3">Plan</th><th className="py-2" />
            </tr></thead>
            <tbody>
              {agencies.map((a) => (
                <tr key={a.id} className="border-t border-gray-100 align-top">
                  <td className="py-3 pr-3"><div className="font-semibold">{a.name}</div><div className="text-xs text-gray-500">{a.owner_email || ''}</div></td>
                  <td className="py-3 pr-3">{agencyStatusWords(a.status)}</td>
                  <td className="py-3 pr-3">{a.client_count}</td>
                  <td className="py-3 pr-3">
                    <select className={input} value={plans[a.id]?.plan || a.plan_key}
                      onChange={(e) => setPlans({ ...plans, [a.id]: { ...(plans[a.id] || { dir: '' }), plan: e.target.value } })}>
                      {(wholesale?.plans || []).map((p) => <option key={p.plan_key} value={p.plan_key}>{p.display_name}</option>)}
                    </select>
                    {(plans[a.id]?.plan || a.plan_key) === 'white_label' && (
                      <input className={`${input} mt-1 block w-full`} placeholder="Its own sign-in directory id" value={plans[a.id]?.dir || ''}
                        onChange={(e) => setPlans({ ...plans, [a.id]: { ...(plans[a.id] || { plan: a.plan_key }), dir: e.target.value } })} />
                    )}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <span className="inline-flex gap-2">
                      {a.status === 'pending' && (
                        <button type="button" disabled={busy} data-tour="agencies-approve"
                          onClick={() => void run(() => postFounder(`/platform/agencies/${encodeURIComponent(a.id)}/approve`), `${a.name} is approved.`)}
                          className="rounded-md bg-[#0C4A60] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">Approve</button>
                      )}
                      <button type="button" disabled={busy}
                        onClick={() => void run(() => putFounder(`/platform/agencies/${encodeURIComponent(a.id)}/plan`, { plan_key: plans[a.id]?.plan || a.plan_key, entra_directory_id: plans[a.id]?.dir || null }), `${a.name}'s plan is saved.`)}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700">Save plan</button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-lg border bg-white p-5" data-tour="agencies-wholesale">
        <h2 className="text-lg font-semibold">Wholesale prices</h2>
        <p className="mt-1 text-sm text-gray-500">An agency pays IDA one bill: each client license at the retail price less its tier's discount, usage less the usage discount, and its plan's monthly fee. Blank means Not set; a statement with anything Not set cannot be finished.</p>
        {wholesale && (
          <>
            <h3 className="mt-4 text-sm font-semibold">Agency plans</h3>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wide text-gray-500"><th className="py-2 pr-3">Plan</th><th className="py-2 pr-3">Monthly fee now</th><th className="py-2 pr-3">Monthly fee ($)</th><th className="py-2 pr-3">Count licenses by</th><th /></tr></thead>
              <tbody>
                {wholesale.plans.map((p) => (
                  <tr key={p.plan_key} className="border-t border-gray-100">
                    <td className="py-2 pr-3 font-semibold">{p.display_name}</td>
                    <td className="py-2 pr-3">{feeWords(p.monthly_fee_cents)}</td>
                    <td className="py-2 pr-3"><input className={input} aria-label={`${p.display_name} monthly fee`} value={fees[p.plan_key] ?? ''} placeholder="Not set" onChange={(e) => setFees({ ...fees, [p.plan_key]: e.target.value })} /></td>
                    <td className="py-2 pr-3">
                      <select className={input} value={bases[p.plan_key] || p.license_basis} onChange={(e) => setBases({ ...bases, [p.plan_key]: e.target.value })}>
                        {Object.entries(BASIS_WORDS).map(([k, w]) => <option key={k} value={k}>{w}</option>)}
                      </select>
                    </td>
                    <td className="py-2 text-right"><button type="button" disabled={busy} onClick={() => savePlanFee(p.plan_key)} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold">Save</button></td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 className="mt-5 text-sm font-semibold">Discount tiers</h3>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wide text-gray-500"><th className="py-2 pr-3">From licenses</th><th className="py-2 pr-3">Off retail (%)</th><th className="py-2 pr-3">Off usage (%)</th><th className="py-2 pr-3">Now</th><th /></tr></thead>
              <tbody>
                {tiers.map((t, i) => (
                  <tr key={i} className="border-t border-gray-100">
                    <td className="py-2 pr-3"><input className={input} aria-label="From licenses" value={t.min} onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, min: e.target.value } : x)))} /></td>
                    <td className="py-2 pr-3"><input className={input} aria-label="Off retail" value={t.plan} placeholder="Not set" onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, plan: e.target.value } : x)))} /></td>
                    <td className="py-2 pr-3"><input className={input} aria-label="Off usage" value={t.usage} placeholder="Not set" onChange={(e) => setTiers(tiers.map((x, j) => (j === i ? { ...x, usage: e.target.value } : x)))} /></td>
                    <td className="py-2 pr-3 text-xs text-gray-500">{percentWords(wholesale.tiers[i]?.plan_discount_bps)} / {percentWords(wholesale.tiers[i]?.usage_discount_bps)}</td>
                    <td className="py-2 text-right"><button type="button" onClick={() => setTiers(tiers.filter((_, j) => j !== i))} className="text-xs text-gray-500 underline">Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setTiers([...tiers, { min: '', plan: '', usage: '' }])} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold">Add a tier</button>
              <button type="button" disabled={busy} onClick={saveTiers} data-tour="agencies-tiers-save" className="rounded-md bg-[#0C4A60] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">Save tiers</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default AgenciesPage;
