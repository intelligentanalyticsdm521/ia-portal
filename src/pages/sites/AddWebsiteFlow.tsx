/**
 * AddWebsiteFlow (/app/sites/new): "Add another website", Brandon's approved mockup
 * knowledge-base/walks/MOCKUP_ADD_A_WEBSITE_2026-11-11.html (approved 15 Nov 2026 14:30Z, "Approve as shown").
 * Path: left rail Digital Presence > ARION (any page) > "+ Add a website" beside the site name.
 *
 *   1 Who is it for  2 Brand  3 Domain  4 About  5 Checkout  6 Done        (Free: the paid-plans card)
 *
 * It replaces the old four-step new-site wizard (pages/sites/AddSiteFlow.tsx, kept at /app/sites/new/classic
 * until Brandon walks both: Gate D), which made the OLD WordPress kind of site. Every website made here is a
 * Website Studio site (arion-api POST /arion/sites/add-website: publish_mode static), and its first version is
 * the AI website build (POST /arion/website-build/start for the new site) with these answers prefilled. The
 * pure half (steps, words, the build's inputs) is arion/addWebsite/addWebsiteFlow.ts.
 *
 * Money: the server decides it (the plan, the price per plan from the catalog, Business's 3 included,
 * Intelligent Analytics never charged) and charges through OLIVER's add-on purchase (the card on file,
 * prorated to the billing day) before anything is made. This screen only shows what the server says.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { getViewAsTenantId } from '../../lib/viewAsTenant';
import { buildApi, tenantTransport, type DomainRow } from '../../arion/build/buildApi';
import { WebsiteBuildWizard } from '../../arion/build/WebsiteBuildWizard';
import { addWebsiteApi, addWebsiteTransport, type Added, type Checkout, type OwnedDomain, type PlanAnswer } from '../../arion/addWebsite/addWebsiteApi';
import {
  WORDS, STEP_NAMES, emptyAnswers, pickWho, canContinue, goesToAddBusiness, prefillAbout, aboutTitle, areaLabel, addBody, startInputs, siteName,
  ADD_BUSINESS_FROM_ADD_WEBSITE, type Answers, type StepIndex, type Who, type Setup, type BrandChoice,
} from '../../arion/addWebsite/addWebsiteFlow';

const ACCENT = '#E8692A';
const btn = 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:cursor-default disabled:opacity-45';
const primary = 'rounded-lg px-4 py-2 text-sm font-bold text-white disabled:cursor-default disabled:opacity-45';
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

function Option({ on, title, sub, onPick, testId }: { on: boolean; title: string; sub: string; onPick: () => void; testId: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick} data-testid={testId}
      className="flex w-full gap-3 rounded-xl border-[1.5px] bg-white px-3.5 py-3 text-left hover:border-[#E8692A]"
      style={on ? { borderColor: ACCENT, background: '#FDEEE5' } : { borderColor: '#DCE2EC' }}>
      <span className="mt-1 h-4 w-4 flex-none rounded-full border-2" style={on ? { borderColor: ACCENT, background: ACCENT } : { borderColor: '#55607A' }} />
      <span><b className="block text-slate-900">{title}</b><span className="text-sm text-slate-600">{sub}</span></span>
    </button>
  );
}

function Nav({ back, ok, label, onBack, onNext, busy, tour = 'add-website-next' }: { back: boolean; ok: boolean; label?: string; onBack: () => void; onNext: () => void; busy?: boolean; tour?: string }) {
  return (
    <div className="flex justify-between gap-2.5">
      {back ? <button type="button" className={btn} onClick={onBack} data-testid="add-website-back">{WORDS.backStep}</button> : <span />}
      <button type="button" className={primary} style={{ background: ACCENT }} disabled={!ok || busy} onClick={onNext} data-testid={tour} data-tour={tour}>{busy ? 'Working...' : label || WORDS.continue}</button>
    </div>
  );
}

export function AddWebsiteFlow() {
  const { activeTenantId, active } = useAppState();
  const { getToken } = useAccessToken();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sisterOf = params.get('sister_of');
  const tenantId = (getViewAsTenantId() || activeTenantId || '').toLowerCase();
  const api = useMemo(() => addWebsiteApi(addWebsiteTransport({ getToken: async () => (await getToken()).accessToken, tenantId, extraHeaders: emergencyActAsHeaders })), [getToken, tenantId]);

  const [plan, setPlan] = useState<PlanAnswer | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<StepIndex>(0);
  const [a, setA] = useState<Answers>(emptyAnswers());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newRows, setNewRows] = useState<DomainRow[] | null>(null);
  const [owned, setOwned] = useState<OwnedDomain | null>(null);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [added, setAdded] = useState<Added | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [domainCheck, setDomainCheck] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    let live = true;
    api.plan().then((p) => {
      if (!live) return;
      setPlan(p);
      // Coming back from Add a business: the new business is already its own; its website starts at Brand.
      setA((cur) => (sisterOf ? { ...cur, who: 'business', setup: 'sister' } : cur));
      if (sisterOf) setStep(1);
    }).catch((e) => live && setLoadError((e as Error).message));
    return () => { live = false; };
  }, [api, tenantId, sisterOf]);

  const first = plan?.first.business || null;
  const currentName = first?.name || active?.tenant?.tenantFullName || active?.tenant?.tenantName || 'your business';
  const set = (patch: Partial<Answers>) => setA((cur) => ({ ...cur, ...patch }));
  const go = (to: StepIndex) => { setError(null); setStep(to); window.scrollTo?.(0, 0); };

  const chosenRow = newRows?.find((r) => r.domain === a.domain.trim().toLowerCase()) || null;
  const domainReady = a.domainMode === 'new'
    ? !!chosenRow && chosenRow.available && chosenRow.canBuy && chosenRow.included && !(plan?.registrantProblems.length)
    : !!owned && owned.domain === a.domain.trim().toLowerCase();

  async function checkDomain() {
    setError(null); setBusy(true);
    try {
      if (a.domainMode === 'new') {
        const r = await api.newDomains(a.domain);
        setNewRows(r.results);
        if (r.results.length === 1) set({ domain: r.results[0].domain });
      } else {
        const r = await api.ownDomain(a.domain);
        setOwned(r);
        set({ domain: r.domain });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  async function toCheckout() {
    setError(null); setBusy(true); setCheckout(null);
    try {
      setCheckout(await api.quote(addBody(a, { sisterOf })));
      go(4);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function startBuild(made: Added) {
    setBuildError(null);
    try {
      const build = buildApi(tenantTransport({ getToken: async () => (await getToken()).accessToken, tenantId, siteId: made.siteId, extraHeaders: emergencyActAsHeaders }));
      const pre = await build.prefill();
      await build.start(startInputs(pre, a, { domainState: made.domainState, domain: made.domain }));
    } catch (e) {
      setBuildError(`The website is made, but its first version did not start: ${(e as Error).message}`);
    }
  }

  async function pay() {
    setError(null); setBusy(true);
    try {
      const made = await api.add(addBody(a, { sisterOf, expected: checkout?.expected || undefined }));
      setAdded(made);
      await startBuild(made);
      go(5);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function recheckDomain() {
    if (!added) return;
    setBusy(true);
    try {
      const r = await api.checkDomain(added.siteId);
      setDomainCheck(r.words);
      if (r.domainState === 'set_up') setAdded({ ...added, domainState: 'set_up', steps: [] });
    } catch (e) { setDomainCheck((e as Error).message); } finally { setBusy(false); }
  }

  // Start over: a clean form, and the plan asked again (the business has one more website now).
  const reset = () => {
    setA(emptyAnswers()); setStep(0); setNewRows(null); setOwned(null); setCheckout(null); setAdded(null); setBuildError(null); setError(null); setDomainCheck(null);
    api.plan().then(setPlan).catch((e) => setLoadError((e as Error).message));
  };

  if (!activeTenantId) {
    return <div className="mx-auto max-w-xl p-8 text-center"><h1 className="text-xl font-bold text-slate-900">No active business</h1><p className="mt-2 text-sm text-slate-600">Please pick a business from the menu before adding a website.</p></div>;
  }

  const free = plan?.offer.code === 'FREE_PLAN';
  const panel = (() => {
    if (loadError) return <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">{loadError}</div>;
    if (!plan) return <p className="text-sm text-slate-500">Loading...</p>;
    if (free) {
      return (
        <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4" data-testid="add-website-free" data-tour="add-website-free">
          <h3 className="font-bold text-slate-900">{plan.free?.title || WORDS.freeTitle}</h3>
          <p className="text-slate-900">{plan.free?.body || WORDS.freeBody}</p>
          {plan.free?.standardLine && <div className="flex justify-between gap-2.5 border-b border-slate-200 py-1.5"><span>Standard</span><span className="whitespace-nowrap font-bold">{plan.free.standardLine}</span></div>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} style={{ background: ACCENT }} onClick={() => navigate('/app/settings/plan-pricing')} data-testid="add-website-see-plans">{WORDS.seePlans}</button>
            <button type="button" className={btn} onClick={() => navigate('/app/services/arion_dashboard')} data-testid="add-website-not-now">{WORDS.notNow}</button>
          </div>
        </div>
      );
    }
    if (!plan.offer.canAdd) return <div role="alert" className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900" data-testid="add-website-refused">{plan.offer.words}</div>;

    if (step === 0) {
      return (
        <>
          <h3 className="font-bold text-slate-900">{WORDS.whoQuestion}</h3>
          <div className="flex flex-col gap-3.5" data-tour="add-website-who">
            {(['location', 'brand', 'business'] as Who[]).map((w) => (
              <Option key={w} on={a.who === w} title={WORDS.who[w].title} sub={WORDS.who[w].sub} onPick={() => setA((cur) => pickWho(cur, w))} testId={`add-website-who-${w}`} />
            ))}
          </div>
          {a.who === 'business' && (
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4" data-tour="add-website-setup">
              <h3 className="font-bold text-slate-900">{WORDS.setupQuestion}</h3>
              {(['sister', 'here'] as Setup[]).map((s) => (
                <Option key={s} on={a.setup === s} title={WORDS.setup[s].title} sub={WORDS.setup[s].sub} onPick={() => set({ setup: s })} testId={`add-website-setup-${s}`} />
              ))}
            </div>
          )}
          <Nav back={false} ok={canContinue(0, a)} onBack={() => {}} onNext={() => (goesToAddBusiness(a) ? navigate(ADD_BUSINESS_FROM_ADD_WEBSITE) : go(1))} />
        </>
      );
    }
    if (step === 1) {
      return (
        <>
          <h3 className="font-bold text-slate-900">{WORDS.brandTitle}</h3>
          <p className="text-sm text-slate-600">Your current brand: {currentName} (logo, colors and fonts from Brand identity).</p>
          <div className="flex flex-col gap-3.5" data-tour="add-website-brand">
            {(['same', 'family', 'new'] as BrandChoice[]).map((b) => (
              <Option key={b} on={a.brand === b} title={WORDS.brand[b].title} sub={WORDS.brand[b].sub} onPick={() => set({ brand: b })} testId={`add-website-brand-${b}`} />
            ))}
          </div>
          {(a.brand === 'new' || a.brand === 'family') && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">Business name
                <input className={field} value={a.brandName} onChange={(e) => set({ brandName: e.target.value })} maxLength={120} data-testid="add-website-brand-name" placeholder="The new name" />
              </label>
              {a.brand === 'new' && (
                <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">Feel
                  <select className={field} value={a.feel} onChange={(e) => set({ feel: e.target.value })} data-testid="add-website-feel">
                    {WORDS.feels.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}
          <Nav back={!sisterOf} ok={canContinue(1, a)} onBack={() => go(0)} onNext={() => go(2)} />
        </>
      );
    }
    if (step === 2) {
      return (
        <>
          <h3 className="font-bold text-slate-900">{WORDS.domainTitle}</h3>
          <div className="inline-flex w-fit overflow-hidden rounded-full border border-slate-300 bg-white" role="group" data-tour="add-website-domain-kind">
            {(['new', 'own'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={a.domainMode === m} onClick={() => { set({ domainMode: m }); setNewRows(null); setOwned(null); setError(null); }}
                className={`px-3.5 py-1.5 text-sm font-semibold ${a.domainMode === m ? 'bg-slate-900 text-white' : 'text-slate-900'}`} data-testid={`add-website-domain-${m}`}>
                {m === 'new' ? WORDS.domainNew : WORDS.domainOwn}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">Domain
            <div className="flex gap-2">
              <input className={field} value={a.domain} onChange={(e) => { set({ domain: e.target.value }); setOwned(null); }} onKeyDown={(e) => { if (e.key === 'Enter') void checkDomain(); }}
                placeholder={a.domainMode === 'new' ? 'yournewname.com' : 'yourbusiness.com'} data-testid="add-website-domain-input" data-tour="add-website-domain-input" />
              <button type="button" className={btn} disabled={busy || a.domain.trim().length < 3} onClick={() => void checkDomain()} data-testid="add-website-domain-check" data-tour="add-website-domain-check">{a.domainMode === 'new' ? 'Search' : 'Check'}</button>
            </div>
          </label>
          {a.domainMode === 'new' && newRows && newRows.length > 1 && (
            <div className="flex flex-col gap-1.5">
              {newRows.map((r) => (
                <button key={r.domain} type="button" disabled={!r.available || !r.canBuy || !r.included} aria-pressed={chosenRow?.domain === r.domain} onClick={() => set({ domain: r.domain })}
                  className="flex justify-between rounded-lg border px-3 py-2 text-left text-sm disabled:opacity-50" style={chosenRow?.domain === r.domain ? { borderColor: ACCENT, background: '#FDEEE5' } : { borderColor: '#DCE2EC' }}>
                  <span className="font-semibold">{r.domain}</span>
                  <span>{!r.available ? 'Taken' : !r.included ? `${r.price || 'Premium'}: bring one you own instead` : r.price}</span>
                </button>
              ))}
            </div>
          )}
          {a.domainMode === 'new' && chosenRow && (
            chosenRow.available && chosenRow.included
              ? <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" data-testid="add-website-domain-ok">{chosenRow.domain} is available. {chosenRow.price}: we buy it and renew it for you.</div>
              : <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">{!chosenRow.available ? `${chosenRow.domain} is taken. Try another.` : `${chosenRow.domain} is a premium domain (${chosenRow.price}). Pick another, or bring one you own.`}</div>
          )}
          {a.domainMode === 'new' && !!plan.registrantProblems.length && (
            <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
              {plan.registrantProblems.map((p) => p.replace('Add them in step 1 (Your business).', '').replace('Add it in step 1 (Your business).', '')).join(' ')} Add {plan.registrantProblems.length > 1 ? 'them' : 'it'} in <Link to="/app/settings/business-profile" className="font-semibold underline">Business Profile</Link>, then come back.
            </div>
          )}
          {a.domainMode === 'own' && owned && (
            owned.plan === 'set_up_now'
              ? <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" data-testid="add-website-owned-ok">{owned.words}</div>
              : (
                <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900" data-testid="add-website-owned-steps">
                  <p>{owned.words}</p>
                  <ol className="mt-1 list-decimal pl-5">{owned.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                </div>
              )
          )}
          <Nav back ok={canContinue(2, a, { domainReady })} onBack={() => go(1)} onNext={() => { setA((cur) => prefillAbout(cur, first)); go(3); }} />
        </>
      );
    }
    if (step === 3) {
      return (
        <>
          <h3 className="font-bold text-slate-900">{aboutTitle(a)}</h3>
          <p className="text-sm text-slate-600">{WORDS.aboutLead}</p>
          <div className="grid gap-3 sm:grid-cols-2" data-tour="add-website-about">
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">Industry
              <input className={field} value={a.industry} onChange={(e) => set({ industry: e.target.value })} data-testid="add-website-industry" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">{areaLabel(a)}
              <input className={field} value={a.area} onChange={(e) => set({ area: e.target.value })} data-testid="add-website-area" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">Services (one per page)
              <input className={field} value={a.services} onChange={(e) => set({ services: e.target.value })} data-testid="add-website-services" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-slate-900">Who you serve
              <input className={field} value={a.audience} onChange={(e) => set({ audience: e.target.value })} data-testid="add-website-audience" />
            </label>
          </div>
          <Nav back ok={canContinue(3, a)} busy={busy} onBack={() => go(2)} onNext={() => void toCheckout()} />
        </>
      );
    }
    if (step === 4 && checkout) {
      const name = siteName(a, currentName);
      return (
        <>
          <h3 className="font-bold text-slate-900">{WORDS.checkoutTitle}</h3>
          <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-4" data-testid="add-website-checkout" data-tour="add-website-checkout">
            {checkout.lines.map((l) => (
              <div key={l.label} className="flex justify-between gap-2.5 border-b border-slate-200 py-1.5"><span>{l.label}</span><span className="whitespace-nowrap font-bold">{l.amount}</span></div>
            ))}
            {sisterOf && (
              <div className="flex justify-between gap-2.5 border-b border-slate-200 py-1.5"><span>{name} as a sister business: its products on its own plan</span><span className="whitespace-nowrap font-bold">picked on Add a business</span></div>
            )}
            <div className="flex justify-between gap-2.5 border-b border-slate-200 py-1.5" data-testid="add-website-today"><span><b>Today</b> (prorated to your billing day)</span><span className="whitespace-nowrap font-bold">{checkout.today.amount}</span></div>
            <p className="text-sm text-slate-600">{checkout.note}</p>
            {checkout.dryRun && <p className="text-xs text-slate-500" data-testid="add-website-dry-run">Billing is in test mode here: nothing reaches a card.</p>}
          </div>
          <Nav back ok label={WORDS.pay} busy={busy} onBack={() => go(3)} onNext={() => void pay()} tour="add-website-pay" />
        </>
      );
    }
    if (step === 5 && added) {
      const tagCard = !(a.who === 'business' && a.setup === 'sister');
      const name = added.siteName;
      return (
        <>
          <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" data-testid="add-website-done" data-tour="add-website-done"><b>{name} is being built.</b> We will tell you when the first version is ready (usually a few minutes).</div>
          {buildError && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">{buildError} <button type="button" className="font-semibold underline" onClick={() => void startBuild(added)}>Try again</button></div>}
          {added.domainState === 'waiting_nameservers' && (
            <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900" data-testid="add-website-done-nameservers">
              <p>Until {added.domain} points to us, the website shows on a free address.</p>
              <ol className="mt-1 list-decimal pl-5">{added.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <button type="button" className={`${btn} mt-2`} disabled={busy} onClick={() => void recheckDomain()} data-testid="add-website-recheck">Check again</button>
              {domainCheck && <p className="mt-1">{domainCheck}</p>}
            </div>
          )}
          {added.domainState === 'none' && added.domainNote && <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">{added.domainNote}</div>}
          <p className="text-sm text-slate-600">{WORDS.laterLead}</p>
          <div className="flex flex-col gap-2.5 rounded-xl border p-3.5" style={{ borderColor: '#8B3DFF', background: '#F1E8FF' }} data-testid="add-website-ida-preview">
            <b className="text-xs" style={{ color: '#8B3DFF' }}>IDA</b>
            <p className="text-slate-900">I saw you set up a second website, {a.who === 'business' ? `${name}, as ${a.setup === 'sister' ? 'its own business' : 'a separate brand'}` : 'for this business'}. Do you want to keep its contacts separate?</p>
            <div className="flex flex-wrap gap-2" aria-label="What IDA will offer">
              {(tagCard
                ? [`Create tag "${name}" and a list for it`, 'Tag new website sign-ups automatically', WORDS.notNow]
                : [`Copy contacts from your other business to ${name}`, `Start ${name} empty`, WORDS.notNow]
              ).map((l, i) => <span key={l} className={i === 0 ? `${primary} cursor-default` : `${btn} cursor-default`} style={i === 0 ? { background: ACCENT } : undefined}>{l}</span>)}
            </div>
          </div>
          <div className="flex flex-wrap gap-2"><button type="button" className={btn} onClick={reset} data-testid="add-website-start-over">{WORDS.startOver}</button></div>
          {!buildError && (
            <div className="mt-2 border-t border-slate-200 pt-4" data-testid="add-website-build-progress">
              <WebsiteBuildWizard key={added.siteId}
                api={buildApi(tenantTransport({ getToken: async () => (await getToken()).accessToken, tenantId, siteId: added.siteId, extraHeaders: emergencyActAsHeaders }))}
                path="self_serve" onOpenPortal={() => navigate('/app/services/arion_dashboard')} openLabel="Open ARION" />
            </div>
          )}
        </>
      );
    }
    return <p className="text-sm text-slate-500">Loading...</p>;
  })();

  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6" data-tour="add-website-flow">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/app/services/arion_dashboard" className="text-sm text-slate-500 hover:text-slate-900" data-testid="add-website-back-to-dashboard">{WORDS.back}</Link>
            <h2 className="text-xl font-bold text-slate-900">{WORDS.title}</h2>
          </div>
          {plan && !free && plan.offer.canAdd && (
            <div className="flex flex-wrap gap-1.5" data-testid="add-website-steps" data-tour="add-website-steps">
              {STEP_NAMES.map((n, i) => (
                <span key={n} className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                  style={i === step ? { background: ACCENT, color: '#fff' } : i < step ? { background: '#E3F4EB', color: '#1E8E5A' } : { background: '#DCE2EC', color: '#55607A' }}>
                  {i + 1}. {n}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="mx-auto flex w-full max-w-[620px] flex-col gap-3.5" data-testid="add-website-panel">
          {panel}
          {error && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800" data-testid="add-website-error">{error}</div>}
        </div>
      </div>
    </div>
  );
}

export default AddWebsiteFlow;
