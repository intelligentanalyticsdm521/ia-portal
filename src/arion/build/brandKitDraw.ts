/**
 * arion/build/brandKitDraw.ts — the Brand kit's 3 picture logos and one-page brand guide (the Brand step's $9.99
 * Brand kit, Brandon 8 Dec 2026: B1 "Free basics + $9.99 Brand kit", B2 MOCKUP_BRAND_STEP_2026-12-08 approved:
 * "3 picture logos IDA draws in your colors", "A one-page brand guide (logo, colors, fonts, voice)").
 *
 * Drawn by our own logo maker, the one Media Studio uses (design/logoKit.ts buildTemplate, the canvas compiler):
 * no AI call, no image uses. arion-api says which three (lib/websiteBuilder/brandKitSale.js KIT_CONTENTS: Badge,
 * Monogram, Emblem; palette "Your brand" / "Your brand, accent first"; font pair "Your brand fonts"); this file lays
 * them out in the business's name, colors and fonts and picks the icon from its kind of business. The same answers
 * draw the same logos every time, so the kit is the same wherever it is opened.
 *
 * Pure but for the icon library (passed in) and the text measuring (browserMeasure, optional).
 */
import { NEUTRAL_BRAND_KIT, type BrandKit } from '../../lib/brandKit';
import { compileCanvas, type TextMeasure } from '../../design/canvas';
import { buildTemplate, seedOf, type IconLookup, type LogoTemplate, type TemplateKind } from '../../design/logoKit';
import { logoStartingPoints } from '../../design/samples/canvas';
import type { KitLogo } from './brandChoices';

/** The icons a business of each kind (brandChoices.ts PRESET_KINDS) looks for first; every name is in the icon library. */
export const KIND_ICONS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  games: ['dice-5', 'puzzle', 'gamepad-2', 'trophy'],
  outdoor: ['leaf', 'sprout', 'trees', 'flower'],
  trades: ['wrench', 'hammer', 'house', 'paint-roller'],
  clinic: ['heart-pulse', 'stethoscope', 'heart', 'smile'],
  cleaning: ['sparkles', 'spray-can', 'droplets', 'house'],
  wellness: ['sparkles', 'scissors', 'heart', 'flower-2'],
  professional: ['briefcase', 'scale', 'landmark', 'handshake'],
  food: ['utensils', 'coffee', 'chef-hat', 'cake'],
  store: ['shopping-bag', 'store', 'gift', 'tag'],
  creative: ['camera', 'palette', 'paintbrush', 'music'],
  nonprofit: ['hand-heart', 'heart-handshake', 'heart', 'sprout'],
  software: ['rocket', 'code', 'monitor', 'lightbulb'],
  any: ['star', 'sparkles', 'heart', 'lightbulb'],
});

export interface KitWho { name: string; tagline?: string; kind: string }
export interface KitBrand { colors: { primary: string; secondary: string; accent: string }; heading: string; body: string }

/** The Brand step's picks as the BrandKit the canvas compiler reads ("@primary", "@brand-accent", "heading"). Pure. */
export function kitFromBrand(b: KitBrand): BrandKit {
  return {
    ...NEUTRAL_BRAND_KIT,
    colours: { ...NEUTRAL_BRAND_KIT.colours, primary: b.colors.primary, secondary: b.colors.secondary, accent: b.colors.accent },
    fonts: { heading: b.heading || 'Inter', body: b.body || 'Inter', catalog: [] },
  };
}

/** The icon for a kind of business: the first one the library draws, picked the same way for the same name. Pure. */
export function iconFor(who: KitWho, has: (name: string) => boolean): string {
  const list = KIND_ICONS[who.kind] || KIND_ICONS.any;
  const usable = list.filter(has);
  if (!usable.length) return list[0];
  return usable[seedOf(`${who.name}|${who.kind}`) % usable.length];
}

/** The kit's three logos laid out for this business (our logo maker's templates). Pure. */
export function kitTemplates(logos: readonly KitLogo[], who: KitWho, look: IconLookup): (LogoTemplate & { kitId: string })[] {
  const icon = iconFor(who, (n) => !!look(n));
  return logos.map((l) => ({
    ...buildTemplate({ kind: l.kind as TemplateKind, trade: 'Any', icon, palette: l.palette, fonts: l.fonts }, { name: who.name, tagline: who.tagline || '' }, look),
    kitId: l.id,
  }));
}

/** One kit logo as an SVG (no bleed, see-through), ready to show or keep. */
export function kitLogoSvg(t: LogoTemplate, name: string, brand: KitBrand, measure?: TextMeasure): string {
  const base = logoStartingPoints(name)[0].site.pages[0];
  const first = base.sections[0];
  const doc = { ...base, id: `brand-kit-${t.id}`, size: { ...t.size }, sections: [{ ...first, columns: [{ id: 'canvas-c1', widgets: t.widgets }] }] };
  return compileCanvas(doc, { kit: kitFromBrand(brand), withBleed: false, transparent: true, measure }).svg;
}

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/**
 * The one-page brand guide (the mockup's "Brand guide · 1 page · PDF": logo, colors, fonts, voice and the tagline),
 * as a page the browser prints to PDF (design/ui/exporters.ts printHtml, the way Media Studio's PDF is made). Pure.
 */
export function brandGuideHtml(o: { name: string; logoSvg: string; colors: KitBrand['colors']; heading: string; body: string; voiceName: string; voiceLine: string; tagline: string; fontHrefs?: string[] }): string {
  const sw = (['primary', 'secondary', 'accent'] as const).map((k, i) => `<div class="sw"><i style="background:${esc(o.colors[k])}"></i><b>${['Main', 'Second', 'Accent'][i]}</b><span>${esc(o.colors[k].toUpperCase())}</span></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.name)} brand guide</title>${(o.fontHrefs || []).map((h) => `<link rel="stylesheet" href="${esc(h)}">`).join('')}
<style>@page{size:letter;margin:0.6in}body{font-family:Arial,sans-serif;color:#0F172A;margin:0}h1{font-size:26px;margin:0 0 4px}h2{font-size:15px;margin:0 0 8px;text-transform:uppercase;letter-spacing:.06em;color:#475569}
.lead{color:#64748B;font-size:13px;margin:0 0 20px}.logo{border:1px solid #E2E8F0;border-radius:12px;padding:16px;display:flex;justify-content:center;height:220px}.logo svg{height:100%;width:auto}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:22px}.sw{display:inline-grid;gap:2px;margin-right:14px;font-size:12px}.sw i{display:block;width:64px;height:40px;border-radius:6px;border:1px solid #CBD5E1}
p{font-size:13px;line-height:1.45;margin:0 0 6px}</style></head><body>
<h1>${esc(o.name)}</h1><p class="lead">Brand guide: your logo, colors, fonts and voice, on one page.</p>
<div class="logo">${o.logoSvg}</div>
<div class="grid">
<section><h2>Logo</h2><p>Use it on light backgrounds. Keep clear space around it. Never stretch or recolor it.</p></section>
<section><h2>Colors</h2>${sw}</section>
<section><h2>Fonts</h2><p style="font-family:'${esc(o.heading)}',Arial,sans-serif;font-size:22px;font-weight:700;margin-bottom:4px">${esc(o.heading)}</p><p style="font-family:'${esc(o.body)}',Arial,sans-serif">${esc(o.body)}: The quick brown fox jumps over the lazy dog.</p></section>
<section><h2>Voice: ${esc(o.voiceName)}</h2><p>${esc(o.voiceLine)}</p><p style="color:#64748B">Tagline: ${esc(o.tagline || 'not set yet')}</p></section>
</div></body></html>`;
}
