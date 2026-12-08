/**
 * arion/build/BrandKitReady.tsx — the owner's own Brand kit on the Brand step, once it is theirs (bought and ready, or
 * included with ARION Standard and up). The mockup's place (MOCKUP_BRAND_STEP_2026-12-08 sheet: "Pick one of the 3
 * picture logos (or keep your word logo) and download the brand guide as a PDF"):
 *
 *   KitMinis        the three logos small, on the card
 *   KitLogoPicker   the three logos large, each with Use this logo (kept in the Media Library and set as the business
 *                   logo in the Brand kit: arion-api POST /logo { kitLogo })
 *   guidePdf        the one-page brand guide, printed to PDF by the browser (Media Studio's PDF way)
 *
 * Drawn by our own logo maker (brandKitDraw.ts): no AI call.
 */
import { useEffect, useMemo, useState } from 'react';
import type { IconLookup } from '../../design/logoKit';
import { browserMeasure } from '../../design/ui/textMeasure';
import { loadLogoFonts } from '../../design/ui/logoFonts';
import { printHtml, svgBase64 } from '../../design/ui/exporters';
import type { KitLogo } from './brandChoices';
import { KIT_WORDS } from './brandChoices';
import { brandGuideHtml, kitLogoSvg, kitTemplates, type KitBrand, type KitWho } from './brandKitDraw';

let ICONS: Record<string, string> | null = null;
/** The icon library, loaded once when a kit is drawn (the logo maker's own icons). */
export function useKitIcons(on: boolean): IconLookup | null {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!on || ICONS) return;
    let live = true;
    void import('../../design/iconLibrary').then((m) => { ICONS = m.ICON_LIBRARY as Record<string, string>; if (live) bump((n) => n + 1); });
    // The six logo fonts the Portal ships: a kit logo in one of them carries the font inside its file.
    void loadLogoFonts().then(() => { if (live) bump((n) => n + 1); }).catch(() => {});
    return () => { live = false; };
  }, [on]);
  return ICONS ? (name: string) => ICONS![name] ?? null : null;
}

export interface DrawnKitLogo { id: string; kind: string; svg: string }

/** The kit's logos drawn for this business, redrawn when its name, colors or fonts change. */
export function useKitLogos(logos: readonly KitLogo[], who: KitWho, brand: KitBrand, on: boolean): DrawnKitLogo[] | null {
  const look = useKitIcons(on);
  const key = JSON.stringify([logos, who, brand]);
  return useMemo(() => {
    if (!on || !look || !logos.length) return null;
    const measure = browserMeasure();
    try {
      return kitTemplates(logos, who, look).map((t) => ({ id: t.kitId, kind: t.spec.kind, svg: kitLogoSvg(t, who.name, brand, measure) }));
    } catch {
      return null;
    }
  }, [key, look, on]); // eslint-disable-line react-hooks/exhaustive-deps
}

const svgSrc = (svg: string) => `data:image/svg+xml;base64,${svgBase64(svg)}`;

export function KitMinis({ drawn }: { drawn: DrawnKitLogo[] | null }) {
  if (!drawn) return <span className="text-xs text-slate-500">Drawing your logos...</span>;
  return (
    <div className="flex flex-none gap-1" data-testid="brand-kit-minis">
      {drawn.map((d) => <img key={d.id} src={svgSrc(d.svg)} alt={`${d.kind} logo`} className="h-12 w-12 rounded border border-slate-200 bg-white object-contain p-0.5" />)}
    </div>
  );
}

export function KitLogoPicker({ drawn, pickedLogo, onUse }: { drawn: DrawnKitLogo[] | null; pickedLogo: string | null; onUse: (d: DrawnKitLogo) => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  if (!drawn) return <p className="text-xs text-slate-500">Drawing your logos...</p>;
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" data-testid="brand-kit-logos">
        {drawn.map((d) => (
          <figure key={d.id} className="grid justify-items-center gap-2 rounded-md border border-slate-200 p-2" data-testid={`brand-kit-logo-${d.id}`}>
            <img src={svgSrc(d.svg)} alt={`${d.kind} logo`} className="h-32 w-32 object-contain" />
            <figcaption className="text-[11px] text-slate-500">{d.kind}</figcaption>
            {pickedLogo === d.id ? (
              <span className="rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800" data-testid={`brand-kit-in-use-${d.id}`}>{KIT_WORDS.inUse}</span>
            ) : (
              <button type="button" disabled={busy !== null} data-testid={`brand-kit-use-${d.id}`}
                className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                onClick={async () => {
                  setBusy(d.id); setSaid(null);
                  try { await onUse(d); setSaid(KIT_WORDS.used); } catch (e) { setSaid((e as Error).message || 'That did not save. Nothing was changed; try again.'); } finally { setBusy(null); }
                }}>
                {busy === d.id ? KIT_WORDS.usingLogo : KIT_WORDS.useLogo}
              </button>
            )}
          </figure>
        ))}
      </div>
      {said && <p role="status" className="text-xs text-slate-700" data-testid="brand-kit-use-said">{said}</p>}
    </div>
  );
}

/** Download the brand guide (PDF): the browser's print to PDF of the one-page guide. */
export function printGuide(o: Parameters<typeof brandGuideHtml>[0]) {
  printHtml(brandGuideHtml(o));
}

export const kitLogoData = (d: DrawnKitLogo) => svgSrc(d.svg);
