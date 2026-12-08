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
 * The interview (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06, approved 6 Nov
 * 2026): step A's Next opens ARGUS on the side (ArgusInterviewPanel), which
 * asks only what changes the website; Looks right goes on to B. D has the Shop
 * (Pro and up) and its products; the last step reads back "Here's the website
 * I'll build" above the button.
 *
 * mode 'update' is "Update my whole site with AI" (Website > Overview, signed
 * in, a website already built): the same steps from the Business Profile, the
 * website stays at its address, and the last step says plainly that the new
 * version replaces the pages and the one there now is kept.
 *
 * The server is arion-api routes/websiteBuild.js; the calls are buildApi.ts.
 *
 * The template library's screens (walks/MOCKUP_TEMPLATE_LIBRARY_SCREENS_2026-11-16.html, built with each
 * Recommended answer): A's "Year you started", B's "Use my own job photos" as up to 6 places, G's
 * "Try another style", "Your website can say more" and (IA only) the IDA Basic check. They show only when the
 * prefill's templatePath.on says arion-api's ARION_TEMPLATE_CONTENT is on for this website (off by default).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BuildApi, BuildBrand, BuildBusiness, BuildView, DomainRow, LookOption, Prefill, StartInputs } from './buildApi';
import {
  type InterviewState, type ProductRow, emptyInterview, cleanAnswer, applyAnswer, withOwnerAnswer, startChange, needsCall, interviewForStart,
  shouldTickShop, pageLocked, emptyProduct, productsForStart, readBack, upgradeRest, SHOP_PAGE, SHOP_PLAN_WORDS,
} from './buildInterview';
import { ArgusInterviewPanel } from './ArgusInterviewPanel';
import { openBuilder } from '../../builder/builderOpen';
import { Lock } from 'lucide-react';
import {
  STEPS, DAYS, NETWORKS, FONT_NAMES, type StepId, type BuildDraft, draftKey, readDraft, emptyBusiness, blankHours, hoursOrNull, servicesFromText, areaFromText, areaText,
  problemsFor, startingPages, compilePreview, previewDoc, siteAnswers, LIVE_WAIT_NOTE_MS, lookPreview, registrantFrom, registrantProblems, isFreeTier,
} from './buildForm';
import { BUSINESS_KINDS } from '../../lib/businessProfileForm';
import { LogoStep } from './LogoStep';
import type { LogoAnswers } from './logoRules';
import { BRAND } from "../../config/brand";
import {
  YEAR_WORDS, PHOTO_WORDS, RESTYLE_WORDS, type PhotoSlot, photoSlots, photoAt, isTemplateBuild, leftOutLines, staffCheck, fileAsDataUrl,
} from './templateScreens';
import { FULL_DETAILS, FULL_DETAILS_LABEL, IDA_LEARNING_SENTENCE, OPT_OUT_LABEL } from '../../lib/idaLearning';

export interface WebsiteBuildWizardProps {
  api: BuildApi;
  path: 'self_serve' | 'consulting';
  /** G: where Open my portal goes. */
  onOpenPortal: () => void;
  /** G, consulting only: send the client their invite and the preview link. */
  onSendToClient?: (build: BuildView) => Promise<void>;
  /** 'update' = Update my whole site with AI (a website already built). Default 'new'. */
  mode?: 'new' | 'update';
  /** Where See Pro goes (signed in: Plan & Pricing; at signup: the public pricing page). */
  seeProHref?: string;
  /** Signed in: a product photo is uploaded to the website's Media Library. Without it the owner gives a photo address. */
  uploadPicture?: (file: File) => Promise<{ url: string; assetId?: string }>;
  /** G: the words on the way out ("Open my portal"; Update: "Back to Overview"). */
  openLabel?: string;
  /** Where "Bring your current site over" goes (12 Nov 2026): Website > Pages, the import. */
  moveSiteHref?: string;
  /**
   * Right after buying ARION (the signup session, pages/signup/OnboardingFlow.tsx): step A carries the
   * unchecked "Opt out of IDA Learning" box (Brandon, 13 Nov 2026; IDA Learning since 16 Nov 2026), sent with Build.
   */
  askLearning?: boolean;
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

/** The live site in a frame. If it has not loaded in 10 seconds (a browser refusing the frame, a site still starting) say so and point at the full-size link, never a broken-page icon. */
function LiveFrame({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false);
  const [late, setLate] = useState(false);
  useEffect(() => { setLoaded(false); setLate(false); const t = setTimeout(() => setLate(true), 10000); return () => clearTimeout(t); }, [src]);
  return (
    <>
      {!loaded && late && (
        <div className="p-6 text-sm text-slate-600" data-testid="build-preview-fallback">Your website is live, but this preview could not show it here. Use <a className="font-medium underline" href={src} target="_blank" rel="noreferrer">See it full size</a> to open it.</div>
      )}
      <iframe title="Your new website" src={src} onLoad={() => setLoaded(true)} className={`h-[480px] w-full bg-white${!loaded && late ? ' hidden' : ''}`} data-testid="build-preview-live" />
    </>
  );
}

export function WebsiteBuildWizard({ api, path, onOpenPortal, onSendToClient, mode = 'new', seeProHref = '/app/settings/plan-pricing', uploadPicture, openLabel = 'Open my portal', moveSiteHref = '/app/services/arion_website_pages?move=site', askLearning = false }: WebsiteBuildWizardProps) {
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
  // ARGUS on the side (the interview) and the shop's products.
  const [interview, setInterview] = useState<InterviewState>(emptyInterview());
  const [argusOpen, setArgusOpen] = useState(false);
  // Everyone is in; the box stays unchecked unless they tick it (Brandon, 13 Nov 2026).
  const [learningOptOut, setLearningOptOut] = useState(false);
  const showLearning = askLearning && path === 'self_serve' && mode !== 'update';
  // The setup has its own ARGUS on the side: the portal's floating Ask ARGUS bubble steps aside while it is
  // on screen, as it does for a builder (dev click 6 Nov 2026: the bubble covered the answer box and Next).
  useEffect(() => openBuilder(), []);
  const [argusBusy, setArgusBusy] = useState(false);
  const [argusFailed, setArgusFailed] = useState(false);
  const lastSkip = useRef(false);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [uploading, setUploading] = useState<number | null>(null);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  // Step B's photos on a template build: the place being uploaded, and what went wrong.
  const [photoBusy, setPhotoBusy] = useState<string | null>(null);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);

  // Steps A and B start from the Business Profile and the Brand kit.
  useEffect(() => {
    let cancelled = false;
    api.prefill().then((p) => {
      if (cancelled) return;
      setPre(p);
      setBusiness({ ...emptyBusiness(), ...p.business, hours: p.business.hours || blankHours() });
      setServicesText((p.business.services || []).join('\n'));
      setAreaInput(areaText(p.business.serviceArea));
      setBrand({ ...p.brand, pictureChoice: 'standins' });
      setLooks(p.looks);
      setLook(p.suggestedLook);
      setPages(startingPages(p.pages));
      // The type the site was made with (the consulting cart's New website (WordPress) makes a WordPress site); Fast otherwise.
      setSiteType(p.site.siteType === 'wordpress' ? 'wordpress' : 'static');
      // Update my whole site: the website stays on the domain it has.
      // ARION Free (8 Dec 2026 hotfix D-FREESITE-ADDRESS-STEP-BUY-ONLY): a free website already has its free address, picked at sign-up.
      setAddress({ kind: isFreeTier(p.site.tier) && mode !== 'update' && !p.site.connectedDomain ? 'free' : 'buy', label: p.address.label, domain: p.site.connectedDomain || (mode === 'update' ? p.site.domain || '' : '') });
      // A first build shows the build it has; Update starts a new one unless one is still running.
      const showing = mode === 'update' ? ['queued', 'running'] : ['queued', 'running', 'ready'];
      if (p.latestBuild && showing.includes(p.latestBuild.status)) setBuild(p.latestBuild);
      else {
        // A refresh brings back the answers so far and the step (6 Nov 2026).
        let d: BuildDraft | null = null;
        try { d = readDraft(window.localStorage.getItem(draftKey(p.site.siteId, mode)), p.site.siteId); } catch { d = null; }
        if (d) {
          setBusiness({ ...d.business, hours: d.business.hours || blankHours() });
          setServicesText(d.servicesText);
          setAreaInput(d.areaInput);
          if (d.brand) setBrand(d.brand);
          if (d.look) setLook(d.look as LookOption['id']);
          setAccentMode(d.accentMode);
          if (d.ownAccents.length) setOwnAccents(d.ownAccents);
          if (d.pages.length) setPages(d.pages);
          // A free website keeps its free address even when a draft saved before the 8 Dec hotfix says 'buy' (Brandon hit this
          // on IA Game Lab: the free address showed but 'Buy a domain first' still blocked Build).
          if (mode !== 'update' && !p.site.connectedDomain) { setSiteType(isFreeTier(p.site.tier) ? 'static' : d.siteType); setAddress(isFreeTier(p.site.tier) ? { ...d.address, kind: 'free', label: p.address.label, domain: '' } : d.address); }
          // The ARGUS conversation and the shop's products come back too (interview scope).
          if (d.interview) setInterview(d.interview);
          if (d.products) setProducts(d.products);
          if (d.learningOptOut) setLearningOptOut(true);
          setDomainQuery(d.domainQuery);
          setBought(d.bought);
          setStep(d.step);
        }
      }
      setDraftReady(true);
    }).catch((e) => !cancelled && setLoadError((e as Error).message));
    return () => { cancelled = true; };
  }, [api, mode]);

  // Keep the answers so far in this browser, so a refresh does not start over (6 Nov 2026).
  useEffect(() => {
    if (!draftReady || !pre || build) return;
    const t = setTimeout(() => {
      const d: BuildDraft = { v: 1, siteId: pre.site.siteId, savedAt: Date.now(), step, business, servicesText, areaInput, brand, look, accentMode, ownAccents, pages, siteType, address, domainQuery, bought, interview, products, learningOptOut };
      try { window.localStorage.setItem(draftKey(pre.site.siteId, mode), JSON.stringify(d)); } catch { /* storage full or blocked: the answers just are not kept */ }
    }, 400);
    return () => clearTimeout(t);
  }, [draftReady, pre, build, step, business, servicesText, areaInput, brand, look, accentMode, ownAccents, pages, siteType, address, domainQuery, bought, interview, products, learningOptOut, mode]);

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
    // A free website's own address is already its own: nothing to check.
    if (address.kind !== 'free' || !address.label || (pre && isFreeTier(pre.site.tier))) { setFreeCheck(null); return; }
    let cancelled = false;
    const label = address.label;
    const t = setTimeout(() => {
      api.freeAddress(label).then((r) => !cancelled && setFreeCheck({ label, ok: r.available, text: r.problem || `${r.address} is yours.` }))
        .catch((e) => !cancelled && setFreeCheck({ label, ok: false, text: (e as Error).message }));
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [api, address.kind, address.label]);

  const bold = looks.find((l) => l.id === 'bold');
  // The template library's screens: only when the server says the template path is on for this website.
  const tpl = pre?.templatePath?.on === true;
  const accents = look === 'bold' ? (accentMode === 'own' ? ownAccents : bold?.accents || []) : [];
  const serviceCount = servicesFromText(servicesText).length;

  // A website live at its own domain keeps it (the server keeps it too), and Update my whole site keeps its address: no address step.
  const stays = pre?.site.connectedDomain || (mode === 'update' ? pre?.site.domain : '') || '';
  const keepAddress = !!stays;
  // A website that is already built is replaced by the new version (the one there now is kept as a version).
  const replacing = mode === 'update' || !!pre?.site.connectedDomain;
  const state = useMemo(() => ({
    business: { ...business, services: servicesFromText(servicesText), serviceArea: areaFromText(areaInput, business.serviceArea) },
    brand: brand as BuildBrand, look, pages, address, products, update: keepAddress,
    addressOk: (address.kind === 'free' && !!pre && isFreeTier(pre.site.tier) && !!address.label) || (!!freeCheck && freeCheck.ok && freeCheck.label === address.label),
    domainBought: !!bought && bought === address.domain,
  }), [business, servicesText, areaInput, brand, look, pages, address, freeCheck, bought, products, keepAddress, pre]);

  /* ── ARGUS on the side: one call per owner turn; a failure never blocks. ── */
  const ask = async (base: InterviewState, skip = false) => {
    lastSkip.current = skip;
    setArgusBusy(true);
    setArgusFailed(false);
    try {
      const a = cleanAnswer(await api.interview({ business: state.business, pages, messages: base.messages, ...(skip ? { skip: true as const } : {}) }));
      if (!a) throw new Error('not an answer');
      setInterview(applyAnswer(base, a));
      // "you're a retail do you want shop": wanted and on the plan ticks Shop.
      if (a.turn.kind === 'done' && pre && shouldTickShop(a.turn.summary, pre.pages, pre.site.tier)) {
        setPages((ps) => (ps.includes(SHOP_PAGE) ? ps : [...ps, SHOP_PAGE]));
        setProducts((rows) => (rows.length ? rows : [emptyProduct()]));
      }
    } catch {
      setInterview(base);
      setArgusFailed(true);
    } finally {
      setArgusBusy(false);
    }
  };
  const openArgus = () => {
    const p = problemsFor('business', state);
    setProblems(p);
    if (p.length) return;
    setArgusOpen(true);
    if (needsCall(interview)) void ask(interview);
  };
  const answerArgus = (text: string) => {
    const base = withOwnerAnswer(interview, text);
    setInterview(base);
    void ask(base);
  };
  const leaveArgus = () => { setArgusOpen(false); setArgusFailed(false); go('brand'); };

  const go = (to: StepId) => { setProblems([]); setStep(to); window.scrollTo?.(0, 0); };
  const next = (from: StepId, to: StepId) => {
    const p = problemsFor(from, state);
    setProblems(p);
    if (!p.length) go(to);
  };

  const start = async () => {
    const p = [...problemsFor('pages', state), ...problemsFor('address', state)];
    setProblems(p);
    if (p.length || !brand) return;
    setBusy(true);
    try {
      const inputs: StartInputs = { business: { ...state.business, hours: hoursOrNull(state.business.hours) }, brand, look: look as LookOption['id'], accents, pages, siteType, address };
      // What the owner told ARGUS, and the Shop's products (interview scope, 6 Nov 2026).
      const told = interviewForStart(interview);
      if (told) inputs.interview = told;
      if (pages.includes(SHOP_PAGE)) inputs.shop = { products: productsForStart(products) };
      if (mode === 'update') inputs.mode = 'update';
      if (showLearning) inputs.modelLearningOptOut = learningOptOut;
      const r = await api.start(inputs);
      setBuild(r.build);
      if (pre) { try { window.localStorage.removeItem(draftKey(pre.site.siteId, mode)); } catch { /* nothing kept */ } }
    } catch (e) {
      setProblems([(e as Error).message]);
    } finally {
      setBusy(false);
    }
  };

  /* ── Template library screens (MOCKUP_TEMPLATE_LIBRARY_SCREENS 16 Nov 2026) ── */
  const putPhoto = (key: string, pic: { src: string; alt: string; assetId?: string } | null) =>
    setBrand((b) => (b ? { ...b, pictures: { ...(b.pictures || {}), [key]: pic } } : b));
  const uploadPhoto = async (slot: PhotoSlot, file: File) => {
    setPhotoBusy(slot.key); setPhotoMsg(null);
    try {
      const up = await api.photo(await fileAsDataUrl(file), file.name);
      putPhoto(slot.key, { src: up.url, alt: slot.alt, ...(up.assetId ? { assetId: up.assetId } : {}) });
    } catch (e) {
      setPhotoMsg(`${PHOTO_WORDS.failed} ${(e as Error).message}`);
    } finally {
      setPhotoBusy(null);
    }
  };
  // G: Try another style: the same answers, other words and layout; Ready comes back when it is published.
  const restyle = async () => {
    setBusy(true); setProblems([]);
    try {
      const r = await api.restyle();
      setPreviewHtml(null); setLive(false); setLiveSince(null); setPublishError(null);
      setBuild(r.build);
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
        : stays
          // An update keeps a domain that already works: no "new domain" wait (dev click 6 Nov 2026).
          ? `Publishing the new version to ${liveAt}. It usually shows within a minute or two. This preview is your website as built.`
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
    // A website written from the template library: Try another style and what was left out; IA alone sees the IDA Basic check.
    const restylable = tpl && isTemplateBuild(build);
    const leftOut = leftOutLines(build);
    const check = restylable && path === 'consulting' ? staffCheck(build) : null;
    return (
      <section data-testid="build-ready" className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold text-slate-900">Your website is ready</h2>
        <div className="mt-3 max-w-3xl overflow-hidden rounded-lg border border-slate-200">
          <div className="bg-slate-100 px-3 py-1.5 text-xs text-slate-600">{shown}</div>
          {live && where
            ? <LiveFrame src={where} />
            : previewHtml
              ? <iframe title="Your new website" srcDoc={previewHtml} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" className="h-[480px] w-full bg-white" data-testid="build-preview" />
              : <div className="p-6 text-sm text-slate-500">Showing your home page...</div>}
        </div>
        {where && <p className={`mt-2 flex items-center gap-2 text-xs ${live ? 'text-emerald-700' : 'text-slate-600'}`} data-testid="build-live-state">
          {!live && <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" aria-hidden="true" />}
          {liveNote}
        </p>}
        {!!build.result?.standIns?.length && (
          <p className="mt-2 text-xs text-slate-500">{build.result.standIns.length} stand-in picture{build.result.standIns.length === 1 ? ' is' : 's are'} marked; replace {build.result.standIns.length === 1 ? 'it' : 'them'} with your own in Website Studio.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {where && live && <a className={btn} href={where} target="_blank" rel="noreferrer">See it full size</a>}
          {restylable && <button type="button" className={btn} disabled={busy} data-testid="build-restyle" onClick={restyle}>{busy ? RESTYLE_WORDS.busy : RESTYLE_WORDS.button}</button>}
          <button type="button" className={orange} data-testid="build-open-portal" onClick={onOpenPortal}>{openLabel}</button>
          {path === 'consulting' && onSendToClient && (
            <button type="button" className={primary} disabled={!!build.sentToClientAt || busy} onClick={async () => { setBusy(true); try { await onSendToClient(build); const r = await api.sentToClient(build.buildId); setBuild(r.build); } catch (e) { setProblems([(e as Error).message]); } finally { setBusy(false); } }}>
              {build.sentToClientAt ? 'Sent to the client' : 'Send it to the client'}
            </button>
          )}
        </div>
        {restylable && <p className="mt-2 text-xs text-slate-500" data-testid="build-restyle-hint">{RESTYLE_WORDS.hint}</p>}
        {restylable && leftOut.length > 0 && (
          <div className="mt-3 grid max-w-3xl gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950" data-testid="build-left-out">
            <strong>{RESTYLE_WORDS.fullerTitle}</strong>
            <span>{RESTYLE_WORDS.fullerLead}</span>
            <ul className="list-disc pl-5">{leftOut.map((l) => <li key={l}>{l}</li>)}</ul>
            <div><button type="button" className={btn} data-testid="build-add-them" onClick={() => { setBuild(null); go('business'); }}>{RESTYLE_WORDS.addThem}</button></div>
          </div>
        )}
        {check && (
          <div className="mt-3 grid max-w-3xl gap-1 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700" data-testid="build-ida-basic-check">
            <strong className="text-sm">{check.title}</strong>
            {check.failed.length > 0 && <ul className="list-disc pl-5">{check.failed.map((f) => <li key={f}>{f}</li>)}</ul>}
            {check.detail && <span className="text-slate-500">{check.detail}</span>}
          </div>
        )}
        <Problems list={problems} />
      </section>
    );
  }

  /* ── A to E ────────────────────────────────────────────────────────── */
  const stepper = (
    <div className="mb-4 flex flex-wrap gap-1">
      {STEPS.map((s, i) => {
        const idx = STEPS.findIndex((x) => x.id === step);
        return <span key={s.id} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${s.id === step ? 'border-slate-900 bg-slate-900 text-white' : i < idx ? 'border-emerald-600 text-emerald-700' : 'border-slate-300 text-slate-500'}`}>{s.id === 'address' && keepAddress ? 'Check and build' : s.label}</span>;
      })}
    </div>
  );
  const setB = (patch: Partial<BuildBusiness>) => setBusiness((b) => ({ ...b, ...patch }));
  const setBr = (patch: Partial<BuildBrand>) => setBrand((b) => (b ? { ...b, ...patch } : b));
  const fonts = (brand.fontChoices?.length ? brand.fontChoices.map((f) => f.value) : FONT_NAMES);
  const readBackNow = readBack({
    choices: pre.pages, pages, business: { ...state.business, areaText: areaInput }, summary: interview.summary,
    products: pages.includes(SHOP_PAGE) ? productsForStart(products) : [],
  });
  const argusPanel = argusOpen && (
    <ArgusInterviewPanel
      state={interview} busy={argusBusy} failed={argusFailed} seeProHref={seeProHref}
      onAnswer={answerArgus}
      onSkip={() => void ask(interview, true)}
      onRetry={() => void ask(interview, lastSkip.current)}
      onContinueWithout={leaveArgus}
      onChange={() => setInterview(startChange(interview))}
      onLooksRight={leaveArgus}
      onClose={() => { setArgusOpen(false); setArgusFailed(false); }}
    />
  );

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
          <Field title="What you do" sub="Picks the starting pages and words."><input className={input} value={business.industry} onChange={(e) => setB({ industry: e.target.value })} placeholder="What your business does" data-testid="build-industry" /></Field>
          <Field title="Your services (one per line)" sub={serviceCount ? `Each gets its own page under Services (${serviceCount}).` : 'Each gets its own page under Services.'}>
            <textarea className={`${input} min-h-[96px]`} value={servicesText} onChange={(e) => setServicesText(e.target.value)} data-testid="build-services" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="Where you work" sub="Towns or cities, separated by commas."><input className={input} value={areaInput} onChange={(e) => setAreaInput(e.target.value)} placeholder="The towns or areas you serve" /></Field>
            <Field title="Your current website (optional)" sub="We read it for words and pictures to keep."><input className={input} value={business.websiteUrl} onChange={(e) => setB({ websiteUrl: e.target.value })} placeholder="yourbusiness.com" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <Field title="Phone"><input className={input} value={business.phone} onChange={(e) => setB({ phone: e.target.value })} /></Field>
              <label className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={business.showPhone !== false} onChange={(e) => setB({ showPhone: e.target.checked })} data-testid="build-show-phone" />Show my phone number on my website</label>
            </div>
            <div className="grid gap-1">
              <Field title="Email"><input className={input} value={business.email} onChange={(e) => setB({ email: e.target.value })} /></Field>
              <label className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={business.showEmail !== false} onChange={(e) => setB({ showEmail: e.target.checked })} data-testid="build-show-email" />Show my email on my website</label>
              <span className={hint}>Your contact form sends messages to this email.</span>
            </div>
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
              const h = business.hours?.[d.key] || { open: null, close: null, closed: false };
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
          <Field title="What makes you different"><textarea className={input} value={business.differentiators} onChange={(e) => setB({ differentiators: e.target.value })} placeholder="What customers like about you" /></Field>
          <Field title="Your story"><textarea className={input} value={business.description} onChange={(e) => setB({ description: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field title="One line about you (tagline)"><input className={input} value={business.tagline} onChange={(e) => setB({ tagline: e.target.value })} /></Field>
            <Field title="Who your customers are"><input className={input} value={business.targetAudience} onChange={(e) => setB({ targetAudience: e.target.value })} /></Field>
          </div>
          {tpl ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field title="How you sound"><input className={input} value={business.brandVoice} onChange={(e) => setB({ brandVoice: e.target.value })} placeholder="Friendly and plain-spoken" /></Field>
              <Field title={YEAR_WORDS.label} sub={YEAR_WORDS.hint}><input className={input} inputMode="numeric" maxLength={4} value={business.foundedYear || ''} onChange={(e) => setB({ foundedYear: e.target.value.replace(/[^0-9]/g, '').slice(0, 4) })} placeholder={YEAR_WORDS.placeholder} data-testid="build-founded-year" /></Field>
            </div>
          ) : (
            <Field title="How you sound"><input className={input} value={business.brandVoice} onChange={(e) => setB({ brandVoice: e.target.value })} placeholder="Friendly and plain-spoken" /></Field>
          )}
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
          {showLearning && (
            <div className="text-xs text-slate-600" data-testid="build-learning-opt-out">
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-0.5" checked={learningOptOut} onChange={(e) => setLearningOptOut(e.target.checked)} />
                <span><strong>{OPT_OUT_LABEL}</strong>: {IDA_LEARNING_SENTENCE}</span>
              </label>
              <details className="mt-1 pl-6">
                <summary className="cursor-pointer underline">{FULL_DETAILS_LABEL}</summary>
                {FULL_DETAILS.map((x) => <p key={x} className="mt-1">{x}</p>)}
              </details>
            </div>
          )}
          <Problems list={problems} />
          {/* Next opens ARGUS on the side; Looks right (or Continue without questions) goes on to Brand. */}
          <div className="flex justify-end"><button type="button" className={primary} data-testid="build-next" onClick={openArgus}>Next</button></div>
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
            {brand.pictureChoice === 'upload' && !tpl && (
              <input className={input} placeholder="The address of a photo of your work (https://...)" value={brand.pictures?.about?.src || ''} onChange={(e) => setBr({ pictures: { ...(brand.pictures || {}), about: e.target.value ? { src: e.target.value, alt: `${business.name} at work` } : null } })} />
            )}
            {brand.pictureChoice === 'upload' && tpl && (
              <div className="grid gap-2" data-testid="build-photo-slots">
                <span className={hint}>{PHOTO_WORDS.hint}</span>
                {photoSlots(servicesFromText(servicesText), business.name).map((slot) => {
                  const src = photoAt(brand.pictures, slot.key);
                  const typed = brand.pictures?.[slot.key]?.src || '';
                  const uploaded = !!brand.pictures?.[slot.key]?.assetId;
                  return (
                    <div key={slot.key} className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-2 rounded-md border border-slate-200 p-2" data-photo-slot={slot.key}>
                      {src ? <img src={src} alt="" className="h-9 w-11 rounded object-cover" /> : <span className="h-9 w-11 rounded border border-dashed border-slate-300 bg-slate-50" aria-hidden />}
                      <div className="grid gap-1">
                        <span className="text-xs font-semibold text-slate-800">{slot.label}</span>
                        <span className="flex flex-wrap items-center gap-2">
                          <label className={`${btn} cursor-pointer px-2 py-1 text-xs`}>
                            {photoBusy === slot.key ? PHOTO_WORDS.uploading : src ? PHOTO_WORDS.change : PHOTO_WORDS.upload}
                            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={photoBusy !== null} data-testid={`build-photo-${slot.key}`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void uploadPhoto(slot, f); }} />
                          </label>
                          {/* An uploaded photo: Change the photo and Remove. Otherwise its address can be pasted (today's one address field, per place). */}
                          {!uploaded && <input className="min-w-[140px] flex-1 rounded border border-slate-300 px-2 py-1 text-xs" placeholder={PHOTO_WORDS.paste} aria-label={`${slot.label}: photo address`} value={typed} onChange={(e) => putPhoto(slot.key, e.target.value.trim() ? { src: e.target.value.trim(), alt: slot.alt } : null)} />}
                          {typed && <button type="button" className={`${btn} px-2 py-1 text-xs`} onClick={() => putPhoto(slot.key, null)}>{PHOTO_WORDS.remove}</button>}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {photoMsg && <span role="alert" className="text-xs text-rose-700">{photoMsg}</span>}
              </div>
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
              const t = lookPreview(l.id, brand.colors, l.id === 'bold' ? accents : []);
              return (
                <button key={l.id} type="button" data-testid={`build-look-${l.id}`} onClick={() => setLook(l.id)} className={`overflow-hidden rounded-lg border text-left ${look === l.id ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
                  <div className="grid h-28 grid-rows-[auto_1fr] overflow-hidden" style={{ background: t.page.background, color: t.page.color }} data-testid={`build-look-preview-${l.id}`} aria-hidden>
                    <div className="truncate px-2 py-1 text-[11px] font-bold" style={{ background: t.header.background, color: t.header.color, fontFamily: brand.fonts.heading }}>{business.name || 'Your business'}</div>
                    <div className="grid content-center gap-1.5 px-2" style={{ fontFamily: brand.fonts.body }}>
                      {t.bands.length > 0 && <div className="flex h-2 gap-0.5">{t.bands.map((c, i) => <span key={i} className="flex-1 rounded-sm" style={{ background: c }} />)}</div>}
                      <span className="block h-2 w-4/5 rounded-sm" style={{ background: t.headline }} />
                      <span className="flex items-center gap-2">
                        <span className="rounded px-2 py-0.5 text-[10px] font-semibold" data-preview="button" style={{ background: t.button.background, color: t.button.color }}>Call us</span>
                        <span className="text-[10px] font-semibold underline" data-preview="link" style={{ color: t.accent, textDecorationColor: t.accent }}>Learn more</span>
                      </span>
                    </div>
                  </div>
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
            {pre.pages.map((p) => {
              // The Shop is Pro and up: below Pro it shows locked with the upgrade words (what the prefill says).
              const locked = p.id === SHOP_PAGE && pageLocked(p, pre.site.tier);
              return (
                <div key={p.id}>
                  <label className={`flex items-center gap-2 ${locked ? 'text-slate-400' : ''}`}>
                    <input type="checkbox" disabled={p.required || locked} checked={!locked && pages.includes(p.id)} onChange={(e) => {
                      setPages(e.target.checked ? [...pages, p.id] : pages.filter((x) => x !== p.id));
                      if (p.id === SHOP_PAGE && e.target.checked && !products.length) setProducts([emptyProduct()]);
                    }} data-testid={`build-page-${p.id}`} />
                    {p.id === 'services' ? `Services, plus one page for each service (${serviceCount})` : p.id === 'contact' ? `Contact (with a form connected to your ${BRAND.platformName} CRM)` : p.id === SHOP_PAGE ? 'Shop (your products, prices, photos and checkout)' : p.title}
                  </label>
                  {locked && (
                    <p className="ml-6 flex flex-wrap items-center gap-x-2 text-xs text-slate-500" data-testid="build-shop-locked">
                      <Lock className="h-3.5 w-3.5" aria-hidden /><strong className="text-slate-700">{SHOP_PLAN_WORDS}</strong>
                      {upgradeRest(p.upgrade?.text) && <span>{upgradeRest(p.upgrade?.text)}</span>}
                      <a href={seeProHref} target="_blank" rel="noreferrer" className="font-semibold text-slate-900 underline" data-testid="build-shop-see-pro">See Pro</a>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {pages.includes(SHOP_PAGE) && !pageLocked(pre.pages.find((c) => c.id === SHOP_PAGE) || null, pre.site.tier) && (
            <fieldset className="grid gap-2 rounded-md border border-slate-200 p-3 text-sm" data-testid="build-shop-products">
              <legend className="px-1 text-xs font-semibold text-slate-700">Your shop products</legend>
              <p className={hint}>Add what you sell. A few is fine; you can add more in your shop any time. No products yet? Leave this empty: the Shop page is built with a note to add them, never a made-up product.</p>
              {!uploadPicture && <p className={hint}>Photos: paste the address of each photo (https://...). Once you are in your portal you can upload photos in Website, Shop.</p>}
              {products.map((r, i) => {
                const setR = (patch: Partial<ProductRow>) => setProducts(products.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                return (
                  <div key={i} className="grid gap-2 rounded border border-slate-200 p-2 sm:grid-cols-[1fr_120px]" data-product-row={i}>
                    <input className={input} value={r.name} onChange={(e) => setR({ name: e.target.value })} placeholder="Product name" aria-label={`Product ${i + 1} name`} data-testid={`build-product-name-${i}`} />
                    <input className={input} value={r.price} inputMode="decimal" onChange={(e) => setR({ price: e.target.value })} placeholder="Price, like 9.99" aria-label={`Product ${i + 1} price`} data-testid={`build-product-price-${i}`} />
                    <input className={`${input} sm:col-span-2`} value={r.description} onChange={(e) => setR({ description: e.target.value })} placeholder="A short description" aria-label={`Product ${i + 1} description`} data-testid={`build-product-description-${i}`} />
                    <span className="flex flex-wrap items-center gap-2 sm:col-span-2">
                      {r.imageUrl && /^https:\/\//.test(r.imageUrl) && <img src={r.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />}
                      {uploadPicture ? (
                        <label className={`${btn} cursor-pointer`}>
                          {uploading === i ? 'Uploading...' : r.imageUrl ? 'Change the photo' : 'Upload a photo'}
                          <input type="file" accept="image/*" className="sr-only" disabled={uploading !== null} data-testid={`build-product-photo-${i}`} onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploading(i); setUploadMsg(null);
                            try { const up = await uploadPicture(file); setR({ imageUrl: up.url, assetId: up.assetId }); } catch (err) { setUploadMsg(`The photo could not be uploaded: ${(err as Error).message}`); } finally { setUploading(null); }
                          }} />
                        </label>
                      ) : (
                        <input className={`${input} flex-1`} value={r.imageUrl} onChange={(e) => setR({ imageUrl: e.target.value.trim(), assetId: undefined })} placeholder="Photo address (https://...)" aria-label={`Product ${i + 1} photo address`} data-testid={`build-product-photo-${i}`} />
                      )}
                      <button type="button" className={btn} onClick={() => setProducts(products.filter((_, j) => j !== i))}>Remove</button>
                    </span>
                  </div>
                );
              })}
              {uploadMsg && <span role="alert" className="text-xs text-rose-700">{uploadMsg}</span>}
              <button type="button" className={`${btn} justify-self-start`} onClick={() => setProducts([...products, emptyProduct()])} data-testid="build-product-add">+ Add a product</button>
            </fieldset>
          )}
          <p className="text-xs text-slate-500">Your main header and footer are made too (logo, menu, phone, Request a quote button), and show on every page.</p>
          <Problems list={problems} />
          <div className="flex justify-between"><button type="button" className={btn} onClick={() => go('look')}>Back</button><button type="button" className={primary} data-testid="build-next" onClick={() => next('pages', 'address')}>Next</button></div>
        </div>
      )}

      {step === 'address' && (
        <div className="grid max-w-2xl gap-4">
          <h2 className="text-xl font-bold text-slate-900">{keepAddress ? 'Check and build' : 'Website type and address'}</h2>
          {keepAddress && <p className="text-sm text-slate-600" data-testid="build-keeps-address">Your website stays at <strong>{stays}</strong>, as a {siteType === 'wordpress' ? 'WordPress website' : 'fast website'}.</p>}
          {!keepAddress && (<>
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
            {pre && isFreeTier(pre.site.tier) && !keepAddress ? (
              <div className="grid gap-1" data-testid="build-free-address">
                <span>Your free address: <strong>{address.label}.{pre.address.freeDomain}</strong>. It is yours.</span>
                <span className={hint}>Want your own domain instead? It comes with ARION Standard. You can add it any time from Digital Presence &gt; Website.</span>
              </div>
            ) : (<>
            {/* No free address (Brandon, 6 Nov 2026: "we don't want them to be doing a free address. That's not an option we want."): a website goes on a domain the business buys or brings. */}
            <label className="flex items-center gap-2"><input type="radio" checked={address.kind === 'buy'} onChange={() => setAddress({ ...address, kind: 'buy' })} /> Buy a domain</label>
            {address.kind === 'buy' && (
              <div className="ml-6 grid gap-2">
                <span className={hint}>{pre.address.domainRule} The domain is registered to your business (you own it), with privacy protection on.</span>
                <span className="flex gap-2">
                  <input className={input} value={domainQuery} onChange={(e) => setDomainQuery(e.target.value)} placeholder="yourbusiness" />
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
                <input className={`${input} max-w-xs`} value={address.domain} onChange={(e) => setAddress({ ...address, domain: e.target.value.toLowerCase().trim() })} placeholder="yourbusiness.com" />
                <span className={hint}>Your website goes on this domain once its nameservers point to us. We show you how after the build.</span>
              </div>
            )}
            </>)}
          </fieldset>
          <p className="text-xs text-slate-500" data-testid="build-move-site">Moving an existing website? <a className="font-semibold text-blue-700 underline" href={moveSiteHref} data-tour="build-move-site">Bring your current site over</a> instead: we read your WordPress or HTML website and turn every page into Website Studio pages, in Staging, for you to check first.</p>
          </>)}
          {/* Check before we build (mockup tab 5): only what the owner gave; anything not known is left out. */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4" data-testid="build-readback">
            <h3 className="text-base font-bold text-slate-900">Here's the website I'll build</h3>
            <p className="text-xs text-slate-500">Change anything before I start. I only write what's here; anything I don't know is left out, never made up.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 rounded-md border border-slate-200 bg-white p-3">
                <h4 className="text-xs font-semibold text-slate-700">Pages</h4>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm" data-testid="build-readback-pages">{readBackNow.pages.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <div className="min-w-0 rounded-md border border-slate-200 bg-white p-3">
                <h4 className="text-xs font-semibold text-slate-700">What it says about you</h4>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm" data-testid="build-readback-about">{readBackNow.about.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => go('business')} data-testid="build-readback-change">Change something</button>
              {interview.summary && <button type="button" className={btn} onClick={() => { go('business'); setArgusOpen(true); }}>See what IDA learned</button>}
            </div>
          </div>
          {replacing && (
            <p role="note" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="build-replace-note">
              This replaces your website's pages with a new version. The version you have now is kept: you can put it back any time from Versions in Website Studio.
            </p>
          )}
          <Problems list={problems} />
          <div className="flex justify-between"><button type="button" className={btn} onClick={() => go('pages')}>Back</button><button type="button" className={orange} disabled={busy} data-testid="build-start" onClick={start}>{busy ? 'Starting...' : replacing ? 'Build the new version' : 'Build my website'}</button></div>
        </div>
      )}
      {argusPanel}
    </section>
  );
}

export default WebsiteBuildWizard;
