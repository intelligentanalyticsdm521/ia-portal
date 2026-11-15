/**
 * arion/addWebsite/addWebsiteFlow.ts - the pure half of Add a website (mockup
 * knowledge-base/walks/MOCKUP_ADD_A_WEBSITE_2026-11-11.html, approved by Brandon 15 Nov 2026 14:30Z,
 * "Approve as shown"). No React, no DOM: the steps, what each needs before Continue, the words the
 * mockup uses, and the AI website build's start inputs made from the answers (routes/websiteBuild.js
 * /start, the same build the first website had, with its Brand, Domain and About answers prefilled).
 *
 *   1 Who is it for      A new location of this business | Another brand or service of this business |
 *                        A different business -> Its own business, linked as a sister (recommended) |
 *                        Keep it inside this business
 *   2 Brand              Use our current brand | Same family, new name | A new brand (name + feel)
 *   3 Domain             I want a new domain | I already own one
 *   4 About              Industry, Location address (a location) or Main service area, Services (one
 *                        per page), Who you serve: filled in from the first website
 *   5 Checkout           Another website (plan) price or "Included (n of 3)", the domain's first year,
 *                        Today (prorated to your billing day), "Pay and build my website"
 *   6 Done               being built; Start over
 * Free: no steps, the card "Another website is on paid plans" (See plans | Not now).
 */
import type { BuildBrand, BuildBusiness, Prefill, StartInputs, LookOption } from '../build/buildApi';
import { startingPages } from '../build/buildForm';

export type Who = 'location' | 'brand' | 'business';
export type Setup = 'here' | 'sister';
export type BrandChoice = 'same' | 'family' | 'new';
export type DomainMode = 'new' | 'own';
export type StepIndex = 0 | 1 | 2 | 3 | 4 | 5;

export const STEP_NAMES = ['Who is it for', 'Brand', 'Domain', 'About', 'Checkout', 'Done'] as const;

export const WORDS = Object.freeze({
  back: '← Back to dashboard',
  title: 'Add another website',
  whoQuestion: 'Who is this website for?',
  who: {
    location: { title: 'A new location of this business', sub: 'Same company, another address. Same brand, its own pages, booking and Google profile.' },
    brand: { title: 'Another brand or service of this business', sub: 'Same company, a different name or offer (for example a premium line).' },
    business: { title: 'A different business', sub: 'Its own company or LLC. Its own customers, campaigns and bill.' },
  },
  setupQuestion: 'How should it be set up?',
  setup: {
    sister: { title: 'Its own business, linked as a sister (recommended)', sub: 'Separate contacts, campaigns and books. Same sign-in; switch at the top.' },
    here: { title: 'Keep it inside this business', sub: 'Only if it shares customers and books. Its contacts get their own tag.' },
  },
  brandTitle: 'Branding',
  brand: {
    same: { title: 'Use our current brand', sub: 'Same logo, colors and fonts.' },
    family: { title: 'Same family, new name', sub: 'Keep the colors and fonts; new name and logo.' },
    new: { title: 'A new brand', sub: 'Answer a few brand questions, or upload a logo.' },
  },
  feels: ['Premium and calm', 'Friendly and local'] as readonly string[],
  domainTitle: 'Choose your domain',
  domainNew: 'I want a new domain',
  domainOwn: 'I already own one',
  aboutLead: 'Filled in from your first website where it applies; change anything.',
  checkoutTitle: 'Review and checkout',
  checkoutNote: 'Charged to the card on file. The site build starts when payment clears.',
  pay: 'Pay and build my website',
  continue: 'Continue',
  backStep: 'Back',
  startOver: 'Start over',
  freeTitle: 'Another website is on paid plans',
  freeBody: 'IDA Free includes one website on a free IDA address. Standard and up can add more websites, each with its own domain.',
  seePlans: 'See plans',
  notNow: 'Not now',
  laterLead: 'Later, on the SPARK Contacts page, IDA Basic shows this (rule-based, no AI cost):',
});

export interface Answers {
  who: Who | null;
  setup: Setup | null;
  brand: BrandChoice | null;
  brandName: string;
  feel: string;
  domainMode: DomainMode;
  domain: string;
  industry: string;
  area: string;
  services: string;
  audience: string;
}

export function emptyAnswers(): Answers {
  return { who: null, setup: null, brand: null, brandName: '', feel: WORDS.feels[0], domainMode: 'new', domain: '', industry: '', area: '', services: '', audience: '' };
}

/** The first website's answers (arion-api GET /arion/sites/add-website `first.business`) into step 4. PURE. */
export function prefillAbout(a: Answers, first: { industry?: string; address?: string; serviceArea?: string; services?: string[]; audience?: string } | null): Answers {
  if (!first) return a;
  return {
    ...a,
    industry: a.industry || first.industry || '',
    area: a.area || (a.who === 'location' ? first.address || '' : first.serviceArea || first.address || ''),
    services: a.services || (first.services || []).join(', '),
    audience: a.audience || first.audience || '',
  };
}

/** Step 1's answer picked: a new "who" clears the set-up (the mockup does the same). PURE. */
export function pickWho(a: Answers, who: Who): Answers {
  return { ...a, who, setup: who === a.who ? a.setup : null };
}

/** Does step 1 go to the sister business's own Add a business page instead of the next step? PURE. */
export function goesToAddBusiness(a: Answers): boolean {
  return a.who === 'business' && a.setup === 'sister';
}

/** May Continue be pressed on this step? PURE. */
export function canContinue(step: StepIndex, a: Answers, extra: { domainReady?: boolean } = {}): boolean {
  if (step === 0) return !!a.who && (a.who !== 'business' || !!a.setup);
  if (step === 1) return !!a.brand && (a.brand === 'same' || a.brandName.trim().length >= 2);
  if (step === 2) return !!extra.domainReady;
  if (step === 3) return a.industry.trim().length > 0 && servicesList(a.services).length > 0;
  return true;
}

/** "Sleep apnea consult, Oral appliance therapy" (or one per line) -> the list. PURE. */
export function servicesList(text: string): string[] {
  const out: string[] = [];
  for (const raw of String(text || '').split(/[\n,]/)) {
    const s = raw.replace(/^[-*•]\s*/, '').trim();
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  return out.slice(0, 12);
}

/** Step 4's heading: "About the new business" | "About this location" | "About this brand". PURE. */
export function aboutTitle(a: Answers): string {
  return a.who === 'business' ? 'About the new business' : a.who === 'location' ? 'About this location' : 'About this brand';
}

/** Step 4's second field: "Location address" for a location, else "Main service area". PURE. */
export function areaLabel(a: Answers): string {
  return a.who === 'location' ? 'Location address' : 'Main service area';
}

/** The website's name: the current brand's name, or the new one. PURE. */
export function siteName(a: Answers, currentName: string): string {
  return a.brand === 'same' ? currentName : a.brandName.trim();
}

/** The body arion-api POST /arion/sites/add-website (and /quote) takes. PURE. */
export function addBody(a: Answers, o: { sisterOf?: string | null; expected?: unknown } = {}) {
  return {
    who: a.who, setup: a.who === 'business' ? a.setup : 'here',
    brand: { choice: a.brand, name: a.brandName.trim(), feel: a.feel },
    domain: { mode: a.domainMode, domain: a.domain.trim().toLowerCase() },
    about: { industry: a.industry.trim(), area: a.area.trim(), services: servicesList(a.services), audience: a.audience.trim() },
    ...(o.sisterOf ? { sisterOf: o.sisterOf } : {}),
    ...(o.expected ? { expected: o.expected } : {}),
  };
}

/** A new brand's feel picks the look: Premium and calm -> Minimal, Friendly and local -> Classic. PURE. */
export function lookFor(a: Answers, suggested: LookOption['id']): LookOption['id'] {
  if (a.brand !== 'new') return suggested;
  return a.feel === 'Premium and calm' ? 'minimal' : 'classic';
}

/**
 * The AI website build's start inputs for the new website, from its prefill (GET /arion/website-build/prefill
 * ?siteId=<new>: the business's profile and Brand kit) and these answers. The build never saves an added
 * website's answers back over the business's profile (arion-api keepsProfile). PURE.
 *   brand  same   the Brand kit as it is
 *          family the kit's colors and fonts, a new name, no logo
 *          new    the colors and fonts suggested for the industry, a new name, no logo
 *   address the domain the website already has (set up, or bought and connected) is kept by the build
 *          itself; an owned domain that waits for its nameservers starts on the free address.
 */
export function startInputs(pre: Prefill, a: Answers, o: { domainState: string; domain: string }): StartInputs {
  const name = siteName(a, pre.business.name) || pre.business.name;
  const business: BuildBusiness = {
    ...pre.business,
    name,
    industry: a.industry.trim() || pre.business.industry,
    services: servicesList(a.services).length ? servicesList(a.services) : pre.business.services,
    targetAudience: a.audience.trim() || pre.business.targetAudience,
    serviceArea: a.who === 'location' ? pre.business.serviceArea : (a.area.trim() ? { kind: 'cities', cities: a.area.split(',').map((s) => s.trim()).filter(Boolean) } : pre.business.serviceArea),
    address: a.who === 'location' && a.area.trim() ? addressFrom(a.area, pre.business.address) : pre.business.address,
  };
  const kit = pre.brand;
  const brand: BuildBrand = a.brand === 'new'
    ? { ...kit, colors: { primary: kit.suggested.colors.primary, secondary: kit.suggested.colors.secondary, accent: kit.suggested.colors.accent }, fonts: { ...kit.suggested.fonts }, logoUrl: null, pictureChoice: 'standins' }
    : a.brand === 'family'
      ? { ...kit, logoUrl: null, pictureChoice: 'standins' }
      : { ...kit, pictureChoice: 'standins' };
  return {
    business, brand,
    look: lookFor(a, pre.suggestedLook),
    accents: [],
    pages: startingPages(pre.pages),
    siteType: 'static',
    address: o.domainState === 'set_up'
      ? { kind: 'buy', label: '', domain: o.domain }
      : { kind: 'free', label: freeLabel(name) || pre.address.label, domain: '' },
  };
}

/** The free address's label from the website's name ("Briarwood Sleep" -> "briarwoodsleep"); the server repairs a refused one. PURE. */
export function freeLabel(name: string): string {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 40);
}

/** "12 Oak St, Ames, IA 50010" -> the address parts (the street first; the rest kept from the first website when not given). PURE. */
export function addressFrom(text: string, fallback: BuildBusiness['address']): BuildBusiness['address'] {
  const parts = String(text || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return fallback;
  const stateZip = (parts[2] || '').match(/^([A-Za-z]{2})\s*(\d{5}(?:-\d{4})?)?$/);
  return {
    line1: parts[0] || fallback.line1,
    city: parts[1] || fallback.city,
    state: stateZip ? stateZip[1].toUpperCase() : (parts[2] || fallback.state),
    postal: stateZip && stateZip[2] ? stateZip[2] : fallback.postal,
  };
}

/** Where the sister path goes: the business-group Add a business page, with the way back. */
export const ADD_BUSINESS_FROM_ADD_WEBSITE = '/app/businesses/add?from=add-website';
/** Where Add a business sends the person once the sister business is made: its own Add a website, step 2. */
export function sisterAddWebsitePath(fromTenantId: string): string {
  return `/app/sites/new?sister_of=${encodeURIComponent(fromTenantId)}`;
}

/** The IDA Basic card's button words with the tag filled in (the sister card's "{tag}"). PURE. */
export function cardLabel(label: string, tag: string | null, fromName: string): string {
  if (!label.includes('{tag}')) return label;
  return tag ? label.replace('{tag}', tag) : label.replace(/tagged "\{tag\}"/, `from ${fromName}`);
}

/**
 * The first business's tag that fits the new website best (rule based, no AI): a tag sharing a word with the
 * website's name or its services, the one with the most people; else none. PURE.
 */
export function bestTag(tags: { id: number; name: string; contact_count: number }[], words: string[]): { id: number; name: string } | null {
  const want = new Set(words.flatMap((w) => String(w).toLowerCase().split(/[^a-z0-9]+/)).filter((w) => w.length >= 4));
  const fits = (tags || []).filter((t) => String(t.name).toLowerCase().split(/[^a-z0-9]+/).some((w) => want.has(w)) && t.contact_count > 0);
  fits.sort((x, y) => y.contact_count - x.contact_count);
  return fits[0] ? { id: fits[0].id, name: fits[0].name } : null;
}
