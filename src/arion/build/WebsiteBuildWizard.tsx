/**
 * arion/build/WebsiteBuildWizard.tsx — "AI website in minutes" (Brandon's
 * approved mockup, 6 Nov 2026), steps A to G, the SAME screens for a business
 * that just bought ARION (after payment) and for IA building it for a client
 * (the consulting wizard):
 *
 *   A Your business   the whole Business Profile, filled in from it, saved back
 *   B Brand           the Brand kit, filled in from it (or suggested), saved back;
 *                     the logo: Upload my logo | make one here (Creative Studio,
 *                     locked with an upgrade link without it) | Skip (LogoStep.tsx)
 *   C Pick a look     Classic, Bold, Modern, Minimal, drawn in the brand colors;
 *                     Bold's accent colors worked out from them (Use them | Pick my own)
 *   D Pages           Home, Services + one page per service, About, Contact (SPARK form) ...
 *   E Type + address  Fast website (recommended) or WordPress (PHP); a free
 *                     address now, Buy a domain, or Bring a domain I own
 *   F Building        the build's real progress
 *   G Ready           the preview, Open my portal (and, for IA, Send it to the client)
 *
 * The server is arion-api routes/websiteBuild.js; the calls are buildApi.ts.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BuildApi, BuildBrand, BuildBusiness, BuildView, DomainRow, LookOption, Prefill, StartInputs } from './buildApi';
import {
  STEPS, DAYS, NETWORKS, FONT_NAMES, type StepId, type BuildDraft, draftKey, readDraft, emptyBusiness, defaultHours, servicesFromText, areaFromText, areaText,
  problemsFor, startingPages, compilePreview, previewDoc, siteAnswers, LIVE_WAIT_NOTE_MS, lookThumb, registrantFrom, registrantProblems,
} from './buildForm';
import { BUSINESS_KINDS } from '../../lib/businessProfileForm';
import { LogoStep } from './LogoStep';
import type { LogoAnswers } from './logoRules';

export interface WebsiteBuildWizardProps {
  api: BuildApi;
  path: 'self_serve' | 'consulting';
  /** G: where Open my portal goes. */
  onOpenPortal: () => void;
  /** G, consulting only: send the client their invite and the preview link. */
  onSendToClient?: (build: BuildView) => Promise<void>;
}

const input = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const label = 'grid gap-1 text-xs font-semibold text-slate-700';
const hint = 'text-xs font-normal text-slate-500';
const btn = 'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';
const primary = 'rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50';
const orange = 'rounded-md bg-[#EF6C33] px-4 py-2 text-sm font-semibold text-white hover:bg-[#d75a25] disabled:opacity-50';

function Field({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return <label className={label}>{title}{children}{sub && <span className={hint}>{sub}</span>}</label>;
}

function Problems({ list }: { list: string[] }) {
  if (!list.length) return null;
  return <ul role="alert" className="list-disc rounded-md bg-amber-50 px-6 py-2 text-sm text-amber-900">{list.map((p) => <li key={p}>{p}</li>)}</ul>;
}

export function WebsiteBuildWizard({ api, path, onOpenPortal, onSendToClient }: WebsiteBuildWizardProps) {
  const [pre, setPre] = useState<Prefill | null>(null);
  /** Step B's plan answer, asked again when the owner comes back from changing the plan. */
  const [logoAnswers, setLogoAnswers] = useState<LogoAnswers | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<StepId>('business');
  const [business, setBusiness] = useState<BuildBusiness>(emptyBusiness());
  const [servicesText, setServicesText] = useState('');
  const [areaInput, setAreaInput] = useState('');
  const [brand, setBrand] = useState<BuildBrand | null>(null);
  const [looks, setLooks] = useState<LookOption[]>([]);
  const [look, setLook] = useState<LookOption['id'] | null>(null);
  const [accentMode, setAccentMode] = useState<'suggested' | 'own'>('suggested');
  const [ownAccents, setOwnAccents] = useState<string[]>(['#0EA5E9', '#F97316']);
  const [pages, setPages] = useState<string[]>([]);
  const [siteType, setSiteType] = useState<'static' | 'wordpress'>('static');
  const [address, setAddress] = useState<StartInputs['address']>({ kind: 'buy', label: '', domain: '' });
  const [freeCheck, setFreeCheck] = useState<{ label: string; ok: boolean; text: string } | null>(null);
  const [domainQuery, setDomainQuery] = useState('');
  const [domains, setDomains] = useState<DomainRow[] | null>(null);
  const [domainMsg, setDomainMsg] = useState<string | null>(null);
  const [bought, setBought] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [build, setBuild] = useState<BuildView | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const publishing = useRef(false);
  const [draftReady, setDraftReady] = useState(false);
  // Ready only once the website answers at its own address (6 Nov 2026: "we don't skip ahead").
  const [live, setLive] = useState(false);
  const [liveSince, setLiveSince] = useState<number | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  // Steps A and B start from the Business Profile and the Brand kit.
  useEffect(() => {
    let cancelled = false;
    api.prefill().then((p) => {
      if (cancelled) return;
      setPre(p);
      setBusiness({ ...emptyBusiness(), ...p.business, hours: p.business.hours || defaultHours() });
      setServicesText((p.business.services || []).join('\n'));
      setAreaInput(areaText(p.business.serviceArea));
      setBrand({ ...p.brand, pictureChoice: 'standins' });
      setLooks(p.looks);
      setLook(p.suggestedLook);
      setPages(startingPages(p.pages));
      // The type the site was made with (the consulting cart's New website (WordPress) makes a WordPress site); Fast otherwise.
      setSiteType(p.site.siteType === 'wordpress' ? 'wordpress' : 'static');
      setAddress({ kind: 'buy', label: p.address.label, domain: '' });
      if (p.latestBuild && ['queued', 'running', 'ready'].includes(p.latestBuild.status)) setBuild(p.latestBuild);
      else {
        // A refresh brings back the answers so far and the step (6 Nov 2026).
        let d: BuildDraft | null = null;
        try { d = readDraft(window.localStorage.getItem(draftKey(p.site.siteId)), p.site.siteId); } catch { d = null; }
        if (d) {
          setBusiness({ ...d.business, hours: d.business.hours || defaultHours() });
          setServicesText(d.servicesText);
          setAreaInput(d.areaInput);
          if (d.brand) setBrand(d.brand);
          if (d.look) setLook(d.look as LookOption['id']);
          setAccentMode(d.accentMode);
          if (d.ownAccents.length) setOwnAccents(d.ownAccents);
          if (d.pages.length) setPages(d.pages);
          setSiteType(d.siteType);
          setAddress(d.address);
          setDomainQuery(d.domainQuery);
          setBought(d.bought);
          setStep(d.step);
        }
      }
      setDraftReady(true);
    }).catch((e) => !cancelled && setLoadError((e as Error).message));
    return () => { cancelled = true; };
  }, [api]);

  // Keep the answers so far in this browser, so a refresh does not start over (6 Nov 2026).
  useEffect(() => {
    if (!draftReady || !pre || build) return;
    const t = setTimeout(() => {
      const d: BuildDraft = { v: 1, siteId: pre.site.siteId, savedAt: Date.now(), step, business, servicesText, areaInput, brand, look, accentMode, ownAccents, pages, siteType, address, domainQuery, bought };
      try { window.localStorage.setItem(draftKey(pre.site.siteId), JSON.stringify(d)); } catch { /* storage full or blocked: the answers just are not kept */ }
    }, 400);
    return () => clearTimeout(t);
  }, [draftReady, pre, build, step, business, servicesText, areaInput, brand, look, accentMode, ownAccents, pages, siteType, address, domainQuery, bought]);

  // The looks follow the brand colors.
  const colorsKey = brand ? `${brand.colors.primary}|${brand.colors.secondary}|${brand.colors.accent}` : '';
  useEffect(() => {
    if (!brand || !/^#[0-9a-fA-F]{6}$/.test(brand.colors.primary)) return;
    let cancelled = false;
    const t = setTimeout(() => { api.looks(brand.colors).then((r) => !cancelled && setLooks(r.looks)).catch(() => {}); }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [api, colorsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // The free address: is it free?
  useEffect(() => {
    if (address.kind !== 'free' || !address.label) { setFreeCheck(null); return; }
    let cancelled = false;
    const label = address.label;
    const t = setTimeout(() => {
      api.freeAddress(label).then((r) => !cancelled && setFreeCheck({ label, ok: r.available, text: r.problem || `${r.address} is yours.` }))
        .catch((e) => !cancelled && setFreeCheck({ label, ok: false, text: (e as Error).message }));
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [api, address.kind, address.label]);

  const bold = looks.find((l) => l.id === 'bold');
  const accents = look === 'bold' ? (accentMode === 'own' ? ownAccents : bold?.accents || []) : [];
  const serviceCount = servicesFromText(servicesText).length;

  const state = useMemo(() => ({
    business: { ...business, services: servicesFromText(servicesText), serviceArea: areaFromText(areaInput, business.serviceArea) },
    brand: brand as BuildBrand, look, pages, address,
    addressOk: !!freeCheck && freeCheck.ok && freeCheck.label === address.label,
    domainBought: !!bought && bought === address.domain,
  }), [business, servicesText, areaInput, brand, look, pages, address, freeCheck, bought]);

  const go = (to: StepId) => { setProblems([]); setStep(to); window.scrollTo?.(0, 0); };
  const next = (from: StepId, to: StepId) => {
    const p = problemsFor(from, state);
    setProblems(p);
    if (!p.length) go(to);
  };

  const start = async () => {
    const p = problemsFor('address', state);
    setProblems(p);
    if (p.length || !brand) return;
    setBusy(true);
    try {
      const r = await api.start({ business: state.business, brand, look: look as LookOption['id'], accents, pages, siteType, address });
      setBuild(r.build);
      if (pre) { try { window.localStorage.removeItem(draftKey(pre.site.siteId)); } catch { /* nothing kept */ } }
    } catch (e) {
      setProblems([(e as Error).message]);
    } finally {
      setBusy(false);
    }
  };

  // F: the build's progress; when the site is saved, the preview is compiled here and published.
  const publishPreview = useCallback(async (b: BuildView) => {
    if (publishing.current || !brand) return;
    publishing.current = true;
    setPublishError(null);
    try {
      const d = await api.design();
      // The preview's own address is not its origin (a dev folder address carries a path): no origin, so no sitemap is written for it.
      const files = compilePreview(d.design, brand, null);
      const r = await api.publishPreview(b.buildId, files);
      setPreviewHtml(previewDoc(files, r.build.previewUrl || null));
      setBuild(r.build);
    } catch (e) {
      setPublishError((e as Error).message);
    } finally {
      publishing.current = false;
    }
  }, [api, brand]);

  useEffect(() => {
    if (!build || build.status === 'failed') return;
    if (build.status === 'ready') {
      if (!build.previewPublishedAt && brand && !publishError) void publishPreview(build);
      return;
    }
    const t = setTimeout(() => { api.status(build.buildId).then((r) => setBuild(r.build)).catch(() => {}); }, 2000);
    return () => clearTimeout(t);
  }, [api, build, brand, publishError, publishPreview]);

  // Ready after a reload: the preview is compiled again here, so it never waits for the domain.
  useEffect(() => {
    if (!build || build.status !== 'ready' || !build.previewPublishedAt || previewHtml || !brand) return;
    let cancelled = false;
    api.design().then((d) => { if (!cancelled) setPreviewHtml(previewDoc(compilePreview(d.design, brand, null), build.previewUrl || null)); }).catch(() => {});
    return () => { cancelled = true; };
  }, [api, build, brand, previewHtml]);

  // Published: check every 5 seconds until the website answers at its own address.
  useEffect(() => {
    if (live || !build || build.status !== 'ready' || !build.previewPublishedAt || !build.previewUrl) return;
    if (liveSince === null) setLiveSince(Date.now());
    let cancelled = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      if (await siteAnswers(build.previewUrl as string)) { if (!cancelled) setLive(true); return; }
      if (!cancelled) t = setTimeout(check, 5000);
    };
    void check();
    return () => { cancelled = true; if (t) clearTimeout(t); };
  }, [build, live, liveSince]);

  if (loadError) return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">{loadError}</div>;
  if (!pre || !brand) return <div className="p-10 text-center text-sm text-slate-500">Reading your Business Profile and Brand kit...</div>;

  /* ── F and G ───────────────────────────────────────────────────────── */
  if (build) {
    const published = build.status === 'ready' && !!build.previewPublishedAt;
    const ready = published;
    const liveAt = (build.result?.address?.address || (build.previewUrl || '').replace(/^https?:\/\//, '')).replace(/\/$/, '');
    const steps = build.steps;
    const liveNote = live
      ? `${liveAt} is live.`
      : liveSince !== null && Date.now() - liveSince > LIVE_WAIT_NOTE_MS
        ? `${liveAt} is still going live. We keep checking and email you when it answers. This preview is your website as built.`
        : `${liveAt} is going live: your website is on our servers and a new domain usually answers within 5 to 15 minutes. This preview is your website as built.`;
    if (!ready) {
      return (
        <section data-testid="build-building" className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">Building your website</h2>
          <p className="mt-1 text-sm text-slate-500">Usually 3 to 5 minutes. You can leave this page; we email you when it is ready.</p>
          <ol className="mt-4 grid max-w-xl gap-2">
            {steps.map((s) => (
              <li key={s.id} className="flex items-start gap-3 text-sm" data-step={s.id} data-state={s.state}>
                <span className={`mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px] ${s.state === 'done' ? 'bg-emerald-50 text-emerald-700' : s.state === 'working' ? 'bg-violet-50 text-violet-700' : s.state === 'failed' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-400'}`}>
                  {s.state === 'done' ? '✓' : s.state === 'working' ? '…' : s.state === 'failed' ? '!' : ''}
                </span>
                <span>{s.label}{s.note && <span className="block text-xs text-slate-500">{s.note}</span>}</span>
              </li>
            ))}
          </ol>
          {build.status === 'failed' && (
            <div role="alert" className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-900">
              {build.error || 'The build stopped.'} <button type="button" className={`${btn} ml-2`} onClick={() => setBuild(null)}>Back to your answers</button>
            </div>
          )}
          {publishError && (
            <div role="alert" className="mt-4 rounded-md bg-rose-50 p-3 text-sm text-rose-900">
              The preview could not be published: {publishError} <button type="button" className={`${btn} ml-2`} onClick={() => { setPublishError(null); }}>Try again</button>
            </div>
          )}
        </section>
      );
    }
    const where = build.previewUrl || '';
    const shown = (build.result?.address?.address || where.replace(/^https?:\/\//, '')).replace(/\/$/, '');
    return (
      <section data-testid="build-ready" className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold text-slate-900">Your website is ready</h2>
        <div className="mt-3 max-w-3xl overflow-hidden rounded-lg border border-slate-200">
          <div className="bg-slate-100 px-3 py-1.5 text-xs text-slate-600">{shown}</div>
          {live && where
            ? <iframe title="Your new website" src={where} className="h-[480px] w-full bg-white" data-testid="build-preview-live" />
            : previewHtml
              ? <iframe title="Your new website" srcDoc={previewHtml} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" className="h-[480px] w-full bg-white" data-testid="build-preview" />
              : <div className="p-6 text-sm text-slate-500">Showing your home page...</div>}
        </div>
        {where && <p className={`mt-2 flex items-center gap-2 text-xs ${live ? 'text-emerald-700' : 'text-slate-600'}`} data-testid="build-live-state">
          {!live && <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" aria-hidden="true" />}
          {liveNote}
        </p>}
        {!!build.result?.standIns?.length && (
          <p className="mt-2 text-xs text-slate-500">{build.result.standIns.length} stand-in picture{build.result.standIns.length === 1 ? '' : 's'} and sample review{build.result.standIns.length === 1 ? '' : 's'} are marked; replace them with your own in Website Studio.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {where && live && <a className={btn} href={where} target="_blank" rel="noreferrer">See it full size</a>}
          <button type="button" className={orange} data-testid="build-open-portal" onClick={onOpenPortal}>Open my portal</button>
          {path === 'consulting' && onSendToClient && (
            <button type="button" className={primary} disabled={!!build.sentToClientAt || busy} onClick={async () => { setBusy(true); try { await onSendToClient(build); const r = await api.sentToClient(build.buildId); setBuild(r.build); } catch (e) { setProblems([(e as Error).message]); } finally { setBusy(false); } }}>
              {build.sentToClientAt ? 'Sent to the client' : 'Send it to the client'}
            </button>
          )}
        </div>
        <Problems list={problems} />
      </section>
    );
  }

  /* ── A to E ────────────────────────────────────────────────────────── */
  const stepper = (
    <div className="mb-4 flex flex-wrap gap-1">
      {STEPS.map((s, i) => {
        const idx = STEPS.findIndex((x) => x.id === step);
        return <span key={s.id} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${s.id === step ? 'border-slate-900 bg-slate-900 text-white' : i < idx ? 'border-emerald-600 text-emerald-700' : 'border-slate-300 text-slate-500'}`}>{s.label}</span>;
      })}
    </div>
  );
  const setB = (patch: Partial<BuildBusiness>) => setBusiness((b) => ({ ...b, ...patch }));
  const setBr = (patch: Partial<BuildBrand>) => setBrand((b) => (b ? { ...b, ...patch } : b));
  const fonts = (brand.fontChoices?.length ? brand.fontChoices.map((f) => f.value) : FONT_NAMES);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6" data-testid={`build-step-${step}`}>
      {path === 'consulting' && <div className="mb-1 text-xs text-slate-500">Building it for your client. Everything is filled in from their Business Profile and Brand kit; check it and build.</div>}
      {stepper}
      {pre.readProblems.length > 0 && <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">Some answers could not be read ({pre.readProblems.join('; ')}). Type them here; they are saved back.</p>}

      {step === 'business' && (
        <div className="grid max-w-2xl gap-3">
          <h2 className="text-xl font-bold text-slate-900">Tell us about your business</h2>
          <p className="text-sm text-slate-500">This is what the AI writes from. Filled in from your Business Profile; anything you change here is saved back to it.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Business name"><input className={input} value={business.name} onChange={(e) => setB({ name: e.target.value })} data-testid="build-name" /></Field>
            <Field title="What kind of business">
              <select className={input} value={business.kind} onChange={(e) => setB({ kind: e.target.value })}>
                <option value="">Pick one</option>
                {BUSINESS_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
              </select>
            </Field>
          </div>
          <Field title="What you do" sub="Picks the starting pages and words."><input className={input} value={business.industry} onChange={(e) => setB({ industry: e.target.value })} placeholder="Lawn care and landscaping" data-testid="build-industry" /></Field>
          <Field title="Your services (one per line)" sub={serviceCount ? `Each gets its own page under Services (${serviceCount}).` : 'Each gets its own page under Services.'}>
            <textarea className={`${input} min-h-[96px]`} value={servicesText} onChange={(e) => setServicesText(e.target.value)} data-testid="build-services" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Where you work" sub="Towns or cities, separated by commas."><input className={input} value={areaInput} onChange={(e) => setAreaInput(e.target.value)} placeholder="Des Moines, Ankeny, Urbandale" /></Field>
            <Field title="Your current website (optional)" sub="We read it for words and pictures to keep."><input className={input} value={business.websiteUrl} onChange={(e) => setB({ websiteUrl: e.target.value })} placeholder="summitlawn.com" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Phone"><input className={input} value={business.phone} onChange={(e) => setB({ phone: e.target.value })} /></Field>
            <Field title="Email"><input className={input} value={business.email} onChange={(e) => setB({ email: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Your first name" sub={address.kind === 'buy' ? 'The contact on your domain. Needed to register it.' : 'The contact on your domain, if you buy one.'}><input className={input} value={business.contactFirstName || ''} onChange={(e) => setB({ contactFirstName: e.target.value })} data-testid="build-contact-first" /></Field>
            <Field title="Your last name"><input className={input} value={business.contactLastName || ''} onChange={(e) => setB({ contactLastName: e.target.value })} data-testid="build-contact-last" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2"><Field title="Street address"><input className={input} value={business.address.line1} onChange={(e) => setB({ address: { ...business.address, line1: e.target.value } })} /></Field></div>
            <Field title="City"><input className={input} value={business.address.city} onChange={(e) => setB({ address: { ...business.address, city: e.target.value } })} /></Field>
            <Field title="State and ZIP"><span className="flex gap-1"><input className={input} value={business.address.state} onChange={(e) => setB({ address: { ...business.address, state: e.target.value } })} /><input className={input} value={business.address.postal} onChange={(e) => setB({ address: { ...business.address, postal: e.target.value } })} /></span></Field>
          </div>
          <fieldset className="grid gap-1 rounded-md border border-slate-200 p-3">
            <legend className="px-1 text-xs font-semibold text-slate-700">Opening hours</legend>
            {DAYS.map((d) => {
              const h = business.hours?.[d.key] || { open: '08:00', close: '17:00', closed: false };
              const setH = (patch: Partial<typeof h>) => setB({ hours: { ...(business.hours || {}), [d.key]: { ...h, ...patch } } });
              return (
                <div key={d.key} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-24">{d.label}</span>
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={h.closed} onChange={(e) => setH({ closed: e.target.checked })} /> Closed</label>
                  {!h.closed && <><input type="time" className="rounded border border-slate-300 px-2 py-1 text-sm" value={h.open || ''} onChange={(e) => setH({ open: e.target.value })} /> to <input type="time" className="rounded border border-slate-300 px-2 py-1 text-sm" value={h.close || ''} onChange={(e) => setH({ close: e.target.value })} /></>}
                </div>
              );
            })}
          </fieldset>
          <Field title="What makes you different"><textarea className={input} value={business.differentiators} onChange={(e) => setB({ differentiators: e.target.value })} placeholder="Family owned since 2009, same crew every visit, free estimates in 24 hours" /></Field>
          <Field title="Your story"><textarea className={input} value={business.description} onChange={(e) => setB({ description: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="One line about you (tagline)"><input className={input} value={business.tagline} onChange={(e) => setB({ tagline: e.target.value })} /></Field>
            <Field title="Who your customers are"><input className={input} value={business.targetAudience} onChange={(e) => setB({ targetAudience: e.target.value })} /></Field>
          </div>
          <Field title="How you sound"><input className={input} value={business.brandVoice} onChange={(e) => setB({ brandVoice: e.target.value })} placeholder="Friendly and plain-spoken" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Licenses, certifications and insurance"><input className={input} value={business.licenses} onChange={(e) => setB({ licenses: e.target.value })} /></Field>
            <Field title="Where your reviews are"><input className={input} value={business.reviewsUrl} onChange={(e) => setB({ reviewsUrl: e.target.value })} placeholder="https://g.page/..." /></Field>
          </div>
          <fieldset className="grid gap-2 rounded-md border border-slate-200 p-3">
            <legend className="px-1 text-xs font-semibold text-slate-700">Social links</legend>
            {business.social.map((s, i) => (
              <div key={i} className="flex gap-2">
                <select className="rounded border border-slate-300 px-2 text-sm" value={s.network} onChange={(e) => setB({ social: business.social.map((x, j) => (j === i ? { ...x, network: e.target.value } : x)) })}>{NETWORKS.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}</select>
                <input className={input} value={s.href} onChange={(e) => setB({ social: business.social.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)) })} placeholder="https://" />
                <button type="button" className={btn} onClick={() => setB({ social: business.social.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            ))}
            <button type="button" className={`${btn} justify-self-start`} onClick={() => setB({ social: [...business.social, { network: 'facebook', href: '' }] })}>+ Add a social link</button>
          </fieldset>
          <fieldset className="grid gap-2 rounded-md border border-slate-200 p-3">
            <legend className="px-1 text-xs font-semibold text-slate-700">Your team</legend>
            {business.team.map((t, i) => (
              <div key={i} className="flex gap-2">
                <input className={input} value={t.name} onChange={(e) => setB({ team: business.team.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} placeholder="Name" />
                <input className={input} value={t.role} onChange={(e) => setB({ team: business.team.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)) })} placeholder="What they do" />
                <button type="button" className={btn} onClick={() => setB({ team: business.team.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            ))}
            <button type="button" className={`${btn} justify-self-start`} onClick={() => setB({ team: [...business.team, { name: '', role: '' }] })}>+ Add a person</button>
          </fieldset>
          <Problems list={problems} />
          <div className="flex justify-end"><button type="button" className={primary} data-testid="build-next" onClick={() => next('business', 'brand')}>Next</button></div>
        </div>
      )}

      {step === 'brand' && (
        <div className="grid max-w-2xl gap-3">
          <h2 className="text-xl font-bold text-slate-900">Your brand</h2>
          <p className="text-sm text-slate-500">{brand.hasBrand ? 'Filled in from your Brand kit, and saved back to it, so every page, email and post uses it.' : `No brand yet: these are suggested colors and fonts for ${brand.suggested.because}. Change anything; it is saved to your Brand kit.`}</p>
          {/* Your logo (approved mockup 6 Nov 2026): Upload my logo | make one here (Creative Studio) | Skip for now. */}
          <LogoStep api={api} brand={brand} setBrand={setBr} businessName={business.name} siteId={pre.site.siteId}
            answers={logoAnswers ?? pre.logo ?? null} onAnswers={setLogoAnswers} />
          <div className="grid gap-3 sm:grid-cols-3">
            {(['primary', 'secondary', 'accent'] as const).map((k) => (
              <Field key={k} title={k === 'primary' ? 'Main color' : k === 'secondary' ? 'Second color' : 'Accent color'}>
                <span className="flex gap-2">
                  <input type="color" className="h-9 w-12 rounded border border-slate-300" value={brand.colors[k] || '#ffffff'} onChange={(e) => setBr({ colors: { ...brand.colors, [k]: e.target.value.toUpperCase() } })} data-testid={`build-color-${k}`} />
                  <input className={input} value={brand.colors[k] || ''} onChange={(e) => setBr({ colors: { ...brand.colors, [k]: e.target.value.trim() || null } as BuildBrand['colors'] })} />
                </span>
              </Field>
            ))}
          </div>
          {brand.hasBrand && <button type="button" className={`${btn} justify-self-start`} onClick={() => setBr({ colors: { ...brand.suggested.colors }, fonts: { ...brand.suggested.fonts } })}>Use suggested colors for {brand.suggested.because}</button>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Headings font"><select className={input} value={brand.fonts.heading} onChange={(e) => setBr({ fonts: { ...brand.fonts, heading: e.target.value } })}>{fonts.map((f) => <option key={f} value={f}>{f}</option>)}</select></Field>
            <Field title="Text font"><select className={input} value={brand.fonts.body} onChange={(e) => setBr({ fonts: { ...brand.fonts, body: e.target.value } })}>{fonts.map((f) => <option key={f} value={f}>{f}</option>)}</select></Field>
          </div>
          <fieldset className="grid gap-2 rounded-md border border-slate-200 p-3 text-sm">
            <legend className="px-1 text-xs font-semibold text-slate-700">Pictures</legend>
            <label className="flex items-center gap-2"><input type="radio" checked={brand.pictureChoice !== 'upload'} onChange={() => setBr({ pictureChoice: 'standins', pictures: {} })} /> Let us put in stand-ins (marked as stand-ins until you replace them)</label>
            <label className="flex items-center gap-2"><input type="radio" checked={brand.pictureChoice === 'upload'} onChange={() => setBr({ pictureChoice: 'upload' })} /> Use my own job photos</label>
            {brand.pictureChoice === 'upload' && (
              <input className={input} placeholder="The address of a photo of your work (https://...)" value={brand.pictures?.about?.src || ''} onChange={(e) => setBr({ pictures: { ...(brand.pictures || {}), about: e.target.value ? { src: e.target.value, alt: `${business.name} at work` } : null } })} />
            )}
          </fieldset>
          <Problems list={problems} />
          <div className="flex justify-between"><button type="button" className={btn} onClick={() => go('business')}>Back</button><button type="button" className={primary} data-testid="build-next" onClick={() => next('brand', 'look')}>Next</button></div>
        </div>
      )}

      {step === 'look' && (
        <div className="grid gap-3">
          <h2 className="text-xl font-bold text-slate-900">Pick a look</h2>
          <p className="max-w-2xl text-sm text-slate-500">Every look uses YOUR brand colors and fonts. Bold adds accent colors worked out from your brand colors. You can switch looks later without retyping a word.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {looks.map((l) => {
              const t = lookThumb(l.id, brand.colors, l.id === 'bold' ? accents : []);
              return (
                <button key={l.id} type="button" data-testid={`build-look-${l.id}`} onClick={() => setLook(l.id)} className={`overflow-hidden rounded-lg border text-left ${look === l.id ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
                  <div className="flex h-24 items-end p-2 text-[11px]" style={{ background: t.background, color: t.color, fontFamily: brand.fonts.heading }}>{business.name || 'Your business'}</div>
                  <div className="p-2 text-xs"><strong>{l.name}</strong>{pre.suggestedLook === l.id && <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">Suggested</span>}<div className="text-slate-500">{l.blurb}</div></div>
                </button>
              );
            })}
          </div>
          {look === 'bold' && bold && (
            <div className="grid max-w-2xl gap-2 rounded-md border border-slate-200 p-3 text-sm">
              <div>Accent colors for Bold, from your brand colors: {bold.accents.map((a) => <span key={a} className="ml-1 inline-flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: a }} />{a}</span>)}</div>
              <div className="flex gap-2">
                <button type="button" className={accentMode === 'suggested' ? primary : btn} onClick={() => setAccentMode('suggested')}>Use them</button>
                <button type="button" className={accentMode === 'own' ? primary : btn} onClick={() => setAccentMode('own')}>Pick my own</button>
              </div>
              {accentMode === 'own' && (
                <div className="flex gap-3">
                  {ownAccents.map((a, i) => <input key={i} type="color" className="h-9 w-12 rounded border border-slate-300" value={a} onChange={(e) => setOwnAccents(ownAccents.map((x, j) => (j === i ? e.target.value.toUpperCase() : x)))} />)}
                </div>
              )}
            </div>
          )}
          <Problems list={problems} />
          <div className="flex justify-between"><button type="button" className={btn} onClick={() => go('brand')}>Back</button><button type="button" className={primary} data-testid="build-next" onClick={() => next('look', 'pages')}>Next</button></div>
        </div>
      )}

      {step === 'pages' && (
        <div className="grid max-w-2xl gap-3">
          <h2 className="text-xl font-bold text-slate-900">Your pages</h2>
          <p className="text-sm text-slate-500">Ticked pages are built now. You can add more any time with + New page.</p>
          <div className="grid gap-1.5 text-sm">
            {pre.pages.map((p) => (
              <label key={p.id} className="flex items-center gap-2">
                <input type="checkbox" disabled={p.required} checked={pages.includes(p.id)} onChange={(e) => setPages(e.target.checked ? [...pages, p.id] : pages.filter((x) => x !== p.id))} data-testid={`build-page-${p.id}`} />
                {p.id === 'services' ? `Services, plus one page for each service (${serviceCount})` : p.id === 'contact' ? 'Contact (with a form connected to your Intelligent Analytics CRM)' : p.title}
              </label>
            ))}
          </div>
          <p className="text-xs text-slate-500">Your main header and footer are made too (logo, menu, phone, Get a free quote button), and show on every page.</p>
          <Problems list={problems} />
          <div className="flex justify-between"><button type="button" className={btn} onClick={() => go('look')}>Back</button><button type="button" className={primary} data-testid="build-next" onClick={() => next('pages', 'address')}>Next</button></div>
        </div>
      )}

      {step === 'address' && (
        <div className="grid max-w-2xl gap-4">
          <h2 className="text-xl font-bold text-slate-900">Website type and address</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" data-testid="build-type-static" onClick={() => setSiteType('static')} className={`grid gap-1 rounded-lg border p-3 text-left ${siteType === 'static' ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
              <strong className="text-sm">Fast website <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700">Recommended</span></strong>
              <span className={hint}>Your pages are published as fast, clean files. Nothing to update, nothing to hack. You edit everything in Website Studio.</span>
            </button>
            <button type="button" data-testid="build-type-wordpress" onClick={() => setSiteType('wordpress')} className={`grid gap-1 rounded-lg border p-3 text-left ${siteType === 'wordpress' ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
              <strong className="text-sm">WordPress (PHP)</strong>
              <span className={hint}>For businesses that need WordPress. You still build in Website Studio; our plugin puts your pages into WordPress.</span>
            </button>
          </div>
          <fieldset className="grid gap-2 text-sm">
            <legend className="text-xs font-semibold text-slate-700">Address</legend>
            {/* No free address (Brandon, 6 Nov 2026: "we don't want them to be doing a free address. That's not an option we want."): a website goes on a domain the business buys or brings. */}
            <label className="flex items-center gap-2"><input type="radio" checked={address.kind === 'buy'} onChange={() => setAddress({ ...address, kind: 'buy' })} /> Buy a domain</label>
            {address.kind === 'buy' && (
              <div className="ml-6 grid gap-2">
                <span className={hint}>{pre.address.domainRule} The domain is registered to your business (you own it), with privacy protection on.</span>
                <span className="flex gap-2">
                  <input className={input} value={domainQuery} onChange={(e) => setDomainQuery(e.target.value)} placeholder="summitlawn" />
                  <button type="button" className={btn} disabled={busy} onClick={async () => { setBusy(true); setDomainMsg(null); try { setDomains((await api.checkDomains(domainQuery)).results); } catch (e) { setDomainMsg((e as Error).message); } finally { setBusy(false); } }}>Search</button>
                </span>
                {domains?.map((d) => (
                  <div key={d.domain} className="flex items-center justify-between gap-2 rounded border border-slate-200 px-3 py-2">
                    <span><strong>{d.domain}</strong> <span className="text-xs text-slate-500">{d.available ? d.price : 'taken'}</span></span>
                    {bought === d.domain ? <span className="text-xs font-semibold text-emerald-700">Yours</span>
                      : d.canBuy && <button type="button" className={btn} disabled={busy} onClick={async () => {
                        // The domain is registered to the business: its address, phone and contact come from step 1.
                        const reg = registrantProblems(state.business);
                        if (reg.length) { setStep('business'); setProblems(reg); window.scrollTo?.(0, 0); return; }
                        if (!d.included && !window.confirm(`Buy ${d.domain} for ${d.price}? It is added to your bill and renews each year.`)) return;
                        setBusy(true); setDomainMsg(null);
                        try {
                          const r = await api.buyDomain(d.domain, d.clientYearlyCents, registrantFrom(state.business));
                          if (r.checkoutUrl) { window.open(r.checkoutUrl, '_blank', 'noopener'); setDomainMsg(`Finish the payment for ${d.domain} in the new tab; we buy it the moment it is paid. Then press Buy it again here to use it.`); }
                          else if (r.order.status === 'awaiting_payment') { setDomainMsg(`${d.domain} is waiting for your payment. When it is paid, press Buy it again.`); }
                          else { setBought(d.domain); setAddress({ ...address, kind: 'buy', domain: d.domain }); setDomainMsg(`${d.domain} is yours. We set it all up (address, email records, security certificate).`); }
                        } catch (e) { setDomainMsg((e as Error).message); } finally { setBusy(false); }
                      }}>{d.included ? 'Get it' : 'Buy it'}</button>}
                  </div>
                ))}
                {domainMsg && <span className="text-xs text-slate-700">{domainMsg}</span>}
              </div>
            )}
            <label className="flex items-center gap-2"><input type="radio" checked={address.kind === 'byod'} onChange={() => setAddress({ ...address, kind: 'byod' })} /> Bring a domain I own</label>
            {address.kind === 'byod' && (
              <div className="ml-6 grid gap-1">
                <input className={`${input} max-w-xs`} value={address.domain} onChange={(e) => setAddress({ ...address, domain: e.target.value.toLowerCase().trim() })} placeholder="summitlawn.com" />
                <span className={hint}>Your website goes on this domain once its nameservers point to us. We show you how after the build.</span>
              </div>
            )}
          </fieldset>
          <p className="text-xs text-slate-500">Moving an existing website? Coming next: bring an HTML site or a WordPress site over and turn it into Website Studio pages.</p>
          <Problems list={problems} />
          <div className="flex justify-between"><button type="button" className={btn} onClick={() => go('pages')}>Back</button><button type="button" className={orange} disabled={busy} data-testid="build-start" onClick={start}>{busy ? 'Starting...' : 'Build my website'}</button></div>
        </div>
      )}
    </section>
  );
}

export default WebsiteBuildWizard;
