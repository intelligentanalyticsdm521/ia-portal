/**
 * Brand & Layout for a Website Studio (static) site, 8 Dec 2026 (D-FREESITE-BRAND-LAYOUT-WONT-READ).
 * A Studio site has no WordPress plugin, so its colors and fonts are the ones its published pages are
 * drawn with: the business's Brand kit with this site's own Site settings > Brand kit laid over it
 * (siteBrandKit). Saving writes settings.brand into a new design version, exactly as Website Studio
 * does, so the next Publish carries it. Pure functions, tested without a browser.
 */
import type { SiteKit } from '../../../lib/arionApi';
import type { BrandKit } from '../../../lib/brandKit';
import type { DesignSite } from '../../../design/schema';
import { cssFont, isLiteralColor } from '../../../design/tokens';
import { settingsOf, siteBrandKit, type SiteBrand } from '../../../design/siteSettings';

const COLOUR_IDS = ['primary', 'secondary', 'accent', 'text'] as const;
const FONT_KEYS: Record<string, 'heading' | 'body'> = { primary: 'heading', secondary: 'body' };
const COLOUR_TITLES: Record<string, string> = { primary: 'Primary', secondary: 'Secondary', accent: 'Accent', text: 'Text' };

/** The colors and fonts this site's pages use, in the shape the Colors and Text cards read. */
export function studioKitView(business: BrandKit, site: DesignSite | null | undefined): SiteKit {
  const k = siteBrandKit(business, { settings: settingsOf(site ?? undefined) });
  return {
    kitId: 0,
    colors: COLOUR_IDS.map((id) => ({ id, title: COLOUR_TITLES[id], color: k.colours[id] })),
    typography: [
      { id: 'primary', title: 'Headings', fontFamily: k.fonts.heading, fontWeight: '' },
      { id: 'secondary', title: 'Body text', fontFamily: k.fonts.body, fontWeight: '' },
    ],
    suggested: null,
    pluginVersion: '',
  };
}

/** The design with the edited colors and fonts written into Site settings > Brand kit. Only values that differ from what the site already uses are written. Throws a plain sentence for a value that would be ignored. */
export function applyStudioKit(
  business: BrandKit, site: DesignSite,
  colours: Record<string, string>, fonts: Record<string, string>,
): DesignSite {
  const now = studioKitView(business, site);
  const brand: Record<string, unknown> = { ...(settingsOf(site)?.brand ?? {}) };
  for (const c of now.colors) {
    const v = (colours[c.id] ?? c.color).trim();
    if (v.toLowerCase() === c.color.toLowerCase()) continue;
    if (!isLiteralColor(v)) throw new Error(`${v || 'An empty value'} is not a color code. Use a code like #1A3A4A.`);
    brand[c.id] = v;
  }
  for (const f of now.typography) {
    const v = (fonts[f.id] ?? f.fontFamily).trim();
    if (v === f.fontFamily) continue;
    if (!v || cssFont(v) !== v) throw new Error(`${v || 'An empty value'} is not a font your website can use. Pick a font name such as Inter.`);
    brand[FONT_KEYS[f.id]] = v;
  }
  if (JSON.stringify(brand) === JSON.stringify(settingsOf(site)?.brand ?? {})) return site;
  return { ...site, settings: { ...(settingsOf(site) ?? {}), brand: brand as SiteBrand } };
}

/** The identity strip of a Studio site: name from the design (or the business), tagline from the business profile, address = its live address. */
export function studioIdentity(o: {
  designName?: string | null; businessName?: string | null; tagline?: string | null; domain?: string | null; freeLabel?: string | null;
}): { name: string; tagline: string; address: string } {
  const t = (v?: string | null) => (typeof v === 'string' && v.trim() ? v.trim() : '');
  const host = t(o.domain).replace(/^https?:\/\//, '').replace(/\/+$/, '') || (t(o.freeLabel) ? `${t(o.freeLabel)}.idasites.com` : '');
  return {
    name: t(o.designName) || t(o.businessName) || '--',
    tagline: t(o.tagline) || '--',
    address: host ? `https://${host}` : '--',
  };
}
