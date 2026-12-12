/**
 * arion/build/BrandStep.tsx — step B of the website builder, "Your brand" (Brandon approved the mockup
 * reviews/MOCKUP_BRAND_STEP_2026-12-08.html on 8 Dec 2026, decisions page B2: "Approved with your picks").
 *
 *   Three starts      I have a brand (upload a logo, set colors and fonts) | We are brand new: decide for me
 *                     (IDA's picks: 3 curated brands, Shuffle as often as they like, no AI call) | Skip for now
 *                     (IDA's first pick, marked "Not picked yet" in Brand kit)
 *   Tabs              IDA's picks (decide only) | Logo | Colors | Fonts | More branding
 *   Logo              Upload my logo | Use my name as a word logo (ALL CAPITALS) | make one here (still locked
 *                     without Media Studio: LogoStep.tsx), and the Brand kit card
 *   Colors            Main, Second, Accent (color box + hex), the "easy to read" check, palettes for the kind of business,
 *                     and (with a Brand kit) Use suggested colors
 *   Fonts             headings or text; Suggested pairs + 6 groups (+ More: the fonts the step had before), each drawn in
 *                     its own font with the lazy fox line or their own words; display fonts greyed out for text
 *   More branding     tagline (the Business Profile's, with ideas from their own words), voice, icon style
 *   Live preview      header, hero (the fonts named), button and icons, updating as they pick; on a phone,
 *                     Edit / Preview switch panes
 *   Brand kit card    under IDA's picks and on the Logo tab, with Not now; "See what is in it" opens the sheet
 *
 * Gate D: today's features all stay (upload logo, make one here, the three colors, both fonts, Use suggested colors,
 * and the pictures choice, which the wizard keeps below the panes).
 */
import { useEffect, useMemo, useState } from 'react';
import type { BuildApi, BuildBrand, BuildBusiness } from './buildApi';
import type { LogoAnswers, LogoChoice } from './logoRules';
import { LogoStep } from './LogoStep';
import {
  type BrandFont, type BrandKitOffer, type BrandPreset, type BrandStart, type FontGroup, type IconStyle,
  FONT_GROUPS, FONT_PAIRS, ICON_STYLES, KIT_WORDS, PANGRAM, PRESET_KINDS, VOICES, COMING_SOON_OFFER, DEFAULT_ICON_STYLE, DEFAULT_VOICE,
  fontStack, fontsForStep, googleFontHref, initials, notPickedYet, onColor, luminance, presetKindFor, presetPatch, presetPool, presetsShown,
  priceWords, readOffer, readableWords, taglineIdeas, validHex, voiceLine, wordLogoText, kitCardState, backFromCheckout,
} from './brandChoices';
import { submitWaitlist } from '../../lib/signupCheckout';
import { KitLogoPicker, KitMinis, kitLogoData, printGuide, useKitLogos } from './BrandKitReady';

export interface BrandStepProps {
  api: BuildApi;
  brand: BuildBrand;
  setBrand: (patch: Partial<BuildBrand>) => void;
  business: BuildBusiness;
  /** The tagline is the Business Profile's ("One line about you"): one tagline, saved back with step A's answers. */
  setTagline: (t: string) => void;
  siteId: string;
  logoAnswers: LogoAnswers | null;
  onLogoAnswers: (a: LogoAnswers) => void;
  /** What the interview learned, in the owner's words (picks IDA's sets; never shown as a fact it did not say). */
  interviewWords?: string;
  /** The address bar of the preview (the free address, else yourbusiness.com). */
  previewAddress: string;
  /** Where "On ARION Standard? It is included" goes. */
  seeProHref: string;
  /** The Brand kit card is for the owner (not IA building for a client). */
  showKit: boolean;
  /** The pictures choice (stand-ins or own photos), kept below the panes. */
  pictures: React.ReactNode;
}

const btn = 'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';
const primary = 'rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50';
const input = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const pill = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-semibold ${on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`;

type Tab = 'picks' | 'logo' | 'colors' | 'fonts' | 'more';

/** One stylesheet link per family, added once to the page (only the Brand step's fonts; a family that fails breaks only itself). */
function useBrandFonts(names: readonly string[]) {
  const key = names.join('|');
  useEffect(() => {
    if (typeof document === 'undefined') return;
    for (const n of names) {
      const href = googleFontHref(n);
      if (!href) continue;
      const id = `ida-brand-font-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      if (document.getElementById(id)) continue;
      const l = document.createElement('link');
      l.id = id; l.rel = 'stylesheet'; l.href = href;
      document.head.appendChild(l);
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The small pictures beside a service, in the chosen style. */
function Icon({ kind, style, color }: { kind: 0 | 1 | 2; style: IconStyle; color: string }) {
  if (style === 'none') return null;
  const fill = style === 'filled' ? color : 'none';
  const inner = style === 'filled' ? onColor(color) : color;
  const a = { fill, stroke: color, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <g filter={style === 'hand' ? 'url(#ida-brand-rough)' : undefined}>
        {kind === 0 && <><circle cx="12" cy="12" r="9" {...a} /><path d="M8 12.5l2.6 2.6L16 9.6" fill="none" stroke={inner} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></>}
        {kind === 1 && <><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" {...a} /></>}
        {kind === 2 && <><rect x="3.5" y="5" width="17" height="12" rx="3" {...a} /><path d="M8 20l3-3" stroke={color} strokeWidth={2} strokeLinecap="round" /><path d="M8 11h8" stroke={inner} strokeWidth={1.8} strokeLinecap="round" /></>}
      </g>
    </svg>
  );
}

/** The free word logo: the name in the heading font, the first word in the accent. */
function WordLogo({ name, head, colors, upper, size = 'text-lg' }: { name: string; head: string; colors: { primary: string; accent: string }; upper: boolean; size?: string }) {
  const text = wordLogoText(name, upper);
  const sp = text.indexOf(' ');
  const a = sp > 0 ? text.slice(0, sp) : text;
  const b = sp > 0 ? text.slice(sp) : '';
  return (
    <span className={`font-bold leading-tight ${size}`} style={{ fontFamily: fontStack(head) }} data-testid="brand-word-logo">
      <span style={{ color: colors.accent }}>{a}</span><span style={{ color: colors.primary }}>{b}</span>
    </span>
  );
}

/** The Brand kit's sample picture logos: generic shapes with the business's initials, in its colors. */
function PictureLogo({ i, name, head, colors, mini = false }: { i: 0 | 1 | 2; name: string; head: string; colors: { primary: string; secondary: string; accent: string }; mini?: boolean }) {
  const ini = initials(name);
  const hf = fontStack(head);
  const label = mini ? null : <text x="60" y="110" textAnchor="middle" fontSize="11" fontFamily={hf} fill={colors.primary}>{wordLogoText(name, true).slice(0, 18)}</text>;
  const vb = mini ? '0 0 120 92' : '0 0 120 120';
  const titles = ['Badge logo', 'Monogram logo', 'Emblem logo'];
  return (
    <svg viewBox={vb} role="img" aria-label={titles[i]} className={mini ? 'h-10 w-12' : 'h-28 w-28'}>
      {i === 0 && <><polygon points="60,6 100,28 100,72 60,94 20,72 20,28" fill={colors.primary} /><polygon points="60,16 91,33 91,67 60,84 29,67 29,33" fill="none" stroke={colors.accent} strokeWidth="3" /><text x="60" y="59" textAnchor="middle" fontSize="24" fontFamily={hf} fill={onColor(colors.primary)}>{ini}</text></>}
      {i === 1 && <><rect x="24" y="10" width="72" height="72" rx="16" fill={colors.accent} /><text x="60" y="56" textAnchor="middle" fontSize="28" fontFamily={hf} fill={onColor(colors.accent)}>{ini}</text></>}
      {i === 2 && <><circle cx="60" cy="46" r="40" fill={colors.secondary} stroke={colors.primary} strokeWidth="5" /><circle cx="60" cy="46" r="26" fill={colors.primary} /><text x="60" y="54" textAnchor="middle" fontSize="20" fontFamily={hf} fill={onColor(colors.primary)}>{ini}</text></>}
      {label}
    </svg>
  );
}

export function BrandStep({ api, brand, setBrand, business, setTagline, siteId, logoAnswers, onLogoAnswers, interviewWords = '', previewAddress, seeProHref, showKit, pictures }: BrandStepProps) {
  // A business with a Brand kit opens on "I have a brand"; a new one chooses.
  const mode: BrandStart | null = brand.start || (brand.hasBrand ? 'have' : null);
  const [tab, setTab] = useState<Tab>(mode === 'decide' ? 'picks' : 'logo');
  const [shuffle, setShuffle] = useState(0);
  const [fontTarget, setFontTarget] = useState<'head' | 'text'>('head');
  const [group, setGroup] = useState<'pairs' | FontGroup>('pairs');
  const [sample, setSample] = useState(PANGRAM);
  const [kitHidden, setKitHidden] = useState(false);
  const [kitOpen, setKitOpen] = useState(false);
  const [kitTab, setKitTab] = useState<'logos' | 'guide'>('logos');
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [offer, setOffer] = useState<BrandKitOffer>(COMING_SOON_OFFER);
  const [kitBusy, setKitBusy] = useState(false);
  const [kitSaid, setKitSaid] = useState<string | null>(null);
  const [lockNote, setLockNote] = useState(false);

  const name = business.name.trim() || 'Your business';
  const colors = { primary: brand.colors.primary || '#1D4ED8', secondary: brand.colors.secondary || '#F8FAFC', accent: brand.colors.accent || brand.colors.primary || '#F59E0B' };
  const head = brand.fonts.heading || 'Inter';
  const text = brand.fonts.body || 'Inter';
  const voice = brand.voice || DEFAULT_VOICE;
  const icons = brand.iconStyle || DEFAULT_ICON_STYLE;
  const upper = brand.wordLogoUpper === true;

  // IDA's sets for this business: its kind and its own words.
  const kind = useMemo(() => presetKindFor({ kind: business.kind, industry: business.industry, description: business.description, services: business.services, extra: interviewWords }),
    [business.kind, business.industry, business.description, business.services, interviewWords]);
  const kindLabel = PRESET_KINDS.find((k) => k.id === kind)?.label || 'any business';
  const pool = useMemo(() => presetPool(kind), [kind]);
  const shown = presetsShown(pool, shuffle);
  const fonts = useMemo(() => fontsForStep(brand.fontChoices, [head, text]), [brand.fontChoices, head, text]);
  const cities = business.serviceArea && typeof business.serviceArea === 'object' ? business.serviceArea.cities || [] : [];
  const ideas = taglineIdeas({ name: business.name, industry: business.industry, services: business.services, cities });

  useBrandFonts(useMemo(() => [...fonts.map((x) => x.name), ...pool.flatMap((x) => [x.head, x.text])].filter((v, i, a) => a.indexOf(v) === i), [fonts, pool]));

  // The Brand kit card's offer: included, bought (being made / ready), for sale, or coming soon (never a button that
  // cannot work). Back from a paid checkout it says "Paid. Your Brand kit is being made." and asks again every few
  // seconds until OLIVER's webhook has reached arion and the kit is ready.
  const [back] = useState(() => (typeof window !== 'undefined' ? backFromCheckout(window.location.search) : null));
  const cardState = kitCardState(offer, back);
  useEffect(() => {
    if (!showKit) return;
    let cancelled = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ask = () => {
      api.brandKit().then((o) => {
        if (cancelled) return;
        const next = readOffer(o);
        setOffer(next);
        const st = kitCardState(next, back);
        if (st === 'paid_making' && tries++ < 60) timer = setTimeout(ask, 3000);
        if ((st === 'ready' || st === 'failed') && back && typeof window !== 'undefined') {
          // The kit is here: the address loses brand_kit=paid, so a reload does not say "Paid" again.
          try { const u = new URL(window.location.href); u.searchParams.delete('brand_kit'); window.history.replaceState(window.history.state, '', u.toString()); } catch { /* the address stays */ }
        }
      }).catch(() => { if (!cancelled) { if (back === 'paid' && tries++ < 60) timer = setTimeout(ask, 3000); else setOffer(COMING_SOON_OFFER); } });
    };
    ask();
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [api, showKit, back]);
  const kitIsTheirs = cardState === 'ready' || cardState === 'included';
  const kitLogos = offer.kit?.logos || [];
  const drawn = useKitLogos(kitLogos, { name, tagline: business.tagline, kind }, { colors, heading: head, body: text }, showKit && kitIsTheirs);
  const [pickedLogo, setPickedLogo] = useState<string | null>(null);
  const inUse = pickedLogo || offer.kit?.pickedLogo || null;
  const useKitLogo = async (d: { id: string; kind: string; svg: string }) => {
    const r = await api.keepKitLogo(kitLogoData(d), `brand-kit-${d.id}.svg`, d.id);
    setBrand({ logoUrl: r.logoUrl });
    setPickedLogo(d.id);
  };
  const guide = () => {
    const logo = drawn?.find((d) => d.id === inUse) || drawn?.[0];
    if (!logo) return;
    const v = VOICES.find((x) => x.id === voice);
    const fams = [head, text].filter((f, i, a) => a.indexOf(f) === i).map((f) => googleFontHref(f)).filter(Boolean);
    printGuide({ name, logoSvg: logo.svg, colors, heading: head, body: text, voiceName: v?.name || 'Friendly', voiceLine: voiceLine(voice, business.name, business.industry), tagline: business.tagline, fontHrefs: fams as string[] });
  };

  /** Every change to where they started or IDA's pick keeps "Not picked yet" right. */
  const choose = (patch: Partial<BuildBrand>) => {
    const next = { start: brand.start, presetId: brand.presetId, ...patch };
    setBrand({ ...patch, notPickedYet: notPickedYet(next) });
  };
  const applyPreset = (pr: BrandPreset, picked: boolean, start: BrandStart) => {
    choose({ ...presetPatch(pr), start, presetId: picked ? pr.id : null });
  };
  const startWith = (m: BrandStart) => {
    if (m === 'decide') { setTab('picks'); if (!brand.presetId) applyPreset(shown[0], false, 'decide'); else choose({ start: 'decide' }); return; }
    if (m === 'have') { setTab('logo'); choose({ start: 'have', presetId: null }); return; }
    // Skip for now: IDA's first pick (decision 8), the business name as the logo.
    applyPreset(pool[0], false, 'skip');
  };
  const doShuffle = () => {
    const n = shuffle + 1;
    setShuffle(n);
    if (!brand.presetId) applyPreset(presetsShown(pool, n)[0], false, 'decide');
  };

  const buy = async () => {
    setKitBusy(true); setKitSaid(null);
    try {
      const r = await api.brandKitCheckout();
      if (r.checkoutUrl) window.location.assign(r.checkoutUrl);
      else setKitSaid('The checkout did not open, so nothing was charged. Try again in a minute.');
    } catch (e) {
      setKitSaid((e as Error).message || 'The checkout did not open, so nothing was charged. Try again in a minute.');
    } finally { setKitBusy(false); }
  };
  const tellMe = async () => {
    const email = business.email.trim();
    if (!email) { setKitSaid(KIT_WORDS.noEmail); return; }
    setKitBusy(true); setKitSaid(null);
    try {
      await submitWaitlist({ product: 'my_brand', email, company: business.name.trim() || undefined, note: 'Brand kit (picture logos and brand guide), asked from the website Brand step', source_url: typeof window !== 'undefined' ? window.location.href : undefined });
      setKitSaid(KIT_WORDS.told);
    } catch (e) {
      setKitSaid((e as Error).message || 'We could not save that just now. Try again in a minute.');
    } finally { setKitBusy(false); }
  };

  /* ── The Brand kit card (decision 4: under IDA's picks and on the Logo tab, with Not now) ── */
  const openKit = () => { setKitTab('logos'); setKitOpen(true); };
  const kitCard = !showKit ? null : cardState === 'paid_making' ? (
    <div className="grid gap-1 rounded-lg border border-emerald-300 bg-emerald-50 p-3" data-testid="brand-kit-card" data-state="paid_making">
      <p role="status" className="text-sm font-semibold text-emerald-900" data-testid="brand-kit-paid-making">{KIT_WORDS.paidMaking}</p>
      <p className="text-xs text-emerald-900">{KIT_WORDS.paidMakingNote}</p>
    </div>
  ) : cardState === 'failed' ? (
    <div className="grid gap-1 rounded-lg border border-red-300 bg-red-50 p-3" data-testid="brand-kit-card" data-state="failed">
      <p role="status" className="text-sm text-red-900" data-testid="brand-kit-failed">{KIT_WORDS.failed}</p>
    </div>
  ) : kitIsTheirs ? (
    <div className="grid gap-2 rounded-lg border border-emerald-300 bg-emerald-50/60 p-3" data-testid="brand-kit-card" data-state={cardState}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm"><span className="mr-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">{cardState === 'ready' ? KIT_WORDS.bought : 'Included'}</span><strong data-testid="brand-kit-ready-title">{cardState === 'ready' ? KIT_WORDS.readyTitle : KIT_WORDS.includedTitle}</strong></span>
      </div>
      <div className="flex items-start gap-3">
        <KitMinis drawn={drawn} />
        <p className="text-xs text-slate-700">{KIT_WORDS.readyLine}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={primary} data-testid="brand-kit-open" onClick={openKit}>{KIT_WORDS.open}</button>
      </div>
    </div>
  ) : kitHidden ? (
    <p className="text-xs text-slate-500" data-testid="brand-kit-hidden">{KIT_WORDS.hidden} <button type="button" className="font-semibold text-blue-700 underline" onClick={() => setKitHidden(false)}>{KIT_WORDS.showAgain}</button></p>
  ) : (
    <div className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50/60 p-3" data-testid="brand-kit-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm"><span className="mr-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">{KIT_WORDS.tag}</span><strong>{KIT_WORDS.title}</strong></span>
        <span className="text-xs font-semibold text-slate-700">{offer.state === 'included' ? 'Brand kit, included with your plan' : `Brand kit${offer.priceCents !== null ? `, ${priceWords(offer.priceCents)} once` : ''}`}</span>
      </div>
      <div className="flex items-start gap-3">
        <div className="flex flex-none gap-1" aria-hidden="true">{([0, 1, 2] as const).map((i) => <PictureLogo key={i} i={i} mini name={name} head={head} colors={colors} />)}</div>
        <ul className="list-disc pl-4 text-xs text-slate-700">{KIT_WORDS.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={primary} data-testid="brand-kit-see" onClick={() => { setKitTab('logos'); setKitOpen(true); }}>{KIT_WORDS.see}</button>
        <button type="button" className={btn} data-testid="brand-kit-not-now" onClick={() => setKitHidden(true)}>{KIT_WORDS.notNow}</button>
        <span className="text-xs text-slate-500">{KIT_WORDS.enough}</span>
      </div>
      {back === 'cancelled' && <p role="status" className="text-xs text-slate-700" data-testid="brand-kit-cancelled">{KIT_WORDS.cancelled}</p>}
    </div>
  );

  const kitSheet = kitOpen && (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) setKitOpen(false); }} onKeyDown={(e) => { if (e.key === 'Escape') setKitOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="brand-kit-title" className="grid max-h-[90vh] w-full max-w-lg gap-3 overflow-y-auto rounded-t-xl bg-white p-4 sm:rounded-xl" data-testid="brand-kit-sheet">
        <div className="flex items-center justify-between gap-2">
          <h3 id="brand-kit-title" className="text-base font-bold text-slate-900">{kitIsTheirs ? KIT_WORDS.sheetReadyTitle : KIT_WORDS.sheetTitle}</h3>
          <button type="button" className={btn} autoFocus data-testid="brand-kit-close" onClick={() => setKitOpen(false)}>Close</button>
        </div>
        <p className="text-xs text-slate-500">{kitIsTheirs ? KIT_WORDS.sheetReadyLead : KIT_WORDS.sheetLead}</p>
        <div role="tablist" aria-label="Brand kit" className="flex gap-1">
          {(['logos', 'guide'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={kitTab === k} className={pill(kitTab === k)} onClick={() => setKitTab(k)}>{k === 'logos' ? KIT_WORDS.tabLogos : KIT_WORDS.tabGuide}</button>
          ))}
        </div>
        {kitTab === 'logos' && kitIsTheirs ? (
          <KitLogoPicker drawn={drawn} pickedLogo={inUse} onUse={useKitLogo} />
        ) : kitTab === 'logos' ? (
          <div className="grid gap-2">
            <div className="grid grid-cols-3 gap-2">{([0, 1, 2] as const).map((i) => <figure key={i} className="grid justify-items-center rounded-md border border-slate-200 p-2"><PictureLogo i={i} name={name} head={head} colors={colors} /><figcaption className="text-[11px] text-slate-500">{['Badge', 'Monogram', 'Emblem'][i]}</figcaption></figure>)}</div>
            <p className="text-xs text-slate-500">{KIT_WORDS.samples}</p>
          </div>
        ) : (
          <div className="grid gap-3 rounded-md border border-slate-200 p-3 text-xs text-slate-700" data-testid="brand-kit-guide">
            <div className="flex items-center justify-between gap-2">{kitIsTheirs && drawn?.length ? <img src={kitLogoData(drawn.find((d) => d.id === inUse) || drawn[0])} alt="Your logo" className="h-16 w-16 object-contain" data-testid="brand-kit-guide-logo" /> : <WordLogo name={name} head={head} colors={colors} upper={upper} />}<span className="text-[11px] text-slate-500">Brand guide, 1 page, PDF</span></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><strong className="block text-slate-900">Logo</strong>Use on light backgrounds. Keep space around it. Never stretch it.</div>
              <div><strong className="block text-slate-900">Colors</strong><span className="mt-1 flex gap-2">{(['primary', 'secondary', 'accent'] as const).map((k) => <span key={k} className="grid gap-0.5"><i className="inline-block h-5 w-8 rounded border border-slate-200" style={{ background: colors[k] }} />{colors[k]}</span>)}</span></div>
              <div><strong className="block text-slate-900">Fonts</strong><span className="block text-base" style={{ fontFamily: fontStack(head) }}>{head}</span><span style={{ fontFamily: fontStack(text) }}>{text}: {PANGRAM}</span></div>
              <div><strong className="block text-slate-900">Voice: {VOICES.find((v) => v.id === voice)?.name}</strong>{voiceLine(voice, business.name, business.industry)}<span className="block text-slate-500">Tagline: {business.tagline || 'not set yet'}</span></div>
            </div>
          </div>
        )}
        {kitIsTheirs ? (
          kitTab === 'guide' && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={primary} disabled={!drawn} data-testid="brand-kit-guide-pdf" onClick={guide}>{KIT_WORDS.guidePdf}</button>
              <span className="text-xs text-slate-500">{inUse ? 'With the logo you picked.' : 'With your first logo until you pick one.'}</span>
            </div>
          )
        ) : (
        <div className="grid gap-2 rounded-md bg-slate-50 p-3 text-sm">
          <strong>Brand kit{offer.state === 'included' ? ', included with your plan' : offer.priceCents !== null ? `, ${priceWords(offer.priceCents)} once` : ''}</strong>
          <span className="text-xs text-slate-600">{offer.state === 'included' ? KIT_WORDS.included : KIT_WORDS.body}</span>
          {offer.state === 'for_sale' && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={primary} disabled={kitBusy} data-testid="brand-kit-buy" onClick={() => void buy()}>{kitBusy ? 'Opening checkout...' : `Add Brand kit${offer.priceCents !== null ? `, ${priceWords(offer.priceCents)}` : ''}`}</button>
              <span className="text-xs text-slate-500">{KIT_WORDS.carriesOn}</span>
            </div>
          )}
          {offer.state === 'coming_soon' && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={primary} disabled data-testid="brand-kit-coming-soon">{KIT_WORDS.comingSoon}</button>
              <button type="button" className={btn} disabled={kitBusy} data-testid="brand-kit-tell-me" onClick={() => void tellMe()}>{KIT_WORDS.tellMe}</button>
            </div>
          )}
          {offer.state !== 'included' && <a className="text-xs font-semibold text-blue-700 underline" href={seeProHref} target="_blank" rel="noreferrer" data-testid="brand-kit-plans">{KIT_WORDS.plans}</a>}
          {kitSaid && <p role="status" className="text-xs text-slate-700">{kitSaid}</p>}
        </div>
        )}
      </div>
    </div>
  );

  /* ── Panes ── */
  const paneIntro = (
    <div className="grid gap-1 rounded-lg border border-slate-200 p-4" data-testid="brand-pane-intro">
      <h3 className="text-sm font-bold text-slate-900">Choose where you are starting from</h3>
      <p className="text-xs text-slate-500">Pick one of the three above. Everything you choose stays editable here and later in Brand kit.</p>
      <p className="text-xs text-slate-500">The preview shows a starter look for {kindLabel} until you choose.</p>
    </div>
  );

  const paneSkip = (
    <div className="grid gap-2 rounded-lg border border-slate-200 p-4" data-testid="brand-pane-skip">
      <h3 className="text-sm font-bold text-slate-900">Skipped for now</h3>
      <p className="text-sm text-slate-700">Your site uses IDA's first pick of colors and fonts for {kindLabel}, and your business name as the logo.</p>
      <p className="text-xs text-slate-500">In Brand kit it is marked "Not picked yet". Change it any time in Brand kit.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} data-testid="brand-skip-decide" onClick={() => startWith('decide')}>Let IDA decide instead</button>
        <button type="button" className={btn} data-testid="brand-skip-have" onClick={() => startWith('have')}>I have a brand after all</button>
      </div>
    </div>
  );

  const told = [business.name.trim(), business.industry.trim(), business.targetAudience.trim() && `customers are ${business.targetAudience.trim()}`].filter(Boolean);
  const panePicks = (
    <div className="grid gap-3" data-testid="brand-pane-picks">
      {told.length > 0 && <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600"><strong>From your interview:</strong> {told.join(' · ')}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">IDA made 3 brands for you</h3>
        <button type="button" className={btn} data-testid="brand-shuffle" onClick={doShuffle}>Shuffle: 3 more</button>
      </div>
      {brand.presetId && <p role="status" className="rounded-md bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800" data-testid="brand-picked-note">Picked: {pool.find((x) => x.id === brand.presetId)?.name || 'your brand'}. Change anything in Logo, Colors, Fonts or More branding.</p>}
      <div className="grid gap-3 lg:grid-cols-3">
        {shown.map((o) => {
          const on = brand.presetId === o.id;
          return (
            <div key={o.id} className={`grid content-start gap-2 overflow-hidden rounded-lg border ${on ? 'border-2 border-slate-900' : 'border-slate-200'}`} data-testid="brand-option">
              <div className="px-3 py-3" style={{ background: luminance(o.colors.secondary) > 0.5 ? o.colors.secondary : '#FFFFFF' }}>
                <WordLogo name={name} head={o.head} colors={o.colors} upper={!!o.upper} size="text-base" />
              </div>
              <div className="grid gap-2 px-3 pb-3">
                <div><strong className="text-sm">{o.name}</strong><p className="text-xs text-slate-500">{o.why}</p></div>
                <div className="flex items-center gap-1" aria-label="Colors">{(['primary', 'secondary', 'accent'] as const).map((k) => <i key={k} title={`${k === 'primary' ? 'Main' : k === 'secondary' ? 'Second' : 'Accent'} ${o.colors[k]}`} className="inline-block h-5 w-5 rounded-full border border-slate-200" style={{ background: o.colors[k] }} />)}<span className="ml-1 text-[11px] text-slate-500">Main, second, accent</span></div>
                <div className="grid"><span className="text-[11px] font-semibold text-slate-500">Headings: {o.head}</span><span className="text-base leading-tight" style={{ fontFamily: fontStack(o.head) }}>{PANGRAM}</span></div>
                <div className="grid"><span className="text-[11px] font-semibold text-slate-500">Text: {o.text}</span><span className="text-sm" style={{ fontFamily: fontStack(o.text) }}>{PANGRAM}</span></div>
                <button type="button" className={on ? btn : primary} data-testid="brand-use-option" onClick={() => applyPreset(o, true, 'decide')}>{on ? 'Picked' : 'Use this one'}</button>
              </div>
            </div>
          );
        })}
      </div>
      {kitCard}
    </div>
  );

  const wordCard = (
    <div className="grid gap-2 rounded-lg border border-slate-200 p-3" data-testid="brand-word-card">
      <span className="text-[11px] font-bold uppercase text-slate-500">Your word logo</span>
      <div className="rounded-md px-2 py-2" style={{ background: luminance(colors.secondary) > 0.5 ? colors.secondary : '#FFFFFF' }}><WordLogo name={name} head={head} colors={colors} upper={upper} /></div>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={upper} data-testid="brand-word-upper" onChange={(e) => setBrand({ wordLogoUpper: e.target.checked })} /> ALL CAPITALS</label>
    </div>
  );

  const paneLogo = (
    <div className="grid gap-3" data-testid="brand-pane-logo">
      <LogoStep api={api} brand={brand} setBrand={setBrand} businessName={business.name} siteId={siteId}
        answers={logoAnswers} onAnswers={onLogoAnswers} initialChoice={mode === 'have' ? 'upload' : 'word'} wordLogo={wordCard}
        onChoice={(c: LogoChoice) => { if (c !== 'make') setLockNote(false); }} onLocked={() => setLockNote(true)} />
      {lockNote && showKit && !kitHidden && <p role="status" className="rounded-md bg-amber-50 px-3 py-1.5 text-xs text-amber-900" data-testid="brand-lock-note">Making a picture logo here comes with a plan that has Media Studio. On the free plan, the Brand kit below gives you 3 picture logos.</p>}
      {kitCard}
    </div>
  );

  const readable = readableWords(colors);
  const paneColors = (
    <div className="grid gap-3" data-testid="brand-pane-colors">
      <div className="grid gap-3 sm:grid-cols-3">
        {(['primary', 'secondary', 'accent'] as const).map((k) => (
          <label key={k} className="grid gap-1 text-xs font-semibold text-slate-700">
            {k === 'primary' ? 'Main color' : k === 'secondary' ? 'Second color' : 'Accent color'}
            <span className="flex gap-2">
              <input type="color" className="h-9 w-12 rounded border border-slate-300" value={validHex(brand.colors[k]) ? (brand.colors[k] as string) : '#ffffff'} onChange={(e) => setBrand({ colors: { ...brand.colors, [k]: e.target.value.toUpperCase() } })} data-testid={`build-color-${k}`} aria-label={`${k === 'primary' ? 'Main' : k === 'secondary' ? 'Second' : 'Accent'} color picker`} />
              <input className={input} value={brand.colors[k] || ''} onChange={(e) => setBrand({ colors: { ...brand.colors, [k]: e.target.value.trim() || null } as BuildBrand['colors'] })} aria-label={`${k === 'primary' ? 'Main' : k === 'secondary' ? 'Second' : 'Accent'} color code`} />
            </span>
            <span className="text-[11px] font-normal text-slate-500">{k === 'primary' ? 'Big areas: the top of your homepage.' : k === 'secondary' ? 'Your header and soft backgrounds.' : 'Buttons and links.'}</span>
          </label>
        ))}
      </div>
      <p role="status" className={`rounded-md px-3 py-1.5 text-xs ${readable.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`} data-testid="brand-readable">{readable.text}</p>
      {brand.hasBrand && <button type="button" className={`${btn} justify-self-start`} onClick={() => setBrand({ colors: { ...brand.suggested.colors }, fonts: { ...brand.suggested.fonts } })}>Use suggested colors for {brand.suggested.because}</button>}
      <div className="grid gap-1">
        <span className="text-[11px] font-bold uppercase text-slate-500">Palettes for {kindLabel}</span>
        <div className="flex flex-wrap gap-2">
          {pool.slice(0, 6).map((o) => (
            <button key={o.id} type="button" className={`${btn} flex items-center gap-2 text-xs`} data-testid="brand-palette" onClick={() => setBrand({ colors: { ...o.colors } })}>
              <span className="flex">{(['primary', 'secondary', 'accent'] as const).map((k) => <i key={k} className="inline-block h-4 w-4 border border-white" style={{ background: o.colors[k] }} />)}</span>{o.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const current = fontTarget === 'head' ? head : text;
  const fontRow = (fo: BrandFont) => {
    const disabled = fontTarget === 'text' && !!fo.headingsOnly;
    const on = current === fo.name;
    return (
      <button key={fo.name} type="button" data-font={fo.name} aria-pressed={on} disabled={disabled}
        onClick={() => setBrand({ fonts: fontTarget === 'head' ? { ...brand.fonts, heading: fo.name } : { ...brand.fonts, body: fo.name } })}
        className={`grid gap-1 rounded-md border p-2 text-left ${on ? 'border-2 border-slate-900' : 'border-slate-200'} ${disabled ? 'cursor-not-allowed opacity-40' : 'hover:bg-slate-50'}`}>
        <span className="flex flex-wrap items-center gap-1 text-xs">
          <b>{fo.name}</b>
          {!fo.inStudio && fo.group !== 'more' && <span className="rounded bg-blue-50 px-1.5 text-[10px] font-bold text-blue-700">New</span>}
          {fo.headingsOnly && <span className="rounded bg-slate-100 px-1.5 text-[10px] font-bold text-slate-600">Headings only</span>}
          {on && <span className="rounded bg-emerald-50 px-1.5 text-[10px] font-bold text-emerald-700">Your {fontTarget === 'head' ? 'heading' : 'text'} font</span>}
        </span>
        <span className="truncate text-lg leading-snug" style={{ fontFamily: fontStack(fo.name) }}>{sample || PANGRAM}</span>
      </button>
    );
  };
  const paneFonts = (
    <div className="grid gap-3" data-testid="brand-pane-fonts">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Which font are you picking">
        {(['head', 'text'] as const).map((t) => (
          <button key={t} type="button" aria-pressed={fontTarget === t} data-testid={t === 'head' ? 'build-font-heading' : 'build-font-body'} onClick={() => setFontTarget(t)}
            className={`grid gap-0.5 rounded-md border p-2 text-left ${fontTarget === t ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
            <span className="text-[11px] text-slate-500">{t === 'head' ? 'Picking for headings' : 'Picking for text'}</span>
            <span className="text-base" style={{ fontFamily: fontStack(t === 'head' ? head : text) }}>{t === 'head' ? head : text}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Font groups">
        {FONT_GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} className={pill(group === g.id)} onClick={() => setGroup(g.id)}>{g.label}</button>)}
      </div>
      <label className="grid gap-1 text-xs font-semibold text-slate-700">Sample words
        <input className={input} value={sample} maxLength={80} data-testid="brand-sample" onChange={(e) => setSample(e.target.value)} placeholder={PANGRAM} />
      </label>
      {group === 'pairs' ? (
        <div className="grid gap-2">
          <p className="text-xs text-slate-500">Heading and text fonts that go together. One tap sets both.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {FONT_PAIRS.map((pr) => {
              const on = head === pr.head && text === pr.text;
              return (
                <div key={pr.name} className={`grid gap-1 rounded-md border p-2 ${on ? 'border-2 border-slate-900' : 'border-slate-200'}`} data-testid="brand-pair">
                  <span className="text-[11px] text-slate-500">{pr.name}: {pr.head} + {pr.text}</span>
                  <span className="truncate text-lg" style={{ fontFamily: fontStack(pr.head) }}>{name}</span>
                  <span className="truncate text-sm" style={{ fontFamily: fontStack(pr.text) }}>{sample || PANGRAM}</span>
                  <button type="button" className={`${on ? btn : primary} justify-self-start`} onClick={() => setBrand({ fonts: { heading: pr.head, body: pr.text } })}>{on ? 'Using this pair' : 'Use this pair'}</button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid gap-2">
          <div className="grid gap-2 sm:grid-cols-2">{fonts.filter((x) => x.group === group).map(fontRow)}</div>
          {fontTarget === 'text' && <p className="text-xs text-slate-500">Fonts marked Headings only are greyed out for text: they are hard to read in long paragraphs.</p>}
        </div>
      )}
    </div>
  );

  const paneMore = (
    <div className="grid gap-3" data-testid="brand-pane-more">
      <label className="grid gap-1 text-xs font-semibold text-slate-700">Tagline
        <input className={input} value={business.tagline} maxLength={70} data-testid="brand-tagline" onChange={(e) => setTagline(e.target.value)} placeholder="One line about your business" />
        <span className="text-[11px] font-normal text-slate-500">The same line as "One line about you" on the first step.</span>
      </label>
      {ideas.length > 0 && (
        <div className="flex flex-wrap items-center gap-1"><span className="text-xs text-slate-500">From your answers:</span>
          {ideas.map((t) => <button key={t} type="button" className={`${btn} text-xs`} onClick={() => setTagline(t)}>{t}</button>)}
        </div>
      )}
      <div><span className="text-[11px] font-bold uppercase text-slate-500">Brand voice</span><p className="text-xs text-slate-500">How your site, emails and posts sound when IDA writes them.</p></div>
      <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Brand voice">
        {VOICES.map((v) => (
          <button key={v.id} type="button" aria-pressed={voice === v.id} data-testid={`brand-voice-${v.id}`} onClick={() => setBrand({ voice: v.id })}
            className={`grid gap-1 rounded-md border p-2 text-left text-xs ${voice === v.id ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
            <strong className="text-sm">{v.name}</strong><em className="text-slate-600">"{voiceLine(v.id, business.name, business.industry)}"</em>
          </button>
        ))}
      </div>
      <div><span className="text-[11px] font-bold uppercase text-slate-500">Icon style (optional)</span><p className="text-xs text-slate-500">For the small pictures beside your services.</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Icon style">
        {ICON_STYLES.map((s) => (
          <button key={s.id} type="button" aria-pressed={icons === s.id} data-testid={`brand-icons-${s.id}`} onClick={() => setBrand({ iconStyle: s.id })}
            className={`grid justify-items-center gap-1 rounded-md border p-2 text-xs ${icons === s.id ? 'border-2 border-slate-900' : 'border-slate-200'}`}>
            <span className="flex h-6 gap-1 text-slate-600">{s.id === 'none' ? <span className="text-[11px] text-slate-500">No icons</span> : ([0, 1, 2] as const).map((k) => <Icon key={k} kind={k} style={s.id} color="#5A6478" />)}</span>{s.name}
          </button>
        ))}
      </div>
    </div>
  );

  /* ── Live preview ── */
  const heroFg = onColor(colors.primary), headFg = onColor(colors.secondary), btnFg = onColor(colors.accent);
  const services = business.services.length ? business.services.slice(0, 3) : ['Your first service', 'Your second service', 'Your third service'];
  const previewNote = !mode ? 'Starter look until you choose' : mode === 'decide' && !brand.presetId ? "Showing IDA's first option" : mode === 'skip' ? 'Starter look' : '';
  const preview = (
    <div className="grid gap-1" data-testid="brand-preview">
      <div className="flex items-center justify-between text-xs"><strong className="text-slate-700">Your site, live preview</strong><span className="text-slate-500" data-testid="brand-preview-note">{previewNote}</span></div>
      <svg width="0" height="0" className="absolute" aria-hidden="true"><filter id="ida-brand-rough"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" /></filter></svg>
      <div className="overflow-hidden rounded-lg border border-slate-200 shadow-sm">
        <div className="flex items-center gap-1 bg-slate-100 px-2 py-1 text-[10px] text-slate-500"><i className="h-2 w-2 rounded-full bg-slate-300" /><i className="h-2 w-2 rounded-full bg-slate-300" /><i className="h-2 w-2 rounded-full bg-slate-300" /><span className="ml-2 truncate">{previewAddress}</span></div>
        <div className="flex items-center justify-between gap-2 px-3 py-2" style={{ background: colors.secondary, color: headFg, fontFamily: fontStack(text) }}>
          {brand.logoUrl
            ? <img src={brand.logoUrl} alt={`${name} logo`} className="max-h-8 max-w-[140px] object-contain" />
            : <span className="rounded px-1" style={{ background: luminance(colors.secondary) > 0.5 ? 'transparent' : '#FFFFFF' }}><WordLogo name={name} head={head} colors={colors} upper={upper} size="text-sm" /></span>}
          <nav className="hidden gap-2 text-[10px] sm:flex"><span>Services</span><span>About</span><span>Contact</span></nav>
        </div>
        <div className="grid gap-1.5 px-3 py-4" style={{ background: colors.primary, color: heroFg }}>
          <h4 className="text-lg font-bold leading-tight" style={{ fontFamily: fontStack(head) }}>{business.tagline || 'Your tagline goes here'}</h4>
          <p className="text-xs opacity-90" style={{ fontFamily: fontStack(text) }}>{voiceLine(voice, business.name, business.industry)}</p>
          {/* The fonts in use, named (the mockup's fix, 8 Dec 2026): the heading font's name is drawn in it. */}
          <p className="text-[11px] opacity-85" data-preview-fonts style={{ fontFamily: fontStack(text) }}>Headings: <span style={{ fontFamily: fontStack(head) }}>{head}</span> · Text: {text}</p>
          <span className="mt-1 inline-block justify-self-start rounded px-3 py-1 text-xs font-semibold" style={{ background: colors.accent, color: btnFg, fontFamily: fontStack(text) }}>See our services</span>
        </div>
        {icons !== 'none' && (
          <div className="grid grid-cols-3 gap-2 bg-white px-3 py-3 text-[11px] text-slate-700" style={{ fontFamily: fontStack(text) }}>
            {services.map((s, i) => <div key={s} className="grid justify-items-center gap-1 text-center"><Icon kind={(i % 3) as 0 | 1 | 2} style={icons} color={colors.primary} /><span className="line-clamp-2">{s}</span></div>)}
          </div>
        )}
      </div>
    </div>
  );

  const tabs: { id: Tab; label: string }[] = [
    ...(mode === 'decide' ? [{ id: 'picks' as Tab, label: "IDA's picks" }] : []),
    { id: 'logo', label: 'Logo' }, { id: 'colors', label: 'Colors' }, { id: 'fonts', label: 'Fonts' }, { id: 'more', label: 'More branding' },
  ];
  const activeTab: Tab = tabs.some((t) => t.id === tab) ? tab : tabs[0].id;
  const body = activeTab === 'picks' ? panePicks : activeTab === 'logo' ? paneLogo : activeTab === 'colors' ? paneColors : activeTab === 'fonts' ? paneFonts : paneMore;

  const starts: { id: BrandStart; title: string; sub: string; tag?: string }[] = [
    { id: 'have', title: 'I have a brand', sub: 'Upload your logo, then set your colors and fonts.' },
    { id: 'decide', title: 'We are brand new: decide for me', sub: 'IDA makes colors, fonts and a word logo from your interview. You choose from 3.', tag: 'IDA picks' },
    { id: 'skip', title: 'Skip for now', sub: 'Starter colors and your name as the logo. Change it later in Brand kit.' },
  ];

  return (
    <div className="grid gap-3" data-testid="build-brand-step">
      <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Where you are starting from">
        {starts.map((s) => (
          <button key={s.id} type="button" aria-pressed={mode === s.id} data-testid={`brand-start-${s.id}`} onClick={() => startWith(s.id)}
            className={`grid content-start gap-1 rounded-lg p-3 text-left ${mode === s.id ? 'border-2 border-slate-900 bg-slate-50' : 'border border-slate-200 hover:bg-slate-50'}`}>
            {s.tag && <span className="justify-self-start rounded bg-violet-50 px-1.5 text-[10px] font-bold text-violet-700">{s.tag}</span>}
            <strong className="text-sm text-slate-900">{s.title}</strong>
            <span className="text-xs text-slate-500">{s.sub}</span>
          </button>
        ))}
      </div>
      {/* On a phone: Edit and Preview switch panes; side by side from a tablet up. */}
      <div className="flex gap-1 md:hidden" role="group" aria-label="Edit or preview">
        <button type="button" aria-pressed={view === 'edit'} className={pill(view === 'edit')} data-testid="brand-view-edit" onClick={() => setView('edit')}>Edit</button>
        <button type="button" aria-pressed={view === 'preview'} className={pill(view === 'preview')} data-testid="brand-view-preview" onClick={() => setView('preview')}>Preview my site</button>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
        <div className={view === 'preview' ? 'hidden md:block' : ''} data-testid="brand-edit">
          {!mode ? paneIntro : mode === 'skip' ? paneSkip : (
            <div className="grid gap-3 rounded-lg border border-slate-200 p-3">
              <div role="tablist" aria-label="Your brand" className="flex flex-wrap gap-1">
                {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={activeTab === t.id} data-testid={`brand-tab-${t.id}`} className={pill(activeTab === t.id)} onClick={() => setTab(t.id)}>{t.label}</button>)}
              </div>
              {body}
            </div>
          )}
        </div>
        <div className={`${view === 'edit' ? 'hidden md:block' : ''} md:sticky md:top-4 md:self-start`}>{preview}</div>
      </div>
      {pictures}
      {kitSheet}
    </div>
  );
}

export default BrandStep;
