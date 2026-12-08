/**
 * arion/build/LogoStep.tsx — setup step B, "Your logo" (Brandon's approved
 * mockup, 6 Nov 2026: "pass, show it locked with the upgrade link"). It
 * replaces the logo web-address box with three choices:
 *
 *   Upload my logo            the file goes to the Media Library and becomes the
 *                             business logo in the Brand kit (arion-api POST
 *                             /logo); a preview on light and dark, and "Use my
 *                             logo's colors" fills this step's colors.
 *   I don't have one:         Media Studio's own logo editor and starters
 *   make one here             (Monogram, Wordmark, Emblem, Badge, Mark beside
 *                             the name, Blank) inside setup, in the business's
 *                             name, colors and fonts, with Ask ARGUS. "Use this
 *                             logo" keeps it the same way and comes back here:
 *                             "Your logo is set" + Change it.
 *                             Without Creative Studio (Lite, Standard) it shows
 *                             LOCKED with what to buy and an upgrade link that
 *                             opens the plan change beside setup; coming back,
 *                             the plan is asked again. Undecided = locked.
 *   Use my name as a word     the business name as text, in the heading font and
 *   logo                      colors (was "Skip for now"; the Brand step, approved
 *                             8 Dec 2026, names it for what it is and shows it).
 *
 * Inside the Brand step's Logo tab (BrandStep.tsx): the word logo's card comes in
 * as a prop.
 *
 * The rules are logoRules.ts (pure, tested); the calls are buildApi.ts.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import type { BuildApi, BuildBrand } from './buildApi';
import {
  LOGO_ACCEPT, LOGO_CHOICES, colorsFromLogo, fileProblem, lockedWords, makeOneOpens, paletteFromPixels, setupKit, svgDataUrl, upgradeHref,
  type LogoAnswers, type LogoChoice,
} from './logoRules';
import type { FeatureMap } from '../../lib/entitlements';
import type { AskSource } from '../../design/askArgus';
import type { DesignSite } from '../../design/schema';
import { mediaStudioTemplates, newFromTemplate, type StudioTemplate } from '../../design/studioTemplates';
import { blankCanvasSite } from '../../design/canvasSizes';
import { newDesignKey } from '../../design/accountStore';
import { logoVersions } from '../../design/logo';
import { browserMeasure } from '../../design/ui/textMeasure';
import { StudioTemplatePicker } from '../../design/ui/StudioTemplatePicker';
import { DesignBuilder } from '../../design/ui/DesignBuilder';



export interface LogoStepProps {
  api: BuildApi;
  brand: BuildBrand;
  setBrand: (patch: Partial<BuildBrand>) => void;
  businessName: string;
  siteId: string;
  answers: LogoAnswers | null;
  onAnswers: (a: LogoAnswers) => void;
  /** The choice it opens on when there is no logo yet (default Upload my logo). */
  initialChoice?: LogoChoice;
  /** Shown under the choices when "Use my name as a word logo" is picked (the word logo and ALL CAPITALS). */
  wordLogo?: React.ReactNode;
  /** Told when the owner picks a choice. */
  onChoice?: (c: LogoChoice) => void;
  /** Told when the owner presses the locked "make one here" (the Brand step points to the Brand kit card). */
  onLocked?: () => void;
}

const btn = 'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';
const primary = 'rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50';

/** The arion-api answers as the catalog entries Ask ARGUS's gate reads. */
function featureMapOf(a: LogoAnswers | null): FeatureMap {
  const out: FeatureMap = {};
  for (const [key, v] of Object.entries(a?.features || {})) {
    out[key] = { allowed: v.allowed, needs: v.needs, reason: '', product: 'my_brand', min_tier: null, addon: null, kind: 'action', availability: 'live' } as FeatureMap[string];
  }
  return out;
}

/** The logo's main colors, read from its own pixels in this browser. */
async function paletteOf(src: string): Promise<string[]> {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  await img.decode();
  const side = 64;
  const c = document.createElement('canvas');
  c.width = side; c.height = side;
  const g = c.getContext('2d');
  if (!g) return [];
  g.drawImage(img, 0, 0, side, side);
  return paletteFromPixels(g.getImageData(0, 0, side, side).data, 3);
}

const readFile = (f: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result || ''));
  r.onerror = () => reject(new Error('That file could not be read. Try another.'));
  r.readAsDataURL(f);
});

export function LogoStep({ api, brand, setBrand, businessName, siteId, answers, onAnswers, initialChoice = 'upload', wordLogo, onChoice, onLocked }: LogoStepProps) {
  const [choice, setChoiceState] = useState<LogoChoice | null>(brand.logoUrl ? null : initialChoice);
  const setChoice = (c: LogoChoice | null) => { setChoiceState(c); if (c) onChoice?.(c); };
  const [changing, setChanging] = useState(!brand.logoUrl);
  const [local, setLocal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<{ key: string; site: DesignSite } | null>(null);
  const cs = answers?.creativeStudio ?? null;
  const opens = makeOneOpens(cs);
  const kit = useMemo(() => setupKit(brand), [brand]);
  const name = businessName.trim() || 'Your Business';
  const logoTemplates = useMemo(() => mediaStudioTemplates([], name).filter((t) => t.categories.includes('Logos')), [name]);
  const askFeatures = useMemo(() => featureMapOf(answers), [answers]);
  const askSource = useMemo<AskSource>(() => ({
    keys: { write: ['my_brand_write_assist'], picture: ['my_brand_image_studio'] },
    write: async (prompt, current) => (await api.logoWrite(prompt, current)).options,
    picture: async (prompt) => {
      const p = (await api.logoPicture(prompt)).picture;
      return { src: p.src, alt: p.alt, width: 1024, height: 1024, origin: 'ai', ...(p.assetId ? { assetId: p.assetId } : {}) } as Awaited<ReturnType<AskSource['picture']>>;
    },
  }), [api]);

  // Back from the plan change (a tab beside setup): ask the plan again.
  const reask = useCallback(() => { api.logoPlan().then((a) => onAnswers(a)).catch(() => {}); }, [api, onAnswers]);
  useEffect(() => {
    if (opens) return;
    const onFocus = () => { if (document.visibilityState !== 'hidden') reask(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
  }, [opens, reask]);

  const keep = async (data: string, filename: string, made: boolean) => {
    setBusy(true); setSaid(null);
    try {
      const r = await api.keepLogo(data, filename, made);
      setBrand({ logoUrl: r.logoUrl });
      setLocal(data);
      setChanging(false);
      setChoice(null);
      return true;
    } catch (e) {
      setSaid((e as Error).message || 'The logo could not be kept. Try again.');
      return false;
    } finally { setBusy(false); }
  };

  const onFile = async (f: File | null) => {
    const problem = fileProblem(f);
    if (problem || !f) { setSaid(problem); return; }
    try { await keep(await readFile(f), f.name, false); } catch (e) { setSaid((e as Error).message); }
  };

  const useColors = async () => {
    const src = local || brand.logoUrl;
    if (!src) return;
    try {
      const palette = await paletteOf(src);
      if (!palette.length) { setSaid('No clear colors were found in the logo. Pick them below.'); return; }
      setBrand({ colors: colorsFromLogo(palette, brand.colors) });
      setSaid(`Your logo's colors are filled in below (${palette.join(', ')}). Change any of them.`);
    } catch {
      setSaid('The logo\'s colors could not be read here. Pick them below.');
    }
  };

  const startFrom = (t: StudioTemplate | null) => {
    setPicking(false);
    const site = t ? newFromTemplate(t, `${name} logo`) : blankCanvasSite('logo', { name: 'primary', width: 800, height: 800, unit: 'px' }, `${name} logo`, name);
    setOpen({ key: newDesignKey(`setup-${siteId}`), site });
  };

  /** "Use this logo": the primary version of the design, as SVG, kept like an upload. */
  const useThisLogo = async (site: DesignSite) => {
    const page = site.pages[0];
    if (!page) return;
    const sets = logoVersions({ ...page, theme: site.theme } as Parameters<typeof logoVersions>[0], kit, browserMeasure());
    const svg = (sets.find((s) => s.version === 'primary') ?? sets[0])?.compiled.svg;
    if (!svg) { setSaid('The logo could not be drawn. Try again.'); return; }
    if (await keep(svgDataUrl(svg), 'logo.svg', true)) setOpen(null);
  };

  const shown = local || brand.logoUrl;
  const preview = shown && (
    <div className="grid grid-cols-2 gap-2" data-testid="build-logo-preview">
      <div className="flex h-24 items-center justify-center rounded-md border border-slate-200 bg-white p-2"><img src={shown} alt={`${name} logo on light`} className="max-h-20 max-w-full object-contain" /></div>
      <div className="flex h-24 items-center justify-center rounded-md border border-slate-700 bg-slate-900 p-2"><img src={shown} alt={`${name} logo on dark`} className="max-h-20 max-w-full object-contain" /></div>
    </div>
  );

  return (
    <fieldset className="grid gap-2" data-testid="build-logo">
      <legend className="text-sm font-bold text-slate-900">Your logo</legend>
      <p className="text-xs text-slate-500">Your website header, emails and documents use it. You can change it any time in Brand kit.</p>

      {brand.logoUrl && !changing ? (
        <div className="grid gap-2 rounded-lg border border-slate-200 p-3" data-testid="build-logo-set">
          {preview}
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm text-slate-900">Your logo is set.</strong>
            <span className="text-xs text-slate-500">Saved in your Media Library and Brand kit.</span>
            <button type="button" className={btn} data-testid="build-logo-change" onClick={() => { setChanging(true); setChoice('upload'); setSaid(null); }}>Change it</button>
            <button type="button" className={btn} data-testid="build-logo-colors" onClick={useColors}>Use my logo's colors</button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Your logo">
            {LOGO_CHOICES.map((c) => {
              const locked = c.id === 'make' && !opens;
              return (
                <div key={c.id} role="radio" aria-checked={choice === c.id} aria-disabled={locked} tabIndex={0} data-testid={`build-logo-${c.id}`} data-locked={locked ? 'true' : undefined}
                  onClick={() => { if (locked) { onLocked?.(); return; } setChoice(c.id); setSaid(null); if (c.id === 'word') setBrand({ logoUrl: null }); }}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !locked) { e.preventDefault(); setChoice(c.id); if (c.id === 'word') setBrand({ logoUrl: null }); } }}
                  className={`grid min-w-0 cursor-pointer content-start gap-1 rounded-lg p-3 text-left ${choice === c.id ? 'border-2 border-slate-900' : 'border border-slate-200'} ${locked ? 'cursor-default text-slate-500' : ''}`}>
                  <strong className="flex items-center gap-1 text-sm">{locked && <Lock size={13} aria-label="Not in your plan" />}{c.title}</strong>
                  {locked ? (
                    <span className="text-xs" data-testid="build-logo-locked">
                      {lockedWords(cs)}{' '}
                      <a className="font-semibold text-blue-700 underline" data-testid="build-logo-upgrade" href={upgradeHref(`${window.location.pathname}${window.location.search}`)} target="_blank" rel="opener"
                        onClick={(e) => e.stopPropagation()}>See {String(cs?.needs || "ARION Standard").replace(/^ARION /, "")}</a>
                    </span>
                  ) : <span className="text-xs text-slate-500">{c.sub}</span>}
                </div>
              );
            })}
          </div>

          {choice === 'upload' && (
            <label className="grid cursor-pointer justify-items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 p-5 text-sm text-slate-500" data-testid="build-logo-drop"
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files?.[0] || null); }}>
              <span>Drop your logo here, or <span className={btn}>Choose a file</span></span>
              <input type="file" accept={LOGO_ACCEPT} className="sr-only" data-testid="build-logo-file" disabled={busy} onChange={(e) => { void onFile(e.target.files?.[0] || null); e.target.value = ''; }} />
              {busy && <span className="text-xs text-slate-600">Keeping your logo...</span>}
            </label>
          )}
          {choice === 'make' && opens && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm">
              <span className="flex-1 text-slate-600">Media Studio opens here, already sized for a logo, in your colors and fonts.</span>
              <button type="button" className={primary} data-testid="build-logo-open-studio" disabled={busy} onClick={() => setPicking(true)}>Make my logo</button>
            </div>
          )}
          {choice === 'word' && (wordLogo || <p className="text-xs text-slate-500" data-testid="build-logo-skipped">We use {name} as text in your header. Add a logo any time in Brand kit.</p>)}
          {brand.logoUrl && <button type="button" className={`${btn} justify-self-start`} onClick={() => { setChanging(false); setChoice(null); }}>Keep the logo I have</button>}
        </>
      )}
      {said && <p role="status" className="text-xs text-slate-700">{said}</p>}

      {picking && (
        <StudioTemplatePicker kind="media" templates={logoTemplates} kit={kit}
          onClose={() => setPicking(false)} onUse={(t) => startFrom(t)} onBlank={() => startFrom(null)} />
      )}
      {open && (
        <DesignBuilder
          mode="logo"
          kit={kit}
          storageKey={open.key}
          initial={open.site}
          starter={() => open.site}
          blank={() => blankCanvasSite('logo', { name: 'primary', width: 800, height: 800, unit: 'px' }, `${name} logo`, name)}
          account={null}
          askSource={askSource}
          askFeatures={askFeatures}
          backLabel="Back to setup"
          studioName="Media Studio · Your logo"
          applyLabel={busy ? 'Saving...' : 'Use this logo'}
          onApply={(site) => { if (!busy) void useThisLogo(site); }}
          notice={said}
          onClose={() => setOpen(null)}
        />
      )}
    </fieldset>
  );
}

export default LogoStep;
