/**
 * arion/build/buildForm.ts — the pure half of the AI website build's steps
 * (approved mockup "AI website in minutes", 6 Nov 2026): what each step needs
 * before Next, the services list, the hours grid, the social links, the brand
 * kit a preview is drawn with, and the preview's compile. No React, no DOM.
 */
import type { BuildBrand, BuildBusiness, PageChoice, Registrant, StartInputs } from './buildApi';
import type { BrandKit } from '../../lib/brandKit';
import { normalizeSite } from '../../design/schema';
import { compileForPublish } from '../sites/sitePublish';
import type { SiteFile } from '../../design/siteIcon';
import { type InterviewState, type ProductRow, productProblems, readInterviewDraft, readProductsDraft, SHOP_PAGE } from './buildInterview';
import { foundedYearProblem } from './templateScreens';
import { BRAND_FONTS } from './brandChoices';

export type StepId = 'business' | 'brand' | 'look' | 'pages' | 'address';
export const STEPS: { id: StepId; label: string }[] = [
  { id: 'business', label: 'Your business' },
  { id: 'brand', label: 'Brand' },
  { id: 'look', label: 'Look' },
  { id: 'pages', label: 'Pages' },
  { id: 'address', label: 'Type + address' },
];

export const DAYS: { key: string; label: string }[] = [
  { key: 'mon', label: 'Monday' }, { key: 'tue', label: 'Tuesday' }, { key: 'wed', label: 'Wednesday' }, { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' }, { key: 'sat', label: 'Saturday' }, { key: 'sun', label: 'Sunday' },
];

export const NETWORKS: { value: string; label: string }[] = [
  { value: 'facebook', label: 'Facebook' }, { value: 'instagram', label: 'Instagram' }, { value: 'linkedin', label: 'LinkedIn' },
  { value: 'youtube', label: 'YouTube' }, { value: 'tiktok', label: 'TikTok' }, { value: 'google', label: 'Google' },
];

/**
 * The Brand step's fonts (Brandon approved MOCKUP_BRAND_STEP_2026-12-08, decision 1): the mockup's 29 in their groups,
 * then every font the step listed before (Roboto, Raleway, Karla, Source Sans Pro, Georgia, Inconsolata). brandChoices.ts
 * BRAND_FONTS is the list with its groups; this is the names.
 */
export const FONT_NAMES = BRAND_FONTS.map((f) => f.name);

export function emptyBusiness(): BuildBusiness {
  return {
    name: '', kind: '', industry: '', description: '', tagline: '', targetAudience: '', brandVoice: '', services: [], serviceArea: null,
    differentiators: '', licenses: '', reviewsUrl: '', social: [], team: [], phone: '', email: '', showPhone: false, showEmail: false, websiteUrl: '',
    address: { line1: '', city: '', state: '', postal: '' }, hours: null,
  };
}

/**
 * An empty grid when the Business Profile has no hours: nothing is made up (Brandon's walk, 6 Nov 2026:
 * "Mon to Fri, 8 to 5" appeared that nobody entered). Left empty, the website shows no hours.
 */
export function blankHours(): NonNullable<BuildBusiness['hours']> {
  const out: NonNullable<BuildBusiness['hours']> = {};
  for (const d of DAYS) out[d.key] = { open: null, close: null, closed: false };
  return out;
}

/** The hours to send: null when the owner set none (no day open with both times, none marked closed). */
export function hoursOrNull(h: BuildBusiness['hours']): BuildBusiness['hours'] {
  if (!h) return null;
  const any = Object.values(h).some((d) => d && (d.closed || (d.open && d.close)));
  return any ? h : null;
}

/** One service per line, no blanks, no repeats, at most 12. */
export function servicesFromText(text: string): string[] {
  const out: string[] = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const s = line.replace(/^[-*•]\s*/, '').trim();
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  return out.slice(0, 12);
}

/** "Des Moines, Ankeny, Urbandale" as the Business Profile's service area. */
export function areaFromText(text: string, prior: BuildBusiness['serviceArea']): BuildBusiness['serviceArea'] {
  const cities = String(text || '').split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  // A service area saved as plain words (an older profile: "Des Moines metro") is not an object: spreading it
  // made one field per letter ({"0":"D","1":"e",...}) and saved that back (dev click 6 Nov 2026). Only an
  // object is kept; plain words stay as the note.
  const was: Record<string, unknown> | null = prior && typeof prior === 'object' && !Array.isArray(prior) ? (prior as Record<string, unknown>) : null;
  const words = typeof prior === 'string' && (prior as string).trim() ? (prior as string).trim() : '';
  if (!cities.length) return was && was.kind !== 'list' ? (was as BuildBusiness['serviceArea']) : (words ? ({ kind: 'list', cities: [], note: words } as BuildBusiness['serviceArea']) : null);
  return { ...(was || {}), ...(words ? { note: words } : {}), kind: 'list', cities } as BuildBusiness['serviceArea'];
}

export function areaText(area: BuildBusiness['serviceArea']): string {
  if (!area) return '';
  if (typeof area === 'string') return area;
  if (area.cities?.length) return area.cities.join(', ');
  if (area.kind === 'radius' && area.miles && area.center_postal_code) return `Within ${area.miles} miles of ${area.center_postal_code}`;
  return area.note || '';
}

/** Who a bought domain is registered to: the business (its name and address), its admin user the contact. */
export function registrantFrom(b: BuildBusiness): Registrant {
  return {
    businessName: b.name.trim(), firstName: String(b.contactFirstName || '').trim(), lastName: String(b.contactLastName || '').trim(),
    email: b.email.trim(), phone: b.phone.trim(), address1: b.address.line1.trim(), city: b.address.city.trim(),
    state: b.address.state.trim(), zip: b.address.postal.trim(), country: 'US',
  };
}

const REG_WORDS: [keyof Registrant, string][] = [
  ['firstName', 'your first name'], ['lastName', 'your last name'], ['email', 'an email address'], ['phone', 'a phone number'],
  ['address1', 'a street address'], ['city', 'a city'], ['state', 'a state'], ['zip', 'a ZIP code'],
];

/** What a domain registration still needs, in plain words, saying why. */
export function registrantProblems(b: BuildBusiness): string[] {
  const r = registrantFrom(b);
  const missing = REG_WORDS.filter(([k]) => !r[k]).map(([, w]) => w);
  return missing.length ? [`A domain is registered to your business (you own it), so the registry needs ${missing.join(', ')}. Add ${missing.length === 1 ? 'it' : 'them'} below.`] : [];
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_OK = /^https?:\/\/[^\s]+\.[^\s]+/i;

/** What stops Next on a step, in plain words ([] = go on). */
export function problemsFor(step: StepId, s: { business: BuildBusiness; brand: BuildBrand; look: string | null; pages: string[]; address: StartInputs['address']; addressOk?: boolean; domainBought?: boolean; products?: ProductRow[]; update?: boolean }): string[] {
  const out: string[] = [];
  const b = s.business;
  if (step === 'business') {
    if (b.name.trim().length < 2) out.push('Your business name is needed.');
    if (!b.industry.trim()) out.push('Say what you do, in a few words.');
    if (!b.services.length) out.push('Add at least one service (one per line).');
    if (b.email && !EMAIL.test(b.email.trim())) out.push('That email does not look right.');
    if (b.websiteUrl && !URL_OK.test(b.websiteUrl.trim()) && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(b.websiteUrl.trim())) out.push('Your current website should be an address like yourbusiness.com.');
    if (b.reviewsUrl && !URL_OK.test(b.reviewsUrl.trim())) out.push('The reviews link should start with https://.');
    for (const x of b.social) if (x.href && !URL_OK.test(x.href.trim())) { out.push('Each social link should start with https://.'); break; }
    // Year you started (template library screens): optional; when typed, a real year.
    const year = foundedYearProblem(b.foundedYear);
    if (year) out.push(year);
    // A website that keeps its domain (Update my whole site, or already live at it) buys nothing: no registrant needed (dev click 6 Nov 2026).
    if (s.address.kind === 'buy' && !s.update) out.push(...registrantProblems(b));
    // No hours at all is fine (the website shows none; nothing is made up). A day that is half filled,
    // or blank while other days are set, needs its times or Closed.
    const hours = hoursOrNull(b.hours);
    if (hours) for (const d of DAYS) {
      const h = hours[d.key];
      if (!h || (!h.closed && (!TIME.test(String(h.open)) || !TIME.test(String(h.close))))) { out.push(`${d.label}: pick the opening and closing times, or mark it closed.`); break; }
    }
  }
  if (step === 'brand') {
    if (!HEX.test(s.brand.colors.primary || '')) out.push('Pick your main color.');
    for (const k of ['secondary', 'accent'] as const) if (s.brand.colors[k] && !HEX.test(String(s.brand.colors[k]))) out.push(`The ${k === 'secondary' ? 'second' : 'accent'} color is not a color.`);
  }
  if (step === 'look' && !s.look) out.push('Pick a look.');
  if (step === 'pages' && !(s.pages.includes('home') && s.pages.includes('contact'))) out.push('Home and Contact are always built.');
  if (step === 'pages' && s.pages.includes(SHOP_PAGE)) out.push(...productProblems(s.products || []));
  // Update my whole site: the website stays at its address, so there is no address to pick.
  if (step === 'address' && !s.update) {
    if (s.address.kind === 'free' && !s.addressOk) out.push('Pick a free address that is available.');
    if (s.address.kind === 'buy' && !s.domainBought) out.push('Buy a domain first, or bring one you own.');
    if (s.address.kind === 'byod' && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s.address.domain)) out.push('Type the domain you own, like yourbusiness.com.');
  }
  return out;
}

/** The pages ticked at the start (step D), Home and Contact always. */
export function startingPages(choices: PageChoice[]): string[] {
  return choices.filter((c) => c.ticked || c.required).map((c) => c.id);
}

/** The brand kit the preview is drawn with: the colors and fonts the owner just picked. */
export function kitFromBrand(brand: BuildBrand): BrandKit {
  return {
    colours: { primary: brand.colors.primary, secondary: brand.colors.secondary || brand.colors.primary, accent: brand.colors.accent || brand.colors.secondary || brand.colors.primary, text: '#111827', background: '#FFFFFF' },
    fonts: { heading: brand.fonts.heading || 'Inter', body: brand.fonts.body || 'Inter', catalog: [] },
    logo_url: brand.logoUrl || null,
    updated_at: null,
  };
}

/** The saved design as the files of a publish (the same compiler as Website Studio's Publish). */
export function compilePreview(design: unknown, brand: BuildBrand, origin: string | null): Record<string, SiteFile> {
  return compileForPublish(normalizeSite(design), { kit: kitFromBrand(brand), origin: origin || undefined });
}

/** The thumbnail band for a look in step C: what fills the top of its pages. */
export function lookThumb(lookId: string, colors: { primary: string; secondary: string | null }, accents: string[]): { background: string; color: string } {
  const p = colors.primary || '#1D4ED8';
  if (lookId === 'bold') return { background: `linear-gradient(90deg, ${p}, ${accents[0] || colors.secondary || p})`, color: '#fff' };
  if (lookId === 'modern') return { background: '#F8FAFC', color: p };
  if (lookId === 'minimal') return { background: '#0F172A', color: '#fff' };
  return { background: p, color: '#fff' };
}

/** Black or white, whichever reads on this fill (WCAG relative luminance). */
export function readableText(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return '#FFFFFF';
  const n = parseInt(m[1], 16);
  const ch = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
  return lum > 0.4 ? '#111827' : '#FFFFFF';
}

export interface LookPreview {
  /** The tiny page's background, and the colour of its text. */
  page: { background: string; color: string };
  /** The strip across the top, holding the business name (heading font). */
  header: { background: string; color: string };
  /** The one headline bar. */
  headline: string;
  /** Colour bands (Bold only), drawn under the header. */
  bands: string[];
  /** The button: the main colour, with text that reads on it. */
  button: { background: string; color: string };
  /** The link underline / accent mark: the accent or second colour. */
  accent: string;
}

/**
 * A tiny page for a look in step C, drawn in the business's own colours and laid out the way that look
 * renders: Classic puts the main colour across the top; Bold uses colour bands; Modern is a light page with
 * the colour on the button and link; Minimal is a dark page with the colour as the one bright thing.
 * Every look draws the main colour on a button and the accent (else second colour) as a link/underline.
 */
export function lookPreview(lookId: string, colors: { primary: string; secondary: string | null; accent?: string | null }, accents: string[]): LookPreview {
  const p = colors.primary || '#1D4ED8';
  const accent = (lookId === 'bold' && accents[0]) || colors.accent || colors.secondary || accents[0] || p;
  const button = { background: p, color: readableText(p) };
  if (lookId === 'bold') {
    const b2 = accents[1] || colors.secondary || accent;
    return { page: { background: '#FFFFFF', color: '#111827' }, header: { background: p, color: readableText(p) }, headline: accents[0] || accent, bands: [accent, b2], button: { background: accent, color: readableText(accent) }, accent: p };
  }
  if (lookId === 'modern') return { page: { background: '#F8FAFC', color: '#111827' }, header: { background: '#F8FAFC', color: '#111827' }, headline: '#CBD5E1', bands: [], button, accent };
  if (lookId === 'minimal') return { page: { background: '#0F172A', color: '#F8FAFC' }, header: { background: '#0F172A', color: '#F8FAFC' }, headline: '#334155', bands: [], button, accent };
  return { page: { background: '#FFFFFF', color: '#111827' }, header: { background: p, color: readableText(p) }, headline: '#CBD5E1', bands: [], button, accent };
}

/* -- The answers so far survive a refresh (Brandon, production walk 6 Nov 2026:
   "I also refreshed and it made me start all over"). Every answer and the
   step are kept in this browser per website while the owner works; a refresh
   brings them back over the Business Profile prefill. Removed once the build
   starts (the build itself is on the server and comes back on its own). -- */

export interface BuildDraft {
  v: 1;
  siteId: string;
  savedAt: number;
  step: StepId;
  business: BuildBusiness;
  servicesText: string;
  areaInput: string;
  brand: BuildBrand | null;
  look: string | null;
  accentMode: 'suggested' | 'own';
  ownAccents: string[];
  pages: string[];
  siteType: 'static' | 'wordpress';
  address: StartInputs['address'];
  domainQuery: string;
  bought: string | null;
  /** The ARGUS conversation and what it learned (6 Nov 2026 interview scope). */
  interview?: InterviewState;
  /** The Shop page's products as typed. */
  products?: ProductRow[];
  /** Step A's "Opt out of IDA Learning" box, ticked (Brandon, 13 Nov 2026; one switch, on by default, since 16 Nov 2026). */
  learningOptOut?: boolean;
}

/** Kept for 30 days; older answers are dropped and the prefill is used. */
export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** One draft per website; Update my whole site keeps its own, so it never picks up a first build's answers. */
export function draftKey(siteId: string, mode: 'new' | 'update' = 'new'): string {
  return `ia.websiteBuild.draft.${siteId}${mode === 'update' ? '.update' : ''}`;
}

/** The saved answers for this website, or null when there are none, they are for another website, too old or unreadable. */
export function readDraft(raw: string | null, siteId: string, now: number = Date.now()): BuildDraft | null {
  if (!raw || !siteId) return null;
  let d: Partial<BuildDraft>;
  try { d = JSON.parse(raw); } catch { return null; }
  if (!d || d.v !== 1 || d.siteId !== siteId) return null;
  if (typeof d.savedAt !== 'number' || now - d.savedAt > DRAFT_MAX_AGE_MS) return null;
  if (!STEPS.some((s) => s.id === d.step)) return null;
  if (!d.business || typeof d.business !== 'object' || !Array.isArray(d.pages)) return null;
  const address = d.address && typeof d.address === 'object' ? d.address : { kind: 'buy' as const, label: '', domain: '' };
  return {
    v: 1,
    siteId,
    savedAt: d.savedAt,
    step: d.step as StepId,
    business: { ...emptyBusiness(), ...d.business },
    servicesText: typeof d.servicesText === 'string' ? d.servicesText : '',
    areaInput: typeof d.areaInput === 'string' ? d.areaInput : '',
    brand: d.brand && typeof d.brand === 'object' ? d.brand : null,
    look: typeof d.look === 'string' ? d.look : null,
    accentMode: d.accentMode === 'own' ? 'own' : 'suggested',
    ownAccents: Array.isArray(d.ownAccents) ? d.ownAccents.filter((x) => typeof x === 'string') : [],
    pages: d.pages.filter((x) => typeof x === 'string'),
    siteType: d.siteType === 'wordpress' ? 'wordpress' : 'static',
    // There is no free address (6 Nov 2026): an old draft that picked it reads as Buy a domain.
    address: { kind: address.kind === 'byod' ? 'byod' : 'buy', label: String(address.label || ''), domain: String(address.domain || '') },
    domainQuery: typeof d.domainQuery === 'string' ? d.domainQuery : '',
    bought: typeof d.bought === 'string' ? d.bought : null,
    interview: readInterviewDraft(d.interview),
    products: readProductsDraft(d.products),
    learningOptOut: d.learningOptOut === true,
  };
}

/**
 * Does the website answer at its own address, from this browser? (Brandon,
 * production walk 6 Nov 2026: "we need to make sure that we don't skip ahead.
 * If the domain is not ready then we should have it be spinning until it is
 * ready.") A domain that is not registered, not found yet, or has no security
 * certificate yet makes the request fail; an answer of any kind means the
 * site is there. The answer itself cannot be read (another site), only that
 * it came.
 */
export async function siteAnswers(url: string, fetchFn: typeof fetch = fetch, timeoutMs = 10000): Promise<boolean> {
  if (!/^https:\/\//.test(url)) return false;
  try {
    const bust = `${url}${url.includes('?') ? '&' : '?'}ia_live_check=${Date.now()}`;
    await fetchFn(bust, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
    return true;
  } catch {
    return false;
  }
}

/** After this long without an answer, the waiting screen says so (it keeps checking). */
export const LIVE_WAIT_NOTE_MS = 20 * 60 * 1000;

/**
 * The Ready screen's preview as one page, from the files the build compiled
 * (Brandon, production walk 6 Nov 2026: "if we can show it before the domain
 * is technically live like still pending then we can do that"). The page's
 * stylesheets and scripts are put inside it; its links open the real address
 * in a new tab.
 */
export function previewDoc(files: Record<string, SiteFile>, siteUrl: string | null, page = 'index.html'): string | null {
  const html = files[page];
  if (typeof html !== 'string') return null;
  const file = (ref: string): string | null => {
    const key = ref.replace(/^(\.\/|\/)+/, '').split(/[?#]/)[0];
    return typeof files[key] === 'string' ? files[key] : null;
  };
  const safe = (s: string, tag: string) => s.replace(new RegExp(`</${tag}`, 'gi'), `<\/${tag}`);
  let out = html
    .replace(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi, (tag) => {
      const href = /\bhref=["']([^"']+)["']/i.exec(tag)?.[1];
      const css = href ? file(href) : null;
      return css === null ? tag : `<style>${safe(css, 'style')}</style>`;
    })
    .replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (tag, src) => {
      const js = file(src);
      return js === null ? tag : `<script>${safe(js, 'script')}</script>`;
    });
  const base = siteUrl && /^https?:\/\//.test(siteUrl) ? `<base href="${siteUrl.replace(/"/g, '')}" target="_blank">` : '<base target="_blank">';
  out = /<head[^>]*>/i.test(out) ? out.replace(/<head[^>]*>/i, (h) => `${h}${base}`) : `${base}${out}`;
  return out;
}

/** ARION Free ('lite' is the free plan's tier name): the website lives on its free address (8 Dec 2026 hotfix). */
export function isFreeTier(tier: string | null | undefined): boolean {
  const t = String(tier || 'lite').toLowerCase();
  return t === 'lite' || t === 'free';
}
